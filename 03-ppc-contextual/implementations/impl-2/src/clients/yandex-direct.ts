import axios, { type AxiosInstance, type AxiosResponse } from "axios";
import axiosRetry from "axios-retry";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = config.YANDEX_DIRECT_SANDBOX
  ? "https://api-sandbox.direct.yandex.com/json/v5/"
  : "https://api.direct.yandex.com/json/v5/";

// ─── Operator units tracking ─────────────────────────────────────────────────
let operatorUnitsBalance = Infinity;

export function getOperatorUnitsBalance(): number {
  return operatorUnitsBalance;
}

// ─── Client factory ───────────────────────────────────────────────────────────
function createYdClient(): AxiosInstance {
  const client = axios.create({
    baseURL: BASE_URL,
    headers: {
      Authorization: `Bearer ${config.YANDEX_DIRECT_TOKEN}`,
      "Content-Type": "application/json; charset=utf-8",
      "Accept-Language": "ru",
      ...(config.YANDEX_DIRECT_LOGIN
        ? { "Client-Login": config.YANDEX_DIRECT_LOGIN }
        : {}),
    },
    timeout: 60_000,
  });

  axiosRetry(client, {
    retries: 5,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) => {
      const status = error.response?.status ?? 0;
      return status === 429 || (status >= 500 && status < 600);
    },
  });

  // Track operator units from response headers
  client.interceptors.response.use((response: AxiosResponse) => {
    const units = response.headers["units"] as string | undefined;
    if (units) {
      // Header format: "used/remaining/daily_limit"
      const parts = units.split("/");
      if (parts[1] !== undefined) {
        operatorUnitsBalance = parseInt(parts[1], 10);
        if (operatorUnitsBalance < config.YANDEX_DIRECT_UNITS_WARN_THRESHOLD) {
          logger.warn(
            { operatorUnitsBalance },
            "[YANDEX_DIRECT] Operator units balance low"
          );
        }
      }
    }
    return response;
  });

  return client;
}

let _client: AxiosInstance | null = null;

function getClient(): AxiosInstance {
  if (!_client) _client = createYdClient();
  return _client;
}

// ─── Generic request helper ──────────────────────────────────────────────────

interface YdRequest<P = unknown> {
  method: string;
  params: P;
}

interface YdResponse<R = unknown> {
  result?: R;
  error?: {
    error_code: number;
    error_string: string;
    error_detail: string;
    request_id: string;
  };
}

async function ydPost<R = unknown, P = unknown>(
  service: string,
  body: YdRequest<P>
): Promise<R> {
  const response = await getClient().post<YdResponse<R>>(service, body);
  const data = response.data;

  if (data.error) {
    const err = data.error;
    logger.error(
      { service, errorCode: err.error_code, detail: err.error_detail },
      "[YANDEX_DIRECT] API error"
    );
    throw new Error(
      `Yandex.Direct API error ${err.error_code}: ${err.error_string} — ${err.error_detail}`
    );
  }

  if (!data.result) {
    throw new Error(`Yandex.Direct empty result for service=${service}`);
  }

  return data.result;
}

// ─── Campaigns ───────────────────────────────────────────────────────────────

export interface YdCampaign {
  Id: number;
  Name: string;
  Status: string;
  StatusPayment: string;
  Statistics?: {
    Impressions: number;
    Clicks: number;
    Ctr: number;
    AvgCpc: number;
    Cost: number;
  };
}

export async function getCampaigns(): Promise<YdCampaign[]> {
  logger.debug("[YANDEX_DIRECT] fetching campaigns");

  const result = await ydPost<{ Campaigns: YdCampaign[] }>("campaigns", {
    method: "get",
    params: {
      SelectionCriteria: {},
      FieldNames: ["Id", "Name", "Status", "StatusPayment"],
      Page: { Limit: 1000 },
    },
  });

  return result.Campaigns ?? [];
}

// ─── Bids ─────────────────────────────────────────────────────────────────────

export interface YdBidUpdate {
  KeywordId: number;
  Bid: number; // in kopecks × 1000 (YD micros)
  ContextBid?: number;
}

export async function setBids(bids: YdBidUpdate[]): Promise<void> {
  if (bids.length === 0) return;

  logger.info({ count: bids.length }, "[YANDEX_DIRECT] setting bids");

  // YD API accepts up to 10,000 bids per request
  const CHUNK = 10_000;
  for (let i = 0; i < bids.length; i += CHUNK) {
    const chunk = bids.slice(i, i + CHUNK);
    await ydPost("bids", {
      method: "set",
      params: { Bids: chunk },
    });
  }
}

// ─── Keywords ────────────────────────────────────────────────────────────────

export interface YdKeyword {
  Id: number;
  Keyword: string;
  AdGroupId: number;
  CampaignId: number;
  State: string;
  Status: string;
  Bid?: number;
  ContextBid?: number;
}

export async function getKeywords(campaignIds: number[]): Promise<YdKeyword[]> {
  const result = await ydPost<{ Keywords: YdKeyword[] }>("keywords", {
    method: "get",
    params: {
      SelectionCriteria: { CampaignIds: campaignIds },
      FieldNames: [
        "Id",
        "Keyword",
        "AdGroupId",
        "CampaignId",
        "State",
        "Status",
        "Bid",
        "ContextBid",
      ],
      Page: { Limit: 10_000 },
    },
  });

  return result.Keywords ?? [];
}

// ─── Negative keywords ───────────────────────────────────────────────────────

export interface YdNegativeKeywordSet {
  NegativeKeywords: string[];
  Name: string;
}

export async function addNegativeKeywordsToSharedSet(
  sharedSetId: number,
  keywords: string[]
): Promise<void> {
  if (keywords.length === 0) return;

  logger.info(
    { sharedSetId, count: keywords.length },
    "[YANDEX_DIRECT] adding negatives to shared set"
  );

  await ydPost("negativekeywordsharedsets", {
    method: "update",
    params: {
      NegativeKeywordSharedSets: [
        {
          Id: sharedSetId,
          NegativeKeywords: keywords,
        },
      ],
    },
  });
}

// ─── Async Reports (v5 reports service) ──────────────────────────────────────

export type ReportType =
  | "CAMPAIGN_PERFORMANCE_REPORT"
  | "AD_PERFORMANCE_REPORT"
  | "SEARCH_QUERY_PERFORMANCE_REPORT"
  | "CUSTOM_REPORT";

export interface YdReportParams {
  ReportName: string;
  ReportType: ReportType;
  DateRangeType: "LAST_7_DAYS" | "LAST_30_DAYS" | "LAST_MONTH" | "CUSTOM_DATE";
  DateFrom?: string; // YYYY-MM-DD
  DateTo?: string;
  FieldNames: string[];
  IncludeVAT?: "YES" | "NO";
  IncludeDiscount?: "YES" | "NO";
}

/**
 * Create async report, poll until processed, return TSV rows.
 * YD reports service is async: POST → requestId → GET status → download.
 */
export async function createAndDownloadReport(
  params: YdReportParams
): Promise<string[][]> {
  logger.info(
    { reportName: params.ReportName },
    "[YANDEX_DIRECT] creating async report"
  );

  // POST request — if report is cached, returns 200 with body immediately
  // Otherwise returns 201 (processing) or 202 (in queue)
  const response = await getClient().post(
    "reports",
    {
      params: {
        SelectionCriteria: {
          DateFrom: params.DateFrom,
          DateTo: params.DateTo,
        },
        FieldNames: params.FieldNames,
        ReportName: params.ReportName,
        ReportType: params.ReportType,
        DateRangeType: params.DateRangeType,
        Format: "TSV",
        IncludeVAT: params.IncludeVAT ?? "NO",
        IncludeDiscount: params.IncludeDiscount ?? "NO",
      },
    },
    {
      headers: {
        "processingMode": "auto",
        "returnMoneyInMicros": "true",
      },
      // Do NOT let axios throw on 201/202 — we handle polling manually
      validateStatus: (status) => status < 500,
    }
  );

  let tsvBody: string;

  if (response.status === 200) {
    // Cached / immediate result
    tsvBody = response.data as string;
  } else {
    // 201 or 202 — poll
    const retryAfterSec = parseInt(
      (response.headers["retryafter"] as string) ?? "5",
      10
    );
    logger.debug(
      { retryAfterSec },
      "[YANDEX_DIRECT] report queued, polling..."
    );

    tsvBody = await pollReport(params, retryAfterSec);
  }

  return parseTsv(tsvBody);
}

async function pollReport(
  params: YdReportParams,
  initialDelaySec: number
): Promise<string> {
  let delaySec = initialDelaySec;
  const maxAttempts = 30;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await sleep(delaySec * 1000);

    const response = await getClient().post(
      "reports",
      {
        params: {
          SelectionCriteria: {},
          FieldNames: params.FieldNames,
          ReportName: params.ReportName,
          ReportType: params.ReportType,
          DateRangeType: params.DateRangeType,
          Format: "TSV",
          IncludeVAT: params.IncludeVAT ?? "NO",
          IncludeDiscount: params.IncludeDiscount ?? "NO",
        },
      },
      {
        headers: { processingMode: "auto", returnMoneyInMicros: "true" },
        validateStatus: (s) => s < 500,
      }
    );

    if (response.status === 200) {
      logger.info(
        { reportName: params.ReportName, attempts: attempt + 1 },
        "[YANDEX_DIRECT] report ready"
      );
      return response.data as string;
    }

    const retryAfter = parseInt(
      (response.headers["retryafter"] as string) ?? String(delaySec),
      10
    );
    delaySec = Math.min(retryAfter, 60);
    logger.debug(
      { attempt, nextDelaySec: delaySec },
      "[YANDEX_DIRECT] report not ready, retrying"
    );
  }

  throw new Error(
    `Yandex.Direct report ${params.ReportName} did not complete after ${maxAttempts} attempts`
  );
}

function parseTsv(tsv: string): string[][] {
  return tsv
    .split("\n")
    .filter((line) => line.trim() !== "" && !line.startsWith("Report"))
    .map((line) => line.split("\t"));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
