import axios, { type AxiosInstance } from "axios";
import axiosRetry from "axios-retry";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";
import { withRetry } from "../lib/retry.js";

// Microsoft Advertising uses OAuth2 via Azure AD and REST API v13
const TOKEN_URL =
  "https://login.microsoftonline.com/common/oauth2/v2.0/token";
const BASE_URL = "https://campaign.api.bingads.microsoft.com/CampaignManagement/v13";
const REPORTING_URL = "https://reporting.api.bingads.microsoft.com/Reporting/v13";

interface TokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

// ─── Token management ────────────────────────────────────────────────────────
let _accessToken: string | null = null;
let _tokenExpiry = 0;

async function getAccessToken(): Promise<string> {
  if (_accessToken && Date.now() < _tokenExpiry - 60_000) {
    return _accessToken;
  }

  if (
    !config.MICROSOFT_ADS_CLIENT_ID ||
    !config.MICROSOFT_ADS_CLIENT_SECRET ||
    !config.MICROSOFT_ADS_REFRESH_TOKEN
  ) {
    throw new Error(
      "Microsoft Ads credentials not configured (MICROSOFT_ADS_CLIENT_ID, _SECRET, _REFRESH_TOKEN required)"
    );
  }

  logger.debug("[MICROSOFT_ADS] refreshing OAuth2 access token");

  const params = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: config.MICROSOFT_ADS_CLIENT_ID,
    client_secret: config.MICROSOFT_ADS_CLIENT_SECRET,
    refresh_token: config.MICROSOFT_ADS_REFRESH_TOKEN,
    scope: "https://ads.microsoft.com/msads.manage offline_access",
  });

  const response = await axios.post<TokenResponse>(TOKEN_URL, params, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  _accessToken = response.data.access_token;
  _tokenExpiry = Date.now() + response.data.expires_in * 1000;

  return _accessToken;
}

// ─── HTTP client ──────────────────────────────────────────────────────────────

async function createClient(baseURL: string): Promise<AxiosInstance> {
  const token = await getAccessToken();

  const client = axios.create({
    baseURL,
    headers: {
      Authorization: `Bearer ${token}`,
      DeveloperToken: config.MICROSOFT_ADS_DEVELOPER_TOKEN ?? "",
      CustomerId: config.MICROSOFT_ADS_CUSTOMER_ID ?? "",
      CustomerAccountId: config.MICROSOFT_ADS_ACCOUNT_ID ?? "",
      "Content-Type": "application/json; charset=utf-8",
    },
    timeout: 60_000,
  });

  axiosRetry(client, {
    retries: 4,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) => {
      const status = error.response?.status ?? 0;
      return status === 429 || (status >= 500 && status < 600);
    },
  });

  return client;
}

// ─── Campaign performance ────────────────────────────────────────────────────

export interface MsAdCampaignPerformance {
  campaignId: string;
  campaignName: string;
  impressions: number;
  clicks: number;
  spend: number; // USD
  conversions: number;
  revenue: number;
  date: string; // YYYY-MM-DD
}

/**
 * Submit a reporting job and poll for results.
 * Uses the Reporting API v13 SubmitGenerateReport + PollGenerateReport flow.
 */
export async function getCampaignDailyPerformance(
  startDate: string,
  endDate: string
): Promise<MsAdCampaignPerformance[]> {
  if (!config.MICROSOFT_ADS_DEVELOPER_TOKEN) {
    logger.warn(
      "[MICROSOFT_ADS] No developer token configured, skipping Microsoft Ads data"
    );
    return [];
  }

  logger.info(
    { startDate, endDate },
    "[MICROSOFT_ADS] fetching campaign performance"
  );

  const client = await createClient(REPORTING_URL);

  // Submit report request
  const submitResponse = await withRetry(
    async () =>
      client.post("/SubmitGenerateReport", {
        ReportRequest: {
          Type: "CampaignPerformanceReportRequest",
          Format: "Csv",
          ReportName: `DailyPerf_${startDate}_${endDate}`,
          ReturnOnlyCompleteData: true,
          Aggregation: "Daily",
          Columns: [
            "TimePeriod",
            "CampaignId",
            "CampaignName",
            "Impressions",
            "Clicks",
            "Spend",
            "Conversions",
            "Revenue",
          ],
          Time: {
            CustomDateRangeStart: {
              Day: parseInt(startDate.split("-")[2] ?? "1"),
              Month: parseInt(startDate.split("-")[1] ?? "1"),
              Year: parseInt(startDate.split("-")[0] ?? "2026"),
            },
            CustomDateRangeEnd: {
              Day: parseInt(endDate.split("-")[2] ?? "1"),
              Month: parseInt(endDate.split("-")[1] ?? "1"),
              Year: parseInt(endDate.split("-")[0] ?? "2026"),
            },
          },
        },
      }),
    { operationName: "msAds_submitReport" }
  );

  const reportRequestId: string = submitResponse.data.ReportRequestId;
  logger.debug({ reportRequestId }, "[MICROSOFT_ADS] report submitted");

  // Poll until complete
  const downloadUrl = await pollMsReport(client, reportRequestId);

  // Download and parse CSV
  const csvResponse = await axios.get<string>(downloadUrl);
  return parseMsAdsCsv(csvResponse.data);
}

async function pollMsReport(
  client: AxiosInstance,
  reportRequestId: string
): Promise<string> {
  const maxAttempts = 30;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await sleep(attempt === 0 ? 5_000 : 10_000);

    const response = await client.post("/PollGenerateReport", {
      ReportRequestId: reportRequestId,
    });

    const status: string = response.data.ReportRequestStatus?.Status ?? "";

    if (status === "Success") {
      return response.data.ReportRequestStatus.ReportDownloadUrl as string;
    }

    if (status === "Error" || status === "Failed") {
      throw new Error(`Microsoft Ads report ${reportRequestId} failed: ${status}`);
    }

    logger.debug(
      { attempt, status },
      "[MICROSOFT_ADS] report not ready, polling"
    );
  }

  throw new Error(
    `Microsoft Ads report ${reportRequestId} timed out after ${maxAttempts} attempts`
  );
}

function parseMsAdsCsv(csv: string): MsAdCampaignPerformance[] {
  const lines = csv.split("\n").filter((l) => l.trim() !== "");
  if (lines.length < 2) return [];

  // Skip header rows (MS Ads adds metadata rows at top)
  const headerIdx = lines.findIndex((l) =>
    l.toLowerCase().includes("campaignid")
  );
  if (headerIdx < 0) return [];

  const headers = (lines[headerIdx] ?? "").split(",").map((h) =>
    h.trim().replace(/"/g, "")
  );

  const results: MsAdCampaignPerformance[] = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cols = line.split(",").map((c) => c.trim().replace(/"/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? "";
    });

    results.push({
      date: row["TimePeriod"] ?? "",
      campaignId: row["CampaignId"] ?? "",
      campaignName: row["CampaignName"] ?? "",
      impressions: parseFloat(row["Impressions"] ?? "0") || 0,
      clicks: parseFloat(row["Clicks"] ?? "0") || 0,
      spend: parseFloat(row["Spend"] ?? "0") || 0,
      conversions: parseFloat(row["Conversions"] ?? "0") || 0,
      revenue: parseFloat(row["Revenue"] ?? "0") || 0,
    });
  }

  return results;
}

export async function isConfigured(): Promise<boolean> {
  return Boolean(
    config.MICROSOFT_ADS_DEVELOPER_TOKEN &&
      config.MICROSOFT_ADS_CLIENT_ID &&
      config.MICROSOFT_ADS_REFRESH_TOKEN
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
