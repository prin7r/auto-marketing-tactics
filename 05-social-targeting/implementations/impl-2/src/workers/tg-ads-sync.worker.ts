/**
 * Telegram Ads Statistics Sync Worker
 * - Polls Telegram Ads stats daily at 08:00 UTC
 * - Also checks account balance and alerts if low (< €50)
 * - Stores in insights_daily table (platform = 'telegram')
 */

import { Queue, Worker, type Job } from "bullmq";
import { getRedis } from "../redis.js";
import { getPool } from "../db.js";
import { TelegramAdsClient } from "../clients/telegram-ads.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const QUEUE_NAME = "tg-ads-sync";
const LOW_BALANCE_THRESHOLD_EUR = 50;

interface TgSyncJobData {
  date: string;
}

const tgAdsSyncQueue = new Queue<TgSyncJobData>(QUEUE_NAME, {
  connection: getRedis(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 50,
    removeOnFail: 25,
  },
});

export function startTgAdsSyncWorker(): Worker {
  void tgAdsSyncQueue.add(
    "daily-sync",
    { date: new Date().toISOString().slice(0, 10) },
    {
      repeat: { pattern: "0 8 * * *" },
      jobId: "tg-daily-sync",
    }
  );

  const worker = new Worker<TgSyncJobData>(
    QUEUE_NAME,
    async (job: Job<TgSyncJobData>) => {
      const { date } = job.data;
      logger.info({ date }, "[TG_ADS_SYNC] Starting Telegram Ads daily sync");

      const tg = new TelegramAdsClient();
      const pool = getPool();

      // Balance check
      try {
        const balance = await tg.getBalance();
        if (balance.balance_eur < LOW_BALANCE_THRESHOLD_EUR) {
          logger.warn(
            { balance_eur: balance.balance_eur },
            "[TG_ADS_SYNC] LOW BALANCE ALERT: Telegram Ads balance below threshold"
          );
          // In production: integrate with notification system (email, Telegram bot, Slack)
        }
      } catch (err) {
        logger.warn({ err }, "[TG_ADS_SYNC] Balance check failed");
      }

      const yesterday = new Date(date);
      yesterday.setDate(yesterday.getDate() - 1);
      const dateStr = yesterday.toISOString().slice(0, 10);

      // Get all active TG campaigns from DB
      const refs = await pool.query<{ external_id: string }>(
        `SELECT cpr.external_id
         FROM campaign_platform_refs cpr
         JOIN campaigns c ON c.id = cpr.campaign_id
         WHERE cpr.platform = 'telegram' AND c.status = 'active'`
      );

      if (!refs.rows.length) {
        logger.info("[TG_ADS_SYNC] No active Telegram campaigns");
        return;
      }

      let inserted = 0;
      for (const ref of refs.rows) {
        try {
          const stats = await tg.getStats({
            campaign_id: ref.external_id,
            date_from: dateStr,
            date_to: dateStr,
          });

          for (const stat of stats) {
            await pool.query(
              `INSERT INTO insights_daily
                 (date, platform, external_campaign_id, impressions, clicks, spend_usd)
               VALUES ($1, 'telegram', $2, $3, $4, $5)
               ON CONFLICT (date, platform, external_campaign_id)
               DO UPDATE SET
                 impressions = EXCLUDED.impressions,
                 clicks = EXCLUDED.clicks,
                 spend_usd = EXCLUDED.spend_usd,
                 updated_at = NOW()`,
              [
                stat.date,
                ref.external_id,
                stat.impressions,
                stat.clicks,
                stat.spend_eur * 1.08, // EUR to USD approx
              ]
            );
            inserted++;
          }
        } catch (err) {
          logger.warn({ err, campaignId: ref.external_id }, "[TG_ADS_SYNC] Campaign stats failed");
        }
      }

      logger.info({ date: dateStr, inserted }, "[TG_ADS_SYNC] Daily sync complete");
    },
    {
      connection: getRedis(),
      concurrency: config.WORKER_CONCURRENCY,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[TG_ADS_SYNC] Job failed");
  });

  return worker;
}

export { tgAdsSyncQueue };
