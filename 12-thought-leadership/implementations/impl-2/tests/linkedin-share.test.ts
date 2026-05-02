import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock axios to intercept LinkedIn API calls
vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

// Mock config to avoid env validation errors in tests
vi.mock("../src/config.js", () => ({
  env: {
    LINKEDIN_ACCESS_TOKEN: "test-token",
    LINKEDIN_PERSON_URN: "urn:li:person:TESTUSER",
    LINKEDIN_ORG_URN: undefined,
    NODE_ENV: "test",
    LOG_LEVEL: "error",
  },
}));

import axios from "axios";
import { sharePost, getPostEngagement } from "../src/clients/linkedin.js";

const mockAxios = vi.mocked(axios);

describe("LinkedIn sharePost — UGC post format", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends correct UGC post body to /v2/ugcPosts", async () => {
    mockAxios.post.mockResolvedValueOnce({
      data: { id: "urn:li:ugcPost:123" },
      headers: {},
      status: 201,
    });

    const result = await sharePost("Hello LinkedIn world");

    expect(mockAxios.post).toHaveBeenCalledOnce();
    const [url, body, options] = mockAxios.post.mock.calls[0] as [string, Record<string, unknown>, Record<string, unknown>];
    expect(url).toBe("https://api.linkedin.com/v2/ugcPosts");

    // Verify required UGC post fields
    expect(body.author).toBe("urn:li:person:TESTUSER");
    expect(body.lifecycleState).toBe("PUBLISHED");
    expect(body.specificContent?.["com.linkedin.ugc.ShareContent"]?.shareCommentary?.text).toBe("Hello LinkedIn world");
    expect(body.specificContent?.["com.linkedin.ugc.ShareContent"]?.shareMediaCategory).toBe("NONE");
    expect(body.visibility?.["com.linkedin.ugc.MemberNetworkVisibility"]).toBe("PUBLIC");

    // Verify auth header
    const headers = options?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer test-token");
    expect(headers["X-Restli-Protocol-Version"]).toBe("2.0.0");

    expect(result.id).toBe("urn:li:ugcPost:123");
    expect(result.url).toContain("linkedin.com");
  });

  it("uses custom authorUrn when provided", async () => {
    mockAxios.post.mockResolvedValueOnce({
      data: { id: "urn:li:ugcPost:456" },
      headers: {},
      status: 201,
    });

    await sharePost("Company post", "urn:li:organization:MYCOMPANY");

    const [, body] = mockAxios.post.mock.calls[0] as [string, Record<string, unknown>];
    expect(body.author).toBe("urn:li:organization:MYCOMPANY");
  });

  it("returns correct URL format for the post", async () => {
    mockAxios.post.mockResolvedValueOnce({
      data: { id: "urn:li:ugcPost:789" },
      headers: {},
    });

    const result = await sharePost("Test post");
    expect(result.url).toMatch(/linkedin\.com\/feed\/update\//);
  });
});

describe("LinkedIn getPostEngagement", () => {
  it("returns structured engagement with likes and comments", async () => {
    mockAxios.get.mockResolvedValueOnce({
      data: {
        likesSummary: { totalLikes: 42 },
        commentsSummary: { totalFirstLevelComments: 7 },
      },
    });

    const eng = await getPostEngagement("urn:li:ugcPost:123");
    expect(eng.likes).toBe(42);
    expect(eng.comments).toBe(7);
    expect(eng.impressions).toBe(0); // requires org analytics
    expect(eng.shares).toBe(0);
    expect(eng.clicks).toBe(0);
  });

  it("returns zeros when API returns empty data", async () => {
    mockAxios.get.mockResolvedValueOnce({ data: {} });

    const eng = await getPostEngagement("urn:li:ugcPost:999");
    expect(eng.likes).toBe(0);
    expect(eng.comments).toBe(0);
  });
});
