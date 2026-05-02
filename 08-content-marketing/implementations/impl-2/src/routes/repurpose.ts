import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Queue } from "bullmq";
import { randomUUID } from "node:crypto";
import { getDb } from "../db.js";
import { getRedis } from "../redis.js";
import { REPURPOSER_QUEUE, type RepurposerJobData } from "../workers/repurposer.worker.js";
import type { RepurposeContext } from "../lib/prompts.js";

const RepurposeSchema = z.object({
  publicationId: z.string().uuid(),
  platforms: z
    .array(z.enum(["twitter_thread", "linkedin", "telegram"]))
    .default(["twitter_thread", "linkedin", "telegram"]),
});

export async function repurposeRoutes(app: FastifyInstance): Promise<void> {
  const repurposeQueue = new Queue<RepurposerJobData>(REPURPOSER_QUEUE, {
    connection: getRedis(),
  });

  // POST /repurpose — published article → generate social variants
  app.post<{ Body: z.infer<typeof RepurposeSchema> }>("/repurpose", async (req, reply) => {
    const body = RepurposeSchema.parse(req.body);
    const db = getDb();

    const pubRow = await db.query(
      `SELECT p.id as publication_id, d.title, d.content
       FROM publications p
       JOIN drafts d ON d.id = p.draft_id
       WHERE p.id = $1 AND p.status = 'published'`,
      [body.publicationId],
    );

    if (pubRow.rows.length === 0) {
      return reply.status(404).send({ error: "publication not found or not yet published" });
    }

    const row = pubRow.rows[0] as {
      publication_id: string;
      title: string;
      content: string;
    };

    const repurposeId = randomUUID();

    await db.query(
      `INSERT INTO repurposes (id, publication_id, platforms, status, created_at, updated_at)
       VALUES ($1, $2, $3, 'pending', NOW(), NOW())`,
      [repurposeId, body.publicationId, JSON.stringify(body.platforms)],
    );

    await repurposeQueue.add(
      "repurpose",
      {
        repurposeId,
        publicationId: body.publicationId,
        title: row.title,
        content: row.content,
        platforms: body.platforms as RepurposeContext["targetPlatform"][],
      },
      { attempts: 3, backoff: { type: "exponential", delay: 2000 } },
    );

    return reply.status(202).send({ repurposeId, status: "pending" });
  });

  // GET /repurpose/:id
  app.get<{ Params: { id: string } }>("/repurpose/:id", async (req, reply) => {
    const db = getDb();
    const result = await db.query(`SELECT * FROM repurposes WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) return reply.status(404).send({ error: "not found" });
    return reply.send(result.rows[0]);
  });

  // GET /repurpose — list recent
  app.get("/repurpose", async (_req, reply) => {
    const db = getDb();
    const result = await db.query(
      `SELECT id, publication_id, platforms, status, created_at
       FROM repurposes ORDER BY created_at DESC LIMIT 50`,
    );
    return reply.send({ repurposes: result.rows });
  });
}
