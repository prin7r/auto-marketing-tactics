/**
 * Listening Ingest Worker
 * Polls Brand24 every 5 minutes, tags sentiment, stores in mentions table.
 */
import { Worker, type Job } from "bullmq";
import { config } from "../config.js";
import { getAllProjectMentions } from "../clients/brand24.js";
import { getPool } from "../lib/db.js";
import { logger } from "../lib/logger.js";

export interface ListeningIngestJob {
  since?: string; // ISO date string
}

export function startListeningIngestWorker() {
  const worker = new Worker<ListeningIngestJob>(
    "listening-ingest",
    async (job: Job<ListeningIngestJob>) => {
      const since = job.data.since ? new Date(job.data.since) : undefined;

      logger.info(
        { jobId: job.id, since },
        "[LISTENING_WORKER] Polling Brand24 mentions"
      );

      const mentions = await getAllProjectMentions(since, 200);

      if (mentions.length === 0) {
        logger.debug({}, "[LISTENING_WORKER] No new mentions");
        return { count: 0 };
      }

      const pool = getPool();

      let inserted = 0;
      for (const m of mentions) {
        const result = await pool.query(
          `INSERT INTO mentions
             (external_id, text, url, author, published_at, sentiment, platform, reach, interactions, project_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (external_id) DO NOTHING`,
          [
            m.id,
            m.text,
            m.url,
            m.author,
            m.publishedAt,
            m.sentiment,
            m.platform,
            m.reach ?? null,
            m.interactions ?? null,
            m.projectId,
          ]
        );
        if ((result.rowCount ?? 0) > 0) inserted++;
      }

      logger.info(
        { total: mentions.length, inserted },
        "[LISTENING_WORKER] Mentions ingested"
      );

      return { total: mentions.length, inserted };
    },
    {
      connection: {
        host: new URL(config.REDIS_URL).hostname,
        port: Number(new URL(config.REDIS_URL).port) || 6379,
      },
      concurrency: 1,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, err: err.message },
      "[LISTENING_WORKER] Job failed"
    );
  });

  return worker;
}
