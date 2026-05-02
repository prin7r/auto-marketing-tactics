import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { logger } from "../lib/logger.js";

// ─── Query schema ─────────────────────────────────────────────────────────────

const DailyPerfQuery = z.object({
  date_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  date_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  platform: z.enum(["google", "yandex", "bing", "all"]).default("all"),
  campaign_id: z.string().optional(),
  group_by: z
    .enum(["date", "platform", "campaign", "date+platform"])
    .default("date"),
});

type DailyPerfQuery = z.infer<typeof DailyPerfQuery>;

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function performanceRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /performance/daily
   * Returns merged Google + Yandex + Microsoft daily performance rows.
   * All currency values are in RUB micros (×1,000,000).
   */
  app.get<{ Querystring: DailyPerfQuery }>("/performance/daily", {
    handler: async (request, reply) => {
      const parsed = DailyPerfQuery.safeParse(request.query);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const q = parsed.data;
      const dateFrom =
        q.date_from ?? getIsoDate(new Date(Date.now() - 7 * 86_400_000));
      const dateTo = q.date_to ?? getIsoDate(new Date());

      logger.debug(
        { dateFrom, dateTo, platform: q.platform },
        "[PERFORMANCE] querying daily performance"
      );

      // Use the v_unified_perf view from migrations/002_views.sql
      let sql: string;
      const params: unknown[] = [dateFrom, dateTo];

      if (q.group_by === "date+platform") {
        sql = `
          SELECT
            date,
            platform,
            SUM(impressions) AS impressions,
            SUM(clicks) AS clicks,
            SUM(cost_micros) AS cost_micros,
            SUM(conversions) AS conversions,
            SUM(conversion_value_micros) AS conversion_value_micros,
            CASE WHEN SUM(clicks) > 0 THEN SUM(cost_micros)::float / SUM(clicks) ELSE 0 END AS avg_cpc_micros,
            CASE WHEN SUM(impressions) > 0 THEN SUM(clicks)::float / SUM(impressions) * 100 ELSE 0 END AS ctr_pct,
            CASE WHEN SUM(cost_micros) > 0 THEN SUM(conversion_value_micros)::float / SUM(cost_micros) ELSE 0 END AS roas,
            CASE WHEN SUM(conversions) > 0 THEN SUM(cost_micros)::float / SUM(conversions) ELSE NULL END AS cpa_micros
          FROM v_unified_perf
          WHERE date BETWEEN $1 AND $2
        `;
      } else if (q.group_by === "campaign") {
        sql = `
          SELECT
            campaign_id,
            campaign_name,
            platform,
            SUM(impressions) AS impressions,
            SUM(clicks) AS clicks,
            SUM(cost_micros) AS cost_micros,
            SUM(conversions) AS conversions,
            SUM(conversion_value_micros) AS conversion_value_micros,
            CASE WHEN SUM(cost_micros) > 0 THEN SUM(conversion_value_micros)::float / SUM(cost_micros) ELSE 0 END AS roas,
            CASE WHEN SUM(conversions) > 0 THEN SUM(cost_micros)::float / SUM(conversions) ELSE NULL END AS cpa_micros
          FROM v_unified_perf
          WHERE date BETWEEN $1 AND $2
        `;
      } else {
        // Default: group by date
        sql = `
          SELECT
            date,
            SUM(impressions) AS impressions,
            SUM(clicks) AS clicks,
            SUM(cost_micros) AS cost_micros,
            SUM(conversions) AS conversions,
            SUM(conversion_value_micros) AS conversion_value_micros,
            CASE WHEN SUM(cost_micros) > 0 THEN SUM(conversion_value_micros)::float / SUM(cost_micros) ELSE 0 END AS roas,
            CASE WHEN SUM(conversions) > 0 THEN SUM(cost_micros)::float / SUM(conversions) ELSE NULL END AS cpa_micros
          FROM v_unified_perf
          WHERE date BETWEEN $1 AND $2
        `;
      }

      // Platform filter
      if (q.platform !== "all") {
        params.push(q.platform);
        sql += ` AND platform = $${params.length}`;
      }

      // Campaign filter
      if (q.campaign_id) {
        params.push(q.campaign_id);
        sql += ` AND campaign_id = $${params.length}`;
      }

      // Group by clause
      if (q.group_by === "date+platform") {
        sql += " GROUP BY date, platform ORDER BY date DESC, platform";
      } else if (q.group_by === "campaign") {
        sql += " GROUP BY campaign_id, campaign_name, platform ORDER BY SUM(cost_micros) DESC";
      } else if (q.group_by === "platform") {
        sql += " GROUP BY platform ORDER BY platform";
      } else {
        sql += " GROUP BY date ORDER BY date DESC";
      }

      const result = await pool.query(sql, params);

      // Also fetch wasted spend keywords if grouped by date
      let wastedSpend: unknown[] = [];
      if (q.group_by === "date") {
        const wastedResult = await pool.query(
          `SELECT * FROM v_wasted_spend
           WHERE last_date BETWEEN $1 AND $2
           ORDER BY impressions DESC
           LIMIT 50`,
          [dateFrom, dateTo]
        );
        wastedSpend = wastedResult.rows;
      }

      return reply.send({
        data: result.rows,
        meta: {
          date_from: dateFrom,
          date_to: dateTo,
          platform: q.platform,
          rows: result.rows.length,
        },
        wasted_spend_keywords:
          wastedSpend.length > 0 ? wastedSpend : undefined,
      });
    },
  });

  /**
   * GET /performance/summary
   * High-level KPI summary for a date range.
   */
  app.get<{
    Querystring: { date_from?: string; date_to?: string };
  }>("/performance/summary", {
    handler: async (request, reply) => {
      const dateFrom =
        request.query.date_from ??
        getIsoDate(new Date(Date.now() - 30 * 86_400_000));
      const dateTo = request.query.date_to ?? getIsoDate(new Date());

      const result = await pool.query(
        `
        SELECT
          platform,
          SUM(impressions) AS impressions,
          SUM(clicks) AS clicks,
          SUM(cost_micros) AS cost_micros,
          SUM(conversions) AS conversions,
          SUM(conversion_value_micros) AS conversion_value_micros,
          CASE WHEN SUM(cost_micros) > 0
               THEN SUM(conversion_value_micros)::float / SUM(cost_micros) ELSE 0 END AS roas,
          CASE WHEN SUM(conversions) > 0
               THEN SUM(cost_micros)::float / SUM(conversions) ELSE NULL END AS cpa_micros,
          CASE WHEN SUM(impressions) > 0
               THEN SUM(clicks)::float / SUM(impressions) * 100 ELSE 0 END AS ctr_pct
        FROM v_unified_perf
        WHERE date BETWEEN $1 AND $2
        GROUP BY platform
        `,
        [dateFrom, dateTo]
      );

      return reply.send({
        date_from: dateFrom,
        date_to: dateTo,
        by_platform: result.rows,
      });
    },
  });
}

function getIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
