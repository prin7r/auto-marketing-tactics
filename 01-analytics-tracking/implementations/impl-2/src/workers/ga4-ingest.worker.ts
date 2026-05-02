/**
 * GA4 Daily Ingest Worker — BullMQ worker pulling GA4 Data API reports.
 *
 * Runs on schedule (default 03:00 daily). For each job:
 *   1. Fetch yesterday's GA4 Data API report (dimensions + metrics)
 *   2. UPSERT rows into ga4_daily_rollup table
 *   3. Emit 'ga4.ingest.complete' to worker queue for rollup trigger
 */

import { Worker, Queue, Job } from "bullmq";
import { Pool } from "pg";
import IORedis from "ioredis";
import { cfg } from "../config.js";
import { createLogger } from "../lib/logger.js";
import { fetchDailyMetrics, type GA4DailyMetrics } from "../clients/ga4.js";

const log = createLogger("ga4-ingest-worker");

export const GA4_INGEST_QUEUE = "ga4-ingest";
export const ROLLUP_QUEUE = "unified-rollup";

interface GA4IngestJobData {
  startDate: string;
  endDate: string;
}

async function processJob(
  job: Job<GA4IngestJobData>,
  db: Pool
): Promise<void> {
  const { startDate, endDate } = job.data;
  log.info(
    { jobId: job.id, startDate, endDate },
    "[GA4_WORKER] Starting GA4 ingest for %s – %s",
    startDate,
    endDate
  );

  await job.updateProgress(10);

  const metrics = await fetchDailyMetrics(startDate, endDate);
  log.info(
    { rows: metrics.length },
    "[GA4_WORKER] Fetched %d rows from GA4",
    metrics.length
  );

  await job.updateProgress(50);

  if (metrics.length === 0) {
    log.warn("[GA4_WORKER] No data returned from GA4, skipping upsert");
    return;
  }

  await upsertRollup(db, metrics);
  await job.updateProgress(90);

  log.info(
    { jobId: job.id, rows: metrics.length },
    "[GA4_WORKER] GA4 ingest complete"
  );
  await job.updateProgress(100);
}

async function upsertRollup(
  db: Pool,
  rows: GA4DailyMetrics[]
): Promise<void> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    for (const row of rows) {
      await client.query(
        `INSERT INTO ga4_daily_rollup
           (report_date, source, medium, campaign_name,
            sessions, active_users, screen_page_views,
            bounce_rate, avg_session_duration, conversions,
            created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
         ON CONFLICT (report_date, source, medium, campaign_name)
         DO UPDATE SET
           sessions = EXCLUDED.sessions,
           active_users = EXCLUDED.active_users,
           screen_page_views = EXCLUDED.screen_page_views,
           bounce_rate = EXCLUDED.bounce_rate,
           avg_session_duration = EXCLUDED.avg_session_duration,
           conversions = EXCLUDED.conversions,
           updated_at = NOW()`,
        [
          row.date,
          row.source,
          row.medium,
          row.campaignName,
          row.sessions,
          row.activeUsers,
          row.screenPageViews,
          row.bounceRate,
          row.averageSessionDuration,
          row.conversions,
        ]
      );
    }

    await client.query("COMMIT");
    log.debug({ rows: rows.length }, "[GA4_WORKER] Upserted %d rollup rows", rows.length);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export function startGA4IngestWorker(db: Pool, redis: IORedis): Worker {
  const worker = new Worker<GA4IngestJobData>(
    GA4_INGEST_QUEUE,
    async (job) => processJob(job, db),
    {
      connection: redis,
      concurrency: 1,
      limiter: { max: 2, duration: 60_000 }, // GA4 quota: be gentle
    }
  );

  worker.on("completed", (job) => {
    log.info({ jobId: job.id }, "[GA4_WORKER] Job completed");
  });

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "[GA4_WORKER] Job failed");
  });

  return worker;
}

/** Enqueue a GA4 ingest job for the given date range */
export async function enqueueGA4Ingest(
  redis: IORedis,
  startDate: string,
  endDate: string
): Promise<void> {
  const queue = new Queue<GA4IngestJobData>(GA4_INGEST_QUEUE, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 30_000 },
      removeOnComplete: 50,
      removeOnFail: 20,
    },
  });

  await queue.add(`ga4-ingest-${startDate}`, { startDate, endDate });
  log.info("[GA4_WORKER] Enqueued ingest job for %s – %s", startDate, endDate);
  await queue.close();
}

// ── Standalone entrypoint (for `docker compose` worker service) ───────────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const db = new Pool({ connectionString: cfg.DATABASE_URL });
  const redis = new IORedis(cfg.REDIS_URL, { maxRetriesPerRequest: null });

  const worker = startGA4IngestWorker(db, redis);

  // Schedule daily via BullMQ repeatable jobs
  const queue = new Queue<GA4IngestJobData>(GA4_INGEST_QUEUE, {
    connection: redis,
  });

  // Remove stale repeatable jobs, then register fresh
  const existing = await queue.getRepeatableJobs();
  for (const j of existing) {
    await queue.removeRepeatableByKey(j.key);
  }

  const yesterday = (): string => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  };

  await queue.add(
    "ga4-daily-ingest",
    { startDate: yesterday(), endDate: yesterday() },
    { repeat: { pattern: cfg.GA4_INGEST_CRON } }
  );

  log.info(
    { cron: cfg.GA4_INGEST_CRON },
    "[GA4_WORKER] Worker started, scheduled at %s",
    cfg.GA4_INGEST_CRON
  );

  process.on("SIGTERM", async () => {
    await worker.close();
    await queue.close();
    await redis.quit();
    await db.end();
    process.exit(0);
  });
}
