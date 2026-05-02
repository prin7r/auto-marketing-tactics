/**
 * Яндекс.Вебмастер API v4 wrapper
 * Docs: https://yandex.ru/dev/webmaster/doc/dg/concepts/access.html
 * Rate limit: 100 requests/min (OAuth)
 */
import axios, { type AxiosInstance } from "axios";
import Bottleneck from "bottleneck";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export interface YaPopularQuery {
  query: string;
  indicator_type: "TOTAL_SHOWS" | "TOTAL_CLICKS";
  count: number;
  position: number;
}

export interface YaIndexStatus {
  site_url: string;
  indexed_count: number;
  excluded_count: number;
  last_access: string;
}

export interface YaSearchQuery {
  query: string;
  shows: number;
  clicks: number;
  ctr: number;
  position: number;
  date: string;
}

const BASE_URL = "https://api.webmaster.yandex.net/v4";

const limiter = new Bottleneck({
  reservoir: 100,
  reservoirRefreshAmount: 100,
  reservoirRefreshInterval: 60 * 1000,
  maxConcurrent: 3,
  minTime: 600,
});

function createClient(): AxiosInstance {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      Authorization: `OAuth ${config.YANDEX_WEBMASTER_TOKEN}`,
      Accept: "application/json",
    },
    timeout: 20_000,
  });
}

const client = createClient();
const userId = config.YANDEX_WEBMASTER_USER_ID;
const hostId = encodeURIComponent(config.YANDEX_WEBMASTER_HOST_ID);

async function get<T>(path: string, params: Record<string, unknown> = {}): Promise<T> {
  return limiter.schedule(async () => {
    logger.debug({ path, params }, "[YANDEX_WEBMASTER] GET request");
    const resp = await client.get<T>(path, { params });
    return resp.data;
  });
}

/**
 * Popular queries (impressions + clicks)
 */
export async function getPopularQueries(
  dateFrom: string, // YYYY-MM-DD
  dateTo: string,
  limit: number = 500
): Promise<YaPopularQuery[]> {
  const data = await get<{ queries: YaPopularQuery[] }>(
    `/user/${userId}/hosts/${hostId}/search-queries/popular`,
    { date_from: dateFrom, date_to: dateTo, limit }
  );
  return data.queries;
}

/**
 * Search queries with position, clicks, shows (granular)
 */
export async function getSearchQueries(
  dateFrom: string,
  dateTo: string,
  limit: number = 500
): Promise<YaSearchQuery[]> {
  const data = await get<{ queries: YaSearchQuery[] }>(
    `/user/${userId}/hosts/${hostId}/search-queries/all/history`,
    { date_from: dateFrom, date_to: dateTo, limit }
  );
  return data.queries;
}

/**
 * Index status for the host
 */
export async function getIndexStatus(): Promise<YaIndexStatus> {
  return get<YaIndexStatus>(`/user/${userId}/hosts/${hostId}/summary`);
}

/**
 * Get list of registered hosts (utility — useful for initial setup)
 */
export async function listHosts(): Promise<Array<{ host_id: string; verified: boolean; site_url: string }>> {
  const data = await get<{ hosts: Array<{ host_id: string; verified: boolean; site_url: string }> }>(
    `/user/${userId}/hosts`
  );
  return data.hosts;
}
