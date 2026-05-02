/**
 * 2ГИС Business Reviews API client.
 * API: https://api.2gis.ru/reviews/v2 (partner token required)
 * Free tier: up to 10K req/mo.
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = "https://api.2gis.ru/reviews/v2";

export interface DgisReview {
  id: string;
  rating: number; // 1.0-5.0 float
  text: string;
  date_created: string;
  date_edited?: string;
  user: { name: string };
  official_answer?: { text: string; date_created: string };
  object_id: string;
}

export async function fetchReviews(objectId: string): Promise<DgisReview[]> {
  const resp = await axios.get<{ items: DgisReview[]; total: number }>(
    `${BASE}/branches/${objectId}/reviews`,
    {
      params: {
        key: config.DGIS_TOKEN,
        limit: 50,
        offset: 0,
        fields: "id,rating,text,date_created,date_edited,user.name,official_answer",
      },
    }
  );

  const reviews = resp.data.items ?? [];
  logger.info({ objectId, count: reviews.length }, "2GIS reviews fetched");
  return reviews;
}

export async function postReply(objectId: string, reviewId: string, text: string): Promise<void> {
  await axios.post(
    `${BASE}/branches/${objectId}/reviews/${reviewId}/answer`,
    { text },
    { params: { key: config.DGIS_TOKEN } }
  );
  logger.info({ objectId, reviewId }, "2GIS reply posted");
}

export function normalizeDgisReview(r: DgisReview, locationId: string) {
  return {
    externalId: r.id,
    platform: "dgis" as const,
    locationId,
    rating: Math.round(r.rating),
    text: r.text,
    reviewerDisplayName: r.user.name,
    publishedAt: new Date(r.date_created),
    hasReply: !!r.official_answer,
    rawData: r,
  };
}
