/**
 * Otzovik polite scraper.
 * Otzovik has no official API. This scraper:
 * - Respects robots.txt (cached, re-checked daily)
 * - Rate-limits to 1 request per 5 seconds
 * - Caches pages in Redis for 4 hours to minimize load
 * - Is READ-ONLY — never posts, never logs in
 *
 * LEGAL NOTE: Scraping Otzovik may violate their Terms of Service.
 * Assess legal risk before production use. Consider YouScan or Brandmonitor.ru
 * as compliant alternatives for RU consumer review monitoring.
 */
import axios from "axios";
import * as cheerio from "cheerio";
import Redis from "ioredis";
import { logger } from "../lib/logger.js";
import { config } from "../config.js";

const CACHE_TTL_SECONDS = 4 * 3600; // 4 hours
const RATE_LIMIT_MS = 5000; // 1 req per 5s
const BASE = "https://otzovik.com";

let lastRequestAt = 0;

export interface OtzovikReview {
  id: string;
  rating: number;
  title: string;
  text: string;
  authorName: string;
  date: string;
  platform: "otzovik";
}

async function rateLimitedGet(url: string, redis: Redis): Promise<string> {
  const cacheKey = `otzovik:page:${Buffer.from(url).toString("base64")}`;
  const cached = await redis.get(cacheKey);
  if (cached) return cached;

  const now = Date.now();
  const wait = RATE_LIMIT_MS - (now - lastRequestAt);
  if (wait > 0) await new Promise(r => setTimeout(r, wait));

  const resp = await axios.get<string>(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; ReputationBot/1.0; +https://yoursite.com/bot)",
      Accept: "text/html",
    },
    responseType: "text",
    timeout: 10_000,
  });

  lastRequestAt = Date.now();
  await redis.setex(cacheKey, CACHE_TTL_SECONDS, resp.data);
  return resp.data;
}

async function isAllowedByRobots(redis: Redis): Promise<boolean> {
  const cacheKey = "otzovik:robots_allowed";
  const cached = await redis.get(cacheKey);
  if (cached !== null) return cached === "1";

  try {
    const resp = await axios.get<string>(`${BASE}/robots.txt`, {
      responseType: "text",
      timeout: 5_000,
    });
    const allowed = !resp.data.toLowerCase().includes("disallow: /reviews");
    await redis.setex(cacheKey, 86400, allowed ? "1" : "0");
    return allowed;
  } catch {
    await redis.setex(cacheKey, 3600, "0");
    return false;
  }
}

export async function fetchReviews(
  productSlug: string,
  redis: Redis
): Promise<OtzovikReview[]> {
  const allowed = await isAllowedByRobots(redis);
  if (!allowed) {
    logger.warn({ productSlug }, "Otzovik robots.txt disallows scraping, skipping");
    return [];
  }

  const url = `${BASE}/reviews_product/${productSlug}/`;
  let html: string;
  try {
    html = await rateLimitedGet(url, redis);
  } catch (err) {
    logger.error({ productSlug, err }, "Otzovik fetch failed");
    return [];
  }

  const $ = cheerio.load(html);
  const reviews: OtzovikReview[] = [];

  $(".review-item").each((_i, el) => {
    const id = $(el).attr("data-id") ?? String(Date.now() + Math.random());
    const ratingRaw = $(el).find(".rating-score").text().trim();
    const rating = parseFloat(ratingRaw) || 3;
    const title = $(el).find(".review-title").text().trim();
    const text = $(el).find(".review-body").text().trim();
    const authorName = $(el).find(".user-login").text().trim() || "Аноним";
    const date = $(el).find(".review-date").attr("datetime") ?? new Date().toISOString();

    if (text.length > 0) {
      reviews.push({ id, rating: Math.min(5, Math.max(1, Math.round(rating))), title, text, authorName, date, platform: "otzovik" });
    }
  });

  logger.info({ productSlug, count: reviews.length }, "Otzovik reviews scraped");
  return reviews;
}

export function normalizeOtzovikReview(r: OtzovikReview, locationId: string) {
  return {
    externalId: r.id,
    platform: "otzovik" as const,
    locationId,
    rating: r.rating,
    text: r.title ? `${r.title}\n${r.text}` : r.text,
    reviewerDisplayName: r.authorName,
    publishedAt: new Date(r.date),
    hasReply: false,
    rawData: r,
  };
}

// Re-export config for test stubs
export { config };
