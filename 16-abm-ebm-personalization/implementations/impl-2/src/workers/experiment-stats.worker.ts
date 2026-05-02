/**
 * Experiment Stats Worker
 * Nightly BullMQ worker that pulls results from Statsig and GrowthBook,
 * normalises them, and stores unified lift metrics in PostgreSQL for dashboards.
 */

import { Worker, Queue, QueueScheduler } from "bullmq";
import type { Job } from "bullmq";
import { Pool } from "pg";
import { Redis } from "ioredis";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";
import {
  getGBExperimentResults,
} from "../clients/growthbook.js";

const QUEUE_NAME = "experiment-stats";

interface ExperimentStatsJob {
  experimentId: string;
  growthbookExperimentId: string | null;
}

async function processExperimentStats(
  job: Job<ExperimentStatsJob>,
  db: Pool
): Promise<void> {
  const { experimentId, growthbookExperimentId } = job.data;
  logger.info({ experimentId }, "[EXPERIMENT_STATS_WORKER] processing experiment");

  let gbResults: unknown = null;
  if (growthbookExperimentId) {
    try {
      gbResults = await getGBExperimentResults(growthbookExperimentId);
    } catch (err) {
      logger.warn({ err, growthbookExperimentId }, "[EXPERIMENT_STATS_WORKER] GB results fetch failed");
    }
  }

  // Compute local lift from assignments table
  const liftRows = await db.query<{
    variant: string;
    assignments: string;
    conversions: string;
    conversion_rate: string;
  }>(
    `SELECT variant,
            COUNT(*) AS assignments,
            SUM(CASE WHEN converted_at IS NOT NULL THEN 1 ELSE 0 END) AS conversions,
            ROUND(
              100.0 * SUM(CASE WHEN converted_at IS NOT NULL THEN 1 ELSE 0 END)
              / NULLIF(COUNT(*), 0), 4
            ) AS conversion_rate
     FROM assignments
     WHERE experiment_id = $1
     GROUP BY variant`,
    [experimentId]
  );

  // Persist snapshot to experiment_stats_snapshots
  await db.query(
    `INSERT INTO experiment_stats_snapshots
       (experiment_id, variants_json, growthbook_results_json, snapshot_at)
     VALUES ($1, $2, $3, NOW())`,
    [
      experimentId,
      JSON.stringify(liftRows.rows),
      gbResults ? JSON.stringify(gbResults) : null,
    ]
  );

  logger.info(
    { experimentId, variantCount: liftRows.rows.length },
    "[EXPERIMENT_STATS_WORKER] snapshot saved"
  );
}

export async function startExperimentStatsWorker(): Promise<void> {
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  const db = new Pool({ connectionString: config.DATABASE_URL });

  // Enqueue all active experiments for stats refresh
  const queue = new Queue<ExperimentStatsJob>(QUEUE_NAME, {
    connection: redis,
    defaultJobOptions: { attempts: 3, backoff: { type: "exponential", delay: 10_000 } },
  });

  const worker = new Worker<ExperimentStatsJob>(
    QUEUE_NAME,
    async (job) => processExperimentStats(job, db),
    { connection: redis, concurrency: 3 }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "[EXPERIMENT_STATS_WORKER] job completed");
  });
  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[EXPERIMENT_STATS_WORKER] job failed");
  });

  // Schedule nightly refresh by enqueuing all active experiments
  async function scheduleNightlyRefresh(): Promise<void> {
    const experiments = await db.query<{
      id: string;
      growthbook_experiment_id: string | null;
    }>(
      `SELECT id, growthbook_experiment_id
       FROM experiments
       WHERE status IN ('running', 'paused')
       LIMIT 500`
    );

    for (const exp of experiments.rows) {
      await queue.add("refresh", {
        experimentId: exp.id,
        growthbookExperimentId: exp.growthbook_experiment_id,
      });
    }
    logger.info(
      { count: experiments.rows.length },
      "[EXPERIMENT_STATS_WORKER] scheduled nightly refresh"
    );
  }

  await scheduleNightlyRefresh();

  process.on("SIGTERM", async () => {
    await worker.close();
    await db.end();
    redis.disconnect();
    process.exit(0);
  });
}

// Entry point when run as standalone worker
startExperimentStatsWorker().catch((err) => {
  logger.error(err, "[EXPERIMENT_STATS_WORKER] fatal startup error");
  process.exit(1);
});
