/**
 * GA4 client — wraps @google-analytics/data BetaAnalyticsDataClient.
 * Falls back gracefully when credentials are absent (dev mode).
 *
 * Retry strategy: exponential backoff on 429 / 503 / network errors.
 * Aborts on 400 Bad Request (invalid dimensions / metrics).
 */

import { BetaAnalyticsDataClient, protos } from "@google-analytics/data";
import * as fs from "fs";
import { cfg } from "../config.js";
import { createLogger } from "../lib/logger.js";
import { withRetry, isHttpStatus } from "../lib/retry.js";

type RunReportRequest =
  protos.google.analytics.data.v1beta.IRunReportRequest;
type RunReportResponse =
  protos.google.analytics.data.v1beta.IRunReportResponse;

const log = createLogger("ga4-client");

export interface GA4DailyMetrics {
  date: string;
  sessions: number;
  activeUsers: number;
  screenPageViews: number;
  bounceRate: number;
  averageSessionDuration: number;
  conversions: number;
  source: string;
  medium: string;
  campaignName: string;
}

function buildAuthClient(): { keyFilename?: string; credentials?: object } {
  try {
    const raw = fs.readFileSync(cfg.GA4_SERVICE_ACCOUNT_JSON, "utf-8");
    const credentials = JSON.parse(raw) as object;
    return { credentials };
  } catch {
    log.warn(
      "[GA4_CLIENT] Service account JSON not found at %s — running in mock mode",
      cfg.GA4_SERVICE_ACCOUNT_JSON
    );
    return {};
  }
}

let _client: BetaAnalyticsDataClient | null = null;

export function getGA4Client(): BetaAnalyticsDataClient {
  if (_client) return _client;
  const auth = buildAuthClient();
  _client = new BetaAnalyticsDataClient(auth);
  return _client;
}

/**
 * Run a GA4 Data API report with automatic retry on rate-limit errors.
 * Returns null and logs a warning on credential failure (allows local dev).
 */
export async function runReport(
  request: RunReportRequest
): Promise<RunReportResponse | null> {
  const client = getGA4Client();

  return withRetry(
    async () => {
      const [response] = await client.runReport({
        property: cfg.GA4_PROPERTY_ID,
        ...request,
      });
      return response;
    },
    {
      maxAttempts: 5,
      baseDelayMs: 1_000,
      maxDelayMs: 60_000,
      abortOn: (err) => isHttpStatus(err, 400, 401, 403),
      onRetry: (attempt, err) => {
        log.warn(
          { attempt, err: err.message },
          "[GA4_CLIENT] Retrying runReport (attempt %d)",
          attempt
        );
      },
    }
  ).catch((err) => {
    log.error({ err }, "[GA4_CLIENT] runReport failed after all retries");
    return null;
  });
}

/**
 * Fetch daily session/traffic data for the given date range.
 */
export async function fetchDailyMetrics(
  startDate: string,
  endDate: string
): Promise<GA4DailyMetrics[]> {
  const response = await runReport({
    dateRanges: [{ startDate, endDate }],
    dimensions: [
      { name: "date" },
      { name: "sessionSource" },
      { name: "sessionMedium" },
      { name: "sessionCampaignName" },
    ],
    metrics: [
      { name: "sessions" },
      { name: "activeUsers" },
      { name: "screenPageViews" },
      { name: "bounceRate" },
      { name: "averageSessionDuration" },
      { name: "conversions" },
    ],
  });

  if (!response?.rows) return [];

  return response.rows.map((row) => {
    const dims = row.dimensionValues ?? [];
    const metrics = row.metricValues ?? [];
    return {
      date: dims[0]?.value ?? "",
      source: dims[1]?.value ?? "(direct)",
      medium: dims[2]?.value ?? "(none)",
      campaignName: dims[3]?.value ?? "(not set)",
      sessions: parseInt(metrics[0]?.value ?? "0", 10),
      activeUsers: parseInt(metrics[1]?.value ?? "0", 10),
      screenPageViews: parseInt(metrics[2]?.value ?? "0", 10),
      bounceRate: parseFloat(metrics[3]?.value ?? "0"),
      averageSessionDuration: parseFloat(metrics[4]?.value ?? "0"),
      conversions: parseInt(metrics[5]?.value ?? "0", 10),
    };
  });
}

/**
 * Forward a server-side event via GA4 Measurement Protocol.
 * Used by the /events ingestion endpoint for real-time fan-out.
 */
export async function sendMeasurementProtocolEvent(
  clientId: string,
  eventName: string,
  params: Record<string, unknown>
): Promise<boolean> {
  if (!cfg.GA4_MP_API_SECRET || !cfg.GA4_MEASUREMENT_ID) {
    log.debug(
      "[GA4_CLIENT] MP credentials not configured, skipping MP fan-out"
    );
    return false;
  }

  const url = `https://www.google-analytics.com/mp/collect?measurement_id=${cfg.GA4_MEASUREMENT_ID}&api_secret=${cfg.GA4_MP_API_SECRET}`;

  const body = {
    client_id: clientId,
    events: [{ name: eventName, params }],
  };

  return withRetry(
    async () => {
      const { default: axios } = await import("axios");
      const res = await axios.post(url, body, { timeout: 5_000 });
      return res.status === 204;
    },
    {
      maxAttempts: 3,
      baseDelayMs: 500,
      maxDelayMs: 10_000,
      abortOn: (err) => isHttpStatus(err, 400),
      onRetry: (attempt) => {
        log.warn("[GA4_CLIENT] MP event retry attempt %d", attempt);
      },
    }
  ).catch((err) => {
    log.error({ err }, "[GA4_CLIENT] MP event send failed");
    return false;
  });
}
