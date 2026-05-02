/**
 * ICP Scoring Formula — Composite account fitness 0–100
 *
 * GDPR/CCPA: B2B legitimate interest basis (Recital 47). All data relates to
 * companies and business roles, not private individuals. Opt-out honored via
 * `accounts.opt_out_at` flag; opted-out accounts are excluded from scoring,
 * enrichment, and all outreach. Documented in privacy runbook.
 *
 * Score components (weights sum to 1.0, configurable via env):
 *   firmographic  — company size, industry, revenue fit vs. ICP targets
 *   intent        — Bombora surge score + 6sense buying-stage mapping
 *   technographic — tech stack match (competitor/complementary detection)
 *   engagement    — first-party website engagement depth × recency
 *   recency       — days since last intent signal or engagement (decay)
 */

import { config } from "../config.js";

// ─── Input types ──────────────────────────────────────────────────────────────

export interface FirmographicSignal {
  /** Number of employees (null → unknown → penalised) */
  employee_count: number | null;
  /** Annual revenue USD (null → unknown → neutral) */
  revenue_usd: number | null;
  /** SIC/NAICS primary industry label */
  industry: string | null;
  /** Country ISO2 */
  country: string | null;
}

export interface IntentSignal {
  /** Bombora surge score 0–100 (null → no data) */
  bombora_surge: number | null;
  /** 6sense buying stage: "awareness"|"consideration"|"decision"|"purchase"|null */
  sixsense_stage: string | null;
  /** Number of matched intent topics in the last 30 days */
  matched_topic_count: number;
}

export interface TechnographicSignal {
  /** Detected technologies in use (Apollo tech stack) */
  tech_stack: string[];
  /** Tech that overlaps with your ideal ICP stack (configure here) */
  target_tech: string[];
  /** Competitor technologies — accounts using these are displacement targets */
  competitor_tech: string[];
}

export interface EngagementSignal {
  /** Total weighted page score: pricing=3, docs=2, features=1 */
  page_score: number;
  /** Sessions in last 30 days */
  session_count: number;
  /** Last engagement timestamp ISO8601 (null → never engaged) */
  last_engagement_at: string | null;
}

export interface IcpScoreInput {
  firmographic: FirmographicSignal;
  intent: IntentSignal;
  technographic: TechnographicSignal;
  engagement: EngagementSignal;
}

export interface IcpScoreResult {
  /** Composite score 0–100 */
  score: number;
  /** Tier assignment */
  tier: "HOT" | "WARM" | "COLD";
  /** Per-component breakdowns for explainability */
  breakdown: {
    firmographic: number;
    intent: number;
    technographic: number;
    engagement: number;
    recency: number;
  };
  /** Human-readable explanation */
  rationale: string;
}

// ─── Scoring helpers ──────────────────────────────────────────────────────────

const SIXSENSE_STAGE_SCORES: Record<string, number> = {
  purchase: 100,
  decision: 85,
  consideration: 60,
  awareness: 30,
};

/** Compute firmographic fitness 0–100 */
function scoreFirmographic(sig: FirmographicSignal): number {
  let score = 0;

  // Employee count fit (40 pts)
  if (sig.employee_count !== null) {
    const inRange =
      sig.employee_count >= config.ICP_TARGET_EMPLOYEE_MIN &&
      sig.employee_count <= config.ICP_TARGET_EMPLOYEE_MAX;
    if (inRange) {
      score += 40;
    } else if (sig.employee_count > 0) {
      // partial credit for near-range
      const lowerRatio = sig.employee_count / config.ICP_TARGET_EMPLOYEE_MIN;
      const upperRatio = config.ICP_TARGET_EMPLOYEE_MAX / Math.max(sig.employee_count, 1);
      score += Math.min(20, 20 * Math.min(lowerRatio, upperRatio));
    }
  }

  // Industry fit (40 pts)
  if (sig.industry) {
    const targetIndustries = config.ICP_TARGET_INDUSTRIES.split("|").map((i) => i.toLowerCase());
    const industryLower = sig.industry.toLowerCase();
    const exactMatch = targetIndustries.some((t) => industryLower.includes(t) || t.includes(industryLower));
    if (exactMatch) {
      score += 40;
    } else {
      // Partial for tech-adjacent
      const techAdjacent = ["information", "internet", "computer", "digital", "data"];
      if (techAdjacent.some((t) => industryLower.includes(t))) {
        score += 20;
      }
    }
  }

  // Revenue fit (20 pts) — narrow band gets full score
  if (sig.revenue_usd !== null && sig.revenue_usd > 0) {
    const inRange =
      sig.revenue_usd >= config.ICP_TARGET_REVENUE_MIN_USD &&
      sig.revenue_usd <= config.ICP_TARGET_REVENUE_MAX_USD;
    if (inRange) {
      score += 20;
    } else {
      score += 5; // some revenue data = better than none
    }
  }

  return Math.min(100, score);
}

/** Compute intent fitness 0–100 */
function scoreIntent(sig: IntentSignal): number {
  let score = 0;

  // Bombora surge (50 pts, linear)
  if (sig.bombora_surge !== null) {
    score += (sig.bombora_surge / 100) * 50;
  }

  // 6sense stage (40 pts)
  if (sig.sixsense_stage) {
    const stageScore = SIXSENSE_STAGE_SCORES[sig.sixsense_stage.toLowerCase()] ?? 0;
    score += (stageScore / 100) * 40;
  }

  // Matched topic breadth (10 pts, capped at 5 topics)
  score += Math.min(10, sig.matched_topic_count * 2);

  return Math.min(100, score);
}

/** Compute technographic fitness 0–100 */
function scoreTechnographic(sig: TechnographicSignal): number {
  if (sig.tech_stack.length === 0) return 0;

  const stackLower = sig.tech_stack.map((t) => t.toLowerCase());

  // Complementary tech match (60 pts): using tools that suggest our product fits
  const targetMatches = sig.target_tech.filter((t) => stackLower.includes(t.toLowerCase())).length;
  const targetScore = sig.target_tech.length > 0 ? Math.min(60, (targetMatches / sig.target_tech.length) * 60) : 30;

  // Competitor tech detection (40 pts): displacement opportunity
  const competitorMatches = sig.competitor_tech.filter((t) => stackLower.includes(t.toLowerCase())).length;
  const competitorScore = competitorMatches > 0 ? Math.min(40, competitorMatches * 20) : 0;

  return Math.min(100, targetScore + competitorScore);
}

/** Compute engagement score 0–100 */
function scoreEngagement(sig: EngagementSignal): number {
  let score = 0;

  // Page score contribution (70 pts, capped at page_score=30)
  score += Math.min(70, (sig.page_score / 30) * 70);

  // Session depth (30 pts, capped at 10 sessions)
  score += Math.min(30, sig.session_count * 3);

  return Math.min(100, score);
}

/** Compute recency decay 0–100 (100 = very recent, 0 = stale > 90 days) */
function scoreRecency(engagement: EngagementSignal, intent: IntentSignal): number {
  const dates: Date[] = [];

  if (engagement.last_engagement_at) {
    dates.push(new Date(engagement.last_engagement_at));
  }
  // Intent recency inferred from bombora_surge presence (not null = recent)
  if (intent.bombora_surge !== null || intent.sixsense_stage !== null) {
    dates.push(new Date()); // treat as today — signals are always fresh when polled
  }

  if (dates.length === 0) return 0;

  const mostRecent = Math.max(...dates.map((d) => d.getTime()));
  const daysSince = (Date.now() - mostRecent) / (1000 * 60 * 60 * 24);

  // Exponential decay: 100 at day 0, 50 at day 14, ~0 at day 90
  return Math.max(0, Math.round(100 * Math.exp(-daysSince / 30)));
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function computeIcpScore(input: IcpScoreInput): IcpScoreResult {
  const firmographicRaw = scoreFirmographic(input.firmographic);
  const intentRaw = scoreIntent(input.intent);
  const technographicRaw = scoreTechnographic(input.technographic);
  const engagementRaw = scoreEngagement(input.engagement);
  const recencyRaw = scoreRecency(input.engagement, input.intent);

  const weights = {
    firmographic: config.ICP_WEIGHT_FIRMOGRAPHIC,
    intent: config.ICP_WEIGHT_INTENT,
    technographic: config.ICP_WEIGHT_TECHNOGRAPHIC,
    engagement: config.ICP_WEIGHT_ENGAGEMENT,
    recency: config.ICP_WEIGHT_RECENCY,
  };

  const score = Math.round(
    firmographicRaw * weights.firmographic +
      intentRaw * weights.intent +
      technographicRaw * weights.technographic +
      engagementRaw * weights.engagement +
      recencyRaw * weights.recency
  );

  const tier =
    score >= config.HOT_SCORE_THRESHOLD
      ? "HOT"
      : score >= config.WARM_SCORE_THRESHOLD
        ? "WARM"
        : "COLD";

  const breakdown = {
    firmographic: Math.round(firmographicRaw),
    intent: Math.round(intentRaw),
    technographic: Math.round(technographicRaw),
    engagement: Math.round(engagementRaw),
    recency: Math.round(recencyRaw),
  };

  const drivers: string[] = [];
  if (firmographicRaw >= 70) drivers.push("strong ICP firmographic fit");
  if (intentRaw >= 60) drivers.push("active intent signal");
  if (technographicRaw >= 50) drivers.push("relevant tech stack");
  if (engagementRaw >= 50) drivers.push("website engagement");
  if (recencyRaw >= 70) drivers.push("recent activity");

  const rationale =
    drivers.length > 0
      ? `Score ${score}/100 (${tier}): driven by ${drivers.join(", ")}.`
      : `Score ${score}/100 (${tier}): insufficient signal data for strong conviction.`;

  return { score, tier, breakdown, rationale };
}

/** Assign tier from pre-computed score (for re-tiering without full recompute) */
export function assignTier(score: number): "HOT" | "WARM" | "COLD" {
  if (score >= config.HOT_SCORE_THRESHOLD) return "HOT";
  if (score >= config.WARM_SCORE_THRESHOLD) return "WARM";
  return "COLD";
}
