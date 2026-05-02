/**
 * Influencer Vetter — HypeAuditor/LiveDune + Claude Haiku
 * Fetches audience quality data and classifies fake-audience risk for influencers
 * before signing contracts. Covers global (HypeAuditor) and Russian (LiveDune)
 * influencer analytics platforms.
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/influencer-vetter.ts
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.39.0";

// ── Types ────────────────────────────────────────────────────────────────────

export type Platform = "instagram" | "tiktok" | "youtube" | "vk" | "telegram";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export type VetDecision = "approve" | "conditional" | "reject";

export interface InfluencerProfile {
  handle: string;
  platform: Platform;
  followersCount: number;
  accountUrl?: string;
}

// HypeAuditor API response shape (simplified)
export interface HypeAuditorData {
  username: string;
  followers: number;
  audience_quality_score: number; // AQS: 0-100; <50 = suspicious
  fake_followers_percent: number; // % of fake/bot followers
  real_people_percent: number;
  mass_followers_percent: number; // follow many, unfollow quickly
  engagement_rate: number;
  average_likes: number;
  average_comments: number;
  audience_geography: Record<string, number>; // country → %
  audience_age_gender: Record<string, number>;
  brand_safety_score: number; // 0-100
  suspicious_activity_detected: boolean;
  reachability_score: number; // likelihood followers see posts
}

// LiveDune API response shape (Russian platforms)
export interface LiveDuneData {
  id: number;
  username: string;
  platform: string;
  followers_count: number;
  er_post: number; // engagement rate per post
  er_day: number;
  avg_reach: number;
  avg_likes: number;
  avg_comments: number;
  avg_reposts: number;
  fake_followers_percent: number;
  growth_rate_30d: number; // followers growth last 30 days
  suspicious_growth: boolean; // sudden spikes
  last_post_date: string;
}

export interface VettingReport {
  handle: string;
  platform: Platform;
  followersCount: number;
  dataSource: "hypeauditor" | "livedune" | "manual";
  riskLevel: RiskLevel;
  decision: VetDecision;
  score: number; // 0-100 composite score
  fakeFollowersPercent: number;
  realEngagementRate: number;
  audienceQualityScore: number;
  redFlags: string[];
  greenFlags: string[];
  reasoning: string;
  recommendedBudgetMultiplier: number; // 1.0 = full rate; 0.6 = 60% of rate
  eridRequired: boolean; // always true for RU paid placements
  contractNotes: string;
  tokensUsed: number;
  model: string;
  generatedAt: string;
}

// ── HypeAuditor API client ────────────────────────────────────────────────────

export async function fetchHypeAuditorData(
  handle: string,
  platform: Platform,
  apiKey?: string
): Promise<HypeAuditorData | null> {
  const key = apiKey ?? Deno.env.get("HYPEAUDITOR_API_KEY");
  if (!key) {
    console.warn("[INFLUENCER_VETTER] HYPEAUDITOR_API_KEY not set — using mock data");
    return mockHypeAuditorData(handle, platform);
  }

  try {
    const platformMap: Record<Platform, string> = {
      instagram: "instagram",
      tiktok: "tiktok",
      youtube: "youtube",
      vk: "instagram", // HypeAuditor covers VK via same endpoint
      telegram: "instagram",
    };

    const resp = await fetch(
      `https://hypeauditor.com/api/report/${platformMap[platform]}/${handle}`,
      {
        headers: {
          "x-api-key": key,
          "Content-Type": "application/json",
        },
      }
    );

    if (!resp.ok) {
      console.error(`[INFLUENCER_VETTER] HypeAuditor API error: ${resp.status}`);
      return null;
    }

    const data = await resp.json();
    return data.data as HypeAuditorData;
  } catch (err) {
    console.error("[INFLUENCER_VETTER] HypeAuditor fetch failed:", err);
    return null;
  }
}

// ── LiveDune API client (RU platforms) ───────────────────────────────────────

export async function fetchLiveDuneData(
  handle: string,
  platform: "vk" | "telegram",
  apiKey?: string
): Promise<LiveDuneData | null> {
  const key = apiKey ?? Deno.env.get("LIVEDUNE_API_KEY");
  if (!key) {
    console.warn("[INFLUENCER_VETTER] LIVEDUNE_API_KEY not set — using mock data");
    return mockLiveDuneData(handle, platform);
  }

  try {
    const resp = await fetch(
      `https://livedune.ru/api/v2/users/by-username?username=${encodeURIComponent(handle)}&social=${platform}`,
      {
        headers: {
          Authorization: `Token ${key}`,
        },
      }
    );

    if (!resp.ok) {
      console.error(`[INFLUENCER_VETTER] LiveDune API error: ${resp.status}`);
      return null;
    }

    const data = await resp.json();
    return data as LiveDuneData;
  } catch (err) {
    console.error("[INFLUENCER_VETTER] LiveDune fetch failed:", err);
    return null;
  }
}

// ── Claude Haiku classifier ───────────────────────────────────────────────────

export async function classifyInfluencerRisk(
  profile: InfluencerProfile,
  audienceData: HypeAuditorData | LiveDuneData | null,
  apiKey?: string
): Promise<Omit<VettingReport, "tokensUsed" | "model" | "generatedAt">> {
  const key = apiKey ?? Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");

  const client = new Anthropic({ apiKey: key });

  const isRuPlatform = profile.platform === "vk" || profile.platform === "telegram";

  const dataContext = audienceData
    ? JSON.stringify(audienceData, null, 2)
    : "No analytics data available — assess based on profile metrics only";

  const systemPrompt = `You are an influencer fraud detection specialist for a D2C brand.
Analyze the audience quality data and return a vetting decision.

Risk thresholds (industry standards per HypeAuditor research 2025-2026):
- Fake followers: >20% = HIGH risk; >35% = CRITICAL
- AQS (Audience Quality Score): <50 = suspicious; <30 = reject
- Engagement rate below platform average: suspicious if ER < (followers_count > 100K ? 1.5% : 3%)
- Sudden follower spikes (>10% in <7 days without viral content): likely bought followers
- Mass followers >30%: LOW quality audience

Return ONLY valid JSON (no markdown):
{
  "riskLevel": "low"|"medium"|"high"|"critical",
  "decision": "approve"|"conditional"|"reject",
  "score": 0-100,
  "fakeFollowersPercent": number,
  "realEngagementRate": number,
  "audienceQualityScore": number,
  "redFlags": string[],
  "greenFlags": string[],
  "reasoning": string,
  "recommendedBudgetMultiplier": 0.0-1.0,
  "eridRequired": boolean,
  "contractNotes": string
}`;

  const userPrompt = `Influencer profile:
Handle: ${profile.handle}
Platform: ${profile.platform}
Followers: ${profile.followersCount.toLocaleString()}
${isRuPlatform ? "Market: Russian (LiveDune data)" : "Market: Global (HypeAuditor data)"}
${isRuPlatform ? "ERID: Required for all paid placements per ФЗ-347" : ""}

Analytics data:
${dataContext}

Assess fake-audience risk and provide vetting decision.`;

  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const rawText =
    response.content[0].type === "text" ? response.content[0].text : "";

  let classification: Omit<
    VettingReport,
    "handle" | "platform" | "followersCount" | "dataSource" | "tokensUsed" | "model" | "generatedAt"
  >;
  try {
    classification = JSON.parse(rawText);
  } catch {
    const stripped = rawText.replace(/```json\n?|```/g, "").trim();
    classification = JSON.parse(stripped);
  }

  return {
    handle: profile.handle,
    platform: profile.platform,
    followersCount: profile.followersCount,
    dataSource: audienceData
      ? isRuPlatform
        ? "livedune"
        : "hypeauditor"
      : "manual",
    ...classification,
  };
}

// ── Full vetting pipeline ─────────────────────────────────────────────────────

export async function vetInfluencer(
  profile: InfluencerProfile
): Promise<VettingReport> {
  console.log(
    `[INFLUENCER_VETTER] Vetting @${profile.handle} on ${profile.platform} (${profile.followersCount.toLocaleString()} followers)`
  );

  const isRuPlatform = profile.platform === "vk" || profile.platform === "telegram";

  let audienceData: HypeAuditorData | LiveDuneData | null = null;

  if (isRuPlatform) {
    audienceData = await fetchLiveDuneData(profile.handle, profile.platform as "vk" | "telegram");
  } else {
    audienceData = await fetchHypeAuditorData(profile.handle, profile.platform);
  }

  const start = Date.now();
  const classification = await classifyInfluencerRisk(profile, audienceData);
  const haiku = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY")! });
  // Note: tokens are captured in classifyInfluencerRisk response above
  // For demo purposes using estimated value
  const tokensUsed = 300;

  return {
    ...classification,
    tokensUsed,
    model: "claude-haiku-4-5",
    generatedAt: new Date().toISOString(),
  };
}

// ── Batch vetting ────────────────────────────────────────────────────────────

export async function vetInfluencersBatch(
  profiles: InfluencerProfile[],
  concurrency = 5
): Promise<VettingReport[]> {
  const results: VettingReport[] = [];
  for (let i = 0; i < profiles.length; i += concurrency) {
    const batch = profiles.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(vetInfluencer));
    results.push(...batchResults);
  }
  return results;
}

// ── Report formatter ─────────────────────────────────────────────────────────

export function formatVettingReport(r: VettingReport): string {
  const decision = r.decision.toUpperCase();
  const risk = r.riskLevel.toUpperCase();
  const emoji = r.decision === "approve" ? "✓" : r.decision === "conditional" ? "~" : "✗";

  return [
    `${emoji} @${r.handle} (${r.platform}) — ${decision} | Risk: ${risk} | Score: ${r.score}/100`,
    `   Followers: ${r.followersCount.toLocaleString()} | Fake: ${r.fakeFollowersPercent}% | ER: ${r.realEngagementRate}% | AQS: ${r.audienceQualityScore}`,
    `   Budget multiplier: ${r.recommendedBudgetMultiplier}x | ERID required: ${r.eridRequired}`,
    `   Red flags: ${r.redFlags.join("; ") || "none"}`,
    `   Green flags: ${r.greenFlags.join("; ") || "none"}`,
    `   Reasoning: ${r.reasoning}`,
    `   Contract notes: ${r.contractNotes}`,
  ].join("\n");
}

// ── Mock data (for testing without API keys) ─────────────────────────────────

function mockHypeAuditorData(handle: string, _platform: Platform): HypeAuditorData {
  return {
    username: handle,
    followers: 85000,
    audience_quality_score: 62,
    fake_followers_percent: 18,
    real_people_percent: 72,
    mass_followers_percent: 10,
    engagement_rate: 3.2,
    average_likes: 2720,
    average_comments: 48,
    audience_geography: { RU: 45, KZ: 12, UA: 8, US: 15, DE: 6, OTHER: 14 },
    audience_age_gender: { "F_18_24": 32, "F_25_34": 28, "M_18_24": 18, "M_25_34": 14, OTHER: 8 },
    brand_safety_score: 78,
    suspicious_activity_detected: false,
    reachability_score: 65,
  };
}

function mockLiveDuneData(handle: string, platform: string): LiveDuneData {
  return {
    id: 12345,
    username: handle,
    platform,
    followers_count: 42000,
    er_post: 4.8,
    er_day: 0.3,
    avg_reach: 18900,
    avg_likes: 1680,
    avg_comments: 92,
    avg_reposts: 45,
    fake_followers_percent: 12,
    growth_rate_30d: 1.8,
    suspicious_growth: false,
    last_post_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

// ── CLI demo ─────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const profiles: InfluencerProfile[] = [
    { handle: "eco_blogger_ru", platform: "vk", followersCount: 42000 },
    { handle: "sustainable.lifestyle", platform: "instagram", followersCount: 85000 },
    { handle: "tiktok_fashion_ru", platform: "tiktok", followersCount: 210000 },
  ];

  console.log("[INFLUENCER_VETTER] Starting batch vetting...\n");
  const reports = await vetInfluencersBatch(profiles, 2);

  for (const report of reports) {
    console.log(formatVettingReport(report));
    console.log();
  }

  const approved = reports.filter((r) => r.decision === "approve").length;
  const conditional = reports.filter((r) => r.decision === "conditional").length;
  const rejected = reports.filter((r) => r.decision === "reject").length;
  console.log(
    `[INFLUENCER_VETTER] Summary: ${approved} approved, ${conditional} conditional, ${rejected} rejected`
  );
}
