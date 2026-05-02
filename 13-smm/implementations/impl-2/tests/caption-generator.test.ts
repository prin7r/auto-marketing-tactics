import { describe, it, expect, vi, beforeEach } from "vitest";

// Env before imports
process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
process.env.DATABASE_URL = "postgresql://localhost/test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.AYRSHARE_API_KEY = "test";
process.env.MARKET_MODE = "global";
process.env.TIKTOK_CLIENT_KEY = "test";
process.env.TIKTOK_CLIENT_SECRET = "test";
process.env.TIKTOK_ACCESS_TOKEN = "test";
process.env.IG_ACCESS_TOKEN = "test";
process.env.IG_ACCOUNT_ID = "test";
process.env.FB_PAGE_TOKEN = "test";
process.env.FB_PAGE_ID = "test";
process.env.VK_ACCESS_TOKEN = "test";
process.env.VK_GROUP_ID = "test";
process.env.TG_BOT_TOKEN = "test";
process.env.TG_CHANNEL = "test";
process.env.YT_OAUTH_JSON = JSON.stringify({ client_id: "c", client_secret: "s", refresh_token: "r" });
process.env.BRAND24_TOKEN = "test";
process.env.BRAND24_PROJECT_IDS = "123";
process.env.HYPEAUDITOR_KEY = "test";

vi.mock("@anthropic-ai/sdk", () => ({
  default: vi.fn().mockImplementation(() => ({
    messages: {
      create: vi.fn(),
    },
  })),
}));

import Anthropic from "@anthropic-ai/sdk";
import {
  optimizeCaption,
  truncateCaption,
  enforceHashtagLimit,
  getRules,
  buildSystemPrompt,
  type Platform,
} from "../src/lib/caption-optimizer.js";

// Mock the Anthropic client for caption generation tests
const mockMessagesCreate = vi.fn();
vi.mocked(Anthropic).mockImplementation(
  () =>
    ({
      messages: { create: mockMessagesCreate },
    }) as unknown as Anthropic
);

describe("Caption generator — length constraints per platform", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getRules", () => {
    it("Instagram allows 30 hashtags, 2200 chars", () => {
      const rules = getRules("instagram");
      expect(rules.maxHashtags).toBe(30);
      expect(rules.maxChars).toBe(2200);
      expect(rules.emojiAllowed).toBe(true);
    });

    it("TikTok allows max 10 hashtags", () => {
      const rules = getRules("tiktok");
      expect(rules.maxHashtags).toBe(10);
    });

    it("LinkedIn disallows emoji", () => {
      const rules = getRules("linkedin");
      expect(rules.emojiAllowed).toBe(false);
    });

    it("LinkedIn allows max 5 hashtags", () => {
      const rules = getRules("linkedin");
      expect(rules.maxHashtags).toBe(5);
    });

    it("Telegram max 4096 chars", () => {
      const rules = getRules("telegram");
      expect(rules.maxChars).toBe(4096);
    });

    it("YouTube requires #Shorts note in voiceNotes", () => {
      const rules = getRules("youtube");
      expect(rules.voiceNotes).toContain("#Shorts");
    });
  });

  describe("truncateCaption", () => {
    it("does not truncate caption within limit", () => {
      const caption = "Short caption";
      expect(truncateCaption(caption, "instagram")).toBe("Short caption");
    });

    it("truncates long caption with ellipsis", () => {
      const long = "a".repeat(2250);
      const result = truncateCaption(long, "instagram");
      expect(result.length).toBe(2200);
      expect(result.endsWith("...")).toBe(true);
    });

    it("truncates TikTok caption to 2200 chars", () => {
      const long = "x".repeat(3000);
      const result = truncateCaption(long, "tiktok");
      expect(result.length).toBeLessThanOrEqual(2200);
    });

    it("truncates LinkedIn caption to 3000 chars", () => {
      const long = "L".repeat(4000);
      const result = truncateCaption(long, "linkedin");
      expect(result.length).toBeLessThanOrEqual(3000);
    });
  });

  describe("enforceHashtagLimit", () => {
    it("keeps hashtags under Instagram limit of 30", () => {
      const tags = Array.from({ length: 35 }, (_, i) => `#tag${i}`).join(" ");
      const caption = `Great post! ${tags}`;
      const result = enforceHashtagLimit(caption, "instagram");
      const remaining = (result.match(/#\w+/g) ?? []).length;
      expect(remaining).toBeLessThanOrEqual(30);
    });

    it("keeps all hashtags when under limit", () => {
      const caption = "#product #sale #fyp";
      const result = enforceHashtagLimit(caption, "tiktok");
      expect(result).toBe(caption);
    });

    it("strips hashtags above TikTok limit of 10", () => {
      const tags = Array.from({ length: 15 }, (_, i) => `#tag${i}`).join(" ");
      const result = enforceHashtagLimit(tags, "tiktok");
      const remaining = (result.match(/#\w+/g) ?? []).length;
      expect(remaining).toBeLessThanOrEqual(10);
    });

    it("handles Cyrillic hashtags for VK", () => {
      const caption = "#продукт #скидка #новинка #тренд #бренд #акция #лайк #подарок #стиль #красота #мода #лето";
      const result = enforceHashtagLimit(caption, "vk"); // limit: 10
      const remaining = (result.match(/#[\w\u0400-\u04FF]+/g) ?? []).length;
      expect(remaining).toBeLessThanOrEqual(10);
    });
  });

  describe("optimizeCaption", () => {
    it("applies both truncation and hashtag limit", () => {
      const longTags = Array.from({ length: 40 }, (_, i) => `#tag${i}`).join(" ");
      const long = "a".repeat(2000) + " " + longTags;
      const result = optimizeCaption(long, "instagram");
      expect(result.length).toBeLessThanOrEqual(2200);
    });

    it("collapses multiple spaces after tag removal", () => {
      const caption = "Hello  #one  #two  #three world";
      const result = optimizeCaption(caption, "linkedin"); // limit 5, all 3 tags keep
      expect(result).not.toContain("  ");
    });
  });

  describe("buildSystemPrompt", () => {
    it("includes platform name in prompt", () => {
      const prompt = buildSystemPrompt("instagram");
      expect(prompt.toLowerCase()).toContain("instagram");
    });

    it("mentions emoji policy for LinkedIn (not allowed)", () => {
      const prompt = buildSystemPrompt("linkedin");
      expect(prompt).toContain("NOT allowed");
    });

    it("mentions emoji allowed for Instagram", () => {
      const prompt = buildSystemPrompt("instagram");
      expect(prompt).toContain("allowed");
      expect(prompt).not.toContain("NOT allowed");
    });

    it("includes max chars for every platform", () => {
      const platforms: Platform[] = [
        "instagram",
        "tiktok",
        "facebook",
        "vk",
        "telegram",
        "linkedin",
        "youtube",
        "pinterest",
      ];
      for (const p of platforms) {
        const prompt = buildSystemPrompt(p);
        expect(prompt).toContain("chars");
        expect(typeof prompt).toBe("string");
        expect(prompt.length).toBeGreaterThan(50);
      }
    });
  });
});
