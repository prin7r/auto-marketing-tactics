/**
 * GET /listening/mentions — Brand24 mentions with sentiment
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { getPool } from "../lib/db.js";
import { getQueue, QUEUE_LISTENING } from "../lib/queue.js";

const mentionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  sentiment: z.enum(["positive", "neutral", "negative", "unknown"]).optional(),
  platform: z.string().optional(),
  since: z.string().datetime().optional(),
});

export async function listeningRoutes(app: FastifyInstance) {
  app.get("/listening/mentions", async (request, reply) => {
    const query = mentionsQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ error: query.error.flatten() });
    }

    const { limit, offset, sentiment, platform, since } = query.data;
    const pool = getPool();

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (sentiment) {
      conditions.push(`sentiment = $${paramIdx++}`);
      params.push(sentiment);
    }
    if (platform) {
      conditions.push(`platform ILIKE $${paramIdx++}`);
      params.push(`%${platform}%`);
    }
    if (since) {
      conditions.push(`published_at >= $${paramIdx++}`);
      params.push(since);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await pool.query(
      `SELECT id, external_id, text, url, author, published_at,
              sentiment, platform, reach, interactions, project_id
       FROM mentions
       ${where}
       ORDER BY published_at DESC
       LIMIT $${paramIdx++} OFFSET $${paramIdx}`,
      [...params, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM mentions ${where}`,
      params
    );

    return {
      data: rows,
      total: Number(countResult.rows[0].count),
      limit,
      offset,
    };
  });

  // Trigger manual poll
  app.post("/listening/poll", async (_request, reply) => {
    const job = await getQueue(QUEUE_LISTENING).add("poll", {
      since: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    });

    return reply.code(202).send({ jobId: job.id, status: "queued" });
  });
}
