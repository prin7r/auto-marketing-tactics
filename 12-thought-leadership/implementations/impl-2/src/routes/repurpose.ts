import { FastifyInstance } from "fastify";
import { Queue } from "bullmq";
import { z } from "zod";
import { env } from "../config.js";
import { getDb } from "../lib/db.js";
import { Platform } from "../lib/prompts.js";
import crypto from "crypto";

const repurposeBodySchema = z.object({
  title: z.string().min(1).max(300),
  content: z.string().min(100),
  platforms: z
    .array(
      z.enum(["linkedin", "twitter", "vcru", "habr", "telegram", "reddit", "medium"])
    )
    .min(1),
  scheduleAt: z.string().datetime().optional(), // ISO 8601 UTC
});

export async function repurposeRoutes(app: FastifyInstance): Promise<void> {
  const repurposeQueue = new Queue("repurpose", { connection: { url: env.REDIS_URL } });
  const crossPostQueue = new Queue("cross-post", { connection: { url: env.REDIS_URL } });

  /**
   * POST /repurpose
   * Enqueues a repurpose job: long-form → platform-specific variants via Claude Sonnet 4.6.
   * Optionally schedules cross-posting at `scheduleAt`.
   */
  app.post("/repurpose", async (req, reply) => {
    const body = repurposeBodySchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Validation failed", details: body.error.flatten() });
    }

    const { title, content, platforms, scheduleAt } = body.data;
    const postId = crypto.randomUUID();
    const db = await getDb();

    // Create post record
    await db.query(
      `INSERT INTO posts (post_id, title, content, platforms, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
      [postId, title, content, platforms]
    );

    // Create scheduled_posts rows for each platform
    for (const platform of platforms) {
      await db.query(
        `INSERT INTO scheduled_posts (post_id, platform, status, scheduled_at)
         VALUES ($1, $2, 'pending', $3)`,
        [postId, platform, scheduleAt ? new Date(scheduleAt) : new Date()]
      );
    }

    // Enqueue repurpose job — worker will enqueue cross-post jobs after repurposing
    const delay = scheduleAt
      ? Math.max(0, new Date(scheduleAt).getTime() - Date.now() - 60_000)
      : 0;

    await repurposeQueue.add(
      "repurpose",
      { postId, title, content, platforms } as Parameters<typeof repurposeQueue.add>[1],
      { jobId: postId, delay, removeOnComplete: 50 }
    );

    return reply.status(202).send({
      postId,
      platforms,
      status: "queued",
      scheduledAt: scheduleAt ?? new Date().toISOString(),
    });
  });

  /**
   * GET /repurpose/:postId — status + generated variants
   */
  app.get<{ Params: { postId: string } }>("/repurpose/:postId", async (req, reply) => {
    const { postId } = req.params;
    const db = await getDb();

    const { rows } = await db.query(
      `SELECT platform, repurposed_text, char_count, within_limits, created_at
       FROM repurposes WHERE post_id = $1 ORDER BY platform`,
      [postId]
    );

    if (rows.length === 0) {
      return reply.status(404).send({ error: "No repurposes found for this postId" });
    }

    return reply.send({ postId, variants: rows });
  });
}
