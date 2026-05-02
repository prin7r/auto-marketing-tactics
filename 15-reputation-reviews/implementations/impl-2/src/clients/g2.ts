/**
 * G2 Crowd Partner API client.
 * Docs: https://data.g2.com/api/docs
 * Auth: Token-based (G2 Marketing Solutions plan required, ~$25K/yr for Buyer Intent)
 * Reviews API: https://data.g2.com/api/v1/reviews
 * Buyer Intent API: https://data.g2.com/api/v1/ahoy/events (requires premium)
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = "https://data.g2.com/api/v1";

export interface G2Review {
  id: string;
  type: "review";
  attributes: {
    title: string;
    comment_answers: {
      value: string;
      comment_question_id: string;
    }[];
    star_rating: number;
    submitted_at: string;
    reviewer: { name: string; title?: string; company?: string };
  };
}

export interface G2BuyerIntentEvent {
  id: string;
  type: "ahoy/event";
  attributes: {
    name: string;
    time: string;
    properties: {
      product_id?: string;
      visitor_token?: string;
      account_id?: string;
    };
  };
}

function headers() {
  return { Authorization: `Token token="${config.G2_API_KEY}"` };
}

export async function fetchReviews(productId: string): Promise<G2Review[]> {
  const resp = await axios.get<{ data: G2Review[]; meta: { total_count: number } }>(
    `${BASE}/reviews`,
    {
      headers: headers(),
      params: { "filter[product_id]": productId, "page[size]": 100 },
    }
  );

  const reviews = resp.data.data ?? [];
  logger.info({ productId, count: reviews.length }, "G2 reviews fetched");
  return reviews;
}

export async function fetchBuyerIntentEvents(productId: string, since: string): Promise<G2BuyerIntentEvent[]> {
  const resp = await axios.get<{ data: G2BuyerIntentEvent[] }>(
    `${BASE}/ahoy/events`,
    {
      headers: headers(),
      params: {
        "filter[product_id]": productId,
        "filter[time_gte]": since,
        "page[size]": 100,
      },
    }
  );

  return resp.data.data ?? [];
}

export function normalizeG2Review(r: G2Review, locationId: string) {
  const text = r.attributes.comment_answers.map(a => a.value).join("\n\n");
  return {
    externalId: r.id,
    platform: "g2" as const,
    locationId,
    rating: r.attributes.star_rating,
    text,
    reviewerDisplayName: r.attributes.reviewer.name,
    publishedAt: new Date(r.attributes.submitted_at),
    hasReply: false,
    rawData: r,
  };
}
