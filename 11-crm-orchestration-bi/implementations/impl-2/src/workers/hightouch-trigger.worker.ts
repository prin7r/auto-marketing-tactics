/**
 * hightouch-trigger.worker
 *
 * Listens for "dbt-run-complete" events (published by dbt-orchestrator.worker)
 * and triggers the configured Hightouch sync jobs that push Snowflake marts
 * data back into HubSpot / amoCRM audience segments.
 *
 * BullMQ queue: "hightouch-trigger"
 * Jobs:
 *   - { syncIds: string[]; dbtRunId: number }
 */

import { Worker, Queue, type Job } from "bullmq";
import IORedis from "ioredis";
import { triggerSync, getSyncStatus } from "../clients/hightouch.js";
import { logger } from "../lib/logger.js";

export interface HightouchTriggerJobData {
  syncIds: string[];
  dbtRunId: number;
}

export const HIGHTOUCH_QUEUE = "hightouch-trigger";

export function createHightouchQueue(redis: IORedis): Queue<HightouchTriggerJobData> {
  return new Queue<HightouchTriggerJobData>(HIGHTOUCH_QUEUE, { connection: redis });
}

async function triggerAndPoll(syncId: string): Promise<void> {
  const run = await triggerSync(syncId);
  logger.info({ syncId, runId: run.id }, "[HIGHTOUCH_TRIGGER] Sync triggered");

  // Poll for completion (max 10 minutes)
  const deadline = Date.now() + 10 * 60_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 15_000));
    const status = await getSyncStatus(syncId);
    if (!status) continue;
    logger.debug({ syncId, status: status.status }, "[HIGHTOUCH_TRIGGER] Poll");
    if (status.status === "success") {
      logger.info(
        {
          syncId,
          rowsAdded: status.rowsAdded,
          rowsUpdated: status.rowsUpdated,
        },
        "[HIGHTOUCH_TRIGGER] Sync completed"
      );
      return;
    }
    if (status.status === "failed") {
      throw new Error(`Hightouch sync ${syncId} failed`);
    }
  }
  logger.warn({ syncId }, "[HIGHTOUCH_TRIGGER] Sync polling timed out");
}

export function startHightouchWorker(redis: IORedis): Worker<HightouchTriggerJobData> {
  const worker = new Worker<HightouchTriggerJobData>(
    HIGHTOUCH_QUEUE,
    async (job: Job<HightouchTriggerJobData>) => {
      const { syncIds, dbtRunId } = job.data;
      logger.info({ dbtRunId, syncIds }, "[HIGHTOUCH_TRIGGER] Processing job");
      await Promise.all(syncIds.map((id) => triggerAndPoll(id)));
    },
    { connection: redis, concurrency: 3 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[HIGHTOUCH_TRIGGER] Job failed");
  });

  logger.info("[HIGHTOUCH_TRIGGER] Worker started");
  return worker;
}
