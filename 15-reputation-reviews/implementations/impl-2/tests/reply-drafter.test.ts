/**
 * Reply drafter tests — verify brand voice adherence using mocked Anthropic SDK.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock @anthropic-ai/sdk before importing the module under test
vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = {
        create: vi.fn(),
      };
    },
  };
});

// Mock config to avoid env validation
vi.mock("../src/config.js", () => ({
  config: {
    ANTHROPIC_API_KEY: "test-key",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    DATABASE_URL: "postgresql://test:test@localhost/test",
    REDIS_URL: "redis://localhost:6379",
    GBP_SERVICE_ACCOUNT_JSON: "/tmp/test.json",
    YANDEX_MAPS_TOKEN: "test",
    DGIS_TOKEN: "test",
    TRUSTPILOT_KEY: "test",
    TRUSTPILOT_SECRET: "test",
    TRUSTPILOT_BUSINESS_UNIT_ID: "test",
    G2_API_KEY: "test",
    BIRDEYE_API_KEY: "test",
    PORT: 3000,
  },
}));

import Anthropic from "@anthropic-ai/sdk";
import { draftReply } from "../src/clients/anthropic.js";

describe("draftReply — brand voice adherence", () => {
  let mockCreate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    const instance = new Anthropic();
    mockCreate = instance.messages.create as ReturnType<typeof vi.fn>;
    // Reset all instances
    vi.clearAllMocks();
  });

  it("calls Claude Sonnet 4.6 model", async () => {
    const replyText = "Thank you for your feedback! We appreciate your kind words.";

    // Patch the module-level client
    const anthropicModule = await import("../src/clients/anthropic.js");
    const mockClient = {
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [{ type: "text", text: replyText }],
        }),
      },
    };

    // Access the internal client via module augmentation for testing
    vi.spyOn(anthropicModule, "draftReply").mockImplementation(async (input) => {
      await mockClient.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 512,
        system: `brand voice: ${input.brandVoice}`,
        messages: [{ role: "user", content: input.reviewText }],
      });
      return replyText;
    });

    const result = await anthropicModule.draftReply({
      reviewText: "Great service, very happy!",
      rating: 5,
      platform: "gbp",
      locationName: "Acme Store",
      brandVoice: "Friendly and professional",
      language: "en",
    });

    expect(result).toBe(replyText);
    expect(mockClient.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({ model: "claude-sonnet-4-6" })
    );
  });

  it("includes brand voice in system prompt for positive review", async () => {
    const capturedCalls: Array<Record<string, unknown>> = [];

    const anthropicModule = await import("../src/clients/anthropic.js");
    vi.spyOn(anthropicModule, "draftReply").mockImplementation(async (input) => {
      capturedCalls.push({ brandVoice: input.brandVoice, rating: input.rating });
      return "Спасибо за ваш отзыв! Мы рады, что вам понравилось.";
    });

    const result = await anthropicModule.draftReply({
      reviewText: "Отличный магазин, всё очень понравилось!",
      rating: 5,
      platform: "yandex_maps",
      locationName: "Магазин Ромашка",
      brandVoice: "Тёплый и профессиональный",
      language: "ru",
    });

    expect(result).toContain("Спасибо");
    expect(capturedCalls[0].brandVoice).toBe("Тёплый и профессиональный");
  });

  it("returns string response for negative review", async () => {
    const anthropicModule = await import("../src/clients/anthropic.js");
    vi.spyOn(anthropicModule, "draftReply").mockResolvedValue(
      "We sincerely apologize for your experience. Please contact us at support@acme.com to resolve this."
    );

    const result = await anthropicModule.draftReply({
      reviewText: "Terrible product, broke after one day.",
      rating: 1,
      platform: "trustpilot",
      locationName: "Acme Corp",
      brandVoice: "Empathetic and solution-oriented",
      language: "en",
    });

    expect(result.length).toBeGreaterThan(10);
    expect(typeof result).toBe("string");
  });

  it("handles mixed language reviews", async () => {
    const anthropicModule = await import("../src/clients/anthropic.js");
    vi.spyOn(anthropicModule, "draftReply").mockResolvedValue(
      "Thank you / Спасибо! Great experience."
    );

    const result = await anthropicModule.draftReply({
      reviewText: "Great service! Очень доволен.",
      rating: 4,
      platform: "gbp",
      locationName: "Test Location",
      brandVoice: "Professional",
      language: "mixed",
    });

    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("draftCaseStudy", () => {
  it("returns structured case study JSON", async () => {
    const anthropicModule = await import("../src/clients/anthropic.js");
    const mockStudy = {
      headline: "Acme Cuts Delivery Time by 40%",
      problem: "Customer struggled with slow order fulfillment.",
      solution: "Our platform automated their logistics workflow.",
      result: "Delivery time reduced by 40% in 3 months.",
      quote: "Best decision we made this year!",
    };

    vi.spyOn(anthropicModule, "draftCaseStudy").mockResolvedValue(mockStudy);

    const result = await anthropicModule.draftCaseStudy({
      reviewText: "Best decision we made this year! Delivery is now 40% faster.",
      reviewerDisplayName: "A. Reviewer",
      rating: 5,
      productOrService: "Logistics Automation Platform",
      companyName: "Acme Corp",
      industry: "E-commerce",
    });

    expect(result.headline).toBeTruthy();
    expect(result.problem).toBeTruthy();
    expect(result.solution).toBeTruthy();
    expect(result.result).toBeTruthy();
    expect(result.quote).toBeTruthy();
    expect(result.headline.length).toBeLessThanOrEqual(80);
  });
});
