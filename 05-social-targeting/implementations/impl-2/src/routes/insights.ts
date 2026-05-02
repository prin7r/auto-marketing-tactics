import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { getPool } from "../db.js";

const dailyInsightsQuery = z.object({
  date_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  date_to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  platform: z.enum(["meta", "vk", "telegram", "linkedin", "tiktok", "all"]).default("all"),
  campaign_id: z.string().uuid().optional(),
});

export const insightsRoutes: FastifyPluginAsync = async (app) => {
  // GET /insights/daily — unified platform performance
  app.get("/daily", async (req, reply) => {
    const query = dailyInsightsQuery.safeParse(req.query);
    if (!query.success) {
      return reply.status(400).send({ error: query.error.flatten() });
    }

    const { date_from, date_to, platform, campaign_id } = query.data;
    const pool = getPool();

    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (date_from) {
      conditions.push(`date >= $${paramIdx++}`);
      params.push(date_from);
    }
    if (date_to) {
      conditions.push(`date <= $${paramIdx++}`);
      params.push(date_to);
    }
    if (platform !== "all") {
      conditions.push(`platform = $${paramIdx++}`);
      params.push(platform);
    }
    if (campaign_id) {
      conditions.push(`campaign_id = $${paramIdx++}`);
      params.push(campaign_id);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    // Use the unified view
    const rows = await pool.query(
      `SELECT date, platform, campaign_id, campaign_name,
              impressions, clicks, spend_usd, conversions,
              CASE WHEN clicks > 0 THEN spend_usd / clicks ELSE NULL END AS cpc,
              CASE WHEN impressions > 0 THEN (clicks::float / impressions) * 100 ELSE NULL END AS ctr_pct,
              CASE WHEN conversions > 0 THEN spend_usd / conversions ELSE NULL END AS cpa,
              CASE WHEN spend_usd > 0 THEN (revenue_usd / spend_usd) ELSE NULL END AS roas
       FROM v_unified_social_perf
       ${where}
       ORDER BY date DESC, spend_usd DESC
       LIMIT 500`,
      params
    );

    // Aggregate totals
    const totals = rows.rows.reduce(
      (acc, r) => ({
        impressions: acc.impressions + Number(r.impressions ?? 0),
        clicks: acc.clicks + Number(r.clicks ?? 0),
        spend_usd: acc.spend_usd + Number(r.spend_usd ?? 0),
        conversions: acc.conversions + Number(r.conversions ?? 0),
        revenue_usd: acc.revenue_usd + Number(r.revenue_usd ?? 0),
      }),
      { impressions: 0, clicks: 0, spend_usd: 0, conversions: 0, revenue_usd: 0 }
    );

    return reply.send({
      data: rows.rows,
      totals: {
        ...totals,
        cpc: totals.clicks > 0 ? totals.spend_usd / totals.clicks : null,
        ctr_pct:
          totals.impressions > 0
            ? (totals.clicks / totals.impressions) * 100
            : null,
        cpa: totals.conversions > 0 ? totals.spend_usd / totals.conversions : null,
        roas: totals.spend_usd > 0 ? totals.revenue_usd / totals.spend_usd : null,
      },
      filters: { date_from, date_to, platform, campaign_id },
    });
  });
};
