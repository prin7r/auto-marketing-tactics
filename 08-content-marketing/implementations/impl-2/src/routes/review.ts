import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Queue } from "bullmq";
import { randomUUID } from "node:crypto";
import { getDb } from "../db.js";
import { getRedis } from "../redis.js";
import { UNIQUENESS_QUEUE, type UniquenessJobData } from "../workers/uniqueness-checker.worker.js";

const CreateReviewSchema = z.object({
  draftId: z.string().uuid(),
});

const ApproveReviewSchema = z.object({
  approvedBy: z.string().min(1).max(100),
  notes: z.string().optional(),
});

export async function reviewRoutes(app: FastifyInstance): Promise<void> {
  const uniquenessQueue = new Queue<UniquenessJobData>(UNIQUENESS_QUEUE, {
    connection: getRedis(),
  });

  // POST /review — submit draft for Text.ru uniqueness + human approval queue
  app.post<{ Body: z.infer<typeof CreateReviewSchema> }>("/review", async (req, reply) => {
    const body = CreateReviewSchema.parse(req.body);
    const db = getDb();

    const draftRow = await db.query(
      `SELECT id, title, content FROM drafts WHERE id = $1 AND status = 'generated'`,
      [body.draftId],
    );
    if (draftRow.rows.length === 0) {
      return reply.status(404).send({ error: "draft not found or not yet generated" });
    }

    const draft = draftRow.rows[0] as { id: string; title: string; content: string };
    const reviewId = randomUUID();

    await db.query(
      `INSERT INTO reviews (id, draft_id, status, created_at, updated_at)
       VALUES ($1, $2, 'checking_uniqueness', NOW(), NOW())`,
      [reviewId, body.draftId],
    );

    await uniquenessQueue.add(
      "check",
      { reviewId, draftId: draft.id, content: draft.content },
      { attempts: 3, backoff: { type: "exponential", delay: 5000 } },
    );

    return reply.status(202).send({ reviewId, status: "checking_uniqueness" });
  });

  // GET /review/:id
  app.get<{ Params: { id: string } }>("/review/:id", async (req, reply) => {
    const db = getDb();
    const result = await db.query(`SELECT * FROM reviews WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) return reply.status(404).send({ error: "not found" });
    return reply.send(result.rows[0]);
  });

  // POST /review/:id/approve — human approval gate
  app.post<{
    Params: { id: string };
    Body: z.infer<typeof ApproveReviewSchema>;
  }>("/review/:id/approve", async (req, reply) => {
    const body = ApproveReviewSchema.parse(req.body);
    const db = getDb();

    const result = await db.query(
      `UPDATE reviews
       SET status = 'approved',
           approved_by = $1,
           approval_notes = $2,
           approved_at = NOW(),
           updated_at = NOW()
       WHERE id = $3 AND status = 'pending_approval'
       RETURNING *`,
      [body.approvedBy, body.notes ?? null, req.params.id],
    );

    if (result.rows.length === 0) {
      return reply.status(404).send({ error: "review not found or not in pending_approval state" });
    }

    return reply.send(result.rows[0]);
  });

  // POST /review/:id/reject
  app.post<{ Params: { id: string }; Body: { reason?: string } }>(
    "/review/:id/reject",
    async (req, reply) => {
      const db = getDb();
      const result = await db.query(
        `UPDATE reviews
         SET status = 'rejected',
             approval_notes = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [req.body.reason ?? null, req.params.id],
      );
      if (result.rows.length === 0) return reply.status(404).send({ error: "not found" });
      return reply.send(result.rows[0]);
    },
  );

  // GET /review — list pending approvals
  app.get("/review", async (_req, reply) => {
    const db = getDb();
    const result = await db.query(
      `SELECT r.id, r.draft_id, r.status, r.uniqueness_score, r.created_at,
              d.title
       FROM reviews r
       JOIN drafts d ON d.id = r.draft_id
       ORDER BY r.created_at DESC LIMIT 50`,
    );
    return reply.send({ reviews: result.rows });
  });
}
