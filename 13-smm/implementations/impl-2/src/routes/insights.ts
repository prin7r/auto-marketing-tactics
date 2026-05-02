/**
 * GET /insights/daily — daily performance rollup from Postgres views
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { getPool } from "../lib/db.js";

const insightsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  days: z.coerce.number().int().min(1).max(90).default(7),
});

export async function insightsRoutes(app: FastifyInstance) {
  app.get("/insights/daily", async (request, reply) => {
    const query = insightsQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ error: query.error.flatten() });
    }

    const { date, days } = query.data;
    const pool = getPool();

    const endDate = date ? new Date(date) : new Date();
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - days);

    const [postsPerf, engagementByPlatform, sentimentTrend] = await Promise.all([
      pool.query(
        `SELECT * FROM v_posts_perf_daily
         WHERE post_date >= $1 AND post_date <= $2
         ORDER BY post_date DESC`,
        [startDate.toISOString().split("T")[0], endDate.toISOString().split("T")[0]]
      ),
      pool.query(
        `SELECT * FROM v_engagement_by_platform
         WHERE snapshot_date >= $1 AND snapshot_date <= $2
         ORDER BY snapshot_date DESC`,
        [startDate.toISOString().split("T")[0], endDate.toISOString().split("T")[0]]
      ),
      pool.query(
        `SELECT * FROM v_sentiment_trend
         WHERE mention_date >= $1 AND mention_date <= $2
         ORDER BY mention_date DESC`,
        [startDate.toISOString().split("T")[0], endDate.toISOString().split("T")[0]]
      ),
    ]);

    return {
      period: {
        start: startDate.toISOString().split("T")[0],
        end: endDate.toISOString().split("T")[0],
        days,
      },
      postsPerformance: postsPerf.rows,
      engagementByPlatform: engagementByPlatform.rows,
      sentimentTrend: sentimentTrend.rows,
    };
  });

  app.get("/insights/summary", async (_request, reply) => {
    const pool = getPool();

    const [
      totalPosts,
      totalMentions,
      sentimentBreakdown,
      recentInfluencers,
    ] = await Promise.all([
      pool.query(`SELECT COUNT(*) as count, COUNT(*) FILTER (WHERE status = 'published') as published FROM posts`),
      pool.query(`SELECT COUNT(*) as count FROM mentions WHERE published_at >= NOW() - INTERVAL '7 days'`),
      pool.query(
        `SELECT sentiment, COUNT(*) as count FROM mentions
         WHERE published_at >= NOW() - INTERVAL '7 days'
         GROUP BY sentiment`
      ),
      pool.query(
        `SELECT username, platform, audience_quality_score, approved
         FROM influencers ORDER BY created_at DESC LIMIT 5`
      ),
    ]);

    return {
      posts: totalPosts.rows[0],
      mentionsLast7Days: Number(totalMentions.rows[0].count),
      sentiment: sentimentBreakdown.rows,
      recentInfluencers: recentInfluencers.rows,
    };
  });
}
