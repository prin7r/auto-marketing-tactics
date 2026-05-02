/**
 * CRM Orchestration — Churn Predictor
 *
 * Two-stage prediction:
 *   1. Feature-engineering + logistic regression stub (structured signals)
 *   2. Claude Haiku 4.5 call for unstructured signals (CRM notes, support tickets)
 *
 * Returns: churnRisk 0–100, tier, explanation, recommended action.
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.30.0";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AccountSignals {
  // Usage metrics
  dailyActiveUsers?: number;
  monthlyActiveUsers?: number;
  featureAdoptionRate?: number;    // 0–1
  lastLoginDaysAgo?: number;
  sessionCountLast30d?: number;
  apiCallsLast30d?: number;
  dataExportCount?: number;        // often pre-churn signal

  // Relationship
  npsScore?: number;               // -100 to 100
  supportTicketsLast30d?: number;
  escalationCount?: number;
  lastCsCallDaysAgo?: number;
  onboardingCompletedAt?: string;  // ISO date

  // Commercial
  contractValueUsd?: number;
  contractEndDaysAway?: number;    // negative = expired
  invoicesOverdue?: number;
  lastPaymentDaysAgo?: number;
  expansionRevenueUsd?: number;    // positive = growing
  discountPercent?: number;        // high discount = low commitment signal

  // Unstructured (text) — sent to Claude Haiku
  recentCrmNotes?: string;
  recentSupportSummary?: string;
  lastCallTranscriptSnippet?: string;
}

export interface ChurnPrediction {
  churnRisk: number;           // 0–100
  tier: "critical" | "high" | "medium" | "low";
  structuredRisk: number;      // 0–100 from logistic regression stub
  unstructuredRisk: number;    // 0–100 from Claude
  signals: string[];           // human-readable contributing factors
  recommendedAction: string;
  urgency: "immediate" | "this_week" | "this_month" | "monitor";
  claudeReasoning?: string;    // Claude's explanation
}

// ─── Feature engineering ──────────────────────────────────────────────────────

interface FeatureVector {
  loginRecency: number;          // 0–1 (1 = logged in today)
  usageIntensity: number;        // 0–1
  featureAdoption: number;       // 0–1
  npsNormalized: number;         // 0–1 (1 = promoter)
  supportBurden: number;         // 0–1 (1 = heavy tickets)
  commercialHealth: number;      // 0–1 (1 = healthy)
  contractRisk: number;          // 0–1 (1 = expiring soon + overdue)
}

function engineerFeatures(s: AccountSignals): FeatureVector {
  const loginRecency = s.lastLoginDaysAgo == null
    ? 0.5
    : Math.max(0, 1 - s.lastLoginDaysAgo / 60);

  const sessions = Math.min(1, (s.sessionCountLast30d ?? 0) / 30);
  const apiCalls = Math.min(1, (s.apiCallsLast30d ?? 0) / 10_000);
  const usageIntensity = (sessions + apiCalls) / 2;

  const featureAdoption = s.featureAdoptionRate ?? (s.dailyActiveUsers && s.monthlyActiveUsers
    ? Math.min(1, s.dailyActiveUsers / s.monthlyActiveUsers)
    : 0.5);

  const npsNormalized = s.npsScore == null
    ? 0.5
    : (s.npsScore + 100) / 200;

  const tickets = Math.min(1, (s.supportTicketsLast30d ?? 0) / 10);
  const escalations = Math.min(1, (s.escalationCount ?? 0) / 3);
  const supportBurden = (tickets + escalations) / 2;

  const overdue = s.invoicesOverdue ?? 0;
  const discount = (s.discountPercent ?? 0) / 100;
  const commercialHealth = Math.max(0, 1 - overdue * 0.3 - discount * 0.2);

  const contractDays = s.contractEndDaysAway ?? 90;
  const contractRisk = contractDays < 0
    ? 1
    : Math.max(0, 1 - contractDays / 180);

  return {
    loginRecency,
    usageIntensity,
    featureAdoption,
    npsNormalized,
    supportBurden,
    commercialHealth,
    contractRisk,
  };
}

// ─── Logistic regression stub ─────────────────────────────────────────────────
// Weights tuned for B2B SaaS — replace with actual trained weights from your
// ML pipeline (scikit-learn export → JSON weights).

const LR_WEIGHTS: Record<keyof FeatureVector, number> = {
  loginRecency:      -2.8,   // strong negative predictor of churn
  usageIntensity:    -2.2,
  featureAdoption:   -1.8,
  npsNormalized:     -1.5,
  supportBurden:      2.0,   // positive = more likely to churn
  commercialHealth:  -1.2,
  contractRisk:       2.5,
};
const LR_BIAS = 0.3;

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function logisticRegressionPredict(features: FeatureVector): number {
  let z = LR_BIAS;
  for (const [key, weight] of Object.entries(LR_WEIGHTS)) {
    z += weight * (features[key as keyof FeatureVector] ?? 0);
  }
  return Math.round(sigmoid(z) * 100);
}

// ─── Claude Haiku 4.5 — unstructured signal analysis ─────────────────────────

async function analyseUnstructuredSignals(
  signals: Pick<AccountSignals, "recentCrmNotes" | "recentSupportSummary" | "lastCallTranscriptSnippet">,
  structuredRisk: number,
  client: Anthropic,
): Promise<{ risk: number; reasoning: string }> {
  const hasText = signals.recentCrmNotes || signals.recentSupportSummary || signals.lastCallTranscriptSnippet;
  if (!hasText) return { risk: structuredRisk, reasoning: "no unstructured signals" };

  const prompt = `You are a B2B SaaS customer success analyst. Analyse the following customer signals to assess churn risk.

Structured model already estimates churn risk at: ${structuredRisk}/100

=== CRM Notes ===
${signals.recentCrmNotes ?? "none"}

=== Support Summary ===
${signals.recentSupportSummary ?? "none"}

=== Last Call Snippet ===
${signals.lastCallTranscriptSnippet ?? "none"}

Respond in JSON only:
{
  "adjusted_risk": <0-100 integer>,
  "key_signals": ["signal 1", "signal 2"],
  "reasoning": "<2-3 sentences>",
  "recommended_action": "<1 sentence>"
}`;

  const msg = await client.messages.create({
    model: "claude-haiku-4-5",
    messages: [{ role: "user", content: prompt }],
  });

  const text = (msg.content[0] as { type: string; text: string }).text ?? "";

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("no JSON in response");
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      risk: Math.min(100, Math.max(0, Number(parsed.adjusted_risk) || structuredRisk)),
      reasoning: parsed.reasoning ?? "",
    };
  } catch {
    return { risk: structuredRisk, reasoning: "Claude response parse error" };
  }
}

// ─── Main predictor ───────────────────────────────────────────────────────────

export async function predictChurn(
  signals: AccountSignals,
  anthropicApiKey?: string,
): Promise<ChurnPrediction> {
  const features = engineerFeatures(signals);
  const structuredRisk = logisticRegressionPredict(features);

  const client = new Anthropic({
    apiKey: anthropicApiKey ?? Deno.env.get("ANTHROPIC_API_KEY") ?? "",
  });

  const { risk: unstructuredRisk, reasoning: claudeReasoning } =
    await analyseUnstructuredSignals(
      {
        recentCrmNotes: signals.recentCrmNotes,
        recentSupportSummary: signals.recentSupportSummary,
        lastCallTranscriptSnippet: signals.lastCallTranscriptSnippet,
      },
      structuredRisk,
      client,
    );

  // Blend: 60% structured, 40% Claude
  const churnRisk = Math.round(structuredRisk * 0.6 + unstructuredRisk * 0.4);

  // Collect human-readable signals
  const sigList: string[] = [];
  if ((signals.lastLoginDaysAgo ?? 0) > 30)    sigList.push(`no login in ${signals.lastLoginDaysAgo}d`);
  if ((signals.featureAdoptionRate ?? 1) < 0.3) sigList.push("low feature adoption");
  if ((signals.npsScore ?? 100) < 0)            sigList.push(`NPS detractor (${signals.npsScore})`);
  if ((signals.escalationCount ?? 0) > 0)       sigList.push(`${signals.escalationCount} escalations`);
  if ((signals.invoicesOverdue ?? 0) > 0)       sigList.push(`${signals.invoicesOverdue} overdue invoices`);
  if ((signals.contractEndDaysAway ?? 90) < 30) sigList.push("contract expiring <30d");
  if ((signals.dataExportCount ?? 0) > 3)       sigList.push("frequent data exports (exit signal)");

  const tier: ChurnPrediction["tier"] =
    churnRisk >= 75 ? "critical" :
    churnRisk >= 55 ? "high" :
    churnRisk >= 35 ? "medium" : "low";

  const urgency: ChurnPrediction["urgency"] =
    tier === "critical" ? "immediate" :
    tier === "high"     ? "this_week" :
    tier === "medium"   ? "this_month" : "monitor";

  const recommendedAction =
    tier === "critical"
      ? "Escalate to CSM Director; schedule emergency call within 24h"
      : tier === "high"
        ? "CSM to reach out with QBR or executive sponsorship offer this week"
        : tier === "medium"
          ? "Schedule check-in call; send adoption resources"
          : "Continue standard success motion; monitor monthly";

  return {
    churnRisk, tier,
    structuredRisk, unstructuredRisk,
    signals: sigList,
    recommendedAction,
    urgency,
    claudeReasoning,
  };
}

// ─── CLI entry ─────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const raw = await new Response(Deno.stdin.readable).text();
  const signals: AccountSignals = JSON.parse(raw);
  const result = await predictChurn(signals);
  console.log(JSON.stringify(result, null, 2));
}
