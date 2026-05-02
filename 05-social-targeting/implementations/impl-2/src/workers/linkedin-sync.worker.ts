/**
 * LinkedIn Ad Analytics Sync Worker
 * - Runs daily at 09:00 UTC
 * - Uses Ad Analytics API pivot queries for campaign-level data
 * - Stores in insights_daily table (platform = 'linkedin')
 */

import { Queue, Worker, type Job } from "bullmq";
import { getRedis } from "../redis.js";
import { getPool } from "../db.js";
import { LinkedInClient } from "../clients/linkedin.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const QUEUE_NAME = "linkedin-sync";

interface LinkedInSyncJobData {
  date: string;
}

const linkedInSyncQueue = new Queue<LinkedInSyncJobData>(QUEUE_NAME, {
  connection: getRedis(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 50,
    removeOnFail: 25,
  },
});

export function startLinkedInSyncWorker(): Worker {
  void linkedInSyncQueue.add(
    "daily-sync",
    { date: new Date().toISOString().slice(0, 10) },
    {
      repeat: { pattern: "0 9 * * *" },
      jobId: "linkedin-daily-sync",
    }
  );

  const worker = new Worker<LinkedInSyncJobData>(
    QUEUE_NAME,
    async (job: Job<LinkedInSyncJobData>) => {
      const { date } = job.data;
      logger.info({ date }, "[LINKEDIN_SYNC] Starting LinkedIn Ad Analytics sync");

      const li = new LinkedInClient();
      const pool = getPool();

      const yesterday = new Date(date);
      yesterday.setDate(yesterday.getDate() - 1);

      const dateRange = {
        start: {
          year: yesterday.getFullYear(),
          month: yesterday.getMonth() + 1,
          day: yesterday.getDate(),
        },
        end: {
          year: yesterday.getFullYear(),
          month: yesterday.getMonth() + 1,
          day: yesterday.getDate(),
        },
      };

      const dateStr = yesterday.toISOString().slice(0, 10);

      try {
        // Pivot by campaign to get per-campaign metrics
        const analytics = await li.getAnalytics({
          dateRange,
          pivots: ["CAMPAIGN"],
          fields: [
            "impressions",
            "clicks",
            "costInLocalCurrency",
            "costInUsd",
            "externalWebsiteConversions",
            "pivot",
            "pivotValue",
          ],
        });

        let inserted = 0;
        for (const el of analytics.elements as Array<Record<string, unknown>>) {
          const campaignUrn = el.pivotValue as string;
          const campaignId = campaignUrn?.split(":").pop() ?? campaignUrn;

          try {
            await pool.query(
              `INSERT INTO insights_daily
                 (date, platform, external_campaign_id, impressions, clicks, spend_usd, conversions)
               VALUES ($1, 'linkedin', $2, $3, $4, $5, $6)
               ON CONFLICT (date, platform, external_campaign_id)
               DO UPDATE SET
                 impressions = EXCLUDED.impressions,
                 clicks = EXCLUDED.clicks,
                 spend_usd = EXCLUDED.spend_usd,
                 conversions = EXCLUDED.conversions,
                 updated_at = NOW()`,
              [
                dateStr,
                campaignId,
                Number(el.impressions ?? 0),
                Number(el.clicks ?? 0),
                parseFloat(String(el.costInUsd ?? el.costInLocalCurrency ?? 0)),
                Number(el.externalWebsiteConversions ?? 0),
              ]
            );
            inserted++;
          } catch (err) {
            logger.warn({ err, campaignId }, "[LINKEDIN_SYNC] Failed to upsert row");
          }
        }

        logger.info({ date: dateStr, inserted }, "[LINKEDIN_SYNC] Daily sync complete");
      } catch (err) {
        // Attempt token refresh on 401
        if (axios401(err)) {
          logger.info("[LINKEDIN_SYNC] Access token expired, refreshing");
          await li.refreshAccessToken();
          // Re-throw to trigger BullMQ retry
          throw err;
        }
        throw err;
      }
    },
    {
      connection: getRedis(),
      concurrency: config.WORKER_CONCURRENCY,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[LINKEDIN_SYNC] Job failed");
  });

  return worker;
}

function axios401(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "response" in err &&
    (err as { response?: { status?: number } }).response?.status === 401
  );
}

export { linkedInSyncQueue };
