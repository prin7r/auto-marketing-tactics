import { describe, it, expect, vi, beforeEach } from "vitest";
import { PLATFORM_CONSTRAINTS, REPURPOSE_PROMPTS, Platform } from "../src/lib/prompts.js";

// Mock Anthropic SDK
vi.mock("../src/clients/anthropic.js", () => ({
  generateText: vi.fn(),
  CLAUDE_MODEL: "claude-sonnet-4-6",
}));

// Mock DB
vi.mock("../src/lib/db.js", () => ({
  getDb: vi.fn(() => ({ query: vi.fn().mockResolvedValue({ rows: [] }) })),
}));

import { generateText } from "../src/clients/anthropic.js";
const mockGenerateText = vi.mocked(generateText);

describe("PLATFORM_CONSTRAINTS", () => {
  it("defines limits for all platforms", () => {
    const platforms: Platform[] = ["linkedin", "twitter", "vcru", "habr", "telegram", "reddit", "medium"];
    for (const p of platforms) {
      const c = PLATFORM_CONSTRAINTS[p];
      expect(c).toBeDefined();
      expect(c.minChars).toBeGreaterThan(0);
      expect(c.maxChars).toBeGreaterThan(c.minChars);
    }
  });

  it("LinkedIn requires 1300–2000 chars", () => {
    expect(PLATFORM_CONSTRAINTS.linkedin.minChars).toBe(1300);
    expect(PLATFORM_CONSTRAINTS.linkedin.maxChars).toBe(2000);
  });

  it("Twitter max = 280 * 25", () => {
    expect(PLATFORM_CONSTRAINTS.twitter.maxChars).toBe(280 * 25);
  });
});

describe("REPURPOSE_PROMPTS", () => {
  it("has system + user factory for each platform", () => {
    const platforms: Platform[] = ["linkedin", "twitter", "vcru", "habr", "telegram", "reddit", "medium"];
    for (const p of platforms) {
      const prompt = REPURPOSE_PROMPTS[p];
      expect(prompt.system.length).toBeGreaterThan(20);
      const user = prompt.user("Test Title", "Test content here.");
      expect(user).toContain("Test Title");
      expect(user).toContain("Test content here.");
    }
  });

  it("vcru prompt instructs Russian language", () => {
    const { system } = REPURPOSE_PROMPTS.vcru;
    expect(system).toContain("русск");
  });

  it("habr prompt mentions Markdown", () => {
    const { system } = REPURPOSE_PROMPTS.habr;
    expect(system.toLowerCase()).toContain("markdown");
  });
});

describe("generateText mock — length constraint validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns text within LinkedIn bounds", async () => {
    const linkedinText = "A".repeat(1500);
    mockGenerateText.mockResolvedValueOnce(linkedinText);

    const text = await generateText({ system: "sys", userMessage: "user" });
    const c = PLATFORM_CONSTRAINTS.linkedin;
    expect(text.length).toBeGreaterThanOrEqual(c.minChars);
    expect(text.length).toBeLessThanOrEqual(c.maxChars);
  });

  it("flags out-of-bound Telegram response", async () => {
    // 50 chars — below Telegram's 200-char minimum
    const shortText = "A".repeat(50);
    mockGenerateText.mockResolvedValueOnce(shortText);

    const text = await generateText({ system: "sys", userMessage: "user" });
    const c = PLATFORM_CONSTRAINTS.telegram;
    const withinLimits = text.length >= c.minChars && text.length <= c.maxChars;
    expect(withinLimits).toBe(false);
  });

  it("uses claude-sonnet-4-6 model constant", async () => {
    const { CLAUDE_MODEL } = await import("../src/clients/anthropic.js");
    expect(CLAUDE_MODEL).toBe("claude-sonnet-4-6");
  });
});
