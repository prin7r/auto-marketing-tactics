import { FastifyInstance } from "fastify";
import { Pool } from "pg";
import { logger } from "../lib/logger.js";

/**
 * Tax reporting endpoints.
 *
 * US 1099-NEC: Partners who received ≥ $600 USD in a calendar year.
 * IRS Form 1099-NEC requires: recipient name, TIN, address, box 1 (nonemployee compensation).
 * Filed by: January 31 of following year.
 *
 * RU 6-НДФЛ: Aggregate quarterly report on income paid to individuals (физлица).
 * Filed with FNS (ФНС) electronically.
 * This endpoint exports the data CSV; XML generation requires FNS-licensed software.
 */

function csvEscape(val: string | null | undefined): string {
  if (val == null) return "";
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toRow(cells: Array<string | number | null | undefined>): string {
  return cells.map(csvEscape).join(",");
}

export async function taxRoutes(
  app: FastifyInstance,
  deps: { db: Pool }
): Promise<void> {
  /**
   * GET /tax/1099?year=2026
   * Returns a CSV of US partners who crossed the $600 NEC threshold.
   * Columns: partner_id, name, email, tin_us, total_paid_usd, year
   */
  app.get<{ Querystring: { year?: string } }>("/tax/1099", async (req, reply) => {
    const year = parseInt(req.query.year ?? String(new Date().getFullYear()), 10);

    const { rows } = await deps.db.query<{
      partner_id: string;
      name: string;
      email: string;
      tin_us: string | null;
      company_name: string | null;
      country: string | null;
      total_paid_usd_cents: string;
    }>(
      `SELECT p.id AS partner_id, p.name, p.email, p.tin_us, p.company_name, p.country,
              SUM(py.amount_cents) AS total_paid_usd_cents
       FROM payouts py
       JOIN partners p ON p.id = py.partner_id
       WHERE py.currency IN ('USD', 'EUR')
         AND py.status = 'paid'
         AND EXTRACT(YEAR FROM py.paid_at) = $1
       GROUP BY p.id, p.name, p.email, p.tin_us, p.company_name, p.country
       HAVING SUM(py.amount_cents) >= 60000  -- $600.00
       ORDER BY total_paid_usd_cents DESC`,
      [year]
    );

    const header = "partner_id,name,email,tin_us,company_name,country,total_paid_usd,year,form";
    const lines = rows.map((r) =>
      toRow([
        r.partner_id,
        r.name,
        r.email,
        r.tin_us,
        r.company_name,
        r.country,
        (parseInt(r.total_paid_usd_cents, 10) / 100).toFixed(2),
        year,
        "1099-NEC",
      ])
    );

    const csv = [header, ...lines].join("\n");

    logger.info({ year, count: rows.length }, "[TAX] 1099-NEC export");

    return reply
      .header("Content-Type", "text/csv")
      .header("Content-Disposition", `attachment; filename="1099-nec-${year}.csv"`)
      .send(csv);
  });

  /**
   * GET /tax/6ndfl?year=2026&quarter=1
   * Returns a CSV of RU partners for 6-НДФЛ reporting.
   * Columns: partner_id, name, inn_ru, total_paid_rub, period, quarter, year
   *
   * Note: Full XML submission for FNS requires certified EDF (ЭДФ) operator software.
   * This CSV is the source data for manual XML generation or import into Kontur/SBIS/1C.
   */
  app.get<{ Querystring: { year?: string; quarter?: string } }>("/tax/6ndfl", async (req, reply) => {
    const year = parseInt(req.query.year ?? String(new Date().getFullYear()), 10);
    const quarter = req.query.quarter ? parseInt(req.query.quarter, 10) : null;

    // Quarter → month range
    const monthCondition = quarter
      ? `AND EXTRACT(MONTH FROM py.paid_at) BETWEEN ${(quarter - 1) * 3 + 1} AND ${quarter * 3}`
      : "";

    const { rows } = await deps.db.query<{
      partner_id: string;
      name: string;
      email: string;
      inn_ru: string | null;
      total_paid_rub_kopecks: string;
      payment_dates: string[];
    }>(
      `SELECT p.id AS partner_id, p.name, p.email, p.inn_ru,
              SUM(py.amount_cents) AS total_paid_rub_kopecks,
              ARRAY_AGG(py.paid_at::date::text ORDER BY py.paid_at) AS payment_dates
       FROM payouts py
       JOIN partners p ON p.id = py.partner_id
       WHERE py.currency = 'RUB'
         AND py.status = 'paid'
         AND EXTRACT(YEAR FROM py.paid_at) = $1
         ${monthCondition}
       GROUP BY p.id, p.name, p.email, p.inn_ru
       ORDER BY total_paid_rub_kopecks DESC`,
      [year]
    );

    const period = quarter ? `Q${quarter}-${year}` : `${year}`;
    const header =
      "partner_id,name,email,inn_ru,total_paid_rub,period,quarter,year,payment_dates,form";
    const lines = rows.map((r) =>
      toRow([
        r.partner_id,
        r.name,
        r.email,
        r.inn_ru,
        (parseInt(r.total_paid_rub_kopecks, 10) / 100).toFixed(2),
        period,
        quarter ?? "annual",
        year,
        r.payment_dates.join(";"),
        "6-НДФЛ",
      ])
    );

    const csv = [header, ...lines].join("\n");

    logger.info({ year, quarter, count: rows.length }, "[TAX] 6-НДФЛ export");

    return reply
      .header("Content-Type", "text/csv")
      .header("Content-Disposition", `attachment; filename="6ndfl-${period}.csv"`)
      .send(csv);
  });
}
