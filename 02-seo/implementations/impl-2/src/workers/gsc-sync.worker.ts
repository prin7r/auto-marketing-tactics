/**
 * GSC Sync Worker — daily pull from Google Search Console searchanalytics.query
 * Scheduled via BullMQ repeatable job (daily at 08:00 UTC)
 */
import { Worker, Queue, type Job } from "bullmq";
import { getRedis } from "../lib/redis.js";
import { query } from "../lib/db.js";
import { searchAnalytics } from "../clients/gsc.js";
import { logger } from "../lib/logger.js";

interface GscSyncPayload {
  date?: string; // YYYY-MM-DD, defaults to yesterday
}

async function syncGsc(job: Job<GscSyncPayload>): Promise<void> {
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const targetDate = job.data.date ?? yesterday;

  logger.info({ date: targetDate }, "[GSC_SYNC] Starting sync");

  // GSC data typically has 2-3 day lag — fetch up to 1000 rows
  const rows = await searchAnalytics(targetDate, targetDate, 1000);

  if (rows.length === 0) {
    logger.warn({ date: targetDate }, "[GSC_SYNC] No data returned (normal for recent dates)");
    return;
  }

  // Bulk upsert
  for (const row of rows) {
    await query(
      `INSERT INTO rankings_gsc (query, page, country, device, clicks, impressions, ctr, position, date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (query, page, country, device, date) DO UPDATE
         SET clicks = EXCLUDED.clicks, impressions = EXCLUDED.impressions,
             ctr = EXCLUDED.ctr, position = EXCLUDED.position`,
      [row.query, row.page, row.country, row.device, row.clicks, row.impressions, row.ctr, row.position, row.date]
    );
  }

  logger.info({ date: targetDate, rows: rows.length }, "[GSC_SYNC] Sync complete");
  await job.updateProgress(100);
}

const worker = new Worker<GscSyncPayload>("gsc-sync", syncGsc, {
  connection: getRedis(),
  concurrency: 1,
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err }, "[GSC_SYNC] Job failed");
});

worker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "[GSC_SYNC] Job completed");
});

// Register daily repeatable job
const queue = new Queue<GscSyncPayload>("gsc-sync", { connection: getRedis() });

async function scheduleDailySync() {
  await queue.add(
    "daily-gsc-sync",
    {},
    {
      repeat: { pattern: "0 8 * * *" }, // 08:00 UTC daily
      jobId: "gsc-sync-daily",
    }
  );
  logger.info("[GSC_SYNC] Daily sync scheduled (08:00 UTC)");
}

scheduleDailySync().catch((err) => {
  logger.error({ err }, "[GSC_SYNC] Failed to schedule daily job");
});

logger.info("[GSC_SYNC] Worker started");
