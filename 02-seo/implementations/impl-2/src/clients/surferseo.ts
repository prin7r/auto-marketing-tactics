/**
 * SurferSEO Content Editor API wrapper
 * Docs: https://surferseo.com/api (REST v1)
 * Essential plan: $89/mo
 */
import axios, { type AxiosInstance } from "axios";
import Bottleneck from "bottleneck";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export interface SurferKeywordData {
  keyword: string;
  search_volume: number;
  recommended_word_count: { min: number; max: number };
  recommended_headings: number;
  recommended_images: number;
  nlp_terms: Array<{ term: string; recommended_count: number }>;
  serp_data: Array<{ url: string; title: string; word_count: number; position: number }>;
}

export interface SurferContentBrief {
  keyword: string;
  locale: string;
  word_count_target: { min: number; max: number };
  heading_target: number;
  image_target: number;
  nlp_terms: Array<{ term: string; recommended_count: number }>;
  competitor_urls: string[];
}

const BASE_URL = "https://api.surferseo.com/v1";

// Generous limiter — SurferSEO doesn't publish hard limits
const limiter = new Bottleneck({ maxConcurrent: 2, minTime: 500 });

function createClient(): AxiosInstance {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      Authorization: `Bearer ${config.SURFERSEO_API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    timeout: 30_000,
  });
}

const client = createClient();

async function post<T>(path: string, body: Record<string, unknown>): Promise<T> {
  return limiter.schedule(async () => {
    logger.debug({ path }, "[SURFERSEO] POST request");
    const resp = await client.post<T>(path, body);
    return resp.data;
  });
}

async function get<T>(path: string, params: Record<string, unknown> = {}): Promise<T> {
  return limiter.schedule(async () => {
    logger.debug({ path }, "[SURFERSEO] GET request");
    const resp = await client.get<T>(path, { params });
    return resp.data;
  });
}

/**
 * Get SERP data + NLP recommendations for a keyword.
 */
export async function getKeywordData(
  keyword: string,
  locale: string = "en-US"
): Promise<SurferKeywordData> {
  return get<SurferKeywordData>("/keywords/data", { keyword, locale });
}

/**
 * Generate a content brief for a keyword — combines SERP analysis + NLP terms.
 */
export async function generateContentBrief(
  keyword: string,
  locale: string = "en-US"
): Promise<SurferContentBrief> {
  const data = await getKeywordData(keyword, locale);
  return {
    keyword: data.keyword,
    locale,
    word_count_target: data.recommended_word_count,
    heading_target: data.recommended_headings,
    image_target: data.recommended_images,
    nlp_terms: data.nlp_terms,
    competitor_urls: data.serp_data.slice(0, 10).map((s) => s.url),
  };
}

/**
 * Score existing content against NLP recommendations.
 */
export async function scoreContent(
  keyword: string,
  content: string,
  locale: string = "en-US"
): Promise<{ score: number; missing_terms: string[]; over_used_terms: string[] }> {
  return post<{ score: number; missing_terms: string[]; over_used_terms: string[] }>(
    "/keywords/score",
    { keyword, content, locale }
  );
}
