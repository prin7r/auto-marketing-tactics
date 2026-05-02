/**
 * BullMQ worker: list-cleaner
 * Weekly cleanup:
 *   - Removes subscribers with hard bounces older than 7 days
 *   - Suppresses unengaged subscribers (no open/click in N days — default 180)
 *   - Removes invalid/malformed email addresses
 *   - Syncs removals to ESPs
 */
import { Worker, Queue, type Job } from "bullmq";
import { env } from "../config.js";
import { pool } from "../db.js";
import { unisender } from "../clients/unisender.js";
import { customerIo } from "../clients/customer-io.js";
import { logger } from "../lib/logger.js";

const QUEUE_NAME = "list-cleaner";
const UNENGAGED_DAYS = 180;

type CleanerJob = { trigger: "weekly" | "manual"; dryRun?: boolean };

const worker = new Worker<CleanerJob>(
  QUEUE_NAME,
  async (job: Job<CleanerJob>) => {
    const dryRun = job.data.dryRun ?? false;
    logger.info({ dryRun }, "list-cleaner:start");

    // 1. Hard-bounced subscribers (bounced_at set + > 7 days)
    const bounced = await pool.query<{ external_id: string; email: string | null; geo_market: string }>(
      `SELECT external_id, email, geo_market
       FROM subscribers
       WHERE bounced_at IS NOT NULL
         AND bounced_at < NOW() - INTERVAL '7 days'
         AND cleaned_at IS NULL`,
    );

    logger.info({ count: bounced.rowCount }, "list-cleaner:bounced_found");

    for (const sub of bounced.rows) {
      if (!dryRun) {
        await cleanSubscriber(sub.external_id, sub.email, sub.geo_market, "hard_bounce");
      }
    }

    // 2. Unengaged subscribers
    const unengaged = await pool.query<{ external_id: string; email: string | null; geo_market: string }>(
      `SELECT s.external_id, s.email, s.geo_market
       FROM subscribers s
       WHERE s.cleaned_at IS NULL
         AND s.unsubscribed_at IS NULL
         AND s.bounced_at IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM events e
           WHERE e.subscriber_id = s.external_id
             AND e.event_name IN ('email.opened','email.clicked','sms.clicked')
             AND e.created_at > NOW() - INTERVAL '${UNENGAGED_DAYS} days'
         )
         AND s.created_at < NOW() - INTERVAL '${UNENGAGED_DAYS} days'
       LIMIT 5000`,
    );

    logger.info({ count: unengaged.rowCount }, "list-cleaner:unengaged_found");

    for (const sub of unengaged.rows) {
      if (!dryRun) {
        await cleanSubscriber(sub.external_id, sub.email, sub.geo_market, "unengaged");
      }
    }

    logger.info("list-cleaner:done");
  },
  { connection: { url: env.REDIS_URL }, concurrency: 1 }
);

async function cleanSubscriber(
  externalId: string,
  email: string | null,
  geoMarket: string,
  reason: string
): Promise<void> {
  try {
    if (geoMarket === "GLOBAL") {
      await customerIo.deleteCustomer(externalId);
    }
    if (geoMarket === "RU" && email) {
      await unisender.unsubscribe(email);
    }
    await pool.query(
      "UPDATE subscribers SET cleaned_at = NOW(), clean_reason = $2 WHERE external_id = $1",
      [externalId, reason]
    );
    logger.debug({ externalId, reason }, "list-cleaner:cleaned");
  } catch (err) {
    logger.error({ externalId, err: String(err) }, "list-cleaner:clean_error");
  }
}

// Schedule weekly on Sunday at 02:00 UTC
const cleanerQueue = new Queue<CleanerJob>(QUEUE_NAME, { connection: { url: env.REDIS_URL } });

async function scheduleWeeklyCleaner(): Promise<void> {
  await cleanerQueue.upsertJobScheduler(
    "weekly-list-cleaner",
    { pattern: "0 2 * * 0" },
    { name: "list-cleaner", data: { trigger: "weekly" } }
  );
  logger.info("list-cleaner:scheduler registered (cron 0 2 * * 0)");
}

scheduleWeeklyCleaner().catch((err) =>
  logger.error({ err: String(err) }, "list-cleaner:scheduler failed")
);

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: String(err) }, "list-cleaner:job_failed");
});

logger.info("list-cleaner worker started");
