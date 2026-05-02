import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { Queue } from "bullmq";
import { getRedis } from "../lib/redis.js";
import { query } from "../lib/db.js";
import * as ahrefs from "../clients/ahrefs.js";
import { logger } from "../lib/logger.js";

const researchSchema = z.object({
  keywords: z.array(z.string().min(1)).min(1).max(100),
  country: z.string().length(2).default("us"),
  include_rush: z.boolean().default(true),
});

export const keywordsRoutes: FastifyPluginAsync = async (fastify) => {
  const queue = new Queue("keyword-research", {
    connection: getRedis(),
    defaultJobOptions: { attempts: 2, removeOnComplete: { count: 200 } },
  });

  /**
   * POST /keywords/research
   * Merge Ahrefs global + Rush Analytics RU data for given keywords.
   * Returns job_id for async results.
   */
  fastify.post<{ Body: z.infer<typeof researchSchema> }>("/keywords/research", async (req, reply) => {
    const parseResult = researchSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.code(400).send({ error: "Validation failed", details: parseResult.error.issues });
    }

    const { keywords, country, include_rush } = parseResult.data;

    // Synchronous Ahrefs call for small keyword sets (≤20)
    if (keywords.length <= 20) {
      logger.info({ count: keywords.length }, "[KEYWORDS] Synchronous Ahrefs lookup");

      const ahrefsData = await ahrefs.keywordIdeas(keywords, country);

      // Save to DB
      for (const kw of ahrefsData) {
        await query(
          `INSERT INTO keywords (keyword, volume, difficulty, cpc, country, source, created_at)
           VALUES ($1, $2, $3, $4, $5, 'ahrefs', NOW())
           ON CONFLICT (keyword, country, source) DO UPDATE
             SET volume = EXCLUDED.volume, difficulty = EXCLUDED.difficulty,
                 cpc = EXCLUDED.cpc, updated_at = NOW()`,
          [kw.keyword, kw.volume, kw.difficulty, kw.cpc, kw.country]
        );
      }

      return reply.send({
        source: "ahrefs",
        country,
        results: ahrefsData,
        rush_queued: include_rush,
      });
    }

    // For large batches — enqueue async job
    const job = await queue.add("research", { keywords, country, include_rush });
    logger.info({ jobId: job.id, count: keywords.length }, "[KEYWORDS] Large batch queued");

    return reply.code(202).send({
      job_id: job.id,
      status: "queued",
      keyword_count: keywords.length,
    });
  });

  /**
   * GET /keywords/:id
   * Fetch keyword data from DB (merged Ahrefs + Rush).
   */
  fastify.get<{ Params: { id: string } }>("/keywords/:id", async (req, reply) => {
    const keyword = decodeURIComponent(req.params.id);

    const rows = await query<{
      keyword: string;
      volume: number;
      difficulty: number;
      cpc: number;
      country: string;
      source: string;
      created_at: string;
    }>(
      `SELECT keyword, volume, difficulty, cpc, country, source, created_at
       FROM keywords WHERE keyword = $1 ORDER BY source, country`,
      [keyword]
    );

    if (rows.rows.length === 0) {
      return reply.code(404).send({ error: "Keyword not found" });
    }

    return reply.send({ keyword, sources: rows.rows });
  });
};
