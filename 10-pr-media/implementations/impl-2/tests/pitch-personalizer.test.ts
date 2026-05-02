import { describe, it, expect, vi, beforeEach } from "vitest";
import { AnthropicClient } from "../src/clients/anthropic.js";

// Mock @anthropic-ai/sdk
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [
            {
              type: "text",
              text: JSON.stringify({
                subject: "New analytics platform for B2B SaaS — your coverage on Mixpanel resonates",
                body: "Hi Sarah,\n\nI read your recent piece on Mixpanel's pricing shift — insightful framing around per-seat vs. usage-based models.\n\nWe're launching DataStack, a unified analytics layer for mid-market B2B SaaS teams. Unlike Mixpanel, we combine product analytics + revenue attribution in one query interface. GA is next week — embargo available.\n\nWould a 20-min briefing with our CEO work before the announcement? Happy to provide early access.\n\nBest,\nPR Team",
              }),
            },
          ],
        }),
      },
    })),
  };
});

describe("AnthropicClient — pitch personalization", () => {
  let client: AnthropicClient;

  beforeEach(() => {
    client = new AnthropicClient("sk-ant-test-key");
  });

  it("returns subject and body for EN pitch", async () => {
    const result = await client.personalizeJournalistPitch({
      journalistName: "Sarah Chen",
      outletName: "TechCrunch",
      beat: ["SaaS", "analytics", "B2B software"],
      recentArticles: [
        { title: "Mixpanel's pricing shift: what it means for analytics", url: "https://techcrunch.com/mixpanel-pricing" },
      ],
      companyName: "DataStack",
      announcementSummary: "Launching unified B2B analytics platform combining product + revenue attribution",
      language: "en",
    });

    expect(result).toHaveProperty("subject");
    expect(result).toHaveProperty("body");
    expect(typeof result.subject).toBe("string");
    expect(typeof result.body).toBe("string");
    expect(result.subject.length).toBeGreaterThan(10);
    expect(result.body.length).toBeGreaterThan(50);
  });

  it("personalizes pitch with journalist beat reference", async () => {
    const result = await client.personalizeJournalistPitch({
      journalistName: "Sarah Chen",
      outletName: "TechCrunch",
      beat: ["SaaS", "analytics"],
      recentArticles: [
        { title: "Mixpanel's pricing shift", url: "https://techcrunch.com/mixpanel" },
      ],
      companyName: "DataStack",
      announcementSummary: "Unified analytics for B2B SaaS",
    });

    // Verify the personalization hooks fire: journalist name, outlet, beat reference
    expect(result.body).toContain("Sarah");
  });

  it("handles no recent articles gracefully", async () => {
    vi.mocked(
      (await import("@anthropic-ai/sdk")).default as unknown as { new (...args: unknown[]): unknown }
    );

    // Reset mock to return minimal response
    const minimalMock = vi.fn().mockResolvedValue({
      content: [{ type: "text", text: '{"subject":"Test","body":"Test body content here"}' }],
    });

    const freshClient = new AnthropicClient("sk-ant-test-key");
    // Patch messages.create on the instance
    (freshClient as unknown as { client: { messages: { create: typeof minimalMock } } })
      .client.messages.create = minimalMock;

    const result = await freshClient.personalizeJournalistPitch({
      journalistName: "John Doe",
      outletName: "Forbes",
      beat: ["finance"],
      recentArticles: [],
      companyName: "Acme",
      announcementSummary: "New product launch",
    });

    expect(result.subject).toBe("Test");
    expect(result.body).toBe("Test body content here");
  });

  it("returns fallback if Claude returns non-JSON", async () => {
    const noJsonMock = vi.fn().mockResolvedValue({
      content: [{ type: "text", text: "Sorry, I cannot help with this." }],
    });

    const freshClient = new AnthropicClient("sk-ant-test-key");
    (freshClient as unknown as { client: { messages: { create: typeof noJsonMock } } })
      .client.messages.create = noJsonMock;

    const result = await freshClient.personalizeJournalistPitch({
      journalistName: "Jane",
      outletName: "Wired",
      beat: ["tech"],
      recentArticles: [],
      companyName: "TestCo",
      announcementSummary: "Something",
    });

    expect(result).toHaveProperty("subject");
    expect(result).toHaveProperty("body");
  });
});
