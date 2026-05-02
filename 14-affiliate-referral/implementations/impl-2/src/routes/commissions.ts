import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import Redis from "ioredis";
import { StripeConnectClient } from "../clients/stripe-connect.js";
import { TinkoffClient } from "../clients/tinkoff.js";
import { logger } from "../lib/logger.js";

const PayCommissionsBody = z.object({
  partner_id: z.string().uuid().optional(),
  currency: z.enum(["USD", "EUR", "RUB"]).optional(),
  /** Override payout threshold in cents/kopecks */
  min_amount: z.coerce.number().int().positive().optional(),
  /** Dry run — compute but don't transfer */
  dry_run: z.boolean().default(false),
});

export async function commissionsRoutes(
  app: FastifyInstance,
  deps: { db: Pool; redis: Redis }
): Promise<void> {
  const stripeClient = new StripeConnectClient();
  const tinkoffClient = new TinkoffClient();

  /**
   * GET /commissions — Computed commission ledger per partner.
   * Shows pending, approved, paid commissions with running totals.
   */
  app.get<{
    Querystring: {
      partner_id?: string;
      status?: string;
      currency?: string;
      limit?: string;
      offset?: string;
    };
  }>("/commissions", async (req, reply) => {
    const limit = Math.min(Number(req.query.limit ?? 50), 500);
    const offset = Number(req.query.offset ?? 0);

    const conditions: string[] = [];
    const params: Array<string | number> = [limit, offset];
    let idx = 3;

    if (req.query.partner_id) {
      conditions.push(`c.partner_id = $${idx++}`);
      params.push(req.query.partner_id);
    }
    if (req.query.status) {
      conditions.push(`c.status = $${idx++}`);
      params.push(req.query.status);
    }
    if (req.query.currency) {
      conditions.push(`c.currency = $${idx++}`);
      params.push(req.query.currency);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await deps.db.query(
      `SELECT c.id, c.partner_id, p.email AS partner_email, p.name AS partner_name,
              c.conversion_id, c.amount_usd_cents, c.amount_rub_kopecks, c.currency,
              c.rate, c.bonus_amount, c.cap_applied, c.status, c.period,
              c.payout_id, c.created_at, c.paid_at
       FROM commissions c
       JOIN partners p ON p.id = c.partner_id
       ${where}
       ORDER BY c.created_at DESC LIMIT $1 OFFSET $2`,
      params
    );

    // Aggregate totals
    const totalsWhere = conditions.length > 0
      ? `WHERE ${conditions.join(" AND ").replace(/c\./g, "c.")}`
      : "";
    const { rows: totals } = await deps.db.query(
      `SELECT c.currency,
              SUM(CASE WHEN c.status = 'approved' THEN c.amount_usd_cents ELSE 0 END) AS pending_usd,
              SUM(CASE WHEN c.status = 'paid' THEN c.amount_usd_cents ELSE 0 END) AS paid_usd,
              COUNT(*) AS count
       FROM commissions c
       JOIN partners p ON p.id = c.partner_id
       ${totalsWhere}
       GROUP BY c.currency`,
      params.slice(2) // drop limit + offset
    );

    return reply.send({ data: rows, totals, limit, offset });
  });

  /**
   * POST /commissions/pay — Trigger payout for approved commissions.
   * Groups by partner and currency, then routes to Stripe (USD/EUR) or Tinkoff (RUB).
   */
  app.post<{ Body: z.infer<typeof PayCommissionsBody> }>("/commissions/pay", async (req, reply) => {
    const body = PayCommissionsBody.safeParse(req.body);
    if (!body.success) {
      return reply.code(400).send({ error: "Validation failed", details: body.error.flatten() });
    }
    const input = body.data;

    // Prevent concurrent payout runs
    const lockKey = "payout:lock:manual";
    const locked = await deps.redis.set(lockKey, "1", "EX", 300, "NX");
    if (locked === null) {
      return reply.code(409).send({ error: "Payout already in progress" });
    }

    try {
      const conditions: string[] = ["c.status = 'approved'"];
      const params: Array<string | number> = [];
      let idx = 1;

      if (input.partner_id) {
        conditions.push(`c.partner_id = $${idx++}`);
        params.push(input.partner_id);
      }
      if (input.currency) {
        conditions.push(`c.currency = $${idx++}`);
        params.push(input.currency);
      }

      const where = `WHERE ${conditions.join(" AND ")}`;

      const { rows: groups } = await deps.db.query<{
        partner_id: string;
        currency: string;
        total_cents: string;
        commission_ids: string[];
        stripe_account_id: string | null;
        tinkoff_account: string | null;
        tinkoff_bic: string | null;
        inn_ru: string | null;
      }>(
        `SELECT c.partner_id, c.currency,
                SUM(c.amount_usd_cents) AS total_cents,
                ARRAY_AGG(c.id) AS commission_ids,
                p.stripe_account_id,
                p.tinkoff_account,
                p.tinkoff_bic,
                p.inn_ru
         FROM commissions c
         JOIN partners p ON p.id = c.partner_id
         ${where}
         GROUP BY c.partner_id, c.currency, p.stripe_account_id, p.tinkoff_account,
                  p.tinkoff_bic, p.inn_ru
         HAVING SUM(c.amount_usd_cents) >= $${idx++}`,
        [...params, input.min_amount ?? 5000]
      );

      const results: Array<{
        partner_id: string;
        currency: string;
        amount: number;
        status: string;
        payout_id?: string;
        error?: string;
      }> = [];

      for (const group of groups) {
        const totalCents = parseInt(group.total_cents, 10);

        if (input.dry_run) {
          results.push({ partner_id: group.partner_id, currency: group.currency, amount: totalCents, status: "dry_run" });
          continue;
        }

        const dbClient = await deps.db.connect();
        try {
          await dbClient.query("BEGIN");

          // Insert payout record
          const { rows: payoutRows } = await dbClient.query<{ id: string }>(
            `INSERT INTO payouts
               (partner_id, amount_cents, currency, status, initiated_at)
             VALUES ($1, $2, $3, 'pending', NOW())
             RETURNING id`,
            [group.partner_id, totalCents, group.currency]
          );
          const payoutId = payoutRows[0]!.id;

          try {
            if ((group.currency === "USD" || group.currency === "EUR") && group.stripe_account_id) {
              const transfer = await stripeClient.createTransfer(
                group.stripe_account_id,
                totalCents,
                group.currency,
                `Affiliate commission payout ${new Date().toISOString().slice(0, 7)}`,
                { partner_id: group.partner_id, payout_id: payoutId }
              );
              await dbClient.query(
                "UPDATE payouts SET status = 'paid', external_ref = $1, paid_at = NOW() WHERE id = $2",
                [transfer.id, payoutId]
              );
            } else if (group.currency === "RUB" && group.tinkoff_account && group.tinkoff_bic) {
              const tinkoffResp = await tinkoffClient.createPayout({
                accountNumber: group.tinkoff_account,
                bic: group.tinkoff_bic,
                amountKopecks: totalCents,
                purpose: `Affiliate commission ${new Date().toISOString().slice(0, 7)}`,
                externalId: payoutId,
              });
              await dbClient.query(
                "UPDATE payouts SET status = $1, external_ref = $2, paid_at = NOW() WHERE id = $3",
                [tinkoffResp.status === "SUCCESS" ? "paid" : "pending", tinkoffResp.transactionId, payoutId]
              );
            } else {
              await dbClient.query(
                "UPDATE payouts SET status = 'failed', notes = $1 WHERE id = $2",
                ["Missing payout account details", payoutId]
              );
              results.push({
                partner_id: group.partner_id,
                currency: group.currency,
                amount: totalCents,
                status: "failed",
                error: "Missing payout account",
              });
              await dbClient.query("COMMIT");
              continue;
            }

            // Mark commissions as paid
            await dbClient.query(
              `UPDATE commissions SET status = 'paid', payout_id = $1, paid_at = NOW()
               WHERE id = ANY($2::uuid[])`,
              [payoutId, group.commission_ids]
            );

            await dbClient.query("COMMIT");
            results.push({ partner_id: group.partner_id, currency: group.currency, amount: totalCents, status: "paid", payout_id: payoutId });
            logger.info({ payoutId, partner: group.partner_id, amount: totalCents }, "[COMMISSIONS] payout completed");
          } catch (err) {
            await dbClient.query("ROLLBACK");
            results.push({
              partner_id: group.partner_id,
              currency: group.currency,
              amount: totalCents,
              status: "error",
              error: String(err instanceof Error ? err.message : err),
            });
            logger.error({ err, partner: group.partner_id }, "[COMMISSIONS] payout failed");
          }
        } finally {
          dbClient.release();
        }
      }

      return reply.send({ results, total_groups: groups.length, dry_run: input.dry_run });
    } finally {
      await deps.redis.del(lockKey);
    }
  });
}
