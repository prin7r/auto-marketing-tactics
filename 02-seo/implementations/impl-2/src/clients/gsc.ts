/**
 * Google Search Console wrapper — googleapis.webmasters
 * Docs: https://developers.google.com/webmaster-tools/v1
 * Free — no hard rate limit, soft limit ~200 req/100s per user
 */
import { google, type webmasters_v3 } from "googleapis";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export interface GscRow {
  query: string;
  page: string;
  country: string;
  device: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  date: string;
}

function getAuth() {
  const serviceAccountJson = JSON.parse(
    Buffer.from(config.GSC_SERVICE_ACCOUNT_JSON, "base64").toString("utf-8")
  );
  return new google.auth.GoogleAuth({
    credentials: serviceAccountJson,
    scopes: ["https://www.googleapis.com/auth/webmasters.readonly"],
  });
}

let _webmasters: webmasters_v3.Webmasters | null = null;

async function getWebmasters(): Promise<webmasters_v3.Webmasters> {
  if (!_webmasters) {
    const auth = getAuth();
    _webmasters = google.webmasters({ version: "v3", auth });
  }
  return _webmasters;
}

/**
 * Pull search analytics for a date range.
 * Dimensions: query + page + country + device
 */
export async function searchAnalytics(
  startDate: string, // YYYY-MM-DD
  endDate: string,   // YYYY-MM-DD
  rowLimit: number = 1000
): Promise<GscRow[]> {
  const wm = await getWebmasters();
  logger.debug({ startDate, endDate, rowLimit }, "[GSC] searchAnalytics query");

  const resp = await wm.searchanalytics.query({
    siteUrl: config.GSC_SITE_URL,
    requestBody: {
      startDate,
      endDate,
      dimensions: ["query", "page", "country", "device"],
      rowLimit,
      dataState: "final",
    },
  });

  const rows = resp.data.rows ?? [];
  return rows.map((row) => {
    const keys = row.keys ?? [];
    return {
      query: keys[0] ?? "",
      page: keys[1] ?? "",
      country: keys[2] ?? "",
      device: keys[3] ?? "",
      clicks: row.clicks ?? 0,
      impressions: row.impressions ?? 0,
      ctr: row.ctr ?? 0,
      position: row.position ?? 0,
      date: startDate,
    };
  });
}

/**
 * Get sitemaps list
 */
export async function listSitemaps(): Promise<string[]> {
  const wm = await getWebmasters();
  const resp = await wm.sitemaps.list({ siteUrl: config.GSC_SITE_URL });
  return (resp.data.sitemap ?? []).map((s) => s.path ?? "").filter(Boolean);
}
