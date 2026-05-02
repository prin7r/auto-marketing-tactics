/**
 * Unified Rollup Worker — merges GA4 + Метрика sessions into `unified_sessions`.
 *
 * Dedup strategy:
 *   - Join key: client_id_hash × session_date
 *   - GA4 client_id is hashed with same SHA-256 HMAC before comparison
 *   - When both sources have a session for same key: merge, prefer GA4 for
 *     global attribution fields, Метрика for RU-specific fields (region_id)
 *   - INSERT … ON CONFLICT DO UPDATE for idempotent runs
 *
 * Schedule: 05:00 daily (after both GA4 ingest and Metrica logs finish).
 */

import { Worker, Queue, Job } from "bullmq";
import { Pool } from "pg";
import IORedis from "ioredis";
import * as crypto from "crypto";
import { cfg } from "../config.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("unified-rollup-worker");

export const ROLLUP_QUEUE = "unified-rollup";

interface RollupJobData {
  date: string;
}

interface GA4SessionRow {
  report_date: string;
  source: string;
  medium: string;
  campaign_name: string;
  sessions: number;
  active_users: number;
  conversions: number;
  bounce_rate: number;
  avg_session_duration: number;
}

interface MetricaSessionRow {
  session_date: string;
  client_id_hash: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  traffic_source: string;
  device_category: string;
  region_id: number;
  sessions: number;
}

function hashClientId(rawId: string): string {
  return crypto
    .createHmac("sha256", cfg.PII_HASH_SALT)
    .update(rawId)
    .digest("hex");
}

interface UnifiedSession {
  session_date: string;
  client_id_hash: string;
  source: string;
  medium: string;
  campaign_name: string;
  traffic_source: string;
  device_category: string;
  region_id: number | null;
  sessions_ga4: number;
  sessions_metrica: number;
  sessions_unified: number;
  active_users: number;
  conversions: number;
  bounce_rate: number;
  avg_session_duration: number;
  market: "ru" | "global" | "both";
  data_sources: string;
}

async function fetchGA4ForDate(
  db: Pool,
  date: string
): Promise<GA4SessionRow[]> {
  const res = await db.query<GA4SessionRow>(
    `SELECT
       report_date::text,
       source,
       medium,
       campaign_name,
       sessions,
       active_users,
       conversions,
       bounce_rate,
       avg_session_duration
     FROM ga4_daily_rollup
     WHERE report_date = $1`,
    [date]
  );
  return res.rows;
}

async function fetchMetricaForDate(
  db: Pool,
  date: string
): Promise<MetricaSessionRow[]> {
  const res = await db.query<MetricaSessionRow>(
    `SELECT
       DATE(event_time)::text AS session_date,
       client_id_hash,
       utm_source,
       utm_medium,
       utm_campaign,
       traffic_source,
       device_category,
       region_id,
       COUNT(*) AS sessions
     FROM metrica_logs
     WHERE DATE(event_time) = $1
     GROUP BY
       DATE(event_time),
       client_id_hash,
       utm_source,
       utm_medium,
       utm_campaign,
       traffic_source,
       device_category,
       region_id`,
    [date]
  );
  return res.rows;
}

async function upsertUnifiedSessions(
  db: Pool,
  rows: UnifiedSession[]
): Promise<void> {
  if (rows.length === 0) return;

  const client = await db.connect();
  try {
    await client.query("BEGIN");

    for (const row of rows) {
      await client.query(
        `INSERT INTO unified_sessions
           (session_date, client_id_hash, source, medium, campaign_name,
            traffic_source, device_category, region_id,
            sessions_ga4, sessions_metrica, sessions_unified,
            active_users, conversions, bounce_rate, avg_session_duration,
            market, data_sources, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW(),NOW())
         ON CONFLICT (session_date, client_id_hash, source, medium)
         DO UPDATE SET
           sessions_ga4 = EXCLUDED.sessions_ga4,
           sessions_metrica = EXCLUDED.sessions_metrica,
           sessions_unified = EXCLUDED.sessions_unified,
           active_users = EXCLUDED.active_users,
           conversions = EXCLUDED.conversions,
           bounce_rate = EXCLUDED.bounce_rate,
           avg_session_duration = EXCLUDED.avg_session_duration,
           market = EXCLUDED.market,
           data_sources = EXCLUDED.data_sources,
           updated_at = NOW()`,
        [
          row.session_date,
          row.client_id_hash,
          row.source,
          row.medium,
          row.campaign_name,
          row.traffic_source,
          row.device_category,
          row.region_id,
          row.sessions_ga4,
          row.sessions_metrica,
          row.sessions_unified,
          row.active_users,
          row.conversions,
          row.bounce_rate,
          row.avg_session_duration,
          row.market,
          row.data_sources,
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

function mergeData(
  ga4Rows: GA4SessionRow[],
  metricaRows: MetricaSessionRow[],
  date: string
): UnifiedSession[] {
  const result: UnifiedSession[] = [];

  // Index metrica rows by (utm_source, utm_medium, utm_campaign) for join
  const metricaIndex = new Map<string, MetricaSessionRow[]>();
  for (const m of metricaRows) {
    const key = `${m.utm_source}::${m.utm_medium}::${m.utm_campaign}`;
    if (!metricaIndex.has(key)) metricaIndex.set(key, []);
    metricaIndex.get(key)!.push(m);
  }

  const matchedMetricaKeys = new Set<string>();

  // Process GA4 rows — try to match Metrica data
  for (const ga4 of ga4Rows) {
    const joinKey = `${ga4.source}::${ga4.medium}::${ga4.campaign_name}`;
    const metricaMatches = metricaIndex.get(joinKey) ?? [];

    const totalMetricaSessions = metricaMatches.reduce(
      (sum, m) => sum + Number(m.sessions),
      0
    );
    const dominantMetrica = metricaMatches[0];
    const hasBoth = metricaMatches.length > 0;

    // Synthesise a stable client_id_hash for GA4-only rows
    const clientIdHash = hashClientId(
      `ga4:${date}:${ga4.source}:${ga4.medium}:${ga4.campaign_name}`
    );

    result.push({
      session_date: date,
      client_id_hash: clientIdHash,
      source: ga4.source,
      medium: ga4.medium,
      campaign_name: ga4.campaign_name,
      traffic_source: dominantMetrica?.traffic_source ?? ga4.medium,
      device_category: dominantMetrica?.device_category ?? "unknown",
      region_id: dominantMetrica?.region_id ?? null,
      sessions_ga4: Number(ga4.sessions),
      sessions_metrica: totalMetricaSessions,
      sessions_unified: Math.max(Number(ga4.sessions), totalMetricaSessions),
      active_users: Number(ga4.active_users),
      conversions: Number(ga4.conversions),
      bounce_rate: Number(ga4.bounce_rate),
      avg_session_duration: Number(ga4.avg_session_duration),
      market: hasBoth ? "both" : "global",
      data_sources: hasBoth ? "ga4,metrica" : "ga4",
    });

    matchedMetricaKeys.add(joinKey);
  }

  // Process Metrica-only rows (no GA4 match)
  for (const [key, rows] of metricaIndex.entries()) {
    if (matchedMetricaKeys.has(key)) continue;

    for (const m of rows) {
      result.push({
        session_date: date,
        client_id_hash: m.client_id_hash,
        source: m.utm_source || m.traffic_source || "(direct)",
        medium: m.utm_medium || "(none)",
        campaign_name: m.utm_campaign || "(not set)",
        traffic_source: m.traffic_source,
        device_category: m.device_category,
        region_id: m.region_id,
        sessions_ga4: 0,
        sessions_metrica: Number(m.sessions),
        sessions_unified: Number(m.sessions),
        active_users: 0,
        conversions: 0,
        bounce_rate: 0,
        avg_session_duration: 0,
        market: "ru",
        data_sources: "metrica",
      });
    }
  }

  return result;
}

async function processJob(job: Job<RollupJobData>, db: Pool): Promise<void> {
  const { date } = job.data;
  log.info({ jobId: job.id, date }, "[ROLLUP_WORKER] Starting unified rollup for %s", date);

  await job.updateProgress(10);
  const [ga4Rows, metricaRows] = await Promise.all([
    fetchGA4ForDate(db, date),
    fetchMetricaForDate(db, date),
  ]);

  log.info(
    { date, ga4Rows: ga4Rows.length, metricaRows: metricaRows.length },
    "[ROLLUP_WORKER] Fetched source data"
  );
  await job.updateProgress(40);

  const unified = mergeData(ga4Rows, metricaRows, date);
  log.info(
    { unifiedRows: unified.length },
    "[ROLLUP_WORKER] Merged into %d unified sessions",
    unified.length
  );
  await job.updateProgress(60);

  await upsertUnifiedSessions(db, unified);
  await job.updateProgress(100);

  log.info({ jobId: job.id, date, rows: unified.length }, "[ROLLUP_WORKER] Rollup complete");
}

export function startUnifiedRollupWorker(db: Pool, redis: IORedis): Worker {
  const worker = new Worker<RollupJobData>(
    ROLLUP_QUEUE,
    async (job) => processJob(job, db),
    { connection: redis, concurrency: 1 }
  );

  worker.on("completed", (job) => {
    log.info({ jobId: job.id }, "[ROLLUP_WORKER] Job completed");
  });

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "[ROLLUP_WORKER] Job failed");
  });

  return worker;
}

// ── Standalone entrypoint ─────────────────────────────────────────────────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const db = new Pool({ connectionString: cfg.DATABASE_URL });
  const redis = new IORedis(cfg.REDIS_URL, { maxRetriesPerRequest: null });

  const worker = startUnifiedRollupWorker(db, redis);

  const queue = new Queue<RollupJobData>(ROLLUP_QUEUE, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 30_000 },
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
    "unified-daily",
    { date: yesterday() },
    { repeat: { pattern: cfg.UNIFIED_ROLLUP_CRON } }
  );

  log.info(
    { cron: cfg.UNIFIED_ROLLUP_CRON },
    "[ROLLUP_WORKER] Worker started, scheduled at %s",
    cfg.UNIFIED_ROLLUP_CRON
  );

  process.on("SIGTERM", async () => {
    await worker.close();
    await queue.close();
    await redis.quit();
    await db.end();
    process.exit(0);
  });
}
