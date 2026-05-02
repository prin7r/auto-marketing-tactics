import axios, { AxiosInstance } from "axios";
import { getLogger } from "../lib/logger.js";

export interface InfluencerAudit {
  username: string;
  platform: "instagram" | "youtube" | "tiktok" | "vk" | "telegram";
  followersCount: number;
  engagementRate: number;
  audienceQualityScore: number; // 0–100 (HypeAuditor AQS)
  fakeFollowerPercent: number;  // 0–100
  brandFitScore?: number;       // 0–100
  demographicsTopCountry?: string;
  demographicsAgeRange?: string;
  reachability: "low" | "medium" | "high";
}

interface HypeAuditorReportRaw {
  username: string;
  network: string;
  followers_count: number;
  avg_er: number;
  audience_quality_score: number;
  fake_followers_percent: number;
  brand_fit_score: number | null;
  demography?: {
    top_country?: string;
    age_range?: string;
  };
  reachability?: "low" | "medium" | "high";
}

export class HypeAuditorClient {
  private readonly http: AxiosInstance;
  private readonly log = getLogger().child({ module: "hypeauditor" });

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: "https://api.hypeauditor.com/v1",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: 30_000,
    });
  }

  async getInfluencerReport(
    username: string,
    platform: InfluencerAudit["platform"]
  ): Promise<InfluencerAudit> {
    const response = await this.http.post<HypeAuditorReportRaw>("/report", {
      username,
      network: platform,
    });

    const r = response.data;
    this.log.info(
      { username, platform, aqs: r.audience_quality_score },
      "hypeauditor report fetched"
    );

    return {
      username: r.username,
      platform,
      followersCount: r.followers_count,
      engagementRate: r.avg_er,
      audienceQualityScore: r.audience_quality_score,
      fakeFollowerPercent: r.fake_followers_percent,
      brandFitScore: r.brand_fit_score ?? undefined,
      demographicsTopCountry: r.demography?.top_country,
      demographicsAgeRange: r.demography?.age_range,
      reachability: r.reachability ?? "medium",
    };
  }

  /** Returns true if the influencer passes quality thresholds */
  isQualityInfluencer(audit: InfluencerAudit, options?: {
    minAqs?: number;
    maxFakePercent?: number;
    minEr?: number;
  }): boolean {
    const minAqs = options?.minAqs ?? 60;
    const maxFakePercent = options?.maxFakePercent ?? 20;
    const minEr = options?.minEr ?? 1.5;

    return (
      audit.audienceQualityScore >= minAqs &&
      audit.fakeFollowerPercent <= maxFakePercent &&
      audit.engagementRate >= minEr
    );
  }
}
