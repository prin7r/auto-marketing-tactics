/**
 * Performance Max Asset Rotator Worker
 *
 * BullMQ worker — rotates PMax asset groups to prevent creative fatigue.
 * Checks asset group performance and replaces underperforming text assets.
 *
 * Queue: pmax-asset-rotator
 * Rotation strategy: replace headlines/descriptions where CTR < threshold
 * compared to the account average over the last 14 days.
 */
import { Worker, Queue, type Job } from "bullmq";
import { config } from "../config.js";
import { pool } from "../db.js";
import { gaqlQuery, mutateAssetGroup } from "../clients/google-ads.js";
import { logger } from "../lib/logger.js";

export const QUEUE_NAME = "pmax-asset-rotator";

const CTR_UNDERPERFORM_THRESHOLD = 0.5; // asset CTR < 50% of account avg → rotate

// ─── Queue ────────────────────────────────────────────────────────────────────

export const pmaxAssetRotatorQueue = new Queue(QUEUE_NAME, {
  connection: { url: config.REDIS_URL },
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "exponential", delay: 30_000 },
    removeOnComplete: 50,
    removeOnFail: 200,
  },
});

export async function schedulePmaxAssetRotation(): Promise<void> {
  // Weekly on Sunday at 06:00 UTC
  await pmaxAssetRotatorQueue.add(
    "rotate:pmax-assets",
    {},
    {
      repeat: { cron: "0 6 * * 0" },
      jobId: "weekly-pmax-rotation",
    }
  );

  logger.info("[PMAX_ROTATOR] Scheduled weekly PMax asset rotation");
}

// ─── Worker ───────────────────────────────────────────────────────────────────

export function startPmaxAssetRotatorWorker(): Worker {
  const worker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
      logger.info(
        { jobName: job.name, jobId: job.id },
        "[PMAX_ROTATOR] processing job"
      );

      if (job.name === "rotate:pmax-assets") {
        await rotatePmaxAssets();
      }
    },
    {
      connection: { url: config.REDIS_URL },
      concurrency: 1,
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "[PMAX_ROTATOR] job completed");
  });

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, err },
      "[PMAX_ROTATOR] job failed"
    );
  });

  return worker;
}

// ─── Asset rotation logic ─────────────────────────────────────────────────────

interface AssetGroupRow {
  resourceName: string;
  campaignId: string;
  campaignName: string;
  status: string;
  headlines: string[];
  descriptions: string[];
}

async function rotatePmaxAssets(): Promise<void> {
  logger.info("[PMAX_ROTATOR] starting PMax asset group rotation check");

  // Fetch all PMax campaigns with asset group data
  const assetGroupQuery = `
    SELECT
      asset_group.resource_name,
      asset_group.status,
      campaign.id,
      campaign.name,
      metrics.impressions,
      metrics.clicks,
      metrics.conversions
    FROM asset_group
    WHERE campaign.advertising_channel_type = 'PERFORMANCE_MAX'
    AND asset_group.status = 'ENABLED'
    AND segments.date DURING LAST_14_DAYS
  `;

  const rows = await gaqlQuery(assetGroupQuery);

  if (rows.length === 0) {
    logger.info("[PMAX_ROTATOR] no PMax asset groups found");
    return;
  }

  // Calculate account-level average CTR
  const totalClicks = rows.reduce(
    (sum, r) => sum + Number((r["metrics"] as Record<string, unknown>)?.["clicks"] ?? 0),
    0
  );
  const totalImpressions = rows.reduce(
    (sum, r) => sum + Number((r["metrics"] as Record<string, unknown>)?.["impressions"] ?? 0),
    0
  );
  const avgCtr =
    totalImpressions > 0 ? totalClicks / totalImpressions : 0;

  logger.info(
    { avgCtr: (avgCtr * 100).toFixed(3), assetGroups: rows.length },
    "[PMAX_ROTATOR] account average CTR calculated"
  );

  let rotated = 0;

  for (const row of rows) {
    const assetGroup = row["asset_group"] as Record<string, unknown> | undefined;
    const metrics = row["metrics"] as Record<string, unknown> | undefined;

    const resourceName = String(assetGroup?.["resource_name"] ?? "");
    const impressions = Number(metrics?.["impressions"] ?? 0);
    const clicks = Number(metrics?.["clicks"] ?? 0);

    if (impressions < 500) continue; // Not enough data

    const assetCtr = impressions > 0 ? clicks / impressions : 0;

    if (assetCtr < avgCtr * CTR_UNDERPERFORM_THRESHOLD) {
      logger.info(
        {
          resourceName,
          assetCtr: (assetCtr * 100).toFixed(3),
          avgCtr: (avgCtr * 100).toFixed(3),
        },
        "[PMAX_ROTATOR] asset group below CTR threshold — flagging for rotation"
      );

      // Log the rotation event in DB for human review
      // (actual new copy should come from a content pipeline or human approval)
      await pool.query(
        `INSERT INTO pmax_rotation_log
           (asset_group_resource_name, asset_ctr, account_avg_ctr, status, created_at)
         VALUES ($1, $2, $3, 'pending_review', NOW())
         ON CONFLICT (asset_group_resource_name) DO UPDATE SET
           asset_ctr = EXCLUDED.asset_ctr,
           account_avg_ctr = EXCLUDED.account_avg_ctr,
           status = 'pending_review',
           updated_at = NOW()`,
        [resourceName, assetCtr, avgCtr]
      ).catch((err) => {
        logger.warn({ err }, "[PMAX_ROTATOR] failed to log rotation event");
      });

      rotated++;
    }
  }

  logger.info(
    { rotated, total: rows.length },
    "[PMAX_ROTATOR] asset rotation check complete"
  );
}

/**
 * Apply an approved asset rotation (called from the API or admin script).
 * Mutates the actual Google Ads asset group.
 */
export async function applyAssetRotation(
  assetGroupResourceName: string,
  newHeadlines: string[],
  newDescriptions: string[]
): Promise<void> {
  // Validate headline length (30 chars max for PMax)
  for (const h of newHeadlines) {
    if (h.length > 30) {
      throw new Error(
        `Headline "${h}" exceeds 30 character limit (${h.length} chars)`
      );
    }
  }

  // Validate description length (90 chars max for PMax)
  for (const d of newDescriptions) {
    if (d.length > 90) {
      throw new Error(
        `Description "${d}" exceeds 90 character limit (${d.length} chars)`
      );
    }
  }

  await mutateAssetGroup({
    assetGroupResourceName,
    headlineTexts: newHeadlines,
    descriptionTexts: newDescriptions,
  });

  await pool.query(
    `UPDATE pmax_rotation_log
     SET status = 'applied', applied_at = NOW()
     WHERE asset_group_resource_name = $1`,
    [assetGroupResourceName]
  ).catch(() => undefined);

  logger.info(
    { assetGroupResourceName, headlines: newHeadlines.length },
    "[PMAX_ROTATOR] asset rotation applied"
  );
}
