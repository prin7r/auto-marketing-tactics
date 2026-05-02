import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import type { Queue } from "bullmq";
import { z } from "zod";
import { draftReply } from "../clients/anthropic.js";
import { logger } from "../lib/logger.js";

const DraftReplySchema = z.object({
  review_id: z.string().uuid(),
  regenerate: z.boolean().default(false),
});

const SendReplySchema = z.object({
  reply_id: z.string().uuid(),
  final_text: z.string().min(1).max(2000).optional(),
});

export function registerReplyRoutes(
  app: FastifyInstance,
  db: Pool,
  publishQueue: Queue
): void {
  // POST /replies/draft — Claude generates context-aware reply
  app.post<{ Body: z.infer<typeof DraftReplySchema> }>("/replies/draft", async (req, reply) => {
    const parsed = DraftReplySchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const { review_id, regenerate } = parsed.data;

    // Fetch review + location
    const reviewResult = await db.query(
      `SELECT r.*, l.name AS location_name, l.brand_voice, l.country_code
       FROM reviews r JOIN locations l ON l.id = r.location_id
       WHERE r.id = $1`,
      [review_id]
    );
    if (!reviewResult.rows.length) return reply.status(404).send({ error: "Review not found" });

    const rev = reviewResult.rows[0] as {
      id: string; text: string; rating: number; platform: string;
      lang: string; location_name: string; brand_voice: string;
    };

    // Check existing draft unless regenerating
    if (!regenerate) {
      const existing = await db.query(
        "SELECT * FROM replies WHERE review_id = $1 AND status IN ('draft','approved') LIMIT 1",
        [review_id]
      );
      if (existing.rows.length) return reply.status(200).send(existing.rows[0]);
    }

    // Fetch previous replies for brand voice context
    const prevReplies = await db.query(
      `SELECT final_text FROM replies
       WHERE review_id IN (
         SELECT id FROM reviews WHERE location_id = (
           SELECT location_id FROM reviews WHERE id = $1
         ) AND id != $1
       ) AND status = 'published'
       ORDER BY created_at DESC LIMIT 3`,
      [review_id]
    );

    const draftText = await draftReply({
      reviewText: rev.text,
      rating: rev.rating,
      platform: rev.platform,
      locationName: rev.location_name,
      brandVoice: rev.brand_voice,
      language: (rev.lang as "ru" | "en" | "mixed") || "mixed",
      previousReplies: prevReplies.rows.map((r: { final_text: string }) => r.final_text).filter(Boolean),
    });

    const result = await db.query<{ id: string }>(
      `INSERT INTO replies (review_id, draft_text, status, drafted_by)
       VALUES ($1, $2, 'draft', 'claude-sonnet-4-6') RETURNING *`,
      [review_id, draftText]
    );

    logger.info({ review_id, reply_id: result.rows[0].id }, "Reply draft created");
    return reply.status(201).send(result.rows[0]);
  });

  // POST /replies/send — approve + publish via platform API
  app.post<{ Body: z.infer<typeof SendReplySchema> }>("/replies/send", async (req, reply) => {
    const parsed = SendReplySchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const { reply_id, final_text } = parsed.data;

    const replyResult = await db.query(
      "SELECT * FROM replies WHERE id = $1",
      [reply_id]
    );
    if (!replyResult.rows.length) return reply.status(404).send({ error: "Reply not found" });

    const replyRow = replyResult.rows[0] as { id: string; review_id: string; draft_text: string; status: string };
    if (!["draft", "approved"].includes(replyRow.status)) {
      return reply.status(409).send({ error: `Reply is in status '${replyRow.status}', cannot publish` });
    }

    const textToPublish = final_text ?? replyRow.draft_text;

    // Mark as approved with final text, enqueue publishing
    await db.query(
      `UPDATE replies SET status = 'approved', final_text = $1, updated_at = NOW() WHERE id = $2`,
      [textToPublish, reply_id]
    );

    await publishQueue.add("publish-reply", { replyId: reply_id }, {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    });

    logger.info({ reply_id }, "Reply approved and enqueued for publishing");
    return reply.send({ status: "queued", reply_id, message: "Reply enqueued for publishing" });
  });

  // GET /replies — list all replies with optional filters
  app.get<{ Querystring: { review_id?: string; status?: string } }>(
    "/replies",
    async (req, reply) => {
      const conditions: string[] = [];
      const params: unknown[] = [];
      let p = 1;
      if (req.query.review_id) { conditions.push(`review_id = $${p++}`); params.push(req.query.review_id); }
      if (req.query.status)    { conditions.push(`status = $${p++}`);    params.push(req.query.status); }

      const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const result = await db.query(`SELECT * FROM replies ${where} ORDER BY created_at DESC`, params);
      return reply.send({ data: result.rows, total: result.rowCount });
    }
  );
}
