/**
 * HypeAuditor Influencer API
 * Docs: https://hypeauditor.com/api/
 * Pricing 2026: $299+/mo Standard
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.hypeauditor.com/v1";

const http = axios.create({
  baseURL: BASE_URL,
  headers: {
    Authorization: `Basic ${Buffer.from(`${config.HYPEAUDITOR_KEY}:`).toString("base64")}`,
    "Content-Type": "application/json",
  },
  timeout: 30_000,
});

export interface InfluencerReport {
  username: string;
  platform: "instagram" | "tiktok" | "youtube";
  followersCount: number;
  engagementRate: number;
  audienceQualityScore: number; // 0–100 (higher = better quality)
  fakeFollowersPct: number; // 0–100
  audienceCountries: { country: string; pct: number }[];
  audienceAgeGroups: { group: string; pct: number }[];
  audienceGenderMalePct: number;
  contactEmail?: string;
  mediaValue?: number; // Estimated earned media value per post
}

interface HypeAuditorApiResponse {
  data?: {
    user_profile?: {
      subscribers_count: number;
      subscribers: number;
      followers?: number;
      er: number;
      aqs?: number;
      fake_followers_percent?: number;
      contacts?: { type: string; value: string }[];
      emv?: number;
    };
    audience?: {
      notable?: { data: { geo: { countries: { code: string; prc: number }[] }; demography_by_age: { group: string; prc: number }[]; genders?: { male: number }[] }[] };
    };
  };
  error?: { message: string };
}

export async function getInfluencerReport(
  username: string,
  platform: "instagram" | "tiktok" | "youtube"
): Promise<InfluencerReport> {
  logger.debug(
    { username, platform },
    "[HYPEAUDITOR_CLIENT] Fetching influencer report"
  );

  const { data } = await http.post<HypeAuditorApiResponse>(
    "/influencer/report",
    { username, network: platform }
  );

  if (data.error) {
    throw new Error(`HypeAuditor error: ${data.error.message}`);
  }

  const profile = data.data?.user_profile;
  const audienceData = data.data?.audience?.notable?.data?.[0];

  if (!profile) {
    throw new Error(`HypeAuditor: no profile data for ${username}`);
  }

  const followersCount =
    profile.subscribers_count ?? profile.subscribers ?? profile.followers ?? 0;

  const email = profile.contacts?.find((c) => c.type === "email")?.value;

  const report: InfluencerReport = {
    username,
    platform,
    followersCount,
    engagementRate: profile.er ?? 0,
    audienceQualityScore: profile.aqs ?? 0,
    fakeFollowersPct: profile.fake_followers_percent ?? 0,
    audienceCountries: (audienceData?.geo?.countries ?? []).map((c) => ({
      country: c.code,
      pct: c.prc,
    })),
    audienceAgeGroups: (audienceData?.demography_by_age ?? []).map((g) => ({
      group: g.group,
      pct: g.prc,
    })),
    audienceGenderMalePct: audienceData?.genders?.[0]?.male ?? 50,
    contactEmail: email,
    mediaValue: profile.emv,
  };

  logger.info(
    {
      username,
      aqs: report.audienceQualityScore,
      fakeFollowersPct: report.fakeFollowersPct,
    },
    "[HYPEAUDITOR_CLIENT] Report fetched"
  );

  return report;
}

export function vetInfluencer(report: InfluencerReport): {
  approved: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];

  if (report.fakeFollowersPct > 20) {
    reasons.push(
      `High fake followers: ${report.fakeFollowersPct.toFixed(1)}% (threshold: 20%)`
    );
  }

  if (report.audienceQualityScore < 60) {
    reasons.push(
      `Low audience quality score: ${report.audienceQualityScore} (threshold: 60)`
    );
  }

  if (report.engagementRate < 1) {
    reasons.push(
      `Low engagement rate: ${report.engagementRate.toFixed(2)}% (threshold: 1%)`
    );
  }

  return { approved: reasons.length === 0, reasons };
}
