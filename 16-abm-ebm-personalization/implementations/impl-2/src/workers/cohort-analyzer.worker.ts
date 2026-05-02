/**
 * Cohort Analyzer Worker
 * Periodic segment × conversion analysis — computes lift per ABM tier,
 * experiment variant CTR, and personalization CTR. Stores snapshots
 * in reporting tables consumed by the SQL views.
 */

import { Worker, Queue } from "bullmq";
import type { Job } from "bullmq";
import { Pool } from "pg";
import { Redis } from "ioredis";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export const COHORT_QUEUE_NAME = "cohort-analyzer";

interface CohortAnalysisJob {
  analysisType: "tier_conversion" | "experiment_lift" | "personalization_ctr";
  windowDays: number;
}

async function analyzeTierConversion(
  db: Pool,
  windowDays: number
): Promise<void> {
  const result = await db.query<{
    tier: string;
    sessions: string;
    conversions: string;
    ctr: string;
  }>(
    `SELECT
       sm.tier,
       COUNT(DISTINCT ps.id) AS sessions,
       COUNT(DISTINCT CASE WHEN ps.converted_at IS NOT NULL THEN ps.id END) AS conversions,
       ROUND(
         100.0 * COUNT(DISTINCT CASE WHEN ps.converted_at IS NOT NULL THEN ps.id END)
         / NULLIF(COUNT(DISTINCT ps.id), 0),
         4
       ) AS ctr
     FROM personalization_sessions ps
     JOIN segment_memberships sm ON sm.account_domain = ps.account_domain AND sm.active = TRUE
     WHERE ps.created_at >= NOW() - ($1 || ' days')::interval
     GROUP BY sm.tier`,
    [windowDays.toString()]
  );

  await db.query(
    `INSERT INTO cohort_snapshots (analysis_type, data_json, window_days, computed_at)
     VALUES ('tier_conversion', $1, $2, NOW())`,
    [JSON.stringify(result.rows), windowDays]
  );

  logger.info({ rows: result.rows.length }, "[COHORT_ANALYZER] tier_conversion snapshot saved");
}

async function analyzeExperimentLift(
  db: Pool,
  windowDays: number
): Promise<void> {
  const result = await db.query(
    `SELECT
       e.id AS experiment_id,
       e.name,
       a.variant,
       COUNT(*) AS assignments,
       SUM(CASE WHEN a.converted_at IS NOT NULL THEN 1 ELSE 0 END) AS conversions,
       ROUND(
         100.0 * SUM(CASE WHEN a.converted_at IS NOT NULL THEN 1 ELSE 0 END)
         / NULLIF(COUNT(*), 0),
         4
       ) AS conversion_rate
     FROM assignments a
     JOIN experiments e ON e.id = a.experiment_id
     WHERE a.created_at >= NOW() - ($1 || ' days')::interval
     GROUP BY e.id, e.name, a.variant`,
    [windowDays.toString()]
  );

  await db.query(
    `INSERT INTO cohort_snapshots (analysis_type, data_json, window_days, computed_at)
     VALUES ('experiment_lift', $1, $2, NOW())`,
    [JSON.stringify(result.rows), windowDays]
  );

  logger.info({ rows: result.rows.length }, "[COHORT_ANALYZER] experiment_lift snapshot saved");
}

async function analyzePersonalizationCtr(
  db: Pool,
  windowDays: number
): Promise<void> {
  const result = await db.query(
    `SELECT
       variant_id,
       segment,
       COUNT(*) AS impressions,
       SUM(CASE WHEN converted_at IS NOT NULL THEN 1 ELSE 0 END) AS conversions,
       ROUND(
         100.0 * SUM(CASE WHEN converted_at IS NOT NULL THEN 1 ELSE 0 END)
         / NULLIF(COUNT(*), 0),
         4
       ) AS ctr
     FROM personalization_sessions
     WHERE created_at >= NOW() - ($1 || ' days')::interval
     GROUP BY variant_id, segment`,
    [windowDays.toString()]
  );

  await db.query(
    `INSERT INTO cohort_snapshots (analysis_type, data_json, window_days, computed_at)
     VALUES ('personalization_ctr', $1, $2, NOW())`,
    [JSON.stringify(result.rows), windowDays]
  );

  logger.info({ rows: result.rows.length }, "[COHORT_ANALYZER] personalization_ctr snapshot saved");
}

async function processCohortJob(
  job: Job<CohortAnalysisJob>,
  db: Pool
): Promise<void> {
  const { analysisType, windowDays } = job.data;
  logger.info({ analysisType, windowDays }, "[COHORT_ANALYZER] running analysis");

  switch (analysisType) {
    case "tier_conversion":
      await analyzeTierConversion(db, windowDays);
      break;
    case "experiment_lift":
      await analyzeExperimentLift(db, windowDays);
      break;
    case "personalization_ctr":
      await analyzePersonalizationCtr(db, windowDays);
      break;
  }
}

export function createCohortQueue(redis: Redis): Queue<CohortAnalysisJob> {
  return new Queue<CohortAnalysisJob>(COHORT_QUEUE_NAME, {
    connection: redis,
    defaultJobOptions: { attempts: 2, backoff: { type: "fixed", delay: 30_000 } },
  });
}

export async function startCohortAnalyzerWorker(): Promise<void> {
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  const db = new Pool({ connectionString: config.DATABASE_URL });

  const queue = createCohortQueue(redis);

  const worker = new Worker<CohortAnalysisJob>(
    COHORT_QUEUE_NAME,
    async (job) => processCohortJob(job, db),
    { connection: redis, concurrency: 2 }
  );

  worker.on("completed", (job) => {
    logger.debug({ jobId: job.id }, "[COHORT_ANALYZER] job completed");
  });
  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[COHORT_ANALYZER] job failed");
  });

  // Seed initial analysis jobs
  const defaultJobs: CohortAnalysisJob[] = [
    { analysisType: "tier_conversion", windowDays: 7 },
    { analysisType: "experiment_lift", windowDays: 14 },
    { analysisType: "personalization_ctr", windowDays: 7 },
  ];
  for (const j of defaultJobs) {
    await queue.add(j.analysisType, j);
  }

  logger.info("[COHORT_ANALYZER] worker started");

  process.on("SIGTERM", async () => {
    await worker.close();
    await db.end();
    redis.disconnect();
    process.exit(0);
  });
}

// Entry point
startCohortAnalyzerWorker().catch((err) => {
  logger.error(err, "[COHORT_ANALYZER] fatal startup error");
  process.exit(1);
});
