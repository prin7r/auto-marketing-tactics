/**
 * POST /push/send — multiplex web push + FCM + APNS
 * Looks up push tokens from push_tokens table and dispatches per platform.
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { sendWebPush } from "../clients/web-push.js";
import { sendFcm } from "../clients/fcm.js";
import { sendApns } from "../clients/apns.js";
import { logger } from "../lib/logger.js";
import type { PushSubscription } from "web-push";

const PushSendSchema = z.object({
  subscriber_id: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  icon: z.string().url().optional(),
  url: z.string().url().optional(),
  badge: z.number().int().min(0).optional(),
  data: z.record(z.string()).optional(),
  // Explicit platform filter (default: all)
  platforms: z.array(z.enum(["web", "fcm", "apns"])).optional(),
});

export async function pushRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Body: unknown }>("/push/send", async (req, reply) => {
    const parsed = PushSendSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid payload", details: parsed.error.flatten() });
    }

    const msg = parsed.data;
    const platforms = msg.platforms ?? ["web", "fcm", "apns"];

    // Fetch all push tokens for subscriber
    const rows = await pool.query<{
      platform: "web" | "fcm" | "apns";
      token: string;
      web_endpoint: string | null;
      web_p256dh: string | null;
      web_auth: string | null;
    }>(
      `SELECT platform, token, web_endpoint, web_p256dh, web_auth
       FROM push_tokens
       WHERE subscriber_id = $1 AND active = true`,
      [msg.subscriber_id]
    );

    if (rows.rowCount === 0) {
      return reply.code(404).send({ error: "No push tokens found for subscriber" });
    }

    const results: Array<{ platform: string; ok: boolean; error?: string }> = [];

    for (const row of rows.rows) {
      if (!platforms.includes(row.platform)) continue;

      if (row.platform === "web" && row.web_endpoint && row.web_p256dh && row.web_auth) {
        try {
          const sub: PushSubscription = {
            endpoint: row.web_endpoint,
            keys: { p256dh: row.web_p256dh, auth: row.web_auth },
          };
          await sendWebPush(sub, {
            title: msg.title,
            body: msg.body,
            icon: msg.icon,
            url: msg.url,
            data: msg.data,
          });
          results.push({ platform: "web", ok: true });
        } catch (err) {
          results.push({ platform: "web", ok: false, error: String(err) });
          // Deactivate expired/invalid subscription (410 Gone)
          if (String(err).includes("410")) {
            await pool.query("UPDATE push_tokens SET active=false WHERE token=$1", [row.token]);
          }
        }
      } else if (row.platform === "fcm") {
        try {
          await sendFcm({
            token: row.token,
            notification: { title: msg.title, body: msg.body },
            data: msg.data,
          });
          results.push({ platform: "fcm", ok: true });
        } catch (err) {
          results.push({ platform: "fcm", ok: false, error: String(err) });
        }
      } else if (row.platform === "apns") {
        try {
          const r = await sendApns(row.token, {
            aps: {
              alert: { title: msg.title, body: msg.body },
              badge: msg.badge,
              sound: "default",
            },
          });
          results.push({ platform: "apns", ok: r.ok, error: r.error });
        } catch (err) {
          results.push({ platform: "apns", ok: false, error: String(err) });
        }
      }
    }

    logger.info({ subscriberId: msg.subscriber_id, results }, "push:sent");
    const ok = results.some((r) => r.ok);
    return reply.code(ok ? 200 : 502).send({ results });
  });
}
