/**
 * Scoring routes
 *
 * POST /scoring/recompute  — trigger ICP score recomputation for accounts
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { logger } from "../lib/logger.js";
import { icpScorerQueue } from "../queues.js";

const RecomputeSchema = z.object({
  /** Specific domains to recompute (empty = recompute all stale accounts) */
  domains: z.array(z.string()).max(1000).optional(),
  /** Force recompute even if scored recently */
  force: z.boolean().default(false),
  /** Priority for queue */
  priority: z.enum(["high", "normal"]).default("normal"),
});

export async function scoringRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /scoring/recompute
   * Enqueues ICP score recomputation for specified accounts (or all stale ones).
   * Stale = scored > 24h ago or never scored.
   */
  app.post("/scoring/recompute", async (req, reply) => {
    const body = RecomputeSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Validation failed", details: body.error.flatten() });
    }

    const { domains, force, priority } = body.data;
    const bullPriority = priority === "high" ? 1 : 5;

    let targetDomains: string[];

    if (domains && domains.length > 0) {
      targetDomains = domains.map((d) => d.toLowerCase());
    } else {
      // Find all accounts that need scoring
      const staleCutoff = force ? "99 years" : "24 hours";
      const staleResult = await pool.query(
        `SELECT a.domain FROM accounts a
         LEFT JOIN LATERAL (
           SELECT scored_at FROM icp_scores WHERE account_id = a.id ORDER BY scored_at DESC LIMIT 1
         ) s ON true
         WHERE a.opt_out_at IS NULL
           AND (s.scored_at IS NULL OR s.scored_at < NOW() - $1::INTERVAL)
         LIMIT 1000`,
        [staleCutoff]
      );
      targetDomains = staleResult.rows.map((r: { domain: string }) => r.domain);
    }

    if (targetDomains.length === 0) {
      return reply.send({ message: "No accounts require scoring at this time.", enqueued: 0 });
    }

    const jobs = await Promise.all(
      targetDomains.map((domain) =>
        icpScorerQueue.add(
          "score",
          { domain },
          { priority: bullPriority, jobId: `score:${domain}`, removeOnComplete: 200 }
        )
      )
    );

    logger.info({ count: jobs.length }, "[SCORING] Recompute jobs enqueued");

    return reply.status(202).send({
      enqueued: jobs.length,
      domains: targetDomains,
      message: "Scoring jobs enqueued.",
    });
  });

  /**
   * GET /scoring/summary
   * Returns tier distribution across all scored accounts.
   */
  app.get("/scoring/summary", async (_req, reply) => {
    const result = await pool.query(
      `WITH latest_scores AS (
         SELECT DISTINCT ON (account_id) account_id, score, tier, scored_at
         FROM icp_scores ORDER BY account_id, scored_at DESC
       )
       SELECT
         tier,
         COUNT(*) AS account_count,
         ROUND(AVG(score), 1) AS avg_score,
         ROUND(MIN(score), 1) AS min_score,
         ROUND(MAX(score), 1) AS max_score
       FROM latest_scores
       GROUP BY tier
       ORDER BY
         CASE tier WHEN 'HOT' THEN 1 WHEN 'WARM' THEN 2 ELSE 3 END`
    );

    const totalResult = await pool.query(
      `SELECT COUNT(*) AS total FROM accounts WHERE opt_out_at IS NULL`
    );

    return reply.send({
      total_accounts: parseInt(String(totalResult.rows[0]?.total ?? "0"), 10),
      tiers: result.rows,
    });
  });

  /**
   * GET /scoring/:domain
   * Returns ICP score history for a domain (last 10 scorings).
   */
  app.get<{ Params: { domain: string } }>("/scoring/:domain", async (req, reply) => {
    const domain = req.params.domain.toLowerCase();

    const result = await pool.query(
      `SELECT s.score, s.tier, s.breakdown, s.rationale, s.scored_at
       FROM icp_scores s
       JOIN accounts a ON a.id = s.account_id
       WHERE a.domain = $1
       ORDER BY s.scored_at DESC
       LIMIT 10`,
      [domain]
    );

    if (result.rowCount === 0) {
      return reply.status(404).send({ error: `No scores found for domain: ${domain}` });
    }

    return reply.send({ domain, history: result.rows });
  });
}
