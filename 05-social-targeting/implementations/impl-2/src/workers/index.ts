import { logger } from "../lib/logger.js";
import { startMetaSyncWorker } from "./meta-sync.worker.js";
import { startVkSyncWorker } from "./vk-sync.worker.js";
import { startTgAdsSyncWorker } from "./tg-ads-sync.worker.js";
import { startLinkedInSyncWorker } from "./linkedin-sync.worker.js";
import { startAudienceHasherWorker } from "./audience-hasher.worker.js";

export async function startWorkers(): Promise<void> {
  logger.info("[WORKERS] Starting background workers");

  startMetaSyncWorker();
  startVkSyncWorker();
  startTgAdsSyncWorker();
  startLinkedInSyncWorker();
  startAudienceHasherWorker();

  logger.info("[WORKERS] All workers started");
}
