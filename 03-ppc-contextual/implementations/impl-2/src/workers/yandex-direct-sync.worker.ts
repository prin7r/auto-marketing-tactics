/**
 * Yandex.Direct Sync Worker
 *
 * BullMQ worker — async report creation + polling via reports.json v5 endpoint.
 * Pulls campaign/ad_group/keyword/performance data into PostgreSQL.
 *
 * Queue: yandex-direct-sync
 * Job types:
 *   - sync:campaigns
 *   - sync:keywords
 *   - sync:performance
 */
import { Worker, Queue, type Job } from "bullmq";
import { DateTime } from "luxon";
import { config } from "../config.js";
import { pool } from "../db.js";
import {
  getCampaigns,
  getKeywords,
  createAndDownloadReport,
} from "../clients/yandex-direct.js";
import { logger } from "../lib/logger.js";

export const QUEUE_NAME = "yandex-direct-sync";

// ─── Queue ────────────────────────────────────────────────────────────────────

export const yandexDirectSyncQueue = new Queue(QUEUE_NAME, {
  connection: { url: config.REDIS_URL },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 15_000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export async function scheduleYandexDirectSync(): Promise<void> {
  // Daily at 04:30 UTC (07:30 Moscow time — after day's data is finalized)
  await yandexDirectSyncQueue.add(
    "sync:campaigns",
    {},
    {
      repeat: { cron: "30 4 * * *" },
      jobId: "yd-daily-campaigns",
    }
  );

  await yandexDirectSyncQueue.add(
    "sync:performance",
    {},
    {
      repeat: { cron: "0 5 * * *" },
      jobId: "yd-daily-performance",
    }
  );

  logger.info("[YANDEX_DIRECT_SYNC] Scheduled recurring sync jobs");
}

// ─── Worker ───────────────────────────────────────────────────────────────────

export function startYandexDirectSyncWorker(): Worker {
  const worker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
      logger.info(
        { jobName: job.name, jobId: job.id },
        "[YANDEX_DIRECT_SYNC] processing job"
      );

      switch (job.name) {
        case "sync:campaigns":
          await syncYdCampaigns();
          break;
        case "sync:keywords":
          await syncYdKeywords();
          break;
        case "sync:performance":
          await syncYdPerformance();
          break;
        default:
          logger.warn(
            { jobName: job.name },
            "[YANDEX_DIRECT_SYNC] unknown job type"
          );
      }
    },
    {
      connection: { url: config.REDIS_URL },
      concurrency: 1,
    }
  );

  worker.on("completed", (job) => {
    logger.info(
      { jobId: job.id, jobName: job.name },
      "[YANDEX_DIRECT_SYNC] job completed"
    );
  });

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, jobName: job?.name, err },
      "[YANDEX_DIRECT_SYNC] job failed"
    );
  });

  return worker;
}

// ─── Sync implementations ────────────────────────────────────────────────────

async function syncYdCampaigns(): Promise<void> {
  logger.info("[YANDEX_DIRECT_SYNC] syncing campaigns");

  const campaigns = await getCampaigns();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const c of campaigns) {
      await client.query(
        `INSERT INTO campaigns
           (platform, external_id, name, status, yandex_campaign_id, updated_at)
         VALUES ('yandex', $1, $2, $3, $1, NOW())
         ON CONFLICT (platform, external_id) DO UPDATE SET
           name = EXCLUDED.name,
           status = EXCLUDED.status,
           updated_at = NOW()`,
        [
          String(c.Id),
          c.Name,
          c.Status.toLowerCase(),
        ]
      );
    }

    await client.query("COMMIT");
    logger.info(
      { count: campaigns.length },
      "[YANDEX_DIRECT_SYNC] campaigns synced"
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function syncYdKeywords(): Promise<void> {
  logger.info("[YANDEX_DIRECT_SYNC] syncing keywords");

  // Get all active campaign IDs
  const campaignResult = await pool.query<{ external_id: string }>(
    "SELECT external_id FROM campaigns WHERE platform = 'yandex' AND status != 'archived'"
  );

  const campaignIds = campaignResult.rows.map((r) => parseInt(r.external_id, 10));
  if (campaignIds.length === 0) {
    logger.info("[YANDEX_DIRECT_SYNC] no active YD campaigns to sync keywords for");
    return;
  }

  const keywords = await getKeywords(campaignIds);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const kw of keywords) {
      await client.query(
        `INSERT INTO keywords
           (platform, external_keyword_id, text, status, current_bid_micros,
            campaign_external_id, ad_group_id, updated_at)
         VALUES ('yandex', $1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (platform, external_keyword_id) DO UPDATE SET
           text = EXCLUDED.text,
           status = EXCLUDED.status,
           current_bid_micros = EXCLUDED.current_bid_micros,
           updated_at = NOW()`,
        [
          String(kw.Id),
          kw.Keyword,
          kw.Status.toLowerCase(),
          kw.Bid ?? 0,
          String(kw.CampaignId),
          String(kw.AdGroupId),
        ]
      );
    }

    await client.query("COMMIT");
    logger.info(
      { count: keywords.length },
      "[YANDEX_DIRECT_SYNC] keywords synced"
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function syncYdPerformance(): Promise<void> {
  logger.info("[YANDEX_DIRECT_SYNC] syncing performance via async report");

  const dateFrom = DateTime.now().minus({ days: 7 }).toISODate() ?? "";
  const dateTo = DateTime.now().minus({ days: 1 }).toISODate() ?? "";

  // YD async report: campaign-level performance
  const rows = await createAndDownloadReport({
    ReportName: `Perf_${dateFrom}_${dateTo}`,
    ReportType: "CAMPAIGN_PERFORMANCE_REPORT",
    DateRangeType: "CUSTOM_DATE",
    DateFrom: dateFrom,
    DateTo: dateTo,
    FieldNames: [
      "Date",
      "CampaignId",
      "CampaignName",
      "Impressions",
      "Clicks",
      "Cost",
      "Conversions",
      "Revenue",
    ],
    IncludeVAT: "NO",
    IncludeDiscount: "NO",
  });

  if (rows.length < 2) {
    logger.info("[YANDEX_DIRECT_SYNC] no performance data returned");
    return;
  }

  // First row is header
  const header = rows[0] ?? [];
  const colIdx = (name: string): number =>
    header.findIndex((h) => h.toLowerCase() === name.toLowerCase());

  const dateIdx = colIdx("Date");
  const campaignIdIdx = colIdx("CampaignId");
  const impressionsIdx = colIdx("Impressions");
  const clicksIdx = colIdx("Clicks");
  const costIdx = colIdx("Cost");
  const conversionsIdx = colIdx("Conversions");
  const revenueIdx = colIdx("Revenue");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length < 3) continue;

      const date = row[dateIdx] ?? "";
      const campaignId = row[campaignIdIdx] ?? "";
      const impressions = parseInt(row[impressionsIdx] ?? "0", 10) || 0;
      const clicks = parseInt(row[clicksIdx] ?? "0", 10) || 0;
      // YD cost is in RUB (with decimals when returnMoneyInMicros=true, in micros)
      const costMicros = Math.round(parseFloat(row[costIdx] ?? "0") || 0);
      const conversions = parseFloat(row[conversionsIdx] ?? "0") || 0;
      const revenueMicros = Math.round(parseFloat(row[revenueIdx] ?? "0") || 0);

      if (!date || !campaignId) continue;

      await client.query(
        `INSERT INTO performance_daily
           (campaign_id, platform, date, impressions, clicks, cost_micros, conversions, conversion_value_micros,
            cpa, roas)
         SELECT id, 'yandex', $2, $3, $4, $5, $6, $7,
           CASE WHEN $6 > 0 THEN $5::float / $6 ELSE NULL END,
           CASE WHEN $5 > 0 THEN $7::float / $5 ELSE NULL END
         FROM campaigns WHERE platform = 'yandex' AND external_id = $1
         ON CONFLICT (campaign_id, date, platform) DO UPDATE SET
           impressions = EXCLUDED.impressions,
           clicks = EXCLUDED.clicks,
           cost_micros = EXCLUDED.cost_micros,
           conversions = EXCLUDED.conversions,
           conversion_value_micros = EXCLUDED.conversion_value_micros,
           cpa = EXCLUDED.cpa,
           roas = EXCLUDED.roas,
           updated_at = NOW()`,
        [
          campaignId,
          date,
          impressions,
          clicks,
          costMicros,
          conversions,
          revenueMicros,
        ]
      );
    }

    await client.query("COMMIT");
    logger.info(
      { rows: rows.length - 1 },
      "[YANDEX_DIRECT_SYNC] performance synced"
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
