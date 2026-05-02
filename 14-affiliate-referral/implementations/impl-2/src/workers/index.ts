import { Pool } from "pg";
import Redis from "ioredis";
import { Queue } from "bullmq";
// QueueScheduler was removed in BullMQ v5; repeat jobs are handled by Worker itself
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";
import { createImpactSyncWorker, IMPACT_SYNC_QUEUE } from "./impact-sync.worker.js";
import { createAdmitadSyncWorker, ADMITAD_SYNC_QUEUE } from "./admitad-sync.worker.js";
import { createPartnerStackSyncWorker, PARTNERSTACK_SYNC_QUEUE } from "./partnerstack-sync.worker.js";
import { createPostbackReceiverWorker, POSTBACK_RECEIVER_QUEUE } from "./postback-receiver.worker.js";
import { createFraudDetectorWorker, FRAUD_DETECTOR_QUEUE } from "./fraud-detector.worker.js";
import { createCommissionAccruerWorker, COMMISSION_ACCRUER_QUEUE } from "./commission-accruer.worker.js";
import { createPayoutTriggerWorker, PAYOUT_TRIGGER_QUEUE } from "./payout-trigger.worker.js";

async function main() {
  const config = getConfig();

  const db = new Pool({ connectionString: config.DATABASE_URL, max: 10 });
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });

  logger.info("[WORKERS] starting all BullMQ workers");

  const workers = [
    createImpactSyncWorker(db, redis),
    createAdmitadSyncWorker(db, redis),
    createPartnerStackSyncWorker(db, redis),
    createPostbackReceiverWorker(db, redis),
    createFraudDetectorWorker(db, redis),
    createCommissionAccruerWorker(db, redis),
    createPayoutTriggerWorker(db, redis),
  ];

  for (const worker of workers) {
    worker.on("completed", (job) => logger.info({ queue: worker.name, jobId: job.id }, "[WORKERS] job completed"));
    worker.on("failed", (job, err) => logger.error({ queue: worker.name, jobId: job?.id, err: err.message }, "[WORKERS] job failed"));
  }

  // Schedule recurring jobs
  const schedulerRedis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });

  // Daily Impact.com sync at 02:00 UTC
  const impactQueue = new Queue(IMPACT_SYNC_QUEUE, { connection: schedulerRedis });
  await impactQueue.add(
    "daily-sync",
    {
      startDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
    },
    { repeat: { pattern: "0 2 * * *" } }
  );

  // Daily Admitad sync at 02:30 UTC
  const admitadQueue = new Queue(ADMITAD_SYNC_QUEUE, { connection: schedulerRedis });
  await admitadQueue.add(
    "daily-sync",
    {
      startDate: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
    },
    { repeat: { pattern: "30 2 * * *" } }
  );

  // PartnerStack sync at 03:00 UTC
  const psQueue = new Queue(PARTNERSTACK_SYNC_QUEUE, { connection: schedulerRedis });
  await psQueue.add("daily-sync", {}, { repeat: { pattern: "0 3 * * *" } });

  // Fraud detection hourly
  const fraudQueue = new Queue(FRAUD_DETECTOR_QUEUE, { connection: schedulerRedis });
  await fraudQueue.add("hourly-scan", { hours: 1 }, { repeat: { pattern: "0 * * * *" } });

  // Commission accrual nightly at 01:00 UTC
  const commissionQueue = new Queue(COMMISSION_ACCRUER_QUEUE, { connection: schedulerRedis });
  await commissionQueue.add(
    "nightly-accrual",
    { period: new Date().toISOString().slice(0, 7) },
    { repeat: { pattern: "0 1 * * *" } }
  );

  // Monthly payout trigger on 1st of month at 10:00 UTC
  const payoutQueue = new Queue(PAYOUT_TRIGGER_QUEUE, { connection: schedulerRedis });
  await payoutQueue.add(
    "monthly-payout",
    { period: new Date().toISOString().slice(0, 7) },
    { repeat: { pattern: "0 10 1 * *" } }
  );

  // GDPR: anonymize IPs older than configured days — runs daily
  const gdprCronMs = 24 * 60 * 60 * 1000;
  setInterval(async () => {
    try {
      await db.query(
        `UPDATE clicks
         SET ip_address = CASE
           WHEN ip_address LIKE '%:%' THEN
             -- IPv6: keep first 3 groups
             REGEXP_REPLACE(ip_address, ':[^:]+:[^:]+:[^:]+:[^:]+:[^:]+$', '::/48')
           ELSE
             -- IPv4: zero last octet
             REGEXP_REPLACE(ip_address, '\\.[0-9]+$', '.0/24')
         END
         WHERE created_at < NOW() - ($1 || ' days')::interval
           AND ip_address NOT LIKE '%.0/24'
           AND ip_address NOT LIKE '%::/48'`,
        [config.GDPR_IP_ANONYMIZE_AFTER_DAYS]
      );
      logger.info("[WORKERS] GDPR IP anonymization run");
    } catch (err) {
      logger.error({ err }, "[WORKERS] GDPR anonymization failed");
    }
  }, gdprCronMs);

  logger.info("[WORKERS] all workers and schedules registered");

  // Graceful shutdown
  process.on("SIGTERM", async () => {
    logger.info("[WORKERS] SIGTERM received, shutting down");
    await Promise.all(workers.map((w) => w.close()));
    await db.end();
    redis.disconnect();
    schedulerRedis.disconnect();
    process.exit(0);
  });
}

main().catch((err) => {
  logger.fatal({ err }, "[WORKERS] fatal startup error");
  process.exit(1);
});
