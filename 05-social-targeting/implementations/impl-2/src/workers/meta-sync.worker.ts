/**
 * Meta Insights Sync Worker
 * - Runs daily via BullMQ repeatable job
 * - Pulls insights for all active campaigns using batched requests (50 per batch)
 * - Stores unified daily metrics in insights_daily table
 */

import { Queue, Worker, type Job } from "bullmq";
import { getRedis } from "../redis.js";
import { getPool } from "../db.js";
import { MetaClient } from "../clients/meta.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const QUEUE_NAME = "meta-sync";
const INSIGHTS_FIELDS = [
  "campaign_id",
  "campaign_name",
  "impressions",
  "clicks",
  "spend",
  "actions",
  "action_values",
  "reach",
  "frequency",
  "cpm",
  "cpc",
  "ctr",
];

interface MetaSyncJobData {
  date: string; // YYYY-MM-DD
}

const metaSyncQueue = new Queue<MetaSyncJobData>(QUEUE_NAME, {
  connection: getRedis(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

export function startMetaSyncWorker(): Worker {
  // Schedule daily sync at 06:00 UTC
  void metaSyncQueue.add(
    "daily-sync",
    { date: new Date().toISOString().slice(0, 10) },
    {
      repeat: { pattern: "0 6 * * *" },
      jobId: "meta-daily-sync",
    }
  );

  const worker = new Worker<MetaSyncJobData>(
    QUEUE_NAME,
    async (job: Job<MetaSyncJobData>) => {
      const { date } = job.data;
      logger.info({ date }, "[META_SYNC] Starting daily insights sync");

      const meta = new MetaClient();
      const pool = getPool();

      // Get all active campaign IDs from our DB
      const campaignRefs = await pool.query<{ external_id: string; campaign_id: string }>(
        `SELECT cpr.external_id, cpr.campaign_id
         FROM campaign_platform_refs cpr
         JOIN campaigns c ON c.id = cpr.campaign_id
         WHERE cpr.platform = 'meta' AND c.status = 'active'`
      );

      if (!campaignRefs.rows.length) {
        logger.info("[META_SYNC] No active Meta campaigns to sync");
        return;
      }

      const campaignIds = campaignRefs.rows.map((r) => r.external_id);
      const yesterday = new Date(date);
      yesterday.setDate(yesterday.getDate() - 1);
      const dateStr = yesterday.toISOString().slice(0, 10);

      // Batch insights — 50 per batch (Meta API limit)
      const insights = await meta.batchInsights(campaignIds, INSIGHTS_FIELDS, {
        since: dateStr,
        until: dateStr,
      });

      logger.info(
        { date: dateStr, count: insights.length },
        "[META_SYNC] Received insights from Meta batch API"
      );

      // Upsert into insights_daily
      let inserted = 0;
      for (const row of insights) {
        const r = row as Record<string, unknown>;
        const spend = parseFloat(String(r.spend ?? "0"));
        const conversions = extractConversions(r.actions as unknown[]);
        const revenue = extractRevenue(r.action_values as unknown[]);

        try {
          await pool.query(
            `INSERT INTO insights_daily
               (date, platform, external_campaign_id, campaign_name, impressions, clicks, spend_usd, conversions, revenue_usd)
             VALUES ($1, 'meta', $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (date, platform, external_campaign_id)
             DO UPDATE SET
               impressions = EXCLUDED.impressions,
               clicks = EXCLUDED.clicks,
               spend_usd = EXCLUDED.spend_usd,
               conversions = EXCLUDED.conversions,
               revenue_usd = EXCLUDED.revenue_usd,
               updated_at = NOW()`,
            [
              dateStr,
              r.campaign_id,
              r.campaign_name,
              Number(r.impressions ?? 0),
              Number(r.clicks ?? 0),
              spend,
              conversions,
              revenue,
            ]
          );
          inserted++;
        } catch (err) {
          logger.warn({ err, campaignId: r.campaign_id }, "[META_SYNC] Failed to upsert insight row");
        }
      }

      logger.info({ date: dateStr, inserted }, "[META_SYNC] Daily sync complete");
    },
    {
      connection: getRedis(),
      concurrency: config.WORKER_CONCURRENCY,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[META_SYNC] Job failed");
  });

  return worker;
}

function extractConversions(actions: unknown[]): number {
  if (!Array.isArray(actions)) return 0;
  const purchase = (actions as Array<{ action_type: string; value: string }>).find(
    (a) => a.action_type === "purchase"
  );
  return purchase ? parseInt(purchase.value, 10) : 0;
}

function extractRevenue(actionValues: unknown[]): number {
  if (!Array.isArray(actionValues)) return 0;
  const purchase = (actionValues as Array<{ action_type: string; value: string }>).find(
    (a) => a.action_type === "purchase"
  );
  return purchase ? parseFloat(purchase.value) : 0;
}

export { metaSyncQueue };
