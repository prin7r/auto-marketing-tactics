import { FastifyInstance } from "fastify";
import { z } from "zod";
import { getDb } from "../lib/db.js";

const querySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(30),
  platform: z.string().optional(),
  postId: z.string().optional(),
});

export async function engagementRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /engagement
   * Unified metrics per platform, aggregated over the requested window.
   * Uses the v_thought_lead_score view for weighted scoring.
   */
  app.get("/engagement", async (req, reply) => {
    const query = querySchema.safeParse(req.query);
    if (!query.success) {
      return reply.status(400).send({ error: "Invalid query params", details: query.error.flatten() });
    }

    const { days, platform, postId } = query.data;
    const db = await getDb();

    // Per-platform summary
    const platformQuery = `
      SELECT
        e.platform,
        SUM(e.impressions) AS total_impressions,
        SUM(e.clicks) AS total_clicks,
        SUM(e.likes) AS total_likes,
        SUM(e.comments) AS total_comments,
        SUM(e.shares) AS total_shares,
        COUNT(DISTINCT e.post_id) AS post_count,
        AVG(
          (e.likes * 2 + e.comments * 5 + e.shares * 3 + e.clicks * 1)::float /
          NULLIF(e.impressions, 0) * 100
        ) AS avg_engagement_rate_pct
      FROM engagement_daily e
      WHERE e.date >= NOW() - $1 * INTERVAL '1 day'
        AND ($2::text IS NULL OR e.platform = $2)
        AND ($3::uuid IS NULL OR e.post_id = $3::uuid)
      GROUP BY e.platform
      ORDER BY total_likes DESC
    `;

    const { rows: platformStats } = await db.query(platformQuery, [days, platform ?? null, postId ?? null]);

    // Top posts by thought-leadership score
    const topPostsQuery = `
      SELECT * FROM v_thought_lead_score
      WHERE days_window = $1
      ORDER BY thought_lead_score DESC
      LIMIT 10
    `;
    let topPosts: unknown[] = [];
    try {
      const { rows } = await db.query(topPostsQuery, [days]);
      topPosts = rows;
    } catch {
      // View may not exist yet — degrade gracefully
    }

    return reply.send({
      windowDays: days,
      platformStats,
      topPosts,
      generatedAt: new Date().toISOString(),
    });
  });

  /**
   * GET /engagement/post/:postId — per-post breakdown across platforms
   */
  app.get<{ Params: { postId: string } }>("/engagement/post/:postId", async (req, reply) => {
    const { postId } = req.params;
    const db = await getDb();

    const { rows } = await db.query(
      `SELECT platform, date, impressions, clicks, likes, comments, shares
       FROM engagement_daily
       WHERE post_id = $1
       ORDER BY date DESC, platform`,
      [postId]
    );

    return reply.send({ postId, engagement: rows });
  });
}
