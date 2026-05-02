/**
 * account-scorer.ts
 * Composite ABM account scoring: ICP fit (30%) + Bombora intent (25%) +
 * 6sense buying stage (20%) + website engagement (15%) + tech stack match (10%)
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/account-scorer.ts
 *   # or from Node: tsx ai-scripts/account-scorer.ts
 *
 * Dependencies: openai (for embedding-based ICP match), pg (Postgres write-back)
 */

import OpenAI from "npm:openai@^4.52.0";
import { Client as PgClient } from "npm:pg@^8.12.0";

// ── Types ──────────────────────────────────────────────────────────────────

export interface AccountRecord {
  domain: string;
  company_name: string;
  employee_count?: number;
  industry?: string;
  technologies?: string[];
  annual_revenue?: string;
  bombora_surge_score?: number;
  bombora_topics?: string[];
  sixsense_buying_stage?: string;
  sixsense_score?: number;
  website_engagement_score?: number; // 0-100, from Leadfeeder/first-party
  icp_embedding_similarity?: number; // 0-1, from icp-embedder.ts
}

export interface ScoreBreakdown {
  icp_fit: number; // 0-100
  bombora_intent: number; // 0-100
  sixsense_stage: number; // 0-100
  web_engagement: number; // 0-100
  tech_match: number; // 0-100
  composite: number; // 0-100 (weighted)
}

export interface ScoredAccount extends AccountRecord {
  scoring: ScoreBreakdown;
  tier: "HOT" | "WARM" | "COLD";
  tier_reason: string;
}

// ── Config ─────────────────────────────────────────────────────────────────

const CONFIG = {
  HOT_THRESHOLD: parseInt(Deno.env.get("HOT_SCORE_THRESHOLD") ?? "70"),
  WARM_THRESHOLD: parseInt(Deno.env.get("WARM_SCORE_THRESHOLD") ?? "40"),
  ICP_INDUSTRIES: (Deno.env.get("ICP_INDUSTRIES") ?? "fintech,insurtech,proptech,saas,software").split(","),
  ICP_MIN_EMPLOYEES: parseInt(Deno.env.get("ICP_MIN_EMPLOYEES") ?? "50"),
  ICP_MAX_EMPLOYEES: parseInt(Deno.env.get("ICP_MAX_EMPLOYEES") ?? "2000"),
  COMPETITOR_TECHNOLOGIES: (Deno.env.get("COMPETITOR_TECHNOLOGIES") ?? "").split(",").filter(Boolean),
  COMPLEMENTARY_TECHNOLOGIES: (Deno.env.get("COMPLEMENTARY_TECHNOLOGIES") ?? "").split(",").filter(Boolean),
  DATABASE_URL: Deno.env.get("DATABASE_URL") ?? "",
  // Score weights — must sum to 1.0
  WEIGHTS: {
    icp_fit: 0.30,
    bombora_intent: 0.25,
    sixsense_stage: 0.20,
    web_engagement: 0.15,
    tech_match: 0.10,
  },
};

// ── ICP Firmographic Fit Scorer ────────────────────────────────────────────

/**
 * Score 0-100 based on firmographic ICP match rules.
 * For full semantic ICP matching, call icp-embedder.ts first and pass
 * `icp_embedding_similarity` (0-1) into the account record.
 */
export function scoreIcpFit(account: AccountRecord): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  // ── Embedding similarity (highest weight when available) ──────────────
  if (account.icp_embedding_similarity !== undefined) {
    const embScore = Math.round(account.icp_embedding_similarity * 100);
    score += embScore * 0.6; // embedding contributes 60% of ICP score
    if (embScore >= 70) reasons.push(`semantic_match:${embScore}`);
  }

  // ── Industry match ────────────────────────────────────────────────────
  const industry = (account.industry ?? "").toLowerCase();
  const industryMatch = CONFIG.ICP_INDUSTRIES.some(
    (icp) => industry.includes(icp.toLowerCase().trim())
  );
  if (industryMatch) {
    score += account.icp_embedding_similarity !== undefined ? 15 : 40;
    reasons.push(`industry:${account.industry}`);
  } else if (industry.includes("technology") || industry.includes("software")) {
    score += 10;
    reasons.push("industry:adjacent_tech");
  }

  // ── Employee count ─────────────────────────────────────────────────────
  const emp = account.employee_count ?? 0;
  if (emp > 0) {
    if (emp >= CONFIG.ICP_MIN_EMPLOYEES && emp <= CONFIG.ICP_MAX_EMPLOYEES) {
      score += account.icp_embedding_similarity !== undefined ? 15 : 40;
      reasons.push(`size:${emp}_in_range`);
    } else if (emp > CONFIG.ICP_MAX_EMPLOYEES) {
      // Enterprise company — not excluded, but lower fit
      score += 5;
      reasons.push(`size:${emp}_enterprise`);
    }
  }

  return { score: Math.min(Math.round(score), 100), reasons };
}

// ── Bombora Intent Scorer ──────────────────────────────────────────────────

/**
 * Normalize Bombora surge score (0-100) with topic relevance boost.
 * Bombora scores come from Cognism Intent API or direct Bombora co-op.
 */
export function scoreBomboraIntent(account: AccountRecord): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = account.bombora_surge_score ?? 0;

  // If topics are present, check relevance to our category keywords
  const RELEVANT_KEYWORDS = [
    "crm", "sales engagement", "marketing automation", "abm", "account based",
    "intent data", "lead generation", "outbound", "pipeline", "revenue operations"
  ];

  const topics = account.bombora_topics ?? [];
  const relevantTopics = topics.filter((topic) =>
    RELEVANT_KEYWORDS.some((kw) => topic.toLowerCase().includes(kw))
  );

  if (relevantTopics.length > 0) {
    score = Math.min(score + relevantTopics.length * 5, 100);
    reasons.push(`topics:${relevantTopics.slice(0, 3).join(",")}`);
  }

  if (score > 0) {
    reasons.push(`surge:${account.bombora_surge_score ?? 0}`);
  }

  return { score: Math.round(score), reasons };
}

// ── 6sense Buying Stage Scorer ─────────────────────────────────────────────

/**
 * Map 6sense buying stage enum to 0-100 score.
 * 6sense stages: Awareness → Consideration → Decision → Purchase
 */
export function score6SenseStage(account: AccountRecord): { score: number; reasons: string[] } {
  const stage = (account.sixsense_buying_stage ?? "Unknown").toLowerCase();
  const STAGE_SCORES: Record<string, number> = {
    purchase: 100,
    decision: 90,
    consideration: 60,
    awareness: 30,
    aware: 30,
    unknown: 10,
    none: 0,
  };

  const stageScore = STAGE_SCORES[stage] ?? STAGE_SCORES.unknown;

  // Boost with 6sense proprietary account score (0-100) if available
  const sixsenseBoost = (account.sixsense_score ?? 0) * 0.1;
  const finalScore = Math.min(Math.round(stageScore + sixsenseBoost), 100);

  return {
    score: finalScore,
    reasons: [`6sense_stage:${stage}`, ...(account.sixsense_score ? [`6sense_score:${account.sixsense_score}`] : [])],
  };
}

// ── Web Engagement Scorer ──────────────────────────────────────────────────

/**
 * Score based on website engagement signals from Leadfeeder/first-party.
 * website_engagement_score is pre-computed in Workflow 1 (Leadfeeder data).
 */
export function scoreWebEngagement(account: AccountRecord): { score: number; reasons: string[] } {
  const engScore = account.website_engagement_score ?? 0;
  return {
    score: Math.min(Math.round(engScore), 100),
    reasons: engScore > 0 ? [`web_engagement:${engScore}`] : [],
  };
}

// ── Tech Stack Match Scorer ────────────────────────────────────────────────

/**
 * Score based on Apollo tech stack data.
 * Competitor tech → high displacement signal.
 * Complementary tech → integration readiness signal.
 */
export function scoreTechMatch(account: AccountRecord): { score: number; reasons: string[] } {
  const techs = (account.technologies ?? []).map((t) => t.toLowerCase());
  const reasons: string[] = [];
  let score = 0;

  // Competitor tech detected → high intent to switch
  const competitorMatches = techs.filter((tech) =>
    CONFIG.COMPETITOR_TECHNOLOGIES.some((c) => tech.includes(c.toLowerCase().trim()))
  );
  if (competitorMatches.length > 0) {
    score += Math.min(competitorMatches.length * 30, 70);
    reasons.push(`competitor_tech:${competitorMatches.slice(0, 2).join(",")}`);
  }

  // Complementary tech → integration play
  const complementaryMatches = techs.filter((tech) =>
    CONFIG.COMPLEMENTARY_TECHNOLOGIES.some((c) => tech.includes(c.toLowerCase().trim()))
  );
  if (complementaryMatches.length > 0) {
    score += Math.min(complementaryMatches.length * 15, 30);
    reasons.push(`complementary_tech:${complementaryMatches.slice(0, 2).join(",")}`);
  }

  return { score: Math.min(Math.round(score), 100), reasons };
}

// ── Composite Scorer ───────────────────────────────────────────────────────

export function computeCompositeScore(account: AccountRecord): ScoredAccount {
  const icp = scoreIcpFit(account);
  const bombora = scoreBomboraIntent(account);
  const sixsense = score6SenseStage(account);
  const web = scoreWebEngagement(account);
  const tech = scoreTechMatch(account);

  const composite = Math.round(
    icp.score * CONFIG.WEIGHTS.icp_fit +
    bombora.score * CONFIG.WEIGHTS.bombora_intent +
    sixsense.score * CONFIG.WEIGHTS.sixsense_stage +
    web.score * CONFIG.WEIGHTS.web_engagement +
    tech.score * CONFIG.WEIGHTS.tech_match
  );

  const tier: "HOT" | "WARM" | "COLD" =
    composite >= CONFIG.HOT_THRESHOLD ? "HOT" :
    composite >= CONFIG.WARM_THRESHOLD ? "WARM" : "COLD";

  const tierReason = [
    ...icp.reasons.map((r) => `icp:${r}`),
    ...bombora.reasons.map((r) => `intent:${r}`),
    ...sixsense.reasons,
    ...web.reasons,
    ...tech.reasons,
  ].slice(0, 6).join(" | ");

  return {
    ...account,
    scoring: {
      icp_fit: icp.score,
      bombora_intent: bombora.score,
      sixsense_stage: sixsense.score,
      web_engagement: web.score,
      tech_match: tech.score,
      composite,
    },
    tier,
    tier_reason: tierReason,
  };
}

// ── Batch Scoring + Postgres Write-back ──────────────────────────────────

export async function batchScoreAndWrite(accounts: AccountRecord[]): Promise<ScoredAccount[]> {
  const scored = accounts.map(computeCompositeScore);

  if (!CONFIG.DATABASE_URL) {
    console.warn("[ABM_SCORER] DATABASE_URL not set — skipping Postgres write-back");
    return scored;
  }

  const client = new PgClient({ connectionString: CONFIG.DATABASE_URL });
  await client.connect();

  let written = 0;
  for (const account of scored) {
    try {
      await client.query(
        `UPDATE accounts
         SET tier = $1,
             composite_score = $2,
             score_breakdown = $3,
             tier_reason = $4,
             last_scored_at = NOW()
         WHERE domain = $5`,
        [
          account.tier,
          account.scoring.composite,
          JSON.stringify(account.scoring),
          account.tier_reason,
          account.domain,
        ]
      );
      written++;
    } catch (err) {
      console.error(`[ABM_SCORER] Failed to write score for ${account.domain}:`, err);
    }
  }

  await client.end();
  console.info(`[ABM_SCORER] Scored ${scored.length} accounts, wrote ${written} to Postgres`);
  return scored;
}

// ── CLI entrypoint ─────────────────────────────────────────────────────────

if (import.meta.main) {
  // Example: read accounts from stdin JSON or from Postgres accounts table
  const client = new PgClient({ connectionString: CONFIG.DATABASE_URL });
  await client.connect();

  const { rows } = await client.query<AccountRecord>(`
    SELECT domain, company_name, employee_count, industry,
           technologies, bombora_surge_score, bombora_topics,
           sixsense_buying_stage, sixsense_score
    FROM accounts
    WHERE last_seen_at >= NOW() - INTERVAL '24 hours'
    ORDER BY last_seen_at DESC
  `);
  await client.end();

  console.info(`[ABM_SCORER] Processing ${rows.length} accounts`);
  const scored = await batchScoreAndWrite(rows);

  const summary = {
    total: scored.length,
    hot: scored.filter((a) => a.tier === "HOT").length,
    warm: scored.filter((a) => a.tier === "WARM").length,
    cold: scored.filter((a) => a.tier === "COLD").length,
    avg_composite: Math.round(
      scored.reduce((sum, a) => sum + a.scoring.composite, 0) / (scored.length || 1)
    ),
  };
  console.info("[ABM_SCORER] Summary:", JSON.stringify(summary, null, 2));
}
