/**
 * Ahrefs API v3 wrapper
 * Docs: https://docs.ahrefs.com/reference/overview
 * Rate limit: 500 requests / minute (Lite), 1000/min (Standard+)
 */
import axios, { type AxiosInstance } from "axios";
import Bottleneck from "bottleneck";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export interface AhrefsKeyword {
  keyword: string;
  volume: number;
  cpc: number;
  difficulty: number;
  clicks: number;
  country: string;
}

export interface AhrefsBacklink {
  url_from: string;
  url_to: string;
  domain_rating: number;
  ahrefs_rank: number;
  anchor: string;
  link_type: "dofollow" | "nofollow";
}

export interface AhrefsRankingKeyword {
  keyword: string;
  position: number;
  traffic: number;
  volume: number;
  country: string;
}

const BASE_URL = "https://api.ahrefs.com/v3";

// 500 req/min = ~8.3/sec → 120ms min interval with burst of 10
const limiter = new Bottleneck({
  reservoir: 500,
  reservoirRefreshAmount: 500,
  reservoirRefreshInterval: 60 * 1000,
  maxConcurrent: 5,
  minTime: 120,
});

function createClient(): AxiosInstance {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      Authorization: `Bearer ${config.AHREFS_TOKEN}`,
      Accept: "application/json",
    },
    timeout: 30_000,
  });
}

const client = createClient();

async function get<T>(path: string, params: Record<string, unknown> = {}): Promise<T> {
  return limiter.schedule(async () => {
    logger.debug({ path, params }, "[AHREFS] GET request");
    const resp = await client.get<T>(path, { params });
    return resp.data;
  });
}

/**
 * Keyword Explorer — get keyword ideas + metrics
 * https://docs.ahrefs.com/reference/keywords-explorer
 */
export async function keywordIdeas(
  keywords: string[],
  country: string = "us"
): Promise<AhrefsKeyword[]> {
  const data = await get<{ keywords: AhrefsKeyword[] }>("/keywords-explorer/overview", {
    keywords: keywords.join(","),
    country,
    select: "keyword,volume,cpc,difficulty,clicks",
  });
  return data.keywords;
}

/**
 * Keyword ranking positions for a target domain
 */
export async function domainRankings(
  target: string,
  country: string = "us",
  limit: number = 100
): Promise<AhrefsRankingKeyword[]> {
  const data = await get<{ positions: AhrefsRankingKeyword[] }>("/site-explorer/organic-keywords", {
    target,
    country,
    limit,
    select: "keyword,position,traffic,volume",
  });
  return data.positions;
}

/**
 * Backlinks overview for a target URL or domain
 */
export async function backlinks(
  target: string,
  limit: number = 100
): Promise<AhrefsBacklink[]> {
  const data = await get<{ backlinks: AhrefsBacklink[] }>("/site-explorer/backlinks", {
    target,
    limit,
    select: "url_from,url_to,domain_rating,ahrefs_rank,anchor,link_type",
  });
  return data.backlinks;
}

/**
 * Keyword difficulty for a list of keywords
 */
export async function keywordDifficulty(
  keywords: string[],
  country: string = "us"
): Promise<Map<string, number>> {
  const data = await get<{ metrics: Array<{ keyword: string; difficulty: number }> }>(
    "/keywords-explorer/metrics",
    { keywords: keywords.join(","), country }
  );
  return new Map(data.metrics.map((m) => [m.keyword, m.difficulty]));
}
