/**
 * ICP Scorer Worker
 *
 * Queue: icp-scorer
 * Trigger: after Cognism enrichment, after 6sense/Bombora sync, on-demand
 *
 * For each domain:
 *   1. Load account firmographics, tech stack, intent signals, engagement data
 *   2. Run composite ICP score (icp-score.ts)
 *   3. Write result to icp_scores table
 *   4. Update accounts.tier for fast querying
 */

import { Worker, type Job } from "bullmq";
import { redis } from "../redis.js";
import { pool } from "../db.js";
import { computeIcpScore } from "../lib/icp-score.js";
import { logger } from "../lib/logger.js";
import { config } from "../config.js";
import type {
  FirmographicSignal,
  IntentSignal,
  TechnographicSignal,
  EngagementSignal,
} from "../lib/icp-score.js";

interface ScorerJob {
  domain: string;
}

// ICP target tech stack — update per your product category
const TARGET_TECH = ["salesforce", "hubspot", "marketo", "outreach", "salesloft", "gong"];
// Competitor tech — accounts using these are displacement opportunities
const COMPETITOR_TECH = ["demandbase", "6sense", "terminus", "rollworks"];

export function startIcpScorerWorker(): Worker {
  const worker = new Worker<ScorerJob>(
    "icp-scorer",
    async (job: Job<ScorerJob>) => {
      const { domain } = job.data;

      // Load all signals in parallel
      const [accountRow, intentRow, sixsenseRow, engagementRow] = await Promise.all([
        pool.query(
          `SELECT id, employee_count, revenue_usd, industry, country, technologies FROM accounts WHERE domain = $1`,
          [domain]
        ),
        pool.query(
          `SELECT topic_id, topic_name, surge_score, source
           FROM intent_scores
           WHERE account_id = (SELECT id FROM accounts WHERE domain = $1)
             AND detected_at >= NOW() - INTERVAL '30 days'
           ORDER BY surge_score DESC`,
          [domain]
        ),
        pool.query(
          `SELECT buying_stage, intent_score, engagement_score
           FROM sixsense_account_data
           WHERE account_id = (SELECT id FROM accounts WHERE domain = $1)`,
          [domain]
        ),
        pool.query(
          `-- Compute first-party engagement proxy from enrichment recency + people coverage
           SELECT
             COUNT(DISTINCT p.id)::int AS contact_count,
             MAX(a.updated_at) AS last_enriched_at
           FROM accounts a
           LEFT JOIN people p ON p.account_id = a.id AND p.do_not_contact = false
           WHERE a.domain = $1`,
          [domain]
        ),
      ]);

      const account = accountRow.rows[0];
      if (!account) {
        logger.warn({ domain }, "[ICP_WORKER] Account not found");
        return;
      }

      const intentSignals = intentRow.rows;
      const sixsenseData = sixsenseRow.rows[0];
      const engagementData = engagementRow.rows[0];

      // Build scoring input
      const firmographic: FirmographicSignal = {
        employee_count: account.employee_count,
        revenue_usd: account.revenue_usd,
        industry: account.industry,
        country: account.country,
      };

      const bomboraSurge = intentSignals
        .filter((r: { source: string; surge_score: number }) => r.source === "bombora")
        .reduce((max: number, r: { surge_score: number }) => Math.max(max, r.surge_score), 0) || null;

      const intent: IntentSignal = {
        bombora_surge: bomboraSurge,
        sixsense_stage: sixsenseData?.buying_stage ?? null,
        matched_topic_count: intentSignals.length,
      };

      const techStack: string[] = account.technologies ?? [];

      const technographic: TechnographicSignal = {
        tech_stack: techStack,
        target_tech: TARGET_TECH,
        competitor_tech: COMPETITOR_TECH,
      };

      // Engagement proxy: contact_count as session proxy, last_enriched_at as recency
      const contactCount = engagementData?.contact_count ?? 0;
      const engagement: EngagementSignal = {
        page_score: Math.min(30, contactCount * 3), // rough proxy
        session_count: contactCount,
        last_engagement_at: engagementData?.last_enriched_at?.toISOString() ?? null,
      };

      const result = computeIcpScore({ firmographic, intent, technographic, engagement });

      // Persist score
      await pool.query(
        `INSERT INTO icp_scores (account_id, score, tier, breakdown, rationale, scored_at)
         VALUES ((SELECT id FROM accounts WHERE domain = $1), $2, $3, $4, $5, NOW())`,
        [domain, result.score, result.tier, JSON.stringify(result.breakdown), result.rationale]
      );

      // Update accounts.tier for fast hot-account queries
      await pool.query(
        `UPDATE accounts SET tier = $1, updated_at = NOW() WHERE domain = $2`,
        [result.tier, domain]
      );

      logger.debug(
        { domain, score: result.score, tier: result.tier },
        "[ICP_WORKER] Score computed"
      );
    },
    {
      connection: redis,
      concurrency: 10, // Scoring is CPU-bound only, no API calls
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, domain: job?.data.domain, error: err.message }, "[ICP_WORKER] Job failed");
  });

  logger.info("[ICP_WORKER] Worker started");
  return worker;
}
