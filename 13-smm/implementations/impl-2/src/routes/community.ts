/**
 * Community inbox routes
 * GET  /community/inbox  — unified inbox across all platforms
 * POST /community/reply  — reply to a message
 * POST /community/meta-webhook  — Meta Graph webhook handler
 * POST /community/vk-webhook    — VK Callback API handler
 * POST /community/telegram-webhook — Telegram Bot webhook
 */
import type { FastifyInstance } from "fastify";
import crypto from "crypto";
import { z } from "zod";
import { getPool } from "../lib/db.js";
import { getQueue, QUEUE_COMMUNITY } from "../lib/queue.js";
import { replyToComment as fbReply } from "../clients/facebook.js";
import { replyToComment as vkReply } from "../clients/vk.js";
import { answerMessage as tgReply } from "../clients/telegram.js";
import { config, isMetaAllowed } from "../config.js";
import { logger } from "../lib/logger.js";
import type { CommunityMessage } from "../workers/community-sync.worker.js";

const inboxQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  platform: z.string().optional(),
  type: z.enum(["comment", "dm"]).optional(),
  unreplied: z.coerce.boolean().default(false),
});

const replyBodySchema = z.object({
  messageId: z.string().uuid(),
  text: z.string().min(1).max(2000),
});

export async function communityRoutes(app: FastifyInstance) {
  // ── Unified inbox ─────────────────────────────────────────────────────────
  app.get("/community/inbox", async (request, reply) => {
    const query = inboxQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ error: query.error.flatten() });
    }

    const { limit, offset, platform, type, unreplied } = query.data;
    const pool = getPool();

    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (platform) {
      conditions.push(`platform = $${idx++}`);
      params.push(platform);
    }
    if (type) {
      conditions.push(`message_type = $${idx++}`);
      params.push(type);
    }
    if (unreplied) {
      conditions.push(`replied_at IS NULL`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await pool.query(
      `SELECT id, external_id, platform, post_id, author_id, author_name,
              text, message_type, published_at, replied_at, reply_text
       FROM inbox_messages
       ${where}
       ORDER BY published_at DESC
       LIMIT $${idx++} OFFSET $${idx}`,
      [...params, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM inbox_messages ${where}`,
      params
    );

    return {
      data: rows,
      total: Number(countResult.rows[0].count),
      limit,
      offset,
    };
  });

  // ── Reply to message ──────────────────────────────────────────────────────
  app.post("/community/reply", async (request, reply) => {
    const body = replyBodySchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ error: body.error.flatten() });
    }

    const { messageId, text } = body.data;
    const pool = getPool();

    const { rows } = await pool.query(
      `SELECT * FROM inbox_messages WHERE id = $1`,
      [messageId]
    );

    if (rows.length === 0) {
      return reply.code(404).send({ error: "Message not found" });
    }

    const msg = rows[0] as {
      id: string;
      platform: string;
      external_id: string;
      post_id: string;
      author_id: string;
    };

    try {
      switch (msg.platform) {
        case "facebook":
          if (isMetaAllowed()) await fbReply(msg.external_id, text);
          break;
        case "vk":
          await vkReply(
            Number(msg.post_id),
            Number(msg.external_id),
            text
          );
          break;
        case "telegram":
          await tgReply(msg.author_id, Number(msg.external_id), text);
          break;
        default:
          logger.warn({ platform: msg.platform }, "[COMMUNITY_ROUTE] Auto-reply not supported for platform");
      }

      await pool.query(
        `UPDATE inbox_messages SET replied_at = NOW(), reply_text = $1 WHERE id = $2`,
        [text, messageId]
      );

      await pool.query(
        `INSERT INTO replies (message_id, text, created_at) VALUES ($1, $2, NOW())`,
        [messageId, text]
      );

      return { success: true, messageId };
    } catch (err) {
      logger.error({ err, messageId }, "[COMMUNITY_ROUTE] Reply failed");
      return reply.code(500).send({ error: "Reply failed", detail: String(err) });
    }
  });

  // ── Meta webhook ──────────────────────────────────────────────────────────
  app.get("/community/meta-webhook", async (request, reply) => {
    const { "hub.mode": mode, "hub.verify_token": token, "hub.challenge": challenge } =
      request.query as Record<string, string>;

    if (mode === "subscribe" && token === config.META_WEBHOOK_VERIFY_TOKEN) {
      return reply.code(200).send(challenge);
    }
    return reply.code(403).send("Forbidden");
  });

  app.post("/community/meta-webhook", async (request, reply) => {
    const signature = (request.headers["x-hub-signature-256"] as string) ?? "";
    const body = JSON.stringify(request.body);
    const expected = `sha256=${crypto.createHmac("sha256", config.META_APP_SECRET).update(body).digest("hex")}`;

    if (signature !== expected) {
      return reply.code(401).send("Invalid signature");
    }

    const payload = request.body as {
      entry?: Array<{
        changes?: Array<{ value: { message?: { id: string; text: string; from: { id: string; name: string } }; post_id?: string }; field: string }>;
        messaging?: Array<{ message: { mid: string; text: string }; sender: { id: string } }>;
      }>;
    };

    const messages: CommunityMessage[] = [];

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field === "comments" && change.value.message) {
          messages.push({
            externalId: change.value.message.id,
            platform: "instagram",
            postId: change.value.post_id,
            authorId: change.value.message.from.id,
            authorName: change.value.message.from.name,
            text: change.value.message.text,
            type: "comment",
            publishedAt: new Date().toISOString(),
          });
        }
      }

      for (const msg of entry.messaging ?? []) {
        messages.push({
          externalId: msg.message.mid,
          platform: "facebook",
          authorId: msg.sender.id,
          authorName: msg.sender.id,
          text: msg.message.text,
          type: "dm",
          publishedAt: new Date().toISOString(),
        });
      }
    }

    if (messages.length > 0) {
      await getQueue(QUEUE_COMMUNITY).add("meta", { messages });
    }

    return reply.code(200).send("EVENT_RECEIVED");
  });

  // ── VK Callback API ───────────────────────────────────────────────────────
  app.post("/community/vk-webhook", async (request, reply) => {
    const payload = request.body as {
      type: string;
      secret?: string;
      object?: {
        comment_id?: number;
        text?: string;
        from_id?: number;
        post_id?: number;
        id?: number;
        message?: { id: number; text: string; from_id: number };
      };
      group_id?: number;
    };

    if (payload.type === "confirmation") {
      return reply.code(200).send(config.VK_WEBHOOK_SECRET);
    }

    if (payload.secret && payload.secret !== config.VK_WEBHOOK_SECRET) {
      return reply.code(401).send("Invalid secret");
    }

    const messages: CommunityMessage[] = [];

    if (payload.type === "wall_reply_new" && payload.object) {
      const obj = payload.object;
      messages.push({
        externalId: String(obj.comment_id ?? obj.id),
        platform: "vk",
        postId: String(obj.post_id),
        authorId: String(obj.from_id),
        authorName: String(obj.from_id),
        text: obj.text ?? "",
        type: "comment",
        publishedAt: new Date().toISOString(),
        rawPayload: payload as unknown as Record<string, unknown>,
      });
    }

    if (payload.type === "message_new" && payload.object?.message) {
      const m = payload.object.message;
      messages.push({
        externalId: String(m.id),
        platform: "vk",
        authorId: String(m.from_id),
        authorName: String(m.from_id),
        text: m.text,
        type: "dm",
        publishedAt: new Date().toISOString(),
      });
    }

    if (messages.length > 0) {
      await getQueue(QUEUE_COMMUNITY).add("vk", { messages });
    }

    return reply.code(200).send("ok");
  });

  // ── Telegram webhook ──────────────────────────────────────────────────────
  app.post("/community/telegram-webhook", async (request, reply) => {
    const payload = request.body as {
      message?: {
        message_id: number;
        text?: string;
        from?: { id: number; username?: string; first_name: string };
        chat: { id: number };
        reply_to_message?: { message_id: number };
      };
    };

    const msg = payload.message;
    if (msg?.text && msg.from) {
      await getQueue(QUEUE_COMMUNITY).add("telegram", {
        messages: [
          {
            externalId: String(msg.message_id),
            platform: "telegram",
            authorId: String(msg.from.id),
            authorName: msg.from.username ?? msg.from.first_name,
            text: msg.text,
            type: msg.reply_to_message ? "comment" : "dm",
            publishedAt: new Date().toISOString(),
          },
        ],
      });
    }

    return reply.code(200).send({ ok: true });
  });
}
