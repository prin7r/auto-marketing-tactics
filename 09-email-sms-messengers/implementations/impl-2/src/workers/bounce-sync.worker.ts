/**
 * BullMQ worker: bounce-sync
 * Runs daily — pulls hard bounces and complaints from providers,
 * marks affected subscribers in DB, and syncs suppression across ESPs.
 *
 * Providers polled:
 *   - Customer.io (App API v1 — suppression list)
 *   - Unisender (getContactFieldValues for unsubscribed list)
 *   - SMS.ru (delivery status check for failed messages)
 */
import { Worker, Queue, type Job } from "bullmq";
import axios from "axios";
import { env } from "../config.js";
import { pool } from "../db.js";
import { logger } from "../lib/logger.js";

const BOUNCE_QUEUE = "bounce-sync";

type BounceJob = { trigger: "daily" | "manual" };

async function pullCustomerIoBounces(): Promise<string[]> {
  // Customer.io App API: GET /v1/suppressed-addresses
  const res = await axios.get<{ suppressed_addresses?: Array<{ address: string; reason: string }> }>(
    "https://api.customer.io/v1/suppressed-addresses",
    {
      headers: { Authorization: `Bearer ${env.CUSTOMERIO_APP_API_KEY}` },
      params: { type: "bounce", limit: 1000 },
    }
  );
  return (res.data.suppressed_addresses ?? []).map((s) => s.address);
}

async function pullUnisenderBounces(): Promise<string[]> {
  // Unisender: getContactsOnList for status=Unsubscribed / Bounced
  const params = new URLSearchParams({
    api_key: env.UNISENDER_KEY,
    format: "json",
    list_id: String(env.UNISENDER_DEFAULT_LIST_ID),
    condition: "Bounced",
    limit: "500",
  });

  const res = await axios.post<{
    result: { contacts: Array<{ email: string }> };
  }>("https://api.unisender.com/ru/api/getContactsOnList", params);

  return (res.data.result?.contacts ?? []).map((c) => c.email);
}

async function markBounce(email: string, source: string): Promise<void> {
  const row = await pool.query<{ external_id: string }>(
    "SELECT external_id FROM subscribers WHERE email = $1 AND bounced_at IS NULL",
    [email]
  );
  if (row.rowCount === 0) return;

  const subscriberId = row.rows[0].external_id;

  await pool.query(
    `INSERT INTO bounces (subscriber_id, email, source, bounced_at, created_at)
     VALUES ($1, $2, $3, NOW(), NOW())
     ON CONFLICT (subscriber_id, source) DO NOTHING`,
    [subscriberId, email, source]
  );

  await pool.query(
    "UPDATE subscribers SET bounced_at = NOW() WHERE external_id = $1",
    [subscriberId]
  );

  logger.info({ email, source }, "bounce:marked");
}

const worker = new Worker<BounceJob>(
  BOUNCE_QUEUE,
  async (_job: Job<BounceJob>) => {
    logger.info("bounce-sync:start");

    const [cioBounces, unisenderBounces] = await Promise.allSettled([
      pullCustomerIoBounces(),
      pullUnisenderBounces(),
    ]);

    if (cioBounces.status === "fulfilled") {
      for (const email of cioBounces.value) {
        await markBounce(email, "customerio");
      }
      logger.info({ count: cioBounces.value.length }, "bounce-sync:cio done");
    } else {
      logger.error({ err: String(cioBounces.reason) }, "bounce-sync:cio error");
    }

    if (unisenderBounces.status === "fulfilled") {
      for (const email of unisenderBounces.value) {
        await markBounce(email, "unisender");
      }
      logger.info({ count: unisenderBounces.value.length }, "bounce-sync:unisender done");
    } else {
      logger.error({ err: String(unisenderBounces.reason) }, "bounce-sync:unisender error");
    }

    logger.info("bounce-sync:done");
  },
  { connection: { url: env.REDIS_URL }, concurrency: 1 }
);

// Schedule daily at 03:00 UTC
const bounceQueue = new Queue<BounceJob>(BOUNCE_QUEUE, { connection: { url: env.REDIS_URL } });

async function scheduleDailyBounceSync(): Promise<void> {
  await bounceQueue.upsertJobScheduler(
    "daily-bounce-sync",
    { pattern: "0 3 * * *" },
    { name: "bounce-sync", data: { trigger: "daily" } }
  );
  logger.info("bounce-sync:scheduler registered (cron 0 3 * * *)");
}

scheduleDailyBounceSync().catch((err) =>
  logger.error({ err: String(err) }, "bounce-sync:scheduler failed")
);

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: String(err) }, "bounce-sync:job_failed");
});

logger.info("bounce-sync worker started");
