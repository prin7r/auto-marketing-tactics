/**
 * Accounts routes
 *
 * POST /accounts/enrich  — batch domain → firmographics enrichment
 * GET  /accounts/:domain — get account record with latest ICP score
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { logger } from "../lib/logger.js";
import { enrichAccountQueue } from "../queues.js";

const EnrichRequestSchema = z.object({
  domains: z
    .array(z.string().min(3).max(253))
    .min(1)
    .max(500, "Maximum 500 domains per batch request"),
  priority: z.enum(["high", "normal", "low"]).default("normal"),
});

export async function accountRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /accounts/enrich
   * Enqueues batch enrichment jobs for provided domains.
   * Enrichment runs via BullMQ → cognism-enrich.worker.ts
   */
  app.post("/accounts/enrich", async (req, reply) => {
    const body = EnrichRequestSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Validation failed", details: body.error.flatten() });
    }

    const { domains, priority } = body.data;
    const bullPriority = priority === "high" ? 1 : priority === "normal" ? 5 : 10;

    // Dedup against already-queued domains
    const jobs = await Promise.all(
      domains.map((domain) =>
        enrichAccountQueue.add(
          "enrich",
          { domain: domain.toLowerCase().replace(/^https?:\/\//i, "") },
          { priority: bullPriority, jobId: `enrich:${domain}`, removeOnComplete: 500 }
        )
      )
    );

    logger.info({ count: jobs.length, priority }, "[ACCOUNTS] Enrich batch enqueued");

    return reply.status(202).send({
      enqueued: jobs.length,
      domains,
      message: "Enrichment jobs queued. Check /accounts/:domain for results as they complete.",
    });
  });

  /**
   * GET /accounts/:domain
   * Returns the enriched account record with ICP score breakdown.
   */
  app.get<{ Params: { domain: string } }>("/accounts/:domain", async (req, reply) => {
    const domain = req.params.domain.toLowerCase();

    const result = await pool.query(
      `SELECT
         a.id, a.domain, a.name, a.industry, a.employee_count, a.revenue_usd,
         a.country, a.technologies, a.linkedin_url, a.created_at, a.updated_at,
         a.opt_out_at,
         s.score, s.tier, s.breakdown, s.rationale, s.scored_at,
         COALESCE(
           json_agg(
             json_build_object(
               'topic_id', it.topic_id,
               'topic_name', it.topic_name,
               'surge_score', it.surge_score,
               'source', it.source,
               'detected_at', it.detected_at
             ) ORDER BY it.surge_score DESC
           ) FILTER (WHERE it.id IS NOT NULL), '[]'
         ) AS intent_topics
       FROM accounts a
       LEFT JOIN LATERAL (
         SELECT * FROM icp_scores WHERE account_id = a.id ORDER BY scored_at DESC LIMIT 1
       ) s ON true
       LEFT JOIN intent_scores it ON it.account_id = a.id
         AND it.detected_at >= NOW() - INTERVAL '30 days'
       WHERE a.domain = $1
       GROUP BY a.id, s.score, s.tier, s.breakdown, s.rationale, s.scored_at`,
      [domain]
    );

    if (result.rowCount === 0) {
      return reply.status(404).send({ error: `Account not found: ${domain}` });
    }

    const row = result.rows[0];

    // GDPR: include opt-out status in response for transparency
    return reply.send({
      ...row,
      opt_out: row.opt_out_at !== null,
      opt_out_at: row.opt_out_at ?? undefined,
    });
  });

  /**
   * POST /accounts/:domain/opt-out
   * Honor opt-out requests (GDPR Art. 21 / CCPA). Marks account as opted out —
   * stops all enrichment, scoring, and outreach for this domain.
   */
  app.post<{ Params: { domain: string } }>("/accounts/:domain/opt-out", async (req, reply) => {
    const domain = req.params.domain.toLowerCase();

    await pool.query(
      `UPDATE accounts SET opt_out_at = NOW(), updated_at = NOW() WHERE domain = $1`,
      [domain]
    );

    logger.info({ domain }, "[ACCOUNTS] Opt-out recorded");
    return reply.send({ domain, opted_out: true, message: "Domain marked as opted out. All processing halted." });
  });
}
