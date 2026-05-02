import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { Queue } from "bullmq";
import { randomUUID } from "node:crypto";
import { getDb } from "../db.js";
import { getRedis } from "../redis.js";
import { BRIEF_QUEUE, type BriefJobData } from "../workers/brief-generator.worker.js";

const CreateBriefSchema = z.object({
  keyword: z.string().min(2).max(200),
  secondaryKeywords: z.array(z.string()).default([]),
  intent: z.enum(["TOFU", "MOFU", "BOFU"]).default("TOFU"),
  wordCountTarget: z.number().int().min(300).max(10000).default(1500),
  audience: z.string().default("B2B marketing professionals"),
  locale: z.string().default("en-US"),
});

export async function briefRoutes(app: FastifyInstance): Promise<void> {
  const briefQueue = new Queue<BriefJobData>(BRIEF_QUEUE, {
    connection: getRedis(),
  });

  // POST /briefs — submit keyword → enqueue brief generation
  app.post<{ Body: z.infer<typeof CreateBriefSchema> }>("/briefs", async (req, reply) => {
    const body = CreateBriefSchema.parse(req.body);
    const db = getDb();
    const briefId = randomUUID();

    await db.query(
      `INSERT INTO briefs (id, keyword, secondary_keywords, intent, word_count_target, audience, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending', NOW(), NOW())`,
      [
        briefId,
        body.keyword,
        JSON.stringify(body.secondaryKeywords),
        body.intent,
        body.wordCountTarget,
        body.audience,
      ],
    );

    await briefQueue.add(
      "generate",
      {
        briefId,
        keyword: body.keyword,
        secondaryKeywords: body.secondaryKeywords,
        intent: body.intent,
        wordCountTarget: body.wordCountTarget,
        audience: body.audience,
        locale: body.locale,
      },
      { attempts: 3, backoff: { type: "exponential", delay: 2000 } },
    );

    return reply.status(202).send({ briefId, status: "pending" });
  });

  // GET /briefs/:id
  app.get<{ Params: { id: string } }>("/briefs/:id", async (req, reply) => {
    const db = getDb();
    const result = await db.query(`SELECT * FROM briefs WHERE id = $1`, [req.params.id]);
    if (result.rows.length === 0) return reply.status(404).send({ error: "not found" });
    return reply.send(result.rows[0]);
  });

  // GET /briefs — list recent
  app.get("/briefs", async (_req, reply) => {
    const db = getDb();
    const result = await db.query(
      `SELECT id, keyword, intent, status, created_at FROM briefs ORDER BY created_at DESC LIMIT 50`,
    );
    return reply.send({ briefs: result.rows });
  });
}
