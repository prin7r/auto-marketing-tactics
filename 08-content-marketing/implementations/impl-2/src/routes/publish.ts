import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Queue } from "bullmq";
import { randomUUID } from "node:crypto";
import { getDb } from "../db.js";
import { getRedis } from "../redis.js";
import { PUBLISHER_QUEUE, type PublisherJobData } from "../workers/publisher.worker.js";

const PublishSchema = z.object({
  reviewId: z.string().uuid(),
  target: z.enum(["ghost", "strapi", "contentful"]).default("ghost"),
  tags: z.array(z.string()).optional(),
  featureImage: z.string().url().optional(),
});

export async function publishRoutes(app: FastifyInstance): Promise<void> {
  const publishQueue = new Queue<PublisherJobData>(PUBLISHER_QUEUE, {
    connection: getRedis(),
  });

  // POST /publish — approved review → publish
  app.post<{ Body: z.infer<typeof PublishSchema> }>("/publish", async (req, reply) => {
    const body = PublishSchema.parse(req.body);
    const db = getDb();

    const reviewRow = await db.query(
      `SELECT r.id as review_id, r.draft_id, d.title, d.content, d.brief_id
       FROM reviews r
       JOIN drafts d ON d.id = r.draft_id
       WHERE r.id = $1 AND r.status = 'approved'`,
      [body.reviewId],
    );

    if (reviewRow.rows.length === 0) {
      return reply.status(404).send({ error: "review not found or not approved" });
    }

    const row = reviewRow.rows[0] as {
      review_id: string;
      draft_id: string;
      title: string;
      content: string;
      brief_id: string;
    };

    // Fetch meta description from brief
    const briefRow = await db.query(`SELECT content FROM briefs WHERE id = $1`, [row.brief_id]);
    const briefContent = briefRow.rows[0]
      ? (JSON.parse((briefRow.rows[0] as { content: string }).content) as {
          metaDescription?: string;
        })
      : {};

    const publicationId = randomUUID();

    await db.query(
      `INSERT INTO publications (id, review_id, draft_id, target, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'pending', NOW(), NOW())`,
      [publicationId, body.reviewId, row.draft_id, body.target],
    );

    await publishQueue.add(
      "publish",
      {
        publicationId,
        draftId: row.draft_id,
        target: body.target,
        title: row.title,
        content: row.content,
        tags: body.tags,
        metaDescription: briefContent.metaDescription,
        featureImage: body.featureImage,
      },
      { attempts: 3, backoff: { type: "exponential", delay: 2000 } },
    );

    return reply.status(202).send({ publicationId, status: "pending" });
  });

  // GET /publish/:id
  app.get<{ Params: { id: string } }>("/publish/:id", async (req, reply) => {
    const db = getDb();
    const result = await db.query(`SELECT * FROM publications WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) return reply.status(404).send({ error: "not found" });
    return reply.send(result.rows[0]);
  });

  // GET /publish — list recent publications
  app.get("/publish", async (_req, reply) => {
    const db = getDb();
    const result = await db.query(
      `SELECT id, draft_id, target, status, published_url, published_at
       FROM publications ORDER BY created_at DESC LIMIT 50`,
    );
    return reply.send({ publications: result.rows });
  });
}
