import { startCatalogSyncWorker } from "./catalog-sync.worker.js";
import { startCAPIDispatcherWorker } from "./capi-dispatcher.worker.js";
import { startFeedGeneratorWorker } from "./feed-generator.worker.js";
import { startCPAReconcilerWorker } from "./cpa-reconciler.worker.js";
import { logger } from "../lib/logger.js";
import { getQueue, QUEUES } from "../lib/queue.js";

async function main() {
  logger.info("[WORKERS] Starting all BullMQ workers");

  const workers = [
    startCatalogSyncWorker(),
    startCAPIDispatcherWorker(),
    startFeedGeneratorWorker(),
    startCPAReconcilerWorker(),
  ];

  // Schedule periodic feed regeneration (every hour)
  const feedQueue = getQueue(QUEUES.FEED_GENERATE);
  await feedQueue.add("regen-all", {}, {
    repeat: { pattern: "0 * * * *" },
    jobId: "feed-regen-hourly",
  });

  // Schedule daily CPA reconciliation
  const cpaQueue = getQueue(QUEUES.CPA_RECONCILE);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  await cpaQueue.add(
    "daily-reconcile",
    { dateFrom: yesterday, dateTo: today },
    { repeat: { pattern: "5 0 * * *" }, jobId: "cpa-daily-reconcile" }
  );

  logger.info("[WORKERS] All workers started and schedules registered");

  for (const w of workers) {
    w.on("failed", (job, err) => {
      logger.error({ jobId: job?.id, queue: w.name, err: err.message }, "[WORKERS] job failed");
    });
    w.on("completed", (job) => {
      logger.debug({ jobId: job.id, queue: w.name }, "[WORKERS] job completed");
    });
  }

  process.on("SIGTERM", async () => {
    logger.info("[WORKERS] SIGTERM received, closing workers");
    await Promise.all(workers.map((w) => w.close()));
    process.exit(0);
  });
}

main().catch((err) => {
  logger.error({ err: err.message }, "[WORKERS] fatal startup error");
  process.exit(1);
});
