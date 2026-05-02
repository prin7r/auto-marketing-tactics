/**
 * Caption Generator Worker
 * Consumes "caption-generate" queue jobs.
 * Claude Sonnet 4.6 generates platform-native captions.
 */
import { Worker, type Job } from "bullmq";
import { config } from "../config.js";
import { generateCaptionsForAll } from "../clients/anthropic.js";
import type { Platform } from "../lib/caption-optimizer.js";
import { logger } from "../lib/logger.js";
import { getPool } from "../lib/db.js";

export interface CaptionGenerateJob {
  postId: string;
  brief: string;
  platforms: Platform[];
  productContext?: string;
  tone?: string;
}

export function startCaptionGeneratorWorker() {
  const worker = new Worker<CaptionGenerateJob>(
    "caption-generate",
    async (job: Job<CaptionGenerateJob>) => {
      const { postId, brief, platforms, productContext, tone } = job.data;

      logger.info(
        { jobId: job.id, postId, platforms },
        "[CAPTION_WORKER] Generating captions"
      );

      const captions = await generateCaptionsForAll({
        brief,
        platforms,
        productContext,
        tone,
      });

      const pool = getPool();
      for (const [platform, caption] of Object.entries(captions)) {
        await pool.query(
          `UPDATE posts
           SET platform_captions = COALESCE(platform_captions, '{}'::jsonb) || jsonb_build_object($1::text, $2::text),
               updated_at = NOW()
           WHERE id = $3`,
          [platform, caption, postId]
        );
      }

      logger.info(
        { jobId: job.id, postId },
        "[CAPTION_WORKER] Captions saved to DB"
      );

      return captions;
    },
    {
      connection: { host: new URL(config.REDIS_URL).hostname, port: Number(new URL(config.REDIS_URL).port) || 6379 },
      concurrency: 3,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, err: err.message },
      "[CAPTION_WORKER] Job failed"
    );
  });

  return worker;
}
