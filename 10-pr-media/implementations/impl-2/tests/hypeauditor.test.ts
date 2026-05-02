import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { HypeAuditorClient, InfluencerAudit } from "../src/clients/hypeauditor.js";

vi.mock("axios");
const mockedAxios = vi.mocked(axios);

describe("HypeAuditorClient — audience quality score", () => {
  let client: HypeAuditorClient;
  let mockPost: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockPost = vi.fn();
    mockedAxios.create = vi.fn().mockReturnValue({ post: mockPost });
    client = new HypeAuditorClient("test_ha_key");
  });

  it("maps API response to InfluencerAudit shape", async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        username: "tech_influencer",
        network: "instagram",
        followers_count: 150000,
        avg_er: 3.2,
        audience_quality_score: 78,
        fake_followers_percent: 8.5,
        brand_fit_score: 82,
        demography: {
          top_country: "RU",
          age_range: "25-34",
        },
        reachability: "high",
      },
    });

    const audit = await client.getInfluencerReport("tech_influencer", "instagram");

    expect(audit.username).toBe("tech_influencer");
    expect(audit.platform).toBe("instagram");
    expect(audit.followersCount).toBe(150000);
    expect(audit.engagementRate).toBe(3.2);
    expect(audit.audienceQualityScore).toBe(78);
    expect(audit.fakeFollowerPercent).toBe(8.5);
    expect(audit.brandFitScore).toBe(82);
    expect(audit.demographicsTopCountry).toBe("RU");
    expect(audit.demographicsAgeRange).toBe("25-34");
    expect(audit.reachability).toBe("high");
  });

  it("passes quality thresholds for clean influencer", () => {
    const cleanAudit: InfluencerAudit = {
      username: "clean_user",
      platform: "instagram",
      followersCount: 80000,
      engagementRate: 4.5,
      audienceQualityScore: 75,
      fakeFollowerPercent: 10,
      reachability: "high",
    };

    expect(client.isQualityInfluencer(cleanAudit)).toBe(true);
  });

  it("fails quality thresholds for low AQS", () => {
    const lowAqsAudit: InfluencerAudit = {
      username: "suspicious_user",
      platform: "instagram",
      followersCount: 500000,
      engagementRate: 0.5,
      audienceQualityScore: 38, // below default min 60
      fakeFollowerPercent: 45,  // above default max 20
      reachability: "low",
    };

    expect(client.isQualityInfluencer(lowAqsAudit)).toBe(false);
  });

  it("respects custom thresholds", () => {
    const borderlineAudit: InfluencerAudit = {
      username: "borderline_user",
      platform: "tiktok",
      followersCount: 200000,
      engagementRate: 2.0,
      audienceQualityScore: 55,
      fakeFollowerPercent: 22,
      reachability: "medium",
    };

    // With default thresholds — fails
    expect(client.isQualityInfluencer(borderlineAudit)).toBe(false);

    // With relaxed thresholds — passes
    expect(client.isQualityInfluencer(borderlineAudit, {
      minAqs: 50,
      maxFakePercent: 25,
      minEr: 1.5,
    })).toBe(true);
  });

  it("handles missing optional fields from API", async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        username: "minimal_user",
        network: "youtube",
        followers_count: 10000,
        avg_er: 5.0,
        audience_quality_score: 65,
        fake_followers_percent: 5,
        brand_fit_score: null,
        demography: undefined,
        reachability: undefined,
      },
    });

    const audit = await client.getInfluencerReport("minimal_user", "youtube");

    expect(audit.brandFitScore).toBeUndefined();
    expect(audit.demographicsTopCountry).toBeUndefined();
    expect(audit.demographicsAgeRange).toBeUndefined();
    expect(audit.reachability).toBe("medium"); // fallback value
  });
});
