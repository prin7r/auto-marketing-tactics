/**
 * CRM Orchestration — Lead Scorer
 *
 * Composite scoring engine: firmographic × behavioral × intent.
 * Produces a 0–100 score + tier (hot/warm/cold) + explanation array.
 *
 * Called from:
 *   - n8n workflow-1 Code node (inline copy)
 *   - Standalone Deno script for batch re-scoring
 *   - Unit tests
 */

export interface LeadInput {
  // Identity
  email: string;
  phone?: string;
  inn?: string;         // RU only — ИНН организации
  market: "ru" | "global";
  source: string;       // hubspot | amocrm | bitrix24 | form | demo_request | etc.

  // Firmographic (from enrichment)
  companyName?: string;
  employeeCount?: number;
  revenueRub?: number;   // RU annual revenue in RUB
  revenueUsd?: number;   // Global annual revenue in USD
  industry?: string;
  okvedMain?: string;    // RU ОКВЭД code
  fundingTotal?: number; // Total VC funding USD
  technologies?: string; // comma-separated tech stack
  isActive?: boolean;    // company still trading

  // Seniority / Role
  title?: string;
  seniority?: string;

  // Behavioral
  pageViews?: number;
  pricingPageVisited?: boolean;
  demoRequested?: boolean;
  trialStarted?: boolean;
  caseStudiesRead?: number;
  webinarsAttended?: number;

  // Intent signals
  intentKeywords?: string[];   // from 6sense / Bombora
  buyerIntent?: "high" | "medium" | "low" | null;
}

export interface ScoringResult {
  score: number;               // 0–100
  tier: "hot" | "warm" | "cold";
  firmographicScore: number;   // 0–40
  roleScore: number;           // 0–25
  behavioralScore: number;     // 0–25
  intentScore: number;         // 0–10
  reasons: string[];
  disqualified: boolean;
  disqualifyReason?: string;
}

// ─── Target industry maps ────────────────────────────────────────────────────

const TARGET_INDUSTRIES_GLOBAL = new Set([
  "technology", "software", "saas", "fintech", "financial services",
  "healthcare", "insurance", "logistics", "e-commerce", "media",
  "professional services", "consulting",
]);

// ОКВЭД codes for IT/Fintech/Healthcare
const TARGET_OKVEDS_RU = ["62", "63", "64", "65", "66", "72", "86"];

const SENIOR_TITLES = [
  "cto", "ceo", "coo", "cfo", "cio", "cso",
  "vp ", "vice president", "head of", "director",
  "chief", "partner", "founder", "co-founder",
  "владелец", "директор", "руководитель", "начальник",
];

const MID_TITLES = [
  "manager", "lead ", "principal", "architect",
  "engineer", "analyst", "specialist", "менеджер",
  "аналитик", "специалист",
];

const HIGH_INTENT_SOURCES = new Set([
  "demo_request", "pricing_page", "contact_sales",
  "trial", "free_trial", "book_demo", "request_demo",
  "демо", "заказать_демо",
]);

const MID_INTENT_SOURCES = new Set([
  "webinar", "case_study", "ebook", "whitepaper",
  "form", "contact_form", "newsletter_signup",
  "вебинар", "кейс", "форма",
]);

// ─── Scoring engine ───────────────────────────────────────────────────────────

export function scoreLead(lead: LeadInput): ScoringResult {
  const reasons: string[] = [];
  let firm = 0;
  let role = 0;
  let behav = 0;
  let intent = 0;

  // ── Disqualification checks ────────────────────────────────────────────────
  if (lead.isActive === false) {
    return {
      score: 0, tier: "cold",
      firmographicScore: 0, roleScore: 0, behavioralScore: 0, intentScore: 0,
      reasons: ["company liquidated / inactive"],
      disqualified: true, disqualifyReason: "inactive_company",
    };
  }

  const sourceLow = lead.source.toLowerCase();
  if (sourceLow.includes("spam") || sourceLow.includes("bot")) {
    return {
      score: 0, tier: "cold",
      firmographicScore: 0, roleScore: 0, behavioralScore: 0, intentScore: 0,
      reasons: ["spam/bot source"],
      disqualified: true, disqualifyReason: "spam_source",
    };
  }

  // ── FIRMOGRAPHIC (max 40 pts) ──────────────────────────────────────────────

  const emp = lead.employeeCount ?? 0;
  if (emp >= 500)       { firm += 15; reasons.push("enterprise 500+"); }
  else if (emp >= 100)  { firm += 12; reasons.push("mid-market 100–500"); }
  else if (emp >= 25)   { firm += 7;  reasons.push("smb 25–100"); }
  else if (emp >= 5)    { firm += 3;  reasons.push("startup 5–25"); }

  const rev = lead.revenueRub ?? (lead.revenueUsd ? lead.revenueUsd * 90 : 0);
  if (rev >= 1_000_000_000)      { firm += 15; reasons.push("revenue >₽1B"); }
  else if (rev >= 100_000_000)   { firm += 10; reasons.push("revenue ₽100M–1B"); }
  else if (rev >= 10_000_000)    { firm += 5;  reasons.push("revenue ₽10M–100M"); }
  else if (rev > 0)              { firm += 2;  reasons.push("revenue <₽10M"); }

  // Industry fit
  const industryLow = (lead.industry ?? "").toLowerCase();
  const okved = lead.okvedMain ?? "";
  const industryMatch = TARGET_INDUSTRIES_GLOBAL.has(industryLow) ||
    TARGET_OKVEDS_RU.some(code => okved.startsWith(code));
  if (industryMatch) { firm += 10; reasons.push("target industry"); }

  if ((lead.fundingTotal ?? 0) >= 5_000_000) {
    firm += 3; reasons.push("funded ≥$5M");
  }

  firm = Math.min(40, firm);

  // ── ROLE / SENIORITY (max 25 pts) ─────────────────────────────────────────

  const titleLow = (lead.title ?? "").toLowerCase();
  const seniorityLow = (lead.seniority ?? "").toLowerCase();

  if (SENIOR_TITLES.some(t => titleLow.includes(t))) {
    role += 25; reasons.push("decision-maker title");
  } else if (MID_TITLES.some(t => titleLow.includes(t))) {
    role += 15; reasons.push("influencer title");
  } else if (titleLow) {
    role += 5; reasons.push("known role");
  }

  // Seniority boost
  if (seniorityLow === "executive" || seniorityLow === "vp") {
    role = Math.min(25, role + 5); reasons.push("executive seniority");
  }

  // ── BEHAVIORAL (max 25 pts) ───────────────────────────────────────────────

  if (lead.demoRequested)        { behav += 20; reasons.push("demo requested"); }
  if (lead.trialStarted)         { behav += 18; reasons.push("trial started"); }
  if (lead.pricingPageVisited)   { behav += 12; reasons.push("pricing page visit"); }
  if ((lead.webinarsAttended ?? 0) >= 2) { behav += 8; reasons.push("multiple webinars"); }
  else if ((lead.webinarsAttended ?? 0) >= 1) { behav += 4; }
  if ((lead.caseStudiesRead ?? 0) >= 2)  { behav += 6; reasons.push("case studies x2"); }
  else if ((lead.caseStudiesRead ?? 0) >= 1) { behav += 3; }
  if ((lead.pageViews ?? 0) >= 10) { behav += 5; reasons.push("high page views"); }

  // Source intent
  if (HIGH_INTENT_SOURCES.has(sourceLow)) {
    behav += 15; reasons.push("high-intent source");
  } else if (MID_INTENT_SOURCES.has(sourceLow)) {
    behav += 8; reasons.push("mid-intent source");
  } else {
    behav += 3; reasons.push("passive inbound");
  }

  behav = Math.min(25, behav);

  // ── INTENT SIGNALS (max 10 pts) ───────────────────────────────────────────

  if (lead.buyerIntent === "high")   { intent += 10; reasons.push("high buyer intent"); }
  else if (lead.buyerIntent === "medium") { intent += 5; reasons.push("medium buyer intent"); }

  if ((lead.intentKeywords ?? []).length >= 3) {
    intent += 5; reasons.push("3+ intent keywords");
  }

  // Tech stack bonus (competitor or complementary tech)
  const tech = (lead.technologies ?? "").toLowerCase();
  if (tech.includes("salesforce") || tech.includes("hubspot")) {
    intent += 3; reasons.push("CRM in stack");
  }

  intent = Math.min(10, intent);

  // ── Final score ───────────────────────────────────────────────────────────

  const score = Math.min(100, Math.max(0, firm + role + behav + intent));
  const tier: ScoringResult["tier"] = score >= 70 ? "hot" : score >= 45 ? "warm" : "cold";

  return {
    score, tier,
    firmographicScore: firm,
    roleScore: role,
    behavioralScore: behav,
    intentScore: intent,
    reasons,
    disqualified: false,
  };
}

// ─── Batch scorer ─────────────────────────────────────────────────────────────

export function batchScore(leads: LeadInput[]): Array<{ lead: LeadInput; result: ScoringResult }> {
  return leads.map(lead => ({ lead, result: scoreLead(lead) }));
}

// ─── CLI entry (deno run --allow-net lead-scorer.ts < leads.json) ─────────────

if (import.meta.main) {
  const raw = await Deno.stdin.readable
    .pipeThrough(new TextDecoderStream())
    .getReader()
    .read();
  const leads: LeadInput[] = JSON.parse(new TextDecoder().decode(raw.value));
  const results = batchScore(leads);
  console.log(JSON.stringify(results, null, 2));
}
