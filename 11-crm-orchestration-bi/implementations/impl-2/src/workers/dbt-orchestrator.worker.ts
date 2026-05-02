/**
 * dbt-orchestrator.worker
 *
 * Triggers dbt Cloud jobs on schedule or on-demand, polls until completion,
 * then enqueues hightouch-trigger jobs for reverse-ETL syncs.
 *
 * BullMQ queue: "dbt-orchestrator"
 * Jobs:
 *   - { jobId?: string; cause?: string; syncIdsAfter?: string[] }
 */

import { Worker, Queue, type Job } from "bullmq";
import IORedis from "ioredis";
import { triggerJob, waitForRun } from "../clients/dbt-cloud.js";
import { createHightouchQueue } from "./hightouch-trigger.worker.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export interface DbtOrchestratorJobData {
  jobId?: string;
  cause?: string;
  /** Hightouch sync IDs to trigger after successful dbt run */
  syncIdsAfter?: string[];
}

export const DBT_QUEUE = "dbt-orchestrator";

export function createDbtQueue(redis: IORedis): Queue<DbtOrchestratorJobData> {
  return new Queue<DbtOrchestratorJobData>(DBT_QUEUE, { connection: redis });
}

export function startDbtOrchestratorWorker(
  redis: IORedis
): Worker<DbtOrchestratorJobData> {
  const hightouchQueue = createHightouchQueue(redis);

  const worker = new Worker<DbtOrchestratorJobData>(
    DBT_QUEUE,
    async (job: Job<DbtOrchestratorJobData>) => {
      const { jobId = config.DBT_CLOUD_JOB_ID, cause = "scheduled", syncIdsAfter } =
        job.data;

      logger.info({ jobId, cause }, "[DBT_ORCHESTRATOR] Triggering dbt Cloud job");

      const run = await triggerJob(jobId, cause);

      // Poll until completion (max 30 min)
      const finalRun = await waitForRun(run.id, {
        pollIntervalMs: 15_000,
        timeoutMs: 30 * 60_000,
      });

      logger.info(
        { runId: finalRun.id, status: finalRun.status_humanized },
        "[DBT_ORCHESTRATOR] dbt run completed"
      );

      // Enqueue Hightouch syncs if configured
      if (syncIdsAfter?.length) {
        await hightouchQueue.add("trigger-after-dbt", {
          syncIds: syncIdsAfter,
          dbtRunId: finalRun.id,
        });
        logger.info(
          { syncIds: syncIdsAfter },
          "[DBT_ORCHESTRATOR] Hightouch sync job enqueued"
        );
      }
    },
    { connection: redis, concurrency: 1 } // serialise dbt runs
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[DBT_ORCHESTRATOR] Job failed");
  });

  logger.info("[DBT_ORCHESTRATOR] Worker started");
  return worker;
}
