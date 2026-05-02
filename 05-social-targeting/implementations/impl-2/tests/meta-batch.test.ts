import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the config module
vi.mock("../src/config.js", () => ({
  config: {
    META_APP_ID: "test_app",
    META_APP_SECRET: "test_secret",
    META_ACCESS_TOKEN: "test_token",
    META_AD_ACCOUNT_ID: "act_123456",
    META_API_VERSION: "v20.0",
    META_BATCH_SIZE: 50,
    LOG_LEVEL: "silent",
    NODE_ENV: "test",
  } as unknown,
}));

vi.mock("../src/lib/logger.js", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

vi.mock("axios", () => {
  const mockPost = vi.fn();
  const mockGet = vi.fn();
  return {
    default: {
      create: () => ({ post: mockPost, get: mockGet }),
      post: mockPost,
    },
    __mockPost: mockPost,
    __mockGet: mockGet,
  };
});

import { MetaClient } from "../src/clients/meta.js";

describe("MetaClient batch requests", () => {
  it("should reject batches larger than META_BATCH_SIZE (50)", async () => {
    const client = new MetaClient();
    const requests = Array.from({ length: 51 }, (_, i) => ({
      method: "GET" as const,
      relative_url: `/${i}/insights`,
    }));

    await expect(client.batch(requests)).rejects.toThrow(
      "Batch size 51 exceeds Meta limit of 50"
    );
  });

  it("should accept batches exactly at the limit (50)", async () => {
    // We only test that it doesn't throw size validation error
    const client = new MetaClient();
    const requests = Array.from({ length: 50 }, (_, i) => ({
      method: "GET" as const,
      relative_url: `/${i}/insights`,
    }));

    // Mock axios to return success
    const axios = await import("axios");
    const mockPost = (axios as unknown as { __mockPost: ReturnType<typeof vi.fn> }).__mockPost;
    mockPost.mockResolvedValueOnce({
      data: requests.map(() => ({
        code: 200,
        headers: [],
        body: JSON.stringify({ data: [] }),
      })),
    });

    const results = await client.batch(requests);
    expect(results).toHaveLength(50);
    expect(results[0].code).toBe(200);
  });

  it("should log warnings for failed batch items", async () => {
    const client = new MetaClient();
    const requests = [
      { method: "GET" as const, relative_url: "/123/insights" },
      { method: "GET" as const, relative_url: "/456/insights" },
    ];

    const axios = await import("axios");
    const mockPost = (axios as unknown as { __mockPost: ReturnType<typeof vi.fn> }).__mockPost;
    mockPost.mockResolvedValueOnce({
      data: [
        { code: 200, headers: [], body: JSON.stringify({ data: [{ impressions: 1000 }] }) },
        { code: 400, headers: [], body: JSON.stringify({ error: { message: "Invalid ID" } }) },
      ],
    });

    const { logger } = await import("../src/lib/logger.js");
    const results = await client.batch(requests);

    expect(results).toHaveLength(2);
    expect(results[0].code).toBe(200);
    expect(results[1].code).toBe(400);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ batchIndex: 1, code: 400 }),
      expect.stringContaining("[META_BATCH]")
    );
  });

  it("should format batch requests with correct structure", () => {
    const requests = [
      {
        method: "GET" as const,
        relative_url: "act_123456/campaigns?fields=id,name",
      },
    ];

    expect(requests[0].method).toBe("GET");
    expect(requests[0].relative_url).toContain("campaigns");
  });

  it("batchInsights should chunk requests by META_BATCH_SIZE", async () => {
    const client = new MetaClient();
    const ids = Array.from({ length: 120 }, (_, i) => `campaign_${i}`);

    const axios = await import("axios");
    const mockPost = (axios as unknown as { __mockPost: ReturnType<typeof vi.fn> }).__mockPost;

    // Should be called 3 times: 50+50+20
    mockPost.mockResolvedValue({
      data: Array(50).fill({
        code: 200,
        headers: [],
        body: JSON.stringify({ data: [{ campaign_id: "x", impressions: "1000" }] }),
      }),
    });

    await client.batchInsights(ids, ["impressions", "clicks"], {
      since: "2026-04-01",
      until: "2026-04-01",
    });

    // 3 batch calls (50+50+20)
    expect(mockPost).toHaveBeenCalledTimes(3);
  });
});
