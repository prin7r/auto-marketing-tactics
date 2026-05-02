/**
 * ai-scripts/account-segment-scorer.ts
 * Composite ICP + intent + engagement account scorer for B2B SaaS ABM.
 *
 * Produces a 0–100 composite score per account combining:
 *   - Firmographic ICP fit (40 pts)
 *   - Intent signals (25 pts)
 *   - Engagement depth (25 pts)
 *   - Enrichment quality bonus (10 pts)
 *
 * Optional Claude claude-opus-4-5 call for qualitative ICP assessment
 * (used when firmographic data is sparse — e.g. stealth startup, no Clearbit match).
 *
 * Usage:
 *   deno run --allow-env --allow-net account-segment-scorer.ts
 *   npx ts-node account-segment-scorer.ts
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.27.3";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AccountInput {
  domain: string;
  company_name?: string;
  industry?: string;
  headcount?: number;
  annual_revenue_usd?: number;
  tech_stack?: string[];            // tools the company uses (from Clearbit tech)
  tags?: string[];                  // Clearbit company tags
  intent_signals?: IntentSignal[];
  engagement_events?: EngagementEvent[];
  clearbit_enriched?: boolean;
  existing_customer?: boolean;
}

export interface IntentSignal {
  signal_type: "page_visit" | "content_download" | "pricing_view" | "demo_request"
    | "g2_review_research" | "competitor_research" | "job_posting" | "funding_round";
  weight?: number;  // override default weight
  occurred_at?: string;
  decay_days?: number;  // signals older than this get decayed
}

export interface EngagementEvent {
  event_type: "email_open" | "email_click" | "webinar_attended" | "case_study_read"
    | "linkedin_engaged" | "ad_clicked" | "direct_visit" | "retargeting_convert";
  occurred_at?: string;
  count?: number;
}

export interface ScoringResult {
  domain: string;
  company_name: string;
  composite_score: number;    // 0-100
  abm_tier: 0 | 1 | 2 | 3;  // 0 = below threshold
  score_breakdown: ScoreBreakdown;
  recommended_channels: ActivationChannel[];
  qualification_notes: string[];
  llm_assessment?: string;    // set when qualitative LLM check was run
  scored_at: string;
}

export interface ScoreBreakdown {
  firmographic: number;   // 0-40
  intent: number;         // 0-25
  engagement: number;     // 0-25
  enrichment_bonus: number; // 0-10
  total: number;
}

export type ActivationChannel =
  | "linkedin_matched_audience"
  | "email_sequence_tier1"
  | "email_sequence_tier2"
  | "email_drip_tier3"
  | "direct_mail_sendoso"
  | "outbound_sdr"
  | "nurture_only";

// ---------------------------------------------------------------------------
// Signal weights (configurable)
// ---------------------------------------------------------------------------

const INTENT_WEIGHTS: Record<IntentSignal["signal_type"], number> = {
  demo_request: 25,
  pricing_view: 20,
  competitor_research: 18,
  g2_review_research: 15,
  content_download: 10,
  page_visit: 5,
  job_posting: 8,        // hiring for roles that use your product = buying signal
  funding_round: 12,     // fresh capital = budget available
};

const ENGAGEMENT_WEIGHTS: Record<EngagementEvent["event_type"], number> = {
  webinar_attended: 25,
  case_study_read: 20,
  direct_visit: 15,
  retargeting_convert: 18,
  email_click: 10,
  linkedin_engaged: 12,
  ad_clicked: 8,
  email_open: 3,
};

// Target ICP definition (B2B SaaS mid-market)
const TARGET_INDUSTRIES = [
  "saas", "software", "technology", "fintech", "financial services",
  "ecommerce", "marketing", "analytics", "crm", "devtools",
  "cloud computing", "cybersecurity", "hrtech", "legal tech"
];

const TARGET_HEADCOUNT_RANGE = { min: 50, ideal_min: 100, ideal_max: 2000, max: 10000 };
const TARGET_REVENUE_RANGE = { min: 1_000_000, ideal_min: 5_000_000, ideal_max: 100_000_000 };

const SAAS_TECH_SIGNALS = [
  "salesforce", "hubspot", "marketo", "pardot", "segment", "mixpanel",
  "amplitude", "intercom", "drift", "zendesk", "slack", "figma",
  "notion", "linear", "github", "vercel", "datadog"
];

// ---------------------------------------------------------------------------
// Firmographic scorer (0-40)
// ---------------------------------------------------------------------------

function scoreFirmographic(acc: AccountInput): { score: number; notes: string[] } {
  const notes: string[] = [];
  let score = 0;

  // Headcount scoring (0-15)
  const emp = acc.headcount || 0;
  if (emp >= TARGET_HEADCOUNT_RANGE.ideal_min && emp <= TARGET_HEADCOUNT_RANGE.ideal_max) {
    score += 15;
    notes.push(`Headcount ${emp} in ideal range`);
  } else if (emp >= TARGET_HEADCOUNT_RANGE.min && emp < TARGET_HEADCOUNT_RANGE.ideal_min) {
    score += 8;
    notes.push(`Headcount ${emp} — smaller than ideal but viable`);
  } else if (emp > TARGET_HEADCOUNT_RANGE.ideal_max && emp <= TARGET_HEADCOUNT_RANGE.max) {
    score += 10;
    notes.push(`Headcount ${emp} — enterprise tier, may need outbound`);
  } else if (emp > 0) {
    score += 3;
  }

  // Revenue scoring (0-15)
  const rev = acc.annual_revenue_usd || 0;
  if (rev >= TARGET_REVENUE_RANGE.ideal_min && rev <= TARGET_REVENUE_RANGE.ideal_max) {
    score += 15;
    notes.push(`Revenue ~$${(rev / 1_000_000).toFixed(1)}M in ideal range`);
  } else if (rev >= TARGET_REVENUE_RANGE.min) {
    score += 8;
    notes.push(`Revenue ~$${(rev / 1_000_000).toFixed(1)}M — below ideal but qualifies`);
  } else if (rev > 0) {
    score += 3;
  }

  // Industry fit (0-8)
  const industry = (acc.industry || "").toLowerCase();
  const isTargetIndustry = TARGET_INDUSTRIES.some(t => industry.includes(t));
  if (isTargetIndustry) {
    score += 8;
    notes.push(`Industry "${acc.industry}" matches ICP`);
  } else if (industry.length > 0) {
    score += 2;
    notes.push(`Industry "${acc.industry}" — partial fit`);
  }

  // Tech stack bonus (0-7) — SaaS-adjacent tech = B2B SaaS signal
  const tech = (acc.tech_stack || []).map(t => t.toLowerCase());
  const saasSignals = SAAS_TECH_SIGNALS.filter(s => tech.some(t => t.includes(s)));
  if (saasSignals.length >= 3) {
    score += 7;
    notes.push(`Strong SaaS tech stack (${saasSignals.slice(0, 3).join(", ")})`);
  } else if (saasSignals.length >= 1) {
    score += 3;
    notes.push(`Some SaaS signals (${saasSignals.join(", ")})`);
  }

  return { score: Math.min(40, score), notes };
}

// ---------------------------------------------------------------------------
// Intent scorer (0-25) with time-decay
// ---------------------------------------------------------------------------

function scoreIntent(signals: IntentSignal[]): { score: number; notes: string[] } {
  const notes: string[] = [];
  let score = 0;

  for (const signal of signals) {
    const baseWeight = signal.weight ?? INTENT_WEIGHTS[signal.signal_type] ?? 5;

    // Time decay: signals older than decay_days get 50% weight
    let decayMultiplier = 1.0;
    if (signal.occurred_at && signal.decay_days) {
      const ageMs = Date.now() - new Date(signal.occurred_at).getTime();
      const ageDays = ageMs / (1000 * 60 * 60 * 24);
      if (ageDays > signal.decay_days) {
        decayMultiplier = 0.5;
        notes.push(`${signal.signal_type}: decayed (${ageDays.toFixed(0)}d old)`);
      }
    }

    const contribution = baseWeight * decayMultiplier;
    score += contribution;
    if (decayMultiplier === 1.0) {
      notes.push(`${signal.signal_type}: +${contribution.toFixed(1)}`);
    }
  }

  // High-intent cap: demo_request or pricing_view alone gives near-max
  const hasHighIntent = signals.some(s =>
    s.signal_type === "demo_request" || s.signal_type === "pricing_view"
  );
  if (hasHighIntent && score < 20) {
    score = Math.max(score, 20);
    notes.push("High-intent signal floor applied");
  }

  return { score: Math.min(25, score), notes };
}

// ---------------------------------------------------------------------------
// Engagement scorer (0-25)
// ---------------------------------------------------------------------------

function scoreEngagement(events: EngagementEvent[]): { score: number; notes: string[] } {
  const notes: string[] = [];
  let score = 0;

  for (const event of events) {
    const baseWeight = ENGAGEMENT_WEIGHTS[event.event_type] ?? 5;
    const count = event.count || 1;
    // Diminishing returns: each repeat event adds half weight
    const contribution = baseWeight * (1 + Math.log2(count) * 0.3);
    score += contribution;
    notes.push(`${event.event_type} ×${count}: +${contribution.toFixed(1)}`);
  }

  return { score: Math.min(25, score), notes };
}

// ---------------------------------------------------------------------------
// Enrichment quality bonus (0-10)
// ---------------------------------------------------------------------------

function scoreEnrichmentBonus(acc: AccountInput): number {
  let bonus = 0;
  if (acc.clearbit_enriched) bonus += 5;
  if ((acc.tech_stack?.length || 0) > 0) bonus += 2;
  if ((acc.tags?.length || 0) > 0) bonus += 2;
  if (acc.annual_revenue_usd && acc.annual_revenue_usd > 0) bonus += 1;
  return Math.min(10, bonus);
}

// ---------------------------------------------------------------------------
// Channel recommendation
// ---------------------------------------------------------------------------

function recommendChannels(tier: number): ActivationChannel[] {
  switch (tier) {
    case 1:
      return ["linkedin_matched_audience", "email_sequence_tier1", "direct_mail_sendoso", "outbound_sdr"];
    case 2:
      return ["linkedin_matched_audience", "email_sequence_tier2"];
    case 3:
      return ["email_drip_tier3"];
    default:
      return ["nurture_only"];
  }
}

// ---------------------------------------------------------------------------
// LLM qualitative check (optional — for sparse firmographic data)
// ---------------------------------------------------------------------------

async function llmQualitativeCheck(
  acc: AccountInput,
  apiKey: string,
): Promise<string> {
  const client = new Anthropic({ apiKey });

  const message = await client.messages.create({
    model: "claude-opus-4-5",
    messages: [{
      role: "user",
      content: `You are a B2B SaaS marketing analyst evaluating account-based marketing (ABM) fit.

Account to evaluate:
- Company: ${acc.company_name || acc.domain}
- Domain: ${acc.domain}
- Industry: ${acc.industry || "unknown"}
- Headcount: ${acc.headcount || "unknown"}
- Tech stack signals: ${(acc.tech_stack || []).slice(0, 5).join(", ") || "none"}
- Tags: ${(acc.tags || []).join(", ") || "none"}

Our ICP: B2B SaaS company, 50-2000 employees, needs marketing analytics + attribution + ABM tooling.

In 2 sentences: Is this a likely ICP fit? What is your confidence (low/medium/high) and why?`,
    }],
  });

  return message.content
    .filter(b => b.type === "text")
    .map(b => (b as { type: "text"; text: string }).text)
    .join("") || "No assessment";
}

// ---------------------------------------------------------------------------
// Main scorer
// ---------------------------------------------------------------------------

export async function scoreAccount(
  acc: AccountInput,
  options: {
    apiKey?: string;
    runLlmCheck?: boolean;
    llmThreshold?: number; // run LLM check if firmographic score < threshold (default 15)
  } = {},
): Promise<ScoringResult> {
  // Skip existing customers from ABM tier assignment
  if (acc.existing_customer) {
    return {
      domain: acc.domain,
      company_name: acc.company_name || acc.domain,
      composite_score: 0,
      abm_tier: 0,
      score_breakdown: { firmographic: 0, intent: 0, engagement: 0, enrichment_bonus: 0, total: 0 },
      recommended_channels: ["nurture_only"],
      qualification_notes: ["Existing customer — excluded from ABM tier assignment"],
      scored_at: new Date().toISOString(),
    };
  }

  const firmographic = scoreFirmographic(acc);
  const intent = scoreIntent(acc.intent_signals || []);
  const engagement = scoreEngagement(acc.engagement_events || []);
  const enrichmentBonus = scoreEnrichmentBonus(acc);

  const total = Math.min(100,
    firmographic.score + intent.score + engagement.score + enrichmentBonus
  );

  const tier: 0 | 1 | 2 | 3 =
    total >= 75 ? 1 :
    total >= 50 ? 2 :
    total >= 25 ? 3 : 0;

  const allNotes = [
    ...firmographic.notes.map(n => `[firmographic] ${n}`),
    ...intent.notes.map(n => `[intent] ${n}`),
    ...engagement.notes.map(n => `[engagement] ${n}`),
    enrichmentBonus > 0 ? `[enrichment] bonus: +${enrichmentBonus}` : null,
  ].filter(Boolean) as string[];

  let llmAssessment: string | undefined;
  const apiKey = options.apiKey ||
    (typeof Deno !== "undefined" ? Deno.env.get("ANTHROPIC_API_KEY") : process.env.ANTHROPIC_API_KEY);

  if (options.runLlmCheck !== false && apiKey &&
      firmographic.score < (options.llmThreshold ?? 15)) {
    try {
      llmAssessment = await llmQualitativeCheck(acc, apiKey);
    } catch (e) {
      llmAssessment = "LLM check failed: " + (e as Error).message;
    }
  }

  return {
    domain: acc.domain,
    company_name: acc.company_name || acc.domain,
    composite_score: total,
    abm_tier: tier,
    score_breakdown: {
      firmographic: firmographic.score,
      intent: intent.score,
      engagement: engagement.score,
      enrichment_bonus: enrichmentBonus,
      total,
    },
    recommended_channels: recommendChannels(tier),
    qualification_notes: allNotes,
    llm_assessment: llmAssessment,
    scored_at: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Batch scorer
// ---------------------------------------------------------------------------

export async function scoreAccountBatch(
  accounts: AccountInput[],
  options: { apiKey?: string; runLlmCheck?: boolean } = {},
  concurrency = 5,
): Promise<ScoringResult[]> {
  const results: ScoringResult[] = [];
  for (let i = 0; i < accounts.length; i += concurrency) {
    const batch = accounts.slice(i, i + concurrency);
    const batchResults = await Promise.allSettled(
      batch.map(acc => scoreAccount(acc, options))
    );
    for (const r of batchResults) {
      if (r.status === "fulfilled") results.push(r.value);
    }
  }
  return results.sort((a, b) => b.composite_score - a.composite_score);
}

// ---------------------------------------------------------------------------
// Tier summary stats
// ---------------------------------------------------------------------------

export function tierSummary(results: ScoringResult[]): Record<string, number | object> {
  const counts = { tier1: 0, tier2: 0, tier3: 0, below_threshold: 0 };
  const avgScores = { tier1: 0, tier2: 0, tier3: 0 };

  results.forEach(r => {
    if (r.abm_tier === 1) { counts.tier1++; avgScores.tier1 += r.composite_score; }
    else if (r.abm_tier === 2) { counts.tier2++; avgScores.tier2 += r.composite_score; }
    else if (r.abm_tier === 3) { counts.tier3++; avgScores.tier3 += r.composite_score; }
    else counts.below_threshold++;
  });

  return {
    total: results.length,
    ...counts,
    avg_tier1_score: counts.tier1 ? (avgScores.tier1 / counts.tier1).toFixed(1) : "N/A",
    avg_tier2_score: counts.tier2 ? (avgScores.tier2 / counts.tier2).toFixed(1) : "N/A",
    avg_tier3_score: counts.tier3 ? (avgScores.tier3 / counts.tier3).toFixed(1) : "N/A",
  };
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

if (import.meta.main || require?.main === module) {
  const testAccounts: AccountInput[] = [
    {
      domain: "salesforce.com",
      company_name: "Salesforce",
      industry: "CRM / SaaS",
      headcount: 70000,
      annual_revenue_usd: 35_000_000_000,
      tech_stack: ["aws", "heroku", "tableau", "slack"],
      clearbit_enriched: true,
      intent_signals: [{ signal_type: "pricing_view" }],
      engagement_events: [{ event_type: "webinar_attended" }, { event_type: "email_click", count: 3 }],
    },
    {
      domain: "acmeanalytics.io",
      company_name: "Acme Analytics",
      industry: "B2B SaaS",
      headcount: 250,
      annual_revenue_usd: 15_000_000,
      tech_stack: ["hubspot", "segment", "amplitude", "datadog"],
      clearbit_enriched: true,
      intent_signals: [
        { signal_type: "demo_request" },
        { signal_type: "pricing_view" },
        { signal_type: "competitor_research" },
      ],
      engagement_events: [
        { event_type: "case_study_read" },
        { event_type: "email_click", count: 5 },
        { event_type: "direct_visit", count: 3 },
      ],
    },
    {
      domain: "smallcorp.example",
      company_name: "Small Corp",
      headcount: 12,
      industry: "retail",
    },
  ];

  console.log("[ACCOUNT_SCORER] Scoring test accounts...");
  scoreAccountBatch(testAccounts, { runLlmCheck: false }).then(results => {
    results.forEach(r => {
      console.log(`\n${r.domain}: ${r.composite_score}/100 → Tier ${r.abm_tier}`);
      console.log(`  Breakdown: firmographic=${r.score_breakdown.firmographic} intent=${r.score_breakdown.intent} engagement=${r.score_breakdown.engagement}`);
      console.log(`  Channels: ${r.recommended_channels.join(", ")}`);
    });
    console.log("\n[ACCOUNT_SCORER] Summary:", tierSummary(results));
  }).catch(e => console.error("[ACCOUNT_SCORER] Error:", e));
}
