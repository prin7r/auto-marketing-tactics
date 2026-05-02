import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  buildRepurposeSystemPrompt,
  buildRepurposeUserPrompt,
  type RepurposeContext,
} from "../src/lib/prompts.js";

// ─── Mock config ──────────────────────────────────────────────────────────────
vi.mock("../src/config.js", () => ({
  getConfig: () => ({
    ANTHROPIC_API_KEY: "test-key",
    REDIS_URL: "redis://localhost:6379",
    DATABASE_URL: "postgres://localhost/test",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    PUBLICATION_LOG_RETENTION_DAYS: 180,
  }),
}));

// ─── Mock Anthropic ───────────────────────────────────────────────────────────
vi.mock("@anthropic-ai/sdk", () => {
  const mockCreate = vi.fn();
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: { create: mockCreate },
    })),
    __mockCreate: mockCreate,
  };
});

describe("repurpose — article → platform variants", () => {
  const sampleArticle: RepurposeContext = {
    articleTitle: "10 B2B Content Marketing Strategies for 2026",
    articleBody: `# 10 B2B Content Marketing Strategies for 2026

Content marketing has evolved dramatically. In this guide we cover the top strategies
that drive pipeline for B2B SaaS companies in 2026.

## Strategy 1: AI-Assisted SEO Briefs
Use Claude Sonnet 4.6 with SurferSEO to generate data-backed briefs in minutes.

## Strategy 2: Repurposing at Scale
One long-form article becomes 10+ pieces across Twitter threads, LinkedIn posts,
and Telegram channel updates.`,
    targetPlatform: "twitter_thread",
  };

  it("twitter_thread system prompt instructs numbered tweet format", () => {
    const sys = buildRepurposeSystemPrompt("twitter_thread");
    expect(sys).toContain("8–12 tweets");
    expect(sys).toContain("1/");
    expect(sys).toContain("tweets");
    expect(sys).toContain("280");
  });

  it("linkedin system prompt produces single post JSON", () => {
    const sys = buildRepurposeSystemPrompt("linkedin");
    expect(sys).toContain('"post"');
    expect(sys).toContain("hashtags");
    expect(sys).toMatch(/150.{1,5}300\s*words/i);
  });

  it("telegram system prompt produces message JSON under 150 words", () => {
    const sys = buildRepurposeSystemPrompt("telegram");
    expect(sys).toContain('"message"');
    expect(sys).toContain("[LINK]");
    expect(sys).toMatch(/80.{1,5}150\s*words/i);
  });

  it("buildRepurposeUserPrompt includes article title and truncated body", () => {
    const ctx: RepurposeContext = { ...sampleArticle, targetPlatform: "linkedin" };
    const prompt = buildRepurposeUserPrompt(ctx);
    expect(prompt).toContain("10 B2B Content Marketing Strategies");
    expect(prompt).toContain("Strategy 1");
    expect(prompt).toContain("linkedin");
  });

  it("buildRepurposeUserPrompt truncates body at 3000 chars", () => {
    const longBody = "x".repeat(5000);
    const ctx: RepurposeContext = {
      ...sampleArticle,
      articleBody: longBody,
      targetPlatform: "twitter_thread",
    };
    const prompt = buildRepurposeUserPrompt(ctx);
    // Body portion of prompt should not exceed 3000 chars from the body
    const bodyStart = prompt.indexOf("Article content:");
    const bodyPortion = prompt.slice(bodyStart);
    expect(bodyPortion.length).toBeLessThan(3100);
  });

  it("all three platform system prompts request JSON output", () => {
    const platforms: RepurposeContext["targetPlatform"][] = [
      "twitter_thread",
      "linkedin",
      "telegram",
    ];
    for (const platform of platforms) {
      const sys = buildRepurposeSystemPrompt(platform);
      expect(sys).toContain("JSON");
    }
  });

  it("twitter_thread system prompt includes [LINK] placeholder instruction", () => {
    const sys = buildRepurposeSystemPrompt("twitter_thread");
    expect(sys).toContain("[LINK]");
  });

  it("telegram system prompt forbids markdown headers", () => {
    const sys = buildRepurposeSystemPrompt("telegram");
    expect(sys.toLowerCase()).toContain("no markdown");
  });

  it("linkedin system prompt discourages opening cliché", () => {
    const sys = buildRepurposeSystemPrompt("linkedin");
    expect(sys).toContain("I'm excited to share");
  });

  describe("end-to-end mock — complete() produces parseable repurpose JSON", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("twitter thread mock returns array of tweet strings", async () => {
      const { __mockCreate } = await import("@anthropic-ai/sdk") as unknown as {
        __mockCreate: ReturnType<typeof vi.fn>;
      };

      const mockTweets = ["1/ Hook tweet here #content", "2/ Key point one", "3/ Key point two [LINK]"];
      __mockCreate.mockResolvedValueOnce({
        content: [{ type: "text", text: JSON.stringify({ tweets: mockTweets }) }],
        usage: { input_tokens: 200, output_tokens: 80 },
      });

      const { complete, parseJsonResponse } = await import("../src/clients/anthropic.js");
      const raw = await complete("claude-sonnet-4-6", "system", [
        { role: "user", content: buildRepurposeUserPrompt({ ...sampleArticle, targetPlatform: "twitter_thread" }) },
      ]);
      const parsed = parseJsonResponse<{ tweets: string[] }>(raw);

      expect(Array.isArray(parsed.tweets)).toBe(true);
      expect(parsed.tweets[0]).toContain("1/");
    });

    it("linkedin mock returns post string with hashtags", async () => {
      const { __mockCreate } = await import("@anthropic-ai/sdk") as unknown as {
        __mockCreate: ReturnType<typeof vi.fn>;
      };

      const mockPost = "Great insights on B2B content...\n\n#ContentMarketing #B2B #SEO";
      __mockCreate.mockResolvedValueOnce({
        content: [{ type: "text", text: JSON.stringify({ post: mockPost }) }],
        usage: { input_tokens: 150, output_tokens: 60 },
      });

      const { complete, parseJsonResponse } = await import("../src/clients/anthropic.js");
      const raw = await complete("claude-sonnet-4-6", "system", [
        { role: "user", content: buildRepurposeUserPrompt({ ...sampleArticle, targetPlatform: "linkedin" }) },
      ]);
      const parsed = parseJsonResponse<{ post: string }>(raw);
      expect(typeof parsed.post).toBe("string");
      expect(parsed.post).toContain("#");
    });
  });
});
