/**
 * Statsig client unit tests.
 * Uses vi.mock to stub the statsig-node SDK — no real API calls.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";

// Stub the entire statsig-node module
vi.mock("statsig-node", () => {
  const mockDynamicConfig = {
    get: vi.fn((key: string, fallback: unknown) => {
      const data: Record<string, unknown> = {
        variant: "treatment",
        cta_text: "Start your free trial",
        hero_headline: "Built for enterprise teams",
      };
      return data[key] ?? fallback;
    }),
  };

  return {
    default: {
      initialize: vi.fn().mockResolvedValue(undefined),
      shutdown: vi.fn(),
      flush: vi.fn().mockResolvedValue(undefined),
      checkGateSync: vi.fn((user: { userID: string }, gate: string) => {
        // Stub: gate 'premium_feature' enabled for userID 'premium_user'
        if (gate === "premium_feature" && user.userID === "premium_user") return true;
        if (gate === "always_on") return true;
        return false;
      }),
      getExperimentSync: vi.fn((user: { userID: string }, expName: string) => {
        if (expName === "hero_cta_experiment") return mockDynamicConfig;
        return { get: vi.fn((_k: string, fb: unknown) => fb) };
      }),
      getLayerSync: vi.fn(() => ({
        getValue: vi.fn((_k: string, fb: unknown) => fb),
      })),
      logEvent: vi.fn(),
    },
  };
});

// Must import AFTER mock
const { initStatsig, checkGate, getExperiment, logEvent } = await import(
  "../src/clients/statsig.js"
);

describe("statsig client", () => {
  beforeAll(async () => {
    // Inject minimal env before config is parsed
    process.env.STATSIG_SERVER_KEY = "secret-test-key";
    await initStatsig();
  });

  afterAll(async () => {
    const { shutdownStatsig } = await import("../src/clients/statsig.js");
    await shutdownStatsig();
  });

  describe("checkGate", () => {
    it("returns true for entitled user + matching gate", async () => {
      const result = await checkGate({ userID: "premium_user" }, "premium_feature");
      expect(result).toBe(true);
    });

    it("returns false for unentitled user", async () => {
      const result = await checkGate({ userID: "free_user" }, "premium_feature");
      expect(result).toBe(false);
    });

    it("returns true for always-on gate regardless of user", async () => {
      const result = await checkGate({ userID: "any_user_id" }, "always_on");
      expect(result).toBe(true);
    });
  });

  describe("getExperiment", () => {
    it("returns variant value from experiment config", async () => {
      const config = await getExperiment({ userID: "user_abc" }, "hero_cta_experiment");
      const variant = config.get("variant", "control");
      expect(variant).toBe("treatment");
    });

    it("returns CTA text from experiment config", async () => {
      const config = await getExperiment({ userID: "user_abc" }, "hero_cta_experiment");
      const ctaText = config.get("cta_text", "Sign up");
      expect(ctaText).toBe("Start your free trial");
    });

    it("falls back to default value for unknown key", async () => {
      const config = await getExperiment({ userID: "user_abc" }, "hero_cta_experiment");
      const unknown = config.get("nonexistent_key", "fallback_value");
      expect(unknown).toBe("fallback_value");
    });

    it("returns config with fallback values for unknown experiment", async () => {
      const config = await getExperiment({ userID: "user_xyz" }, "nonexistent_experiment");
      const value = config.get("some_key", "default");
      expect(value).toBe("default");
    });
  });

  describe("logEvent", () => {
    it("does not throw on valid event", () => {
      expect(() =>
        logEvent(
          { userID: "user_123" },
          "button_clicked",
          1,
          { button_id: "hero_cta" }
        )
      ).not.toThrow();
    });
  });
});
