/**
 * Intent routes
 *
 * GET /intent/surging  — Bombora + 6sense merged intent topics with topic velocity
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";

const SurgingQuerySchema = z.object({
  min_score: z.coerce.number().min(0).max(100).default(50),
  source: z.enum(["bombora", "sixsense", "all"]).default("all"),
  topic_ids: z.string().optional(), // comma-separated
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
  days: z.coerce.number().int().min(1).max(90).default(30),
});

export async function intentRoutes(app: FastifyInstance): Promise<void> {
  /**
   * GET /intent/surging
   * Returns accounts with active intent signals, merged from Bombora and 6sense.
   * Includes computed topic velocity (7d and 30d moving average).
   *
   * Query params:
   *   min_score  — minimum surge score (0–100, default 50)
   *   source     — bombora | sixsense | all
   *   topic_ids  — comma-separated topic IDs to filter
   *   limit      — max results (default 100)
   *   days       — look-back window in days (default 30)
   */
  app.get("/intent/surging", async (req, reply) => {
    const query = SurgingQuerySchema.safeParse(req.query);
    if (!query.success) {
      return reply.status(400).send({ error: "Invalid query params", details: query.error.flatten() });
    }

    const { min_score, source, topic_ids, limit, offset, days } = query.data;
    const topicFilter = topic_ids ? topic_ids.split(",").map((t) => t.trim()) : null;

    const result = await pool.query(
      `SELECT
         a.domain,
         a.name AS company_name,
         a.country,
         s.score AS icp_score,
         s.tier,
         json_agg(
           json_build_object(
             'topic_id', it.topic_id,
             'topic_name', it.topic_name,
             'surge_score', it.surge_score,
             'source', it.source,
             'topic_velocity_7d', v.velocity_7d,
             'topic_velocity_30d', v.velocity_30d,
             'trend', v.trend,
             'detected_at', it.detected_at
           ) ORDER BY it.surge_score DESC
         ) AS intent_topics,
         MAX(it.detected_at) AS latest_signal_at,
         COUNT(DISTINCT it.topic_id) AS matched_topic_count
       FROM intent_scores it
       JOIN accounts a ON a.id = it.account_id
       LEFT JOIN LATERAL (
         SELECT score, tier FROM icp_scores WHERE account_id = a.id ORDER BY scored_at DESC LIMIT 1
       ) s ON true
       LEFT JOIN intent_topic_velocity v ON v.topic_id = it.topic_id
       WHERE it.surge_score >= $1
         AND it.detected_at >= NOW() - ($5 || ' days')::INTERVAL
         AND a.opt_out_at IS NULL
         AND ($2 = 'all' OR it.source = $2)
         AND ($3::text[] IS NULL OR it.topic_id = ANY($3::text[]))
       GROUP BY a.id, a.domain, a.name, a.country, s.score, s.tier
       ORDER BY MAX(it.surge_score) DESC, MAX(it.detected_at) DESC
       LIMIT $4 OFFSET $6`,
      [min_score, source, topicFilter, limit, days, offset]
    );

    // Compute merged intent score: max of Bombora + 6sense when both present
    const accounts = result.rows.map((row) => ({
      ...row,
      merged_intent_score: computeMergedIntentScore(row.intent_topics),
    }));

    return reply.send({
      total: accounts.length,
      offset,
      limit,
      filters: { min_score, source, days },
      accounts,
    });
  });

  /**
   * GET /intent/topics
   * Lists all configured intent topics with their current velocity metrics.
   */
  app.get("/intent/topics", async (_req, reply) => {
    const result = await pool.query(
      `SELECT
         t.topic_id,
         t.topic_name,
         t.source,
         t.created_at,
         v.velocity_7d,
         v.velocity_30d,
         v.trend,
         v.account_count,
         v.computed_at
       FROM intent_topics t
       LEFT JOIN intent_topic_velocity v ON v.topic_id = t.topic_id
       ORDER BY v.velocity_7d DESC NULLS LAST`
    );

    return reply.send({ topics: result.rows });
  });
}

/** Merge Bombora + 6sense intent scores: weighted average, bias toward higher signal */
function computeMergedIntentScore(topics: Array<{ surge_score: number; source: string }>): number {
  if (!topics || topics.length === 0) return 0;
  const maxScore = Math.max(...topics.map((t) => t.surge_score));
  const avgScore = topics.reduce((sum, t) => sum + t.surge_score, 0) / topics.length;
  // 70% weight on max signal, 30% on breadth (average)
  return Math.round(maxScore * 0.7 + avgScore * 0.3);
}
