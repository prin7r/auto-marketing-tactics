import { describe, it, expect, vi, beforeEach } from "vitest";
import { MODELS } from "../src/clients/anthropic.js";
import {
  buildOutlineSystemPrompt,
  buildOutlineUserPrompt,
  buildSectionSystemPrompt,
  buildSectionUserPrompt,
  buildFinalAssemblySystemPrompt,
  buildFinalAssemblyUserPrompt,
} from "../src/lib/prompts.js";

// ─── Mock @anthropic-ai/sdk ───────────────────────────────────────────────────
vi.mock("@anthropic-ai/sdk", () => {
  const mockCreate = vi.fn();
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: { create: mockCreate },
    })),
    __mockCreate: mockCreate,
  };
});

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

// ─── Import complete after mocks ─────────────────────────────────────────────
const { complete, parseJsonResponse } = await import("../src/clients/anthropic.js");

describe("prompt chaining — outline → sections → assembly", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses claude-sonnet-4-6 model for all draft generation steps", () => {
    expect(MODELS.SONNET).toBe("claude-sonnet-4-6");
    expect(MODELS.HAIKU).toBe("claude-haiku-4-5-20251001");
    expect(MODELS.OPUS).toBe("claude-opus-4-7");
  });

  it("buildOutlineUserPrompt includes keyword and target word count", () => {
    const prompt = buildOutlineUserPrompt({
      briefId: "brief-1",
      keyword: "content marketing strategy",
      outline: "Intro\nH2 One\nH2 Two",
      targetWordCount: 2000,
    });
    expect(prompt).toContain("content marketing strategy");
    expect(prompt).toContain("2000");
    expect(prompt).toContain("sections");
  });

  it("buildSectionUserPrompt injects previous section for continuity", () => {
    const prev = "This is the previous section text about topic A.";
    const prompt = buildSectionUserPrompt("Section B", ["point 1", "point 2"], 400, prev);
    expect(prompt).toContain("Section B");
    expect(prompt).toContain("point 1");
    expect(prompt).toContain(prev.slice(0, 100));
  });

  it("buildSectionUserPrompt omits previous section when undefined", () => {
    const prompt = buildSectionUserPrompt("Intro", ["hook", "thesis"], 300);
    expect(prompt).not.toContain("Previous section");
    expect(prompt).toContain("Intro");
  });

  it("buildFinalAssemblyUserPrompt includes all section texts", () => {
    const sections = ["Section A content", "Section B content", "Section C content"];
    const prompt = buildFinalAssemblyUserPrompt("Test Article", sections);
    sections.forEach((s) => expect(prompt).toContain(s));
    expect(prompt).toContain("Test Article");
  });

  it("outline system prompt instructs JSON-only output", () => {
    const sys = buildOutlineSystemPrompt();
    expect(sys.toLowerCase()).toContain("json");
    expect(sys).not.toContain("n8n");
  });

  it("section system prompt mentions E-E-A-T", () => {
    const sys = buildSectionSystemPrompt();
    expect(sys.toUpperCase()).toContain("E-E-A-T");
  });

  it("final assembly system prompt instructs markdown output", () => {
    const sys = buildFinalAssemblySystemPrompt();
    expect(sys.toLowerCase()).toContain("markdown");
  });

  it("parseJsonResponse strips markdown fences", () => {
    const raw = "```json\n{\"key\": \"value\"}\n```";
    const parsed = parseJsonResponse<{ key: string }>(raw);
    expect(parsed.key).toBe("value");
  });

  it("parseJsonResponse handles plain JSON without fences", () => {
    const raw = '{"sections": [{"h2": "Intro", "h3s": [], "keyPoints": [], "wordCount": 300}]}';
    const parsed = parseJsonResponse<{ sections: unknown[] }>(raw);
    expect(parsed.sections).toHaveLength(1);
  });

  it("complete retries on 429 and resolves on success", async () => {
    const { __mockCreate } = await import("@anthropic-ai/sdk") as unknown as {
      __mockCreate: ReturnType<typeof vi.fn>;
    };

    const rateLimitError = Object.assign(new Error("rate limit"), { status: 429 });
    __mockCreate
      .mockRejectedValueOnce(rateLimitError)
      .mockResolvedValueOnce({
        content: [{ type: "text", text: '{"result":"ok"}' }],
        usage: { input_tokens: 100, output_tokens: 50 },
      });

    const result = await complete(MODELS.SONNET, "system", [{ role: "user", content: "test" }]);
    expect(result).toBe('{"result":"ok"}');
    expect(__mockCreate).toHaveBeenCalledTimes(2);
  });

  it("complete does not pass max_tokens or temperature", async () => {
    const { __mockCreate } = await import("@anthropic-ai/sdk") as unknown as {
      __mockCreate: ReturnType<typeof vi.fn>;
    };

    __mockCreate.mockResolvedValueOnce({
      content: [{ type: "text", text: "ok" }],
      usage: { input_tokens: 10, output_tokens: 5 },
    });

    await complete(MODELS.SONNET, "sys", [{ role: "user", content: "hi" }]);

    const callArgs = __mockCreate.mock.calls[0][0] as Record<string, unknown>;
    expect(callArgs).not.toHaveProperty("max_tokens");
    expect(callArgs).not.toHaveProperty("temperature");
  });
});
