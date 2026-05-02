import { Worker, Job } from "bullmq";
import { Pool } from "pg";
import Redis from "ioredis";
import { computeFraudScore } from "../lib/fraud-score.js";
import { logger } from "../lib/logger.js";

export const POSTBACK_RECEIVER_QUEUE = "postback-receiver";

export interface PostbackJobData {
  network: string;
  click_id: string;
  order_id?: string;
  partner_id?: string;
  amount: number;
  currency: string;
  event_type: string;
  event_timestamp?: number;
  click_device_fp?: string;
  conversion_device_fp?: string;
  sub_id?: string;
  raw_ip?: string;
}

async function processPostback(job: Job<PostbackJobData>, db: Pool, redis: Redis): Promise<void> {
  const data = job.data;

  // Deduplication check (belt-and-suspenders beyond HTTP dedup)
  const dedupKey = `postback:processed:${data.network}:${data.click_id}`;
  const alreadyDone = await redis.get(dedupKey);
  if (alreadyDone) {
    logger.info({ click_id: data.click_id, network: data.network }, "[POSTBACK_WORKER] duplicate — skipping");
    return;
  }
  await redis.set(dedupKey, "1", "EX", 86400 * 30);

  // Resolve partner
  const { rows: clickRows } = await db.query(
    `SELECT cl.partner_id, cl.ip_address, cl.created_at, cl.id
     FROM clicks cl WHERE cl.click_id = $1`,
    [data.click_id]
  );
  const click = clickRows[0];
  const partnerId = data.partner_id ?? click?.partner_id;

  if (!partnerId) {
    logger.warn({ click_id: data.click_id }, "[POSTBACK_WORKER] no partner — dropping");
    return;
  }

  // IP velocity for fraud
  const ip = data.raw_ip ?? "0.0.0.0";
  const ipKey = `ip:clicks:${ip}:${Math.floor(Date.now() / 3_600_000)}`;
  const ipCount = parseInt((await redis.get(ipKey)) ?? "0", 10);

  // Check if datacenter IP (Redis set populated by fraud-detector worker)
  const isDatacenter = await redis.sismember("fraud:datacenter_ips", ip);

  const clickTimeMs = click?.created_at ? new Date(click.created_at).getTime() : null;
  const convTimestamp = (data.event_timestamp ?? Date.now() / 1000) * 1000;

  const fraudResult = computeFraudScore({
    clicksPerIpHour: ipCount,
    clicksPerPartnerHour: 0,
    partnerCvrVsMedian: 1.0,
    deviceMismatch: !!(
      data.click_device_fp &&
      data.conversion_device_fp &&
      data.click_device_fp !== data.conversion_device_fp
    ),
    isDatacenterIp: isDatacenter === 1,
    isDuplicateClickId: false,
    clickToConversionMs: clickTimeMs ? convTimestamp - clickTimeMs : 10_000,
    geoMismatch: false,
  });

  const convStatus =
    fraudResult.verdict === "reject"
      ? "rejected"
      : fraudResult.verdict === "hold"
      ? "pending_review"
      : "approved";

  await db.query(
    `INSERT INTO conversions
       (partner_id, click_id, network, order_id, amount_cents, currency,
        event_type, status, fraud_score, fraud_flags, event_at, external_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,to_timestamp($11),$12)
     ON CONFLICT (network, click_id) DO NOTHING`,
    [
      partnerId,
      data.click_id,
      data.network,
      data.order_id ?? null,
      Math.round(data.amount * 100),
      data.currency,
      data.event_type,
      convStatus,
      fraudResult.score,
      JSON.stringify(fraudResult.flags),
      (data.event_timestamp ?? Date.now() / 1000),
      data.click_id,
    ]
  );

  logger.info(
    { click_id: data.click_id, status: convStatus, score: fraudResult.score },
    "[POSTBACK_WORKER] conversion written"
  );
}

export function createPostbackReceiverWorker(db: Pool, redis: Redis): Worker<PostbackJobData> {
  return new Worker<PostbackJobData>(
    POSTBACK_RECEIVER_QUEUE,
    async (job) => processPostback(job, db, redis),
    { connection: redis, concurrency: 5 }
  );
}
