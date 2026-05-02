import { Worker, Job } from "bullmq";
import { Pool } from "pg";
import Redis from "ioredis";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

export const FRAUD_DETECTOR_QUEUE = "fraud-detector";

export interface FraudDetectorJobData {
  /** Run for a specific partner, or all if omitted */
  partner_id?: string;
  /** Date window for analysis */
  hours?: number;
}

/** Known datacenter ASN prefixes — extend as needed */
const DATACENTER_RANGES: string[] = [
  "34.0.0.", "35.0.0.", "52.0.0.", // AWS EC2 broad ranges
  "104.196.", "104.197.",           // GCP
  "40.112.", "40.113.",             // Azure
];

function looksLikeDatacenter(ip: string): boolean {
  return DATACENTER_RANGES.some((prefix) => ip.startsWith(prefix));
}

async function processFraudDetection(
  job: Job<FraudDetectorJobData>,
  db: Pool,
  redis: Redis
): Promise<void> {
  const config = getConfig();
  const windowHours = job.data.hours ?? 24;
  const partnerFilter = job.data.partner_id;

  logger.info({ windowHours, partner: partnerFilter }, "[FRAUD_DETECTOR] starting analysis");

  // ── 1. Refresh datacenter IP set in Redis ───────────────────────────────────
  const { rows: recentIps } = await db.query<{ ip_address: string; click_count: string }>(
    `SELECT ip_address, COUNT(*) AS click_count
     FROM clicks
     WHERE created_at > NOW() - INTERVAL '${windowHours} hours'
     GROUP BY ip_address
     HAVING COUNT(*) > $1`,
    [config.FRAUD_MAX_CLICKS_PER_IP_HOUR * windowHours]
  );

  const pipeline = redis.pipeline();
  for (const row of recentIps) {
    if (looksLikeDatacenter(row.ip_address)) {
      pipeline.sadd("fraud:datacenter_ips", row.ip_address);
    }
  }
  pipeline.expire("fraud:datacenter_ips", 86400);
  await pipeline.exec();

  // ── 2. Detect CVR anomalies per partner ────────────────────────────────────
  const partnerCondition = partnerFilter ? "AND p.id = $2" : "";
  const partnerParams: Array<number | string> = [windowHours];
  if (partnerFilter) partnerParams.push(partnerFilter);

  const { rows: partnerStats } = await db.query<{
    partner_id: string;
    clicks: string;
    conversions: string;
    cvr: number;
  }>(
    `WITH stats AS (
       SELECT
         cl.partner_id,
         COUNT(DISTINCT cl.id) AS clicks,
         COUNT(DISTINCT cv.id) AS conversions,
         COUNT(DISTINCT cv.id)::float / NULLIF(COUNT(DISTINCT cl.id), 0) AS cvr
       FROM clicks cl
       LEFT JOIN conversions cv ON cv.click_id = cl.click_id
         AND cv.status != 'rejected'
       WHERE cl.created_at > NOW() - ($1 || ' hours')::interval
       ${partnerCondition}
       GROUP BY cl.partner_id
     ),
     median AS (
       SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY cvr) AS med_cvr FROM stats
     )
     SELECT s.partner_id, s.clicks, s.conversions, s.cvr,
            s.cvr / NULLIF(m.med_cvr, 0) AS cvr_vs_median
     FROM stats s, median m
     WHERE s.cvr / NULLIF(m.med_cvr, 0) > $${partnerParams.length + 1}
       AND s.clicks >= 10`,
    [...partnerParams, config.FRAUD_CVR_MULTIPLIER]
  );

  let flagged = 0;
  for (const stat of partnerStats) {
    // Flag the partner
    await db.query(
      `INSERT INTO fraud_flags
         (partner_id, flag_type, details, detected_at)
       VALUES ($1, 'CVR_ANOMALY', $2, NOW())
       ON CONFLICT DO NOTHING`,
      [
        stat.partner_id,
        JSON.stringify({
          cvr: stat.cvr,
          clicks: stat.clicks,
          conversions: stat.conversions,
          window_hours: windowHours,
        }),
      ]
    ).catch(() => {/* ignore duplicate constraint */});

    // Cache in Redis for hot-path fraud checks
    await redis.setex(`fraud:partner_cvr_flag:${stat.partner_id}`, 3600, "1");
    flagged++;
    logger.warn({ partner: stat.partner_id, cvr: stat.cvr }, "[FRAUD_DETECTOR] CVR anomaly flagged");
  }

  // ── 3. Re-score pending_review conversions ─────────────────────────────────
  const { rows: pendingConversions } = await db.query<{
    id: string;
    click_id: string;
    partner_id: string;
  }>(
    `SELECT id, click_id, partner_id FROM conversions
     WHERE status = 'pending_review'
       AND created_at > NOW() - INTERVAL '${windowHours} hours'`
  );

  for (const conv of pendingConversions) {
    const flaggedByVelocity = await redis.get(`fraud:partner_cvr_flag:${conv.partner_id}`);
    if (flaggedByVelocity) {
      await db.query(
        "UPDATE conversions SET status = 'rejected', fraud_flags = fraud_flags || $2 WHERE id = $1",
        [conv.id, JSON.stringify(["PARTNER_CVR_ANOMALY"])]
      ).catch(() => {});
    }
  }

  logger.info(
    { flaggedPartners: flagged, recentIpsScanned: recentIps.length, pendingReviewed: pendingConversions.length },
    "[FRAUD_DETECTOR] analysis complete"
  );
}

export function createFraudDetectorWorker(db: Pool, redis: Redis): Worker<FraudDetectorJobData> {
  return new Worker<FraudDetectorJobData>(
    FRAUD_DETECTOR_QUEUE,
    async (job) => processFraudDetection(job, db, redis),
    { connection: redis, concurrency: 1 }
  );
}
