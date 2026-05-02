/**
 * VK Ads Statistics Sync Worker
 * - Pulls daily stats via ads.getStatistics
 * - Stores in insights_daily table (platform = 'vk')
 * - Runs daily at 07:00 UTC
 */

import { Queue, Worker, type Job } from "bullmq";
import { getRedis } from "../redis.js";
import { getPool } from "../db.js";
import { VkAdsClient } from "../clients/vk-ads.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const QUEUE_NAME = "vk-sync";

interface VkSyncJobData {
  date: string;
}

const vkSyncQueue = new Queue<VkSyncJobData>(QUEUE_NAME, {
  connection: getRedis(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 50,
    removeOnFail: 25,
  },
});

export function startVkSyncWorker(): Worker {
  void vkSyncQueue.add(
    "daily-sync",
    { date: new Date().toISOString().slice(0, 10) },
    {
      repeat: { pattern: "0 7 * * *" },
      jobId: "vk-daily-sync",
    }
  );

  const worker = new Worker<VkSyncJobData>(
    QUEUE_NAME,
    async (job: Job<VkSyncJobData>) => {
      const { date } = job.data;
      logger.info({ date }, "[VK_SYNC] Starting VK Ads daily sync");

      const vk = new VkAdsClient();
      const pool = getPool();

      // Get active VK campaigns from our DB
      const refs = await pool.query<{ external_id: string; campaign_id: string }>(
        `SELECT cpr.external_id, cpr.campaign_id
         FROM campaign_platform_refs cpr
         JOIN campaigns c ON c.id = cpr.campaign_id
         WHERE cpr.platform = 'vk' AND c.status = 'active'`
      );

      if (!refs.rows.length) {
        logger.info("[VK_SYNC] No active VK campaigns");
        return;
      }

      const yesterday = new Date(date);
      yesterday.setDate(yesterday.getDate() - 1);
      const dateStr = yesterday.toISOString().slice(0, 10);

      const campaignIds = refs.rows.map((r) => parseInt(r.external_id, 10));

      const stats = await vk.getStatistics({
        ids_type: "campaign",
        ids: campaignIds,
        period: "day",
        date_from: dateStr,
        date_to: dateStr,
      });

      let inserted = 0;
      for (const stat of stats as Array<{
        id: number;
        stats: Array<{ day: string; impressions: number; clicks: number; spent: string; reach: number }>;
      }>) {
        const dayStats = stat.stats?.[0];
        if (!dayStats) continue;

        try {
          await pool.query(
            `INSERT INTO insights_daily
               (date, platform, external_campaign_id, impressions, clicks, spend_usd)
             VALUES ($1, 'vk', $2, $3, $4, $5)
             ON CONFLICT (date, platform, external_campaign_id)
             DO UPDATE SET
               impressions = EXCLUDED.impressions,
               clicks = EXCLUDED.clicks,
               spend_usd = EXCLUDED.spend_usd,
               updated_at = NOW()`,
            [
              dayStats.day,
              String(stat.id),
              dayStats.impressions,
              dayStats.clicks,
              // VK reports in rubles (kopeks). Convert to USD approximately.
              // Store raw spend in platform currency, convert at query time via view.
              parseFloat(dayStats.spent) / 100 / 90, // rough RUB→USD
            ]
          );
          inserted++;
        } catch (err) {
          logger.warn({ err, campaignId: stat.id }, "[VK_SYNC] Failed to upsert stat");
        }
      }

      logger.info({ date: dateStr, inserted }, "[VK_SYNC] Daily sync complete");
    },
    {
      connection: getRedis(),
      concurrency: config.WORKER_CONCURRENCY,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[VK_SYNC] Job failed");
  });

  return worker;
}

export { vkSyncQueue };
