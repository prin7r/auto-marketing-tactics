/**
 * Mutiny variant flow tests.
 * Stubs axios to avoid real API calls.
 * Tests: account domain → Mutiny identify → variant returned / fallback to default.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";

vi.mock("axios");

const mockPost = vi.fn();
const mockGet = vi.fn();

// axios.create returns a mock instance
vi.mocked(axios.create).mockReturnValue({
  post: mockPost,
  get: mockGet,
} as unknown as ReturnType<typeof axios.create>);

const { identifyAndGetVariant, trackConversion, listExperiences } =
  await import("../src/clients/mutiny.js");

const ENTERPRISE_VARIANT = {
  variantId: "v-ent-001",
  segmentName: "Enterprise Tier 1",
  heroHeadline: "The enterprise platform your team deserves",
  heroSubheadline: "SOC 2 Type II certified. 99.99% uptime SLA.",
  ctaText: "Book a demo",
  ctaUrl: "/demo",
  pricingTier: "enterprise",
};

describe("identifyAndGetVariant", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns personalized variant for a known enterprise domain", async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: "sess-abc-123",
        variant: ENTERPRISE_VARIANT,
        personalized: true,
      },
    });

    const result = await identifyAndGetVariant({
      anonymousId: "anon-xyz",
      domain: "bigcorp.io",
      pageUrl: "https://example.com/home",
      firmographics: { industry: "software", employeeCount: 1200 },
      segment: "tier1",
    });

    expect(result.personalized).toBe(true);
    expect(result.variant?.variantId).toBe("v-ent-001");
    expect(result.variant?.heroHeadline).toBe(
      "The enterprise platform your team deserves"
    );
    expect(result.variant?.pricingTier).toBe("enterprise");
    expect(result.sessionId).toBe("sess-abc-123");
  });

  it("returns null variant for unknown / unmatched domain", async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: "sess-def-456",
        variant: null,
        personalized: false,
      },
    });

    const result = await identifyAndGetVariant({
      anonymousId: "anon-no-match",
      domain: "unknown-startup.io",
      pageUrl: "https://example.com/pricing",
      segment: "unknown",
    });

    expect(result.personalized).toBe(false);
    expect(result.variant).toBeNull();
  });

  it("gracefully handles API error — returns fallback default response", async () => {
    mockPost.mockRejectedValueOnce(new Error("Network timeout"));

    const result = await identifyAndGetVariant({
      anonymousId: "anon-error-case",
      domain: "acme.com",
      pageUrl: "https://example.com/",
      segment: "tier2",
    });

    // Should NOT throw; should return safe fallback
    expect(result.personalized).toBe(false);
    expect(result.variant).toBeNull();
    expect(result.sessionId).toMatch(/^fallback-/);
  });

  it("works without domain (pure anonymous visit)", async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        sessionId: "sess-anon-789",
        variant: null,
        personalized: false,
      },
    });

    const result = await identifyAndGetVariant({
      anonymousId: "anon-no-domain",
      pageUrl: "https://example.com/blog/article",
    });

    expect(result.personalized).toBe(false);
    expect(result.variant).toBeNull();
  });
});

describe("trackConversion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls Mutiny conversions endpoint with correct payload", async () => {
    mockPost.mockResolvedValueOnce({ data: {} });
    await trackConversion("sess-abc-123", "demo_booked", 1);
    expect(mockPost).toHaveBeenCalledWith("/conversions", {
      sessionId: "sess-abc-123",
      goalName: "demo_booked",
      value: 1,
    });
  });

  it("does not throw when conversion tracking fails", async () => {
    mockPost.mockRejectedValueOnce(new Error("API error"));
    await expect(
      trackConversion("sess-bad", "demo_booked")
    ).resolves.not.toThrow();
  });
});

describe("listExperiences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns list of active experiences", async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        experiences: [
          { id: "exp-1", name: "Enterprise Hero", status: "active" },
          { id: "exp-2", name: "SMB Pricing Emphasis", status: "active" },
        ],
      },
    });

    const experiences = await listExperiences();
    expect(experiences).toHaveLength(2);
    expect((experiences[0] as { id: string }).id).toBe("exp-1");
  });

  it("returns empty array when API returns no experiences", async () => {
    mockGet.mockResolvedValueOnce({ data: { experiences: [] } });
    const experiences = await listExperiences();
    expect(experiences).toHaveLength(0);
  });
});
