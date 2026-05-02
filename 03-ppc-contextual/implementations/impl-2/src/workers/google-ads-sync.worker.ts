/**
 * Google Ads Sync Worker
 *
 * BullMQ worker — daily pull of campaigns, ad_groups, keyword_view via GAQL.
 * Upserts into local PostgreSQL tables for fast reporting and bid optimization.
 *
 * Queue: google-ads-sync
 * Job types:
 *   - sync:campaigns
 *   - sync:keywords
 *   - sync:performance
 */
import { Worker, Queue, type Job } from "bullmq";
import { config } from "../config.js";
import { pool } from "../db.js";
import {
  gaqlQuery,
  buildCampaignQuery,
  buildKeywordViewQuery,
} from "../clients/google-ads.js";
import { logger } from "../lib/logger.js";
import { DateTime } from "luxon";

export const QUEUE_NAME = "google-ads-sync";

// ─── Queue (for scheduling jobs) ─────────────────────────────────────────────

export const googleAdsSyncQueue = new Queue(QUEUE_NAME, {
  connection: { url: config.REDIS_URL },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 10_000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export async function scheduleGoogleAdsSync(): Promise<void> {
  // Daily at 03:00 UTC — before bid optimization runs
  await googleAdsSyncQueue.add(
    "sync:campaigns",
    {},
    {
      repeat: { cron: "0 3 * * *" },
      jobId: "daily-campaigns",
    }
  );

  await googleAdsSyncQueue.add(
    "sync:keywords",
    {},
    {
      repeat: { cron: "0 3 * * *" },
      jobId: "daily-keywords",
    }
  );

  await googleAdsSyncQueue.add(
    "sync:performance",
    {},
    {
      repeat: { cron: "0 4 * * *" },
      jobId: "daily-performance",
    }
  );

  logger.info("[GOOGLE_ADS_SYNC] Scheduled recurring sync jobs");
}

// ─── Worker ───────────────────────────────────────────────────────────────────

export function startGoogleAdsSyncWorker(): Worker {
  const worker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
      logger.info({ jobName: job.name, jobId: job.id }, "[GOOGLE_ADS_SYNC] processing job");

      switch (job.name) {
        case "sync:campaigns":
          await syncCampaigns();
          break;
        case "sync:keywords":
          await syncKeywords();
          break;
        case "sync:performance":
          await syncPerformance();
          break;
        default:
          logger.warn({ jobName: job.name }, "[GOOGLE_ADS_SYNC] unknown job type");
      }
    },
    {
      connection: { url: config.REDIS_URL },
      concurrency: 1, // Sequential to stay within rate limits
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id, jobName: job.name }, "[GOOGLE_ADS_SYNC] job completed");
  });

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, jobName: job?.name, err },
      "[GOOGLE_ADS_SYNC] job failed"
    );
  });

  return worker;
}

// ─── Sync implementations ────────────────────────────────────────────────────

async function syncCampaigns(): Promise<void> {
  logger.info("[GOOGLE_ADS_SYNC] syncing campaigns");

  const query = buildCampaignQuery(config.GOOGLE_ADS_CUSTOMER_ID);
  const rows = await gaqlQuery(query);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const row of rows) {
      const campaign = row["campaign"] as Record<string, unknown> | undefined;
      const metrics = row["metrics"] as Record<string, unknown> | undefined;
      const budget = row["campaign_budget"] as Record<string, unknown> | undefined;

      if (!campaign?.["id"]) continue;

      await client.query(
        `INSERT INTO campaigns
           (external_id, platform, name, status, channel_type,
            bidding_strategy, budget_micros, google_campaign_id, updated_at)
         VALUES ($1, 'google', $2, $3, $4, $5, $6, $1, NOW())
         ON CONFLICT (platform, external_id) DO UPDATE SET
           name = EXCLUDED.name,
           status = EXCLUDED.status,
           channel_type = EXCLUDED.channel_type,
           bidding_strategy = EXCLUDED.bidding_strategy,
           budget_micros = EXCLUDED.budget_micros,
           updated_at = NOW()`,
        [
          String(campaign["id"]),
          String(campaign["name"] ?? ""),
          String(campaign["status"] ?? "UNKNOWN").toLowerCase(),
          String(campaign["advertising_channel_type"] ?? ""),
          String(campaign["bidding_strategy_type"] ?? ""),
          budget?.["amount_micros"] ?? null,
        ]
      );

      // Upsert today's performance snapshot
      if (metrics) {
        const today = DateTime.now().toISODate();
        await client.query(
          `INSERT INTO performance_daily
             (campaign_id, platform, date, impressions, clicks, cost_micros, conversions, conversion_value_micros)
           SELECT id, 'google', $2, $3, $4, $5, $6, $7
           FROM campaigns WHERE platform = 'google' AND external_id = $1
           ON CONFLICT (campaign_id, date, platform) DO UPDATE SET
             impressions = EXCLUDED.impressions,
             clicks = EXCLUDED.clicks,
             cost_micros = EXCLUDED.cost_micros,
             conversions = EXCLUDED.conversions,
             conversion_value_micros = EXCLUDED.conversion_value_micros,
             updated_at = NOW()`,
          [
            String(campaign["id"]),
            today,
            Number(metrics["impressions"] ?? 0),
            Number(metrics["clicks"] ?? 0),
            Number(metrics["cost_micros"] ?? 0),
            Number(metrics["conversions"] ?? 0),
            Number(metrics["conversions_value"] ?? 0) * 1_000_000,
          ]
        );
      }
    }

    await client.query("COMMIT");
    logger.info(
      { count: rows.length },
      "[GOOGLE_ADS_SYNC] campaigns synced"
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function syncKeywords(): Promise<void> {
  logger.info("[GOOGLE_ADS_SYNC] syncing keywords");

  const query = buildKeywordViewQuery();
  const rows = await gaqlQuery(query);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const row of rows) {
      const criterion = row["ad_group_criterion"] as Record<string, unknown> | undefined;
      const adGroup = row["ad_group"] as Record<string, unknown> | undefined;
      const campaign = row["campaign"] as Record<string, unknown> | undefined;
      const metrics = row["metrics"] as Record<string, unknown> | undefined;

      const keyword = criterion?.["keyword"] as Record<string, unknown> | undefined;
      if (!keyword?.["text"] || !criterion?.["criterion_id"]) continue;

      await client.query(
        `INSERT INTO keywords
           (platform, external_keyword_id, text, match_type, ad_group_id,
            campaign_external_id, status, current_bid_micros, updated_at)
         VALUES ('google', $1, $2, $3, $4, $5, $6, $7, NOW())
         ON CONFLICT (platform, external_keyword_id) DO UPDATE SET
           text = EXCLUDED.text,
           match_type = EXCLUDED.match_type,
           status = EXCLUDED.status,
           current_bid_micros = EXCLUDED.current_bid_micros,
           updated_at = NOW()`,
        [
          `${String(adGroup?.["id"] ?? "0")}~${String(criterion["criterion_id"])}`,
          String(keyword["text"]),
          String(keyword["match_type"] ?? "BROAD").toLowerCase(),
          String(adGroup?.["id"] ?? ""),
          String(campaign?.["id"] ?? ""),
          String(criterion["status"] ?? "ENABLED").toLowerCase(),
          Number(metrics?.["average_cpc"] ?? 0),
        ]
      );
    }

    await client.query("COMMIT");
    logger.info(
      { count: rows.length },
      "[GOOGLE_ADS_SYNC] keywords synced"
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function syncPerformance(): Promise<void> {
  // Performance is synced as part of syncCampaigns; this job handles
  // keyword-level performance for bid optimizer input
  logger.info("[GOOGLE_ADS_SYNC] syncing keyword performance");

  const query = `
    SELECT
      ad_group_criterion.criterion_id,
      ad_group.id AS ad_group_id,
      campaign.id AS campaign_id,
      metrics.impressions,
      metrics.clicks,
      metrics.cost_micros,
      metrics.conversions,
      metrics.conversions_value,
      metrics.average_cpc
    FROM keyword_view
    WHERE ad_group_criterion.status != 'REMOVED'
    AND segments.date DURING LAST_7_DAYS
  `;

  const rows = await gaqlQuery(query);
  const today = DateTime.now().toISODate();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const row of rows) {
      const criterionId = (row["ad_group_criterion"] as Record<string, unknown>)?.["criterion_id"];
      const adGroupId = (row["ad_group"] as Record<string, unknown>)?.["id"];
      const metrics = row["metrics"] as Record<string, unknown> | undefined;

      if (!criterionId || !adGroupId) continue;

      const externalId = `${String(adGroupId)}~${String(criterionId)}`;

      await client.query(
        `INSERT INTO performance_daily
           (keyword_id, platform, date, impressions, clicks, cost_micros, conversions, conversion_value_micros, cpa, roas)
         SELECT id, 'google', $2, $3, $4, $5, $6, $7,
           CASE WHEN $6 > 0 THEN $5::float / $6 ELSE NULL END,
           CASE WHEN $5 > 0 THEN $7::float / $5 ELSE NULL END
         FROM keywords WHERE platform = 'google' AND external_keyword_id = $1
         ON CONFLICT (keyword_id, date, platform) DO UPDATE SET
           impressions = EXCLUDED.impressions,
           clicks = EXCLUDED.clicks,
           cost_micros = EXCLUDED.cost_micros,
           conversions = EXCLUDED.conversions,
           cpa = EXCLUDED.cpa,
           roas = EXCLUDED.roas,
           updated_at = NOW()`,
        [
          externalId,
          today,
          Number(metrics?.["impressions"] ?? 0),
          Number(metrics?.["clicks"] ?? 0),
          Number(metrics?.["cost_micros"] ?? 0),
          Number(metrics?.["conversions"] ?? 0),
          Number(metrics?.["conversions_value"] ?? 0) * 1_000_000,
        ]
      );
    }

    await client.query("COMMIT");
    logger.info(
      { count: rows.length },
      "[GOOGLE_ADS_SYNC] keyword performance synced"
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
