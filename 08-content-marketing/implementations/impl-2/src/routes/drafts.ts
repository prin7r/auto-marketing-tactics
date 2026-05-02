import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Queue } from "bullmq";
import { randomUUID } from "node:crypto";
import { getDb } from "../db.js";
import { getRedis } from "../redis.js";
import { DRAFT_QUEUE, type DraftJobData } from "../workers/draft-generator.worker.js";

const CreateDraftSchema = z.object({
  briefId: z.string().uuid(),
  title: z.string().min(5).max(300).optional(),
});

export async function draftRoutes(app: FastifyInstance): Promise<void> {
  const draftQueue = new Queue<DraftJobData>(DRAFT_QUEUE, {
    connection: getRedis(),
  });

  // POST /drafts — brief → enqueue draft generation
  app.post<{ Body: z.infer<typeof CreateDraftSchema> }>("/drafts", async (req, reply) => {
    const body = CreateDraftSchema.parse(req.body);
    const db = getDb();

    // Fetch brief
    const briefRow = await db.query(`SELECT * FROM briefs WHERE id = $1 AND status = 'generated'`, [
      body.briefId,
    ]);
    if (briefRow.rows.length === 0) {
      return reply.status(404).send({ error: "brief not found or not yet generated" });
    }

    const brief = briefRow.rows[0] as {
      id: string;
      keyword: string;
      word_count_target: number;
      content: string;
    };
    const briefContent = JSON.parse(brief.content as string) as {
      title?: string;
      h2Structure?: string[];
    };

    const draftId = randomUUID();
    const title = body.title ?? briefContent.title ?? brief.keyword;
    const outline = (briefContent.h2Structure ?? []).join("\n");

    await db.query(
      `INSERT INTO drafts (id, brief_id, title, status, created_at, updated_at)
       VALUES ($1, $2, $3, 'pending', NOW(), NOW())`,
      [draftId, body.briefId, title],
    );

    await draftQueue.add(
      "generate",
      {
        draftId,
        briefId: body.briefId,
        keyword: brief.keyword,
        title,
        outline,
        targetWordCount: brief.word_count_target,
      },
      { attempts: 3, backoff: { type: "exponential", delay: 3000 } },
    );

    return reply.status(202).send({ draftId, status: "pending" });
  });

  // GET /drafts/:id
  app.get<{ Params: { id: string } }>("/drafts/:id", async (req, reply) => {
    const db = getDb();
    const result = await db.query(`SELECT * FROM drafts WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) return reply.status(404).send({ error: "not found" });
    return reply.send(result.rows[0]);
  });

  // GET /drafts
  app.get("/drafts", async (_req, reply) => {
    const db = getDb();
    const result = await db.query(
      `SELECT id, brief_id, title, status, created_at FROM drafts ORDER BY created_at DESC LIMIT 50`,
    );
    return reply.send({ drafts: result.rows });
  });
}
