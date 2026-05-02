import { Worker, Job } from "bullmq";
import { Pool } from "pg";
import Redis from "ioredis";
import { StripeConnectClient } from "../clients/stripe-connect.js";
import { TinkoffClient } from "../clients/tinkoff.js";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

export const PAYOUT_TRIGGER_QUEUE = "payout-trigger";

export interface PayoutTriggerJobData {
  period: string; // YYYY-MM
  dry_run?: boolean;
}

async function processPayout(job: Job<PayoutTriggerJobData>, db: Pool, redis: Redis): Promise<void> {
  const config = getConfig();
  const { period, dry_run = false } = job.data;

  logger.info({ period, dry_run }, "[PAYOUT_TRIGGER] starting monthly payout batch");

  const lockKey = `payout:trigger:lock:${period}`;
  const locked = await redis.set(lockKey, "1", "EX", 1800, "NX");
  if (locked === null) {
    logger.info({ period }, "[PAYOUT_TRIGGER] already running");
    return;
  }

  try {
    const stripe = new StripeConnectClient();
    const tinkoff = new TinkoffClient();

    const { rows: groups } = await db.query<{
      partner_id: string;
      currency: string;
      total_cents: string;
      commission_ids: string[];
      stripe_account_id: string | null;
      tinkoff_account: string | null;
      tinkoff_bic: string | null;
      partner_name: string;
    }>(
      `SELECT
         c.partner_id, c.currency,
         SUM(c.amount_usd_cents) AS total_cents,
         ARRAY_AGG(c.id) AS commission_ids,
         p.stripe_account_id,
         p.tinkoff_account,
         p.tinkoff_bic,
         p.name AS partner_name
       FROM commissions c
       JOIN partners p ON p.id = c.partner_id
       WHERE c.status = 'approved'
         AND c.period = $1
         AND c.payout_id IS NULL
       GROUP BY c.partner_id, c.currency, p.stripe_account_id,
                p.tinkoff_account, p.tinkoff_bic, p.name
       HAVING SUM(c.amount_usd_cents) >= $2`,
      [
        period,
        config.COMMISSION_PAYOUT_THRESHOLD_USD_CENTS,
      ]
    );

    let paid = 0;
    let failed = 0;

    for (const group of groups) {
      const totalCents = parseInt(group.total_cents, 10);
      const threshold =
        group.currency === "RUB"
          ? config.COMMISSION_PAYOUT_THRESHOLD_RUB_KOPECKS
          : config.COMMISSION_PAYOUT_THRESHOLD_USD_CENTS;

      if (totalCents < threshold) continue;

      if (dry_run) {
        logger.info(
          { partner: group.partner_id, currency: group.currency, cents: totalCents },
          "[PAYOUT_TRIGGER] dry_run: would pay"
        );
        paid++;
        continue;
      }

      const dbClient = await db.connect();
      try {
        await dbClient.query("BEGIN");

        const { rows: payoutRows } = await dbClient.query<{ id: string }>(
          `INSERT INTO payouts (partner_id, amount_cents, currency, status, initiated_at)
           VALUES ($1, $2, $3, 'pending', NOW()) RETURNING id`,
          [group.partner_id, totalCents, group.currency]
        );
        const payoutId = payoutRows[0]!.id;

        try {
          if ((group.currency === "USD" || group.currency === "EUR") && group.stripe_account_id) {
            const transfer = await stripe.createTransfer(
              group.stripe_account_id,
              totalCents,
              group.currency,
              `Commission payout ${period}`,
              { partner_id: group.partner_id, period, payout_id: payoutId }
            );
            await dbClient.query(
              "UPDATE payouts SET status = 'paid', external_ref = $1, paid_at = NOW() WHERE id = $2",
              [transfer.id, payoutId]
            );
          } else if (group.currency === "RUB" && group.tinkoff_account && group.tinkoff_bic) {
            const resp = await tinkoff.createPayout({
              accountNumber: group.tinkoff_account,
              bic: group.tinkoff_bic,
              amountKopecks: totalCents,
              purpose: `Affiliate commission ${period}`,
              externalId: payoutId,
            });
            const txStatus = resp.status === "SUCCESS" ? "paid" : "pending";
            await dbClient.query(
              "UPDATE payouts SET status = $1, external_ref = $2, paid_at = NOW() WHERE id = $3",
              [txStatus, resp.transactionId, payoutId]
            );
          } else {
            await dbClient.query(
              "UPDATE payouts SET status = 'failed', notes = $1 WHERE id = $2",
              ["Missing payout account", payoutId]
            );
            failed++;
            await dbClient.query("COMMIT");
            continue;
          }

          await dbClient.query(
            "UPDATE commissions SET status = 'paid', payout_id = $1, paid_at = NOW() WHERE id = ANY($2::uuid[])",
            [payoutId, group.commission_ids]
          );
          await dbClient.query("COMMIT");
          paid++;
          logger.info({ payoutId, partner: group.partner_id, cents: totalCents }, "[PAYOUT_TRIGGER] paid");
        } catch (err) {
          await dbClient.query("ROLLBACK");
          failed++;
          logger.error({ err, partner: group.partner_id }, "[PAYOUT_TRIGGER] payout failed");
        }
      } finally {
        dbClient.release();
      }
    }

    logger.info({ period, paid, failed, dry_run }, "[PAYOUT_TRIGGER] batch complete");
  } finally {
    await redis.del(lockKey);
  }
}

export function createPayoutTriggerWorker(db: Pool, redis: Redis): Worker<PayoutTriggerJobData> {
  return new Worker<PayoutTriggerJobData>(
    PAYOUT_TRIGGER_QUEUE,
    async (job) => processPayout(job, db, redis),
    { connection: redis, concurrency: 1 }
  );
}
