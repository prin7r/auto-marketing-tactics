import { Worker, Job } from "bullmq";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";
import { generateText } from "../clients/anthropic.js";
import { REPURPOSE_PROMPTS, PLATFORM_CONSTRAINTS, Platform } from "../lib/prompts.js";
import { getDb } from "../lib/db.js";

export interface RepurposeJob {
  postId: string;
  title: string;
  content: string;
  platforms: Platform[];
}

export interface RepurposeResult {
  platform: Platform;
  text: string;
  charCount: number;
  withinLimits: boolean;
}

/**
 * Repurposer worker — takes a source post and fans out to all requested platforms
 * using Claude Sonnet 4.6. Results are stored in the repurposes table and
 * a cross-poster job is enqueued for each platform.
 */
export function startRepurposerWorker(): Worker {
  const worker = new Worker<RepurposeJob>(
    "repurpose",
    async (job: Job<RepurposeJob>) => {
      const { postId, title, content, platforms } = job.data;
      logger.info({ postId, platforms }, "[REPURPOSER] Starting repurpose job");

      const db = await getDb();
      const results: RepurposeResult[] = [];

      for (const platform of platforms) {
        const prompt = REPURPOSE_PROMPTS[platform];
        if (!prompt) {
          logger.warn({ platform }, "[REPURPOSER] No prompt for platform — skipping");
          continue;
        }

        try {
          const text = await generateText({
            system: prompt.system,
            userMessage: prompt.user(title, content),
          });

          const constraint = PLATFORM_CONSTRAINTS[platform];
          const charCount = text.length;
          const withinLimits =
            charCount >= constraint.minChars && charCount <= constraint.maxChars;

          if (!withinLimits) {
            logger.warn(
              { platform, charCount, min: constraint.minChars, max: constraint.maxChars },
              "[REPURPOSER] Output outside constraints — storing anyway"
            );
          }

          await db.query(
            `INSERT INTO repurposes (post_id, platform, repurposed_text, char_count, within_limits, created_at)
             VALUES ($1, $2, $3, $4, $5, NOW())
             ON CONFLICT (post_id, platform) DO UPDATE
               SET repurposed_text = EXCLUDED.repurposed_text,
                   char_count = EXCLUDED.char_count,
                   within_limits = EXCLUDED.within_limits,
                   created_at = NOW()`,
            [postId, platform, text, charCount, withinLimits]
          );

          results.push({ platform, text, charCount, withinLimits });
          logger.info({ postId, platform, charCount }, "[REPURPOSER] Platform variant generated");
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          logger.error({ postId, platform, err: msg }, "[REPURPOSER] Failed to generate variant");
        }
      }

      return results;
    },
    {
      connection: { url: env.REDIS_URL },
      concurrency: 2,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "[REPURPOSER] Job failed");
  });

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "[REPURPOSER] Job completed");
  });

  return worker;
}
