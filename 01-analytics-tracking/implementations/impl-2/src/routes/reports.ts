/**
 * Reports API — serves pre-computed analytics from Postgres materialized views.
 *
 * GET /reports/funnel    — daily funnel steps from v_funnel_daily
 * GET /reports/sources   — traffic source attribution (last-touch + first-touch)
 * GET /reports/cohort    — retention cohorts from cohorts table
 */

import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Pool } from "pg";
import { createLogger } from "../lib/logger.js";

const log = createLogger("reports-route");

// ── Query param schemas ───────────────────────────────────────────────────────

const DateRangeParams = z.object({
  start: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .default(
      () =>
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10)
    ),
  end: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .default(() => new Date().toISOString().slice(0, 10)),
  market: z.enum(["ru", "global", "all"]).default("all"),
});

const CohortParams = DateRangeParams.extend({
  cohort_size: z.enum(["day", "week", "month"]).default("week"),
});

// ── Route handlers ─────────────────────────────────────────────────────────────

export async function reportsRoutes(
  app: FastifyInstance,
  opts: { db: Pool }
): Promise<void> {
  const { db } = opts;

  /**
   * GET /reports/funnel
   * Returns daily funnel step counts from the v_funnel_daily materialized view.
   */
  app.get(
    "/reports/funnel",
    async (
      req: FastifyRequest<{ Querystring: Record<string, string> }>,
      reply
    ) => {
      const parsed = DateRangeParams.safeParse(req.query);
      if (!parsed.success) {
        return reply
          .status(400)
          .send({ error: "Invalid query params", issues: parsed.error.issues });
      }

      const { start, end, market } = parsed.data;
      const marketFilter =
        market === "all" ? "" : "AND market = $3";

      try {
        const rows = await db.query(
          `SELECT
             event_date,
             step_name,
             market,
             SUM(step_count) AS step_count,
             SUM(unique_users) AS unique_users
           FROM v_funnel_daily
           WHERE event_date BETWEEN $1 AND $2
           ${marketFilter}
           GROUP BY event_date, step_name, market
           ORDER BY event_date, step_name`,
          market === "all" ? [start, end] : [start, end, market]
        );

        return reply.send({
          meta: { start, end, market, rows: rows.rowCount },
          data: rows.rows,
        });
      } catch (err) {
        log.error({ err }, "[REPORTS] Funnel query failed");
        return reply.status(500).send({ error: "Query failed" });
      }
    }
  );

  /**
   * GET /reports/sources
   * Returns traffic source attribution (both first-touch and last-touch).
   */
  app.get(
    "/reports/sources",
    async (
      req: FastifyRequest<{ Querystring: Record<string, string> }>,
      reply
    ) => {
      const parsed = DateRangeParams.safeParse(req.query);
      if (!parsed.success) {
        return reply.status(400).send({ error: "Invalid params" });
      }

      const { start, end, market } = parsed.data;
      const marketFilter = market === "all" ? "" : "AND market = $3";

      try {
        const [lastTouch, firstTouch] = await Promise.all([
          db.query(
            `SELECT
               session_date,
               source,
               medium,
               campaign_name,
               market,
               attributed_sessions,
               attributed_conversions
             FROM v_attribution_last_touch
             WHERE session_date BETWEEN $1 AND $2
             ${marketFilter}
             ORDER BY session_date DESC, attributed_sessions DESC
             LIMIT 500`,
            market === "all" ? [start, end] : [start, end, market]
          ),
          db.query(
            `SELECT
               session_date,
               source,
               medium,
               campaign_name,
               market,
               attributed_sessions,
               attributed_conversions
             FROM v_attribution_first_touch
             WHERE session_date BETWEEN $1 AND $2
             ${marketFilter}
             ORDER BY session_date DESC, attributed_sessions DESC
             LIMIT 500`,
            market === "all" ? [start, end] : [start, end, market]
          ),
        ]);

        return reply.send({
          meta: { start, end, market },
          last_touch: lastTouch.rows,
          first_touch: firstTouch.rows,
        });
      } catch (err) {
        log.error({ err }, "[REPORTS] Sources query failed");
        return reply.status(500).send({ error: "Query failed" });
      }
    }
  );

  /**
   * GET /reports/cohort
   * Returns user retention cohorts from the cohorts table.
   */
  app.get(
    "/reports/cohort",
    async (
      req: FastifyRequest<{ Querystring: Record<string, string> }>,
      reply
    ) => {
      const parsed = CohortParams.safeParse(req.query);
      if (!parsed.success) {
        return reply.status(400).send({ error: "Invalid params" });
      }

      const { start, end, cohort_size, market } = parsed.data;
      const marketFilter = market === "all" ? "" : "AND market = $4";

      try {
        const rows = await db.query(
          `SELECT
             cohort_date,
             cohort_size_label,
             period_offset,
             market,
             cohort_users,
             retained_users,
             ROUND(retained_users::numeric / NULLIF(cohort_users, 0) * 100, 2) AS retention_rate
           FROM cohorts
           WHERE cohort_date BETWEEN $1 AND $2
             AND cohort_size_label = $3
             ${marketFilter}
           ORDER BY cohort_date, period_offset`,
          market === "all"
            ? [start, end, cohort_size]
            : [start, end, cohort_size, market]
        );

        return reply.send({
          meta: { start, end, cohort_size, market, rows: rows.rowCount },
          data: rows.rows,
        });
      } catch (err) {
        log.error({ err }, "[REPORTS] Cohort query failed");
        return reply.status(500).send({ error: "Query failed" });
      }
    }
  );
}
