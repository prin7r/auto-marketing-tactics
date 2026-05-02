/**
 * Google Business Profile client
 * Uses googleapis mybusinessreviews v4 + mybusiness v4 APIs.
 * Service account must have domain-wide delegation or be granted access
 * via the GBP account's IAM.
 */
import { google } from "googleapis";
import * as fs from "fs";
import { logger } from "../lib/logger.js";
import { config } from "../config.js";

export interface GbpReview {
  reviewId: string;
  reviewer: { displayName: string; profilePhotoUrl?: string };
  starRating: "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE";
  comment: string;
  createTime: string;
  updateTime: string;
  reviewReply?: { comment: string; updateTime: string };
  name: string; // full resource name
}

function starToNumber(star: GbpReview["starRating"]): number {
  const map: Record<GbpReview["starRating"], number> = {
    ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5,
  };
  return map[star];
}

function getAuth() {
  const keyPath = config.GBP_SERVICE_ACCOUNT_JSON;
  const keyFile = JSON.parse(fs.readFileSync(keyPath, "utf-8")) as Record<string, unknown>;
  return new google.auth.GoogleAuth({
    credentials: keyFile,
    scopes: ["https://www.googleapis.com/auth/business.manage"],
  });
}

export async function fetchReviews(locationName: string): Promise<GbpReview[]> {
  // locationName format: accounts/{accountId}/locations/{locationId}
  const auth = getAuth();
  const authClient = await auth.getClient();
  const reviewsUrl = `https://mybusiness.googleapis.com/v4/${locationName}/reviews`;

  let pageToken: string | undefined;
  const all: GbpReview[] = [];

  do {
    const params: Record<string, string> = { pageSize: "50" };
    if (pageToken) params.pageToken = pageToken;

    const resp = await (authClient as Awaited<ReturnType<typeof auth.getClient>>).request<{
      reviews?: GbpReview[];
      nextPageToken?: string;
    }>({
      url: reviewsUrl,
      method: "GET",
      params,
    });

    all.push(...(resp.data.reviews ?? []));
    pageToken = resp.data.nextPageToken;
  } while (pageToken);

  logger.info({ locationName, count: all.length }, "GBP reviews fetched");
  return all;
}

export async function postReply(reviewName: string, replyText: string): Promise<void> {
  // reviewName format: accounts/{accountId}/locations/{locationId}/reviews/{reviewId}
  const auth = getAuth();
  const authClient = await auth.getClient();
  const url = `https://mybusiness.googleapis.com/v4/${reviewName}/reply`;

  await (authClient as Awaited<ReturnType<typeof auth.getClient>>).request({
    url,
    method: "PUT",
    data: { comment: replyText },
  });

  logger.info({ reviewName }, "GBP reply posted");
}

export function normalizeGbpReview(r: GbpReview, locationId: string) {
  return {
    externalId: r.reviewId,
    platform: "gbp" as const,
    locationId,
    rating: starToNumber(r.starRating),
    text: r.comment,
    reviewerDisplayName: r.reviewer.displayName,
    publishedAt: new Date(r.createTime),
    hasReply: !!r.reviewReply,
    rawData: r,
  };
}
