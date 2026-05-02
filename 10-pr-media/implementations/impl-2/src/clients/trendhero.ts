import axios, { AxiosInstance } from "axios";
import { getLogger } from "../lib/logger.js";

export interface TrendHeroFraudCheck {
  username: string;
  fakeFollowerPercent: number;      // 0–100
  realFollowers: number;
  suspiciousAccounts: number;
  massFollowers: number;
  commercialAccounts: number;
  influencerAccounts: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  checkId: string;
}

interface TrendHeroCheckRaw {
  check_id: string;
  username: string;
  fake_followers_percent: number;
  followers: {
    real: number;
    suspicious: number;
    mass: number;
    commercial: number;
    influencer: number;
  };
  risk_level: "low" | "medium" | "high" | "critical";
}

export class TrendHeroClient {
  private readonly http: AxiosInstance;
  private readonly log = getLogger().child({ module: "trendhero" });

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: "https://api.trendhero.io/v1",
      headers: {
        "X-Api-Key": apiKey,
        "Content-Type": "application/json",
      },
      timeout: 30_000,
    });
  }

  async checkFakeFollowers(
    username: string,
    platform: "instagram" | "tiktok" | "youtube" = "instagram"
  ): Promise<TrendHeroFraudCheck> {
    const response = await this.http.post<TrendHeroCheckRaw>("/audience-check", {
      username,
      platform,
    });

    const r = response.data;
    this.log.info(
      { username, fakePercent: r.fake_followers_percent, risk: r.risk_level },
      "trendhero fraud check complete"
    );

    return {
      checkId: r.check_id,
      username: r.username,
      fakeFollowerPercent: r.fake_followers_percent,
      realFollowers: r.followers.real,
      suspiciousAccounts: r.followers.suspicious,
      massFollowers: r.followers.mass,
      commercialAccounts: r.followers.commercial,
      influencerAccounts: r.followers.influencer,
      riskLevel: r.risk_level,
    };
  }

  isSafe(check: TrendHeroFraudCheck, maxFakePercent = 25): boolean {
    return (
      check.fakeFollowerPercent <= maxFakePercent &&
      check.riskLevel !== "critical"
    );
  }
}
