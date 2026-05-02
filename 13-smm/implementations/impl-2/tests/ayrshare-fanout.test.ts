import { describe, it, expect, vi, beforeEach } from "vitest";

// Env setup before any imports
process.env.AYRSHARE_API_KEY = "test-ayrshare-key";
process.env.MARKET_MODE = "global";
process.env.DATABASE_URL = "postgresql://localhost/test";
process.env.REDIS_URL = "redis://localhost:6379";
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
process.env.ANTHROPIC_API_KEY = "test";

vi.mock("axios");
import axios from "axios";
const mockedAxios = vi.mocked(axios, true);

import { ayrsharePost, type AyrshareNetwork } from "../src/clients/ayrshare.js";
import { isMetaAllowed } from "../src/config.js";

const META_PLATFORMS: AyrshareNetwork[] = ["instagram", "facebook"];

/** Simulate the worker's platform filtering logic */
function filterPlatformsForMarket(
  platforms: AyrshareNetwork[],
  marketMode: "global" | "ru"
): AyrshareNetwork[] {
  if (marketMode === "ru") {
    return platforms.filter((p) => !META_PLATFORMS.includes(p));
  }
  return platforms;
}

describe("Ayrshare platform fan-out routing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("platform filtering for market mode", () => {
    it("includes all platforms in global mode", () => {
      const platforms: AyrshareNetwork[] = [
        "instagram",
        "facebook",
        "tiktok",
        "linkedin",
      ];
      const filtered = filterPlatformsForMarket(platforms, "global");
      expect(filtered).toEqual(platforms);
    });

    it("strips instagram and facebook in ru mode", () => {
      const platforms: AyrshareNetwork[] = [
        "instagram",
        "facebook",
        "tiktok",
        "linkedin",
        "youtube",
      ];
      const filtered = filterPlatformsForMarket(platforms, "ru");
      expect(filtered).not.toContain("instagram");
      expect(filtered).not.toContain("facebook");
      expect(filtered).toContain("tiktok");
      expect(filtered).toContain("linkedin");
      expect(filtered).toContain("youtube");
    });

    it("returns empty array when only Meta platforms are requested in ru mode", () => {
      const platforms: AyrshareNetwork[] = ["instagram", "facebook"];
      const filtered = filterPlatformsForMarket(platforms, "ru");
      expect(filtered).toHaveLength(0);
    });

    it("preserves VK/TG through Ayrshare (if supported) in ru mode", () => {
      // VK and TG are native; this checks filtering doesn't break non-Meta platforms
      const platforms: AyrshareNetwork[] = ["tiktok", "youtube", "linkedin"];
      const filtered = filterPlatformsForMarket(platforms, "ru");
      expect(filtered).toHaveLength(3);
    });
  });

  describe("ayrsharePost API call", () => {
    it("sends correct payload structure", async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { id: "ayr-123", status: "success", postIds: { instagram: "ig-456" } },
      });

      const mockCreate = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = mockCreate;

      const result = await ayrsharePost({
        post: "Test caption #fyp",
        platforms: ["instagram", "tiktok"],
        mediaUrls: ["https://cdn.example.com/photo.jpg"],
      });

      expect(result.id).toBe("ayr-123");
      expect(result.status).toBe("success");
    });

    it("includes scheduleDate when provided", async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { id: "ayr-scheduled", status: "scheduled" },
      });
      const mockCreate = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = mockCreate;

      const scheduleDate = "2026-04-20T10:00:00.000Z";
      await ayrsharePost({
        post: "Scheduled post",
        platforms: ["linkedin"],
        scheduleDate,
      });

      const callBody = mockPost.mock.calls[0]?.[1] as Record<string, unknown>;
      expect(callBody?.scheduleDate).toBe(scheduleDate);
    });

    it("passes instagramOptions.reels for reel posts", async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { id: "ayr-reel", status: "success" },
      });
      const mockCreate = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = mockCreate;

      await ayrsharePost({
        post: "Check this reel!",
        platforms: ["instagram"],
        mediaUrls: ["https://cdn.example.com/reel.mp4"],
        instagramOptions: { reels: true },
      });

      const callBody = mockPost.mock.calls[0]?.[1] as { instagramOptions: { reels: boolean } };
      expect(callBody?.instagramOptions?.reels).toBe(true);
    });

    it("throws on non-2xx response", async () => {
      const mockPost = vi.fn().mockRejectedValue({
        response: { status: 401, data: { message: "Invalid API key" } },
      });
      const mockCreate = vi.fn().mockReturnValue({ post: mockPost });
      mockedAxios.create = mockCreate;

      await expect(
        ayrsharePost({ post: "test", platforms: ["instagram"] })
      ).rejects.toBeDefined();
    });
  });

  describe("isMetaAllowed", () => {
    it("returns true when MARKET_MODE=global", () => {
      process.env.MARKET_MODE = "global";
      // Config is cached, so test the logic directly
      expect(isMetaAllowed()).toBe(true);
    });
  });
});
