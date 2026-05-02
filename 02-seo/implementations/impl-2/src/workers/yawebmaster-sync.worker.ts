/**
 * Яндекс.Вебмастер Sync Worker
 * Pulls /popular-queries + /index-status daily
 * Scheduled at 08:30 UTC to avoid overlap with GSC sync
 */
import { Worker, Queue, type Job } from "bullmq";
import { getRedis } from "../lib/redis.js";
import { query } from "../lib/db.js";
import { getPopularQueries, getSearchQueries, getIndexStatus } from "../clients/yawebmaster.js";
import { logger } from "../lib/logger.js";

interface YaSyncPayload {
  date?: string;
}

async function syncYandex(job: Job<YaSyncPayload>): Promise<void> {
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const targetDate = job.data.date ?? yesterday;
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);

  logger.info({ date: targetDate }, "[YA_SYNC] Starting sync");

  // Index status
  try {
    const indexStatus = await getIndexStatus();
    await query(
      `INSERT INTO ya_index_log (indexed_count, excluded_count, last_access, recorded_at)
       VALUES ($1, $2, $3, NOW())`,
      [indexStatus.indexed_count, indexStatus.excluded_count, indexStatus.last_access]
    );
    logger.info({ indexed: indexStatus.indexed_count }, "[YA_SYNC] Index status saved");
  } catch (err) {
    logger.warn({ err }, "[YA_SYNC] Could not fetch index status");
  }

  await job.updateProgress(30);

  // Popular queries
  try {
    const popular = await getPopularQueries(weekAgo, targetDate, 500);
    for (const q of popular) {
      await query(
        `INSERT INTO ya_popular_queries (query, indicator_type, count, position, date_from, date_to)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (query, indicator_type, date_from, date_to) DO UPDATE
           SET count = EXCLUDED.count, position = EXCLUDED.position`,
        [q.query, q.indicator_type, q.count, q.position, weekAgo, targetDate]
      );
    }
    logger.info({ count: popular.length }, "[YA_SYNC] Popular queries saved");
  } catch (err) {
    logger.warn({ err }, "[YA_SYNC] Could not fetch popular queries");
  }

  await job.updateProgress(70);

  // Search queries (granular — date-level positions)
  try {
    const queries = await getSearchQueries(targetDate, targetDate, 500);
    for (const q of queries) {
      await query(
        `INSERT INTO rankings_yandex (query, position, clicks, shows, date)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (query, date) DO UPDATE
           SET position = EXCLUDED.position, clicks = EXCLUDED.clicks, shows = EXCLUDED.shows`,
        [q.query, q.position, q.clicks, q.shows, q.date]
      );
    }
    logger.info({ count: queries.length }, "[YA_SYNC] Search queries saved");
  } catch (err) {
    logger.warn({ err }, "[YA_SYNC] Could not fetch search queries");
  }

  await job.updateProgress(100);
  logger.info({ date: targetDate }, "[YA_SYNC] Sync complete");
}

const worker = new Worker<YaSyncPayload>("yawebmaster-sync", syncYandex, {
  connection: getRedis(),
  concurrency: 1,
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err }, "[YA_SYNC] Job failed");
});

worker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "[YA_SYNC] Job completed");
});

const queue = new Queue<YaSyncPayload>("yawebmaster-sync", { connection: getRedis() });

async function scheduleDailySync() {
  await queue.add(
    "daily-ya-sync",
    {},
    {
      repeat: { pattern: "30 8 * * *" }, // 08:30 UTC daily
      jobId: "ya-sync-daily",
    }
  );
  logger.info("[YA_SYNC] Daily sync scheduled (08:30 UTC)");
}

scheduleDailySync().catch((err) => {
  logger.error({ err }, "[YA_SYNC] Failed to schedule daily job");
});

logger.info("[YA_SYNC] Worker started");
