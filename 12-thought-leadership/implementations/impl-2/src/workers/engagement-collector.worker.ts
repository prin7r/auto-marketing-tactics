import { Worker, Job, Queue } from "bullmq";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";
import { getDb } from "../lib/db.js";
import { getPostEngagement } from "../clients/linkedin.js";
import TelegramBot from "node-telegram-bot-api";

export interface EngagementCollectorJob {
  date?: string; // ISO date, defaults to today
}

/**
 * Engagement collector worker — runs daily, pulls stats from all platforms
 * and writes to engagement_daily table for the v_thought_lead_score view.
 */
export function startEngagementCollectorWorker(): Worker {
  const worker = new Worker<EngagementCollectorJob>(
    "engagement-collect",
    async (job: Job<EngagementCollectorJob>) => {
      const date = job.data.date ?? new Date().toISOString().slice(0, 10);
      const db = await getDb();
      logger.info({ date }, "[ENGAGEMENT] Starting daily collection");

      // Get published posts from the last 30 days with external IDs
      const { rows: posts } = await db.query<{
        post_id: string;
        platform: string;
        external_id: string;
        published_url: string;
      }>(
        `SELECT post_id, platform, external_id, published_url
         FROM scheduled_posts
         WHERE status = 'published'
           AND platform IS NOT NULL
           AND external_id IS NOT NULL
           AND published_at >= NOW() - INTERVAL '30 days'`
      );

      for (const post of posts) {
        try {
          let likes = 0;
          let comments = 0;
          let shares = 0;
          let impressions = 0;
          let clicks = 0;

          if (post.platform === "linkedin") {
            const eng = await getPostEngagement(post.external_id);
            likes = eng.likes;
            comments = eng.comments;
            shares = eng.shares;
            impressions = eng.impressions;
            clicks = eng.clicks;
          } else if (post.platform === "telegram") {
            // Telegram channel stats require getChatMembersCount + individual message views
            // via getForwardCount — approximate here with 0 (no bot stat API for channels)
            logger.debug({ platform: "telegram" }, "[ENGAGEMENT] Telegram stats not available via Bot API");
          }
          // Twitter/Reddit stats require additional API calls — extend as needed

          await db.query(
            `INSERT INTO engagement_daily (post_id, platform, date, impressions, clicks, likes, comments, shares)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (post_id, platform, date)
               DO UPDATE SET impressions = EXCLUDED.impressions,
                             clicks = EXCLUDED.clicks,
                             likes = EXCLUDED.likes,
                             comments = EXCLUDED.comments,
                             shares = EXCLUDED.shares`,
            [post.post_id, post.platform, date, impressions, clicks, likes, comments, shares]
          );
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          logger.warn({ post_id: post.post_id, platform: post.platform, err: msg }, "[ENGAGEMENT] Failed to collect");
        }
      }

      logger.info({ date, count: posts.length }, "[ENGAGEMENT] Daily collection complete");
    },
    {
      connection: { url: env.REDIS_URL },
      concurrency: 1,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "[ENGAGEMENT] Job failed");
  });

  return worker;
}

/**
 * Schedule daily engagement collection at 02:00 UTC.
 */
export async function scheduleEngagementCollection(): Promise<void> {
  const queue = new Queue("engagement-collect", { connection: { url: env.REDIS_URL } });

  // Remove existing repeat jobs
  const repeatJobs = await queue.getRepeatableJobs();
  for (const job of repeatJobs) {
    await queue.removeRepeatableByKey(job.key);
  }

  await queue.add(
    "daily",
    {},
    { repeat: { pattern: "0 2 * * *" }, removeOnComplete: 100 }
  );
  logger.info("[ENGAGEMENT] Daily collection scheduled at 02:00 UTC");
}
