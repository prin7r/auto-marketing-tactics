/**
 * Trustpilot Business API client.
 * Docs: https://developers.trustpilot.com/
 * Auth: OAuth2 client_credentials (API key + secret)
 * Pricing 2026: Trustpilot Business from €299/mo
 */
import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const AUTH_URL = "https://api.trustpilot.com/v1/oauth/oauth-business-users-for-applications/accesstoken";
const BASE = "https://api.trustpilot.com/v1";

let cachedToken: string | null = null;
let tokenExpiry = 0;

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

  const resp = await axios.post<{ access_token: string; expires_in: number }>(
    AUTH_URL,
    new URLSearchParams({ grant_type: "client_credentials" }),
    {
      auth: { username: config.TRUSTPILOT_KEY, password: config.TRUSTPILOT_SECRET },
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }
  );

  cachedToken = resp.data.access_token;
  tokenExpiry = Date.now() + resp.data.expires_in * 1000 - 60_000;
  return cachedToken;
}

function buildClient(): AxiosInstance {
  const instance = axios.create({ baseURL: BASE });
  instance.interceptors.request.use(async (cfg) => {
    const token = await getAccessToken();
    cfg.headers = cfg.headers ?? {};
    cfg.headers.Authorization = `Bearer ${token}`;
    return cfg;
  });
  return instance;
}

const api = buildClient();

export interface TrustpilotReview {
  id: string;
  stars: number;
  title: string;
  text: string;
  createdAt: string;
  updatedAt: string;
  consumer: { displayName: string };
  isVerified: boolean;
}

export async function fetchReviews(businessUnitId?: string): Promise<TrustpilotReview[]> {
  const buId = businessUnitId ?? config.TRUSTPILOT_BUSINESS_UNIT_ID;
  const resp = await api.get<{ reviews: TrustpilotReview[]; links: unknown[] }>(
    `/private/business-units/${buId}/reviews`,
    { params: { perPage: 100, orderBy: "createdat.desc" } }
  );

  const reviews = resp.data.reviews ?? [];
  logger.info({ buId, count: reviews.length }, "Trustpilot reviews fetched");
  return reviews;
}

export async function postReply(reviewId: string, message: string): Promise<void> {
  await api.post(`/private/reviews/${reviewId}/reply`, { message });
  logger.info({ reviewId }, "Trustpilot reply posted");
}

export function normalizeTrustpilotReview(r: TrustpilotReview, locationId: string) {
  return {
    externalId: r.id,
    platform: "trustpilot" as const,
    locationId,
    rating: r.stars,
    text: `${r.title ? r.title + ": " : ""}${r.text}`,
    reviewerDisplayName: r.consumer.displayName,
    publishedAt: new Date(r.createdAt),
    hasReply: false,
    rawData: r,
  };
}
