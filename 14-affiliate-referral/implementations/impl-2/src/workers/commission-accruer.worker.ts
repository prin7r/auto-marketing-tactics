import { Worker, Job } from "bullmq";
import { Pool } from "pg";
import Redis from "ioredis";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

export const COMMISSION_ACCRUER_QUEUE = "commission-accruer";

export interface CommissionAccruerJobData {
  period: string; // YYYY-MM
  partner_id?: string;
}

interface ConversionRow {
  id: string;
  partner_id: string;
  amount_cents: number;
  currency: string;
  network: string;
  event_at: Date;
  ytd_paid_cents: number;
}

/**
 * Cascading commission rules:
 * 1. Base rate applied to conversion amount
 * 2. Volume bonus: if partner's monthly conversions > 50, +2% bonus
 * 3. Network bonus: Admitad RU conversions get +1% (to incentivize RU market)
 * 4. Annual cap: US partners — cap commission at what triggers 1099-NEC ($600 = 60000 cents)
 *    (above cap, still accrue but mark cap_applied = true for tax flagging)
 */
function computeCommission(
  amountCents: number,
  currency: string,
  network: string,
  monthlyConversionCount: number,
  ytdPaidCents: number,
  config: ReturnType<typeof getConfig>
): { rateBps: number; commissionCents: number; bonusCents: number; capApplied: boolean } {
  const baseRate = config.COMMISSION_BASE_RATE; // e.g. 0.10
  let rate = baseRate;

  // Volume bonus: +2% if > 50 conversions this month
  if (monthlyConversionCount > 50) {
    rate += 0.02;
  }

  // Network bonus: Admitad RU
  if (network === "admitad") {
    rate += 0.01;
  }

  const baseCents = Math.floor(amountCents * baseRate);
  const bonusCents = Math.floor(amountCents * (rate - baseRate));
  const totalCents = baseCents + bonusCents;

  // 1099-NEC cap threshold ($600 = 60000 cents)
  // Mark but don't prevent — accounting needs visibility
  const capApplied = currency === "USD" && ytdPaidCents >= 60000;

  return {
    rateBps: Math.round(rate * 10000),
    commissionCents: baseCents,
    bonusCents,
    capApplied,
  };
}

async function processCommissionAccrual(
  job: Job<CommissionAccruerJobData>,
  db: Pool,
  redis: Redis
): Promise<void> {
  const config = getConfig();
  const { period, partner_id } = job.data;
  const [year, month] = period.split("-").map(Number);

  logger.info({ period, partner: partner_id }, "[COMMISSION_ACCRUER] starting accrual");

  // Lock per period to prevent double-accrual
  const lockKey = `commission:accrual:lock:${period}${partner_id ? `:${partner_id}` : ""}`;
  const locked = await redis.set(lockKey, "1", "EX", 600, "NX");
  if (locked === null) {
    logger.info({ period }, "[COMMISSION_ACCRUER] already running, skipping");
    return;
  }

  try {
    const partnerCondition = partner_id ? "AND cv.partner_id = $3" : "";
    const params: Array<number | string> = [year!, month!];
    if (partner_id) params.push(partner_id);

    const { rows: conversions } = await db.query<ConversionRow>(
      `SELECT cv.id, cv.partner_id, cv.amount_cents, cv.currency, cv.network, cv.event_at,
              COALESCE(py_ytd.total_cents, 0) AS ytd_paid_cents
       FROM conversions cv
       LEFT JOIN (
         SELECT py.partner_id, SUM(py.amount_cents) AS total_cents
         FROM payouts py
         WHERE py.status = 'paid'
           AND EXTRACT(YEAR FROM py.paid_at) = $1
           AND py.currency = 'USD'
         GROUP BY py.partner_id
       ) py_ytd ON py_ytd.partner_id = cv.partner_id
       WHERE cv.status = 'approved'
         AND EXTRACT(YEAR FROM cv.event_at) = $1
         AND EXTRACT(MONTH FROM cv.event_at) = $2
         AND cv.id NOT IN (SELECT conversion_id FROM commissions WHERE period = $1 || '-' || LPAD($2::text, 2, '0'))
         ${partnerCondition}`,
      params
    );

    // Group conversions by partner for monthly count
    const partnerConvCounts: Record<string, number> = {};
    for (const conv of conversions) {
      partnerConvCounts[conv.partner_id] = (partnerConvCounts[conv.partner_id] ?? 0) + 1;
    }

    let accrued = 0;
    const dbClient = await db.connect();
    try {
      await dbClient.query("BEGIN");

      for (const conv of conversions) {
        const monthlyCount = partnerConvCounts[conv.partner_id] ?? 0;
        const { rateBps, commissionCents, bonusCents, capApplied } = computeCommission(
          conv.amount_cents,
          conv.currency,
          conv.network,
          monthlyCount,
          conv.ytd_paid_cents,
          config
        );

        await dbClient.query(
          `INSERT INTO commissions
             (partner_id, conversion_id, amount_usd_cents, amount_rub_kopecks,
              currency, rate, bonus_amount, cap_applied, status, period)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'approved', $9)
           ON CONFLICT (conversion_id) DO NOTHING`,
          [
            conv.partner_id,
            conv.id,
            conv.currency !== "RUB" ? commissionCents + bonusCents : 0,
            conv.currency === "RUB" ? commissionCents + bonusCents : 0,
            conv.currency,
            rateBps / 10000,
            bonusCents,
            capApplied,
            `${year}-${String(month).padStart(2, "0")}`,
          ]
        );
        accrued++;
      }

      await dbClient.query("COMMIT");
    } catch (err) {
      await dbClient.query("ROLLBACK");
      throw err;
    } finally {
      dbClient.release();
    }

    logger.info({ period, accrued }, "[COMMISSION_ACCRUER] accrual complete");
  } finally {
    await redis.del(lockKey);
  }
}

export function createCommissionAccruerWorker(db: Pool, redis: Redis): Worker<CommissionAccruerJobData> {
  return new Worker<CommissionAccruerJobData>(
    COMMISSION_ACCRUER_QUEUE,
    async (job) => processCommissionAccrual(job, db, redis),
    { connection: redis, concurrency: 1 }
  );
}
