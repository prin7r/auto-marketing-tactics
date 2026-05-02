/**
 * Яндекс.Метрика Logs API Worker — polls Метрика Logs API, batches into Postgres.
 *
 * Schedule: daily at 03:30 MSK (after GA4 ingest starts).
 *
 * Processing flow:
 *   1. Create log request for yesterday
 *   2. Poll until status = "processed" (up to 10 min)
 *   3. Download all parts (handles pagination automatically)
 *   4. PII scrub: client_id → SHA-256(clientId + salt) BEFORE any DB write
 *   5. Batch INSERT into metrica_logs (1000 rows per tx)
 *   6. Cleanup: DELETE log request from Yandex servers
 */

import { Worker, Queue, Job } from "bullmq";
import { Pool } from "pg";
import IORedis from "ioredis";
import { cfg } from "../config.js";
import { createLogger } from "../lib/logger.js";
import {
  fetchLogsForDate,
  type MetricaLogRow,
} from "../clients/metrica.js";

const log = createLogger("metrica-logs-worker");

export const METRICA_LOGS_QUEUE = "metrica-logs";
const BATCH_SIZE = 1000;

interface MetricaLogsJobData {
  date1: string;
  date2: string;
}

async function insertBatch(
  db: Pool,
  rows: MetricaLogRow[]
): Promise<void> {
  if (rows.length === 0) return;

  const client = await db.connect();
  try {
    await client.query("BEGIN");

    for (const row of rows) {
      await client.query(
        `INSERT INTO metrica_logs
           (client_id_hash, event_time, url, page_title, referer,
            utm_source, utm_medium, utm_campaign, utm_content, utm_term,
            device_category, browser, os, region_id, traffic_source,
            sessions, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW())`,
        [
          row.clientIdHash, // PII scrubbed — SHA-256 HMAC
          row.dateTime || null,
          row.url,
          row.title,
          row.referer,
          row.utmSource,
          row.utmMedium,
          row.utmCampaign,
          row.utmContent,
          row.utmTerm,
          row.deviceCategory,
          row.browser,
          row.os,
          row.regionId || null,
          row.trafficSource,
          row.sessions,
        ]
      );
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function processJob(
  job: Job<MetricaLogsJobData>,
  db: Pool
): Promise<void> {
  const { date1, date2 } = job.data;
  log.info(
    { jobId: job.id, date1, date2 },
    "[METRICA_WORKER] Starting Metrica logs ingest for %s – %s",
    date1,
    date2
  );

  await job.updateProgress(5);

  const allRows = await fetchLogsForDate(date1, date2);
  log.info(
    { rows: allRows.length },
    "[METRICA_WORKER] Downloaded %d rows (PII scrubbed)",
    allRows.length
  );

  await job.updateProgress(60);

  // Batch insert
  let inserted = 0;
  for (let i = 0; i < allRows.length; i += BATCH_SIZE) {
    const batch = allRows.slice(i, i + BATCH_SIZE);
    await insertBatch(db, batch);
    inserted += batch.length;

    const progress = 60 + Math.round((inserted / allRows.length) * 35);
    await job.updateProgress(progress);
    log.debug(
      { inserted, total: allRows.length },
      "[METRICA_WORKER] Inserted batch %d/%d",
      inserted,
      allRows.length
    );
  }

  await job.updateProgress(100);
  log.info(
    { jobId: job.id, totalRows: allRows.length },
    "[METRICA_WORKER] Metrica logs ingest complete"
  );
}

export function startMetricaLogsWorker(db: Pool, redis: IORedis): Worker {
  const worker = new Worker<MetricaLogsJobData>(
    METRICA_LOGS_QUEUE,
    async (job) => processJob(job, db),
    {
      connection: redis,
      concurrency: 1,
      // Metrica API is rate-limited; max 1 concurrent request
    }
  );

  worker.on("completed", (job) => {
    log.info({ jobId: job.id }, "[METRICA_WORKER] Job completed");
  });

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "[METRICA_WORKER] Job failed");
  });

  return worker;
}

export async function enqueueMetricaLogs(
  redis: IORedis,
  date1: string,
  date2: string
): Promise<void> {
  const queue = new Queue<MetricaLogsJobData>(METRICA_LOGS_QUEUE, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 60_000 }, // Metrica API can take time
      removeOnComplete: 50,
      removeOnFail: 20,
    },
  });

  await queue.add(`metrica-${date1}`, { date1, date2 });
  log.info("[METRICA_WORKER] Enqueued log request for %s – %s", date1, date2);
  await queue.close();
}

// ── Standalone entrypoint ─────────────────────────────────────────────────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const db = new Pool({ connectionString: cfg.DATABASE_URL });
  const redis = new IORedis(cfg.REDIS_URL, { maxRetriesPerRequest: null });

  const worker = startMetricaLogsWorker(db, redis);

  const queue = new Queue<MetricaLogsJobData>(METRICA_LOGS_QUEUE, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 60_000 },
    },
  });

  const existing = await queue.getRepeatableJobs();
  for (const j of existing) await queue.removeRepeatableByKey(j.key);

  const yesterday = (): string => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  };

  await queue.add(
    "metrica-daily",
    { date1: yesterday(), date2: yesterday() },
    { repeat: { pattern: cfg.METRICA_LOGS_CRON } }
  );

  log.info(
    { cron: cfg.METRICA_LOGS_CRON },
    "[METRICA_WORKER] Worker started, scheduled at %s",
    cfg.METRICA_LOGS_CRON
  );

  process.on("SIGTERM", async () => {
    await worker.close();
    await queue.close();
    await redis.quit();
    await db.end();
    process.exit(0);
  });
}
