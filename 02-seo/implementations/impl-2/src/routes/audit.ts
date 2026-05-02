import type { FastifyPluginAsync } from "fastify";
import { Queue } from "bullmq";
import { z } from "zod";
import { getRedis } from "../lib/redis.js";
import { query } from "../lib/db.js";
import { logger } from "../lib/logger.js";

const crawlJobSchema = z.object({
  url: z.string().url("Must be a valid URL"),
  max_pages: z.number().int().min(1).max(10_000).default(500),
  notify_webhook: z.string().url().optional(),
});

export const auditRoutes: FastifyPluginAsync = async (fastify) => {
  const crawlQueue = new Queue("crawl", {
    connection: getRedis(),
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 5_000 },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 200 },
    },
  });

  /**
   * POST /audit/crawl
   * Enqueue a technical SEO crawl for a URL.
   * Returns a job_id to poll status.
   */
  fastify.post<{ Body: z.infer<typeof crawlJobSchema> }>("/audit/crawl", async (req, reply) => {
    const parseResult = crawlJobSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.code(400).send({ error: "Validation failed", details: parseResult.error.issues });
    }

    const payload = parseResult.data;
    const job = await crawlQueue.add("crawl-site", payload, {
      jobId: `crawl-${Date.now()}-${encodeURIComponent(payload.url)}`,
    });

    // Record in DB
    await query(
      `INSERT INTO crawl_jobs (job_id, url, max_pages, status, created_at)
       VALUES ($1, $2, $3, 'queued', NOW())
       ON CONFLICT (job_id) DO NOTHING`,
      [job.id, payload.url, payload.max_pages]
    );

    logger.info({ jobId: job.id, url: payload.url }, "[AUDIT] Crawl job enqueued");

    return reply.code(202).send({
      job_id: job.id,
      status: "queued",
      url: payload.url,
      max_pages: payload.max_pages,
    });
  });

  /**
   * GET /audit/crawl/:jobId
   * Returns current status + issue summary for a crawl job.
   */
  fastify.get<{ Params: { jobId: string } }>("/audit/crawl/:jobId", async (req, reply) => {
    const { jobId } = req.params;

    const jobRow = await query<{
      job_id: string;
      url: string;
      status: string;
      started_at: string | null;
      completed_at: string | null;
      pages_crawled: number;
      error_message: string | null;
    }>(
      `SELECT job_id, url, status, started_at, completed_at, pages_crawled, error_message
       FROM crawl_jobs WHERE job_id = $1`,
      [jobId]
    );

    if (jobRow.rows.length === 0) {
      return reply.code(404).send({ error: "Job not found" });
    }

    const job = jobRow.rows[0]!;

    const issueCount = await query<{ severity: string; count: string }>(
      `SELECT severity, COUNT(*) as count FROM audit_issues WHERE job_id = $1 GROUP BY severity`,
      [jobId]
    );

    const issues: Record<string, number> = {};
    for (const row of issueCount.rows) {
      issues[row.severity] = parseInt(row.count, 10);
    }

    return reply.send({ ...job, issue_summary: issues });
  });
};
