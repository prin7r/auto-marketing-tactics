/**
 * Birdeye API client — all-in-one reputation aggregator.
 * Docs: https://developers.birdeye.com/
 * Auth: API Key (passed as query param or Bearer header)
 * Pricing 2026: from $300/location/mo
 * Covers: Google, Facebook, Yelp, Healthgrades, Zocdoc + 200+ sources
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = "https://api.birdeye.com/resources/v1";

export interface BirdeyeReview {
  reviewId: string;
  businessId: string;
  businessName: string;
  rating: number;
  reviewText: string;
  reviewerName: string;
  reviewDate: string;
  channel: string; // "google", "facebook", etc.
  comments?: string; // existing reply
  status: "published" | "pending";
}

function params(extra: Record<string, unknown> = {}) {
  return { api_key: config.BIRDEYE_API_KEY, ...extra };
}

export async function fetchReviews(businessId: string, sinceTimestamp?: number): Promise<BirdeyeReview[]> {
  const queryParams: Record<string, unknown> = {
    businessId,
    count: 100,
    index: 0,
    sort: "desc",
  };
  if (sinceTimestamp) queryParams["startDate"] = sinceTimestamp;

  const resp = await axios.get<{ reviews: BirdeyeReview[]; totalCount: number }>(
    `${BASE}/reviews`,
    { params: params(queryParams) }
  );

  const reviews = resp.data.reviews ?? [];
  logger.info({ businessId, count: reviews.length }, "Birdeye reviews fetched");
  return reviews;
}

export async function postReply(reviewId: string, replyText: string, businessId: string): Promise<void> {
  await axios.post(
    `${BASE}/review/reply`,
    { reviewId, reply: replyText, businessId },
    { params: params() }
  );
  logger.info({ reviewId }, "Birdeye reply posted");
}

export async function sendReviewRequest(
  businessId: string,
  customerEmail: string,
  customerPhone?: string,
  customerName?: string
): Promise<void> {
  await axios.post(
    `${BASE}/review/request`,
    {
      businessId,
      contact: {
        email: customerEmail,
        phone: customerPhone,
        name: customerName ?? "Customer",
      },
      channel: "email",
    },
    { params: params() }
  );
  logger.info({ businessId, customerEmail }, "Birdeye review request sent");
}

export function normalizeBirdeyeReview(r: BirdeyeReview, locationId: string) {
  return {
    externalId: r.reviewId,
    platform: `birdeye_${r.channel}` as const,
    locationId,
    rating: r.rating,
    text: r.reviewText,
    reviewerDisplayName: r.reviewerName,
    publishedAt: new Date(r.reviewDate),
    hasReply: !!r.comments,
    rawData: r,
  };
}
