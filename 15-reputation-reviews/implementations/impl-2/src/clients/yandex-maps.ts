/**
 * Yandex Business (Яндекс.Бизнес) API client for review pull and reply.
 * API endpoint: https://api.business.yandex.ru/v1
 * Auth: OAuth token (Yandex ID, scope: yabiz:reviews)
 * Note: reply API is available to Yandex partners only (2026);
 *       fallback reply capability is limited to platform web UI.
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = "https://api.business.yandex.ru/v1";

export interface YandexReview {
  id: string;
  author: { name: string; uid?: string };
  rating: number; // 1-5
  text: string;
  date_create: string;
  date_update: string;
  answer?: { text: string; date_create: string };
}

function headers() {
  return { Authorization: `OAuth ${config.YANDEX_MAPS_TOKEN}` };
}

export async function fetchReviews(businessId: string): Promise<YandexReview[]> {
  const resp = await axios.get<{ reviews: YandexReview[]; pager?: { total: number; limit: number; offset: number } }>(
    `${BASE}/businesses/${businessId}/reviews`,
    { headers: headers(), params: { limit: 100, offset: 0 } }
  );

  const reviews = resp.data.reviews ?? [];
  logger.info({ businessId, count: reviews.length }, "Yandex reviews fetched");
  return reviews;
}

export async function postReply(businessId: string, reviewId: string, text: string): Promise<void> {
  await axios.post(
    `${BASE}/businesses/${businessId}/reviews/${reviewId}/reply`,
    { text },
    { headers: headers() }
  );
  logger.info({ businessId, reviewId }, "Yandex review reply posted");
}

export function normalizeYandexReview(r: YandexReview, locationId: string) {
  return {
    externalId: r.id,
    platform: "yandex_maps" as const,
    locationId,
    rating: r.rating,
    text: r.text,
    reviewerDisplayName: r.author.name,
    publishedAt: new Date(r.date_create),
    hasReply: !!r.answer,
    rawData: r,
  };
}
