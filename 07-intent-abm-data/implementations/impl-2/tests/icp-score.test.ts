/**
 * ICP Scoring Formula Tests
 *
 * Verifies deterministic scoring behavior across signal combinations.
 * No external API calls — pure unit tests.
 */

import { describe, it, expect, beforeAll } from "vitest";

// Set env before importing config
beforeAll(() => {
  process.env["COGNISM_TOKEN"] = "tok_test_cognism_1234567890";
  process.env["APOLLO_API_KEY"] = "apl_test_1234567890abcdef";
  process.env["BOMBORA_API_KEY"] = "bom_test_1234567890abcdef";
  process.env["SIXSENSE_API_KEY"] = "6s_test_1234567890abcdef";
  process.env["CLEARBIT_KEY"] = "sk_test_clearbit_1234567890ab";
  process.env["LINKEDIN_SN_TOKEN"] = "AQV_test_linkedin_1234567890";
  process.env["DATABASE_URL"] = "postgresql://test:test@localhost:5432/test";
  process.env["REDIS_URL"] = "redis://localhost:6379";
  // Weights sum to 1.0
  process.env["ICP_WEIGHT_FIRMOGRAPHIC"] = "0.30";
  process.env["ICP_WEIGHT_INTENT"] = "0.25";
  process.env["ICP_WEIGHT_TECHNOGRAPHIC"] = "0.20";
  process.env["ICP_WEIGHT_ENGAGEMENT"] = "0.15";
  process.env["ICP_WEIGHT_RECENCY"] = "0.10";
  process.env["HOT_SCORE_THRESHOLD"] = "70";
  process.env["WARM_SCORE_THRESHOLD"] = "40";
  process.env["ICP_TARGET_INDUSTRIES"] = "Software|Technology|SaaS";
  process.env["ICP_TARGET_EMPLOYEE_MIN"] = "50";
  process.env["ICP_TARGET_EMPLOYEE_MAX"] = "5000";
  process.env["ICP_TARGET_REVENUE_MIN_USD"] = "5000000";
  process.env["ICP_TARGET_REVENUE_MAX_USD"] = "500000000";
});

const { computeIcpScore, assignTier } = await import("../src/lib/icp-score.js");

// ─── Helpers ──────────────────────────────────────────────────────────────────

const perfectFirmographic = {
  employee_count: 500,
  revenue_usd: 50_000_000,
  industry: "SaaS",
  country: "US",
};

const unknownFirmographic = {
  employee_count: null,
  revenue_usd: null,
  industry: null,
  country: null,
};

const strongIntent = {
  bombora_surge: 85,
  sixsense_stage: "decision" as const,
  matched_topic_count: 4,
};

const noIntent = {
  bombora_surge: null,
  sixsense_stage: null,
  matched_topic_count: 0,
};

const richTech = {
  tech_stack: ["salesforce", "hubspot", "outreach"],
  target_tech: ["salesforce", "hubspot", "marketo"],
  competitor_tech: ["demandbase", "6sense"],
};

const emptyTech = {
  tech_stack: [],
  target_tech: ["salesforce"],
  competitor_tech: ["demandbase"],
};

const activeEngagement = {
  page_score: 20,
  session_count: 8,
  last_engagement_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
};

const noEngagement = {
  page_score: 0,
  session_count: 0,
  last_engagement_at: null,
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("computeIcpScore", () => {
  it("returns HOT for perfect ICP match with strong intent", () => {
    const result = computeIcpScore({
      firmographic: perfectFirmographic,
      intent: strongIntent,
      technographic: richTech,
      engagement: activeEngagement,
    });

    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.tier).toBe("HOT");
    expect(result.breakdown.firmographic).toBeGreaterThan(0);
    expect(result.breakdown.intent).toBeGreaterThan(0);
  });

  it("returns COLD when all signals are null/empty", () => {
    const result = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: noIntent,
      technographic: emptyTech,
      engagement: noEngagement,
    });

    expect(result.score).toBeLessThan(40);
    expect(result.tier).toBe("COLD");
  });

  it("score is 0–100 inclusive for all combinations", () => {
    const combos = [
      { firmographic: perfectFirmographic, intent: strongIntent, technographic: richTech, engagement: activeEngagement },
      { firmographic: unknownFirmographic, intent: noIntent, technographic: emptyTech, engagement: noEngagement },
      { firmographic: perfectFirmographic, intent: noIntent, technographic: emptyTech, engagement: noEngagement },
      { firmographic: unknownFirmographic, intent: strongIntent, technographic: richTech, engagement: activeEngagement },
    ];

    for (const input of combos) {
      const result = computeIcpScore(input);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    }
  });

  it("firmographic score is 100 for perfect ICP company", () => {
    const result = computeIcpScore({
      firmographic: perfectFirmographic,
      intent: noIntent,
      technographic: emptyTech,
      engagement: noEngagement,
    });
    expect(result.breakdown.firmographic).toBe(100);
  });

  it("intent score increases with higher Bombora surge", () => {
    const lowSurge = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: { bombora_surge: 20, sixsense_stage: null, matched_topic_count: 0 },
      technographic: emptyTech,
      engagement: noEngagement,
    });

    const highSurge = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: { bombora_surge: 90, sixsense_stage: null, matched_topic_count: 0 },
      technographic: emptyTech,
      engagement: noEngagement,
    });

    expect(highSurge.breakdown.intent).toBeGreaterThan(lowSurge.breakdown.intent);
  });

  it("6sense decision stage scores higher than awareness", () => {
    const awareness = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: { bombora_surge: null, sixsense_stage: "awareness", matched_topic_count: 0 },
      technographic: emptyTech,
      engagement: noEngagement,
    });

    const decision = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: { bombora_surge: null, sixsense_stage: "decision", matched_topic_count: 0 },
      technographic: emptyTech,
      engagement: noEngagement,
    });

    expect(decision.breakdown.intent).toBeGreaterThan(awareness.breakdown.intent);
  });

  it("competitor tech detection contributes to technographic score", () => {
    const noCompetitor = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: noIntent,
      technographic: { tech_stack: ["salesforce"], target_tech: ["salesforce"], competitor_tech: ["demandbase"] },
      engagement: noEngagement,
    });

    const withCompetitor = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: noIntent,
      technographic: { tech_stack: ["salesforce", "demandbase"], target_tech: ["salesforce"], competitor_tech: ["demandbase"] },
      engagement: noEngagement,
    });

    expect(withCompetitor.breakdown.technographic).toBeGreaterThan(noCompetitor.breakdown.technographic);
  });

  it("recency score decays over time", () => {
    const recentEngagement = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: noIntent,
      technographic: emptyTech,
      engagement: {
        page_score: 0,
        session_count: 0,
        last_engagement_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      },
    });

    const staleEngagement = computeIcpScore({
      firmographic: unknownFirmographic,
      intent: noIntent,
      technographic: emptyTech,
      engagement: {
        page_score: 0,
        session_count: 0,
        last_engagement_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days ago
      },
    });

    expect(recentEngagement.breakdown.recency).toBeGreaterThan(staleEngagement.breakdown.recency);
  });

  it("rationale string is non-empty", () => {
    const result = computeIcpScore({
      firmographic: perfectFirmographic,
      intent: strongIntent,
      technographic: richTech,
      engagement: activeEngagement,
    });
    expect(result.rationale.length).toBeGreaterThan(0);
    expect(result.rationale).toContain(String(result.score));
  });

  it("breakdown components sum approximately to total score (weighted)", () => {
    const result = computeIcpScore({
      firmographic: perfectFirmographic,
      intent: strongIntent,
      technographic: richTech,
      engagement: activeEngagement,
    });

    const weights = [0.30, 0.25, 0.20, 0.15, 0.10];
    const components = [
      result.breakdown.firmographic,
      result.breakdown.intent,
      result.breakdown.technographic,
      result.breakdown.engagement,
      result.breakdown.recency,
    ];

    const expected = Math.round(components.reduce((sum, c, i) => sum + c * (weights[i] ?? 0), 0));
    expect(Math.abs(result.score - expected)).toBeLessThanOrEqual(2); // rounding tolerance
  });
});

describe("assignTier", () => {
  it("assigns HOT at threshold boundary", () => {
    expect(assignTier(70)).toBe("HOT");
    expect(assignTier(100)).toBe("HOT");
  });

  it("assigns WARM between thresholds", () => {
    expect(assignTier(69)).toBe("WARM");
    expect(assignTier(40)).toBe("WARM");
  });

  it("assigns COLD below warm threshold", () => {
    expect(assignTier(39)).toBe("COLD");
    expect(assignTier(0)).toBe("COLD");
  });
});
