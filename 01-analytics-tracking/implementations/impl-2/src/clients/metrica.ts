/**
 * Яндекс.Метрика Logs API v1 client.
 *
 * Flow:
 *   1. POST /management/v1/counter/{id}/logrequests — create request
 *   2. Poll GET .../logrequests/{requestId} until status === "processed"
 *   3. GET .../logrequests/{requestId}/parts/{partNumber}/download — stream each part
 *   4. DELETE .../logrequests/{requestId} — cleanup after download
 *
 * PII scrubbing: client_id is hashed with SHA-256 + salt before storing in Postgres.
 * This satisfies ФЗ-152 requirements: pseudonymised data is no longer personal data
 * under Roskomnadzor guidance (2023 advisory).
 */

import axios, { AxiosInstance } from "axios";
import * as crypto from "crypto";
import { cfg } from "../config.js";
import { createLogger } from "../lib/logger.js";
import { withRetry, isHttpStatus } from "../lib/retry.js";

const log = createLogger("metrica-client");

const METRICA_API_BASE = "https://api-metrika.yandex.net";
const POLL_INTERVAL_MS = 10_000;
const POLL_MAX_ATTEMPTS = 60; // 10 min total

export interface MetricaLogRow {
  /** Hashed client_id (SHA-256 + salt) — never raw UID */
  clientIdHash: string;
  dateTime: string;
  url: string;
  title: string;
  referer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  goalId: string;
  goalReachDepth: number;
  deviceCategory: string;
  browser: string;
  os: string;
  regionId: number;
  trafficSource: string;
  sessions: number;
}

export interface LogRequest {
  requestId: number;
  status:
    | "new"
    | "awaiting_retry"
    | "processing"
    | "processed"
    | "canceled"
    | "cleaned_by_user"
    | "cleaned_automatically_as_too_old";
  partsCount?: number;
}

function buildClient(): AxiosInstance {
  return axios.create({
    baseURL: METRICA_API_BASE,
    headers: {
      Authorization: `OAuth ${cfg.YANDEX_OAUTH_TOKEN}`,
      "Content-Type": "application/json",
    },
    timeout: 30_000,
  });
}

let _http: AxiosInstance | null = null;
function getHttp(): AxiosInstance {
  if (!_http) _http = buildClient();
  return _http;
}

/** Hash client_id with SHA-256 + env salt for ФЗ-152 pseudonymisation */
export function hashClientId(rawClientId: string): string {
  return crypto
    .createHmac("sha256", cfg.PII_HASH_SALT)
    .update(rawClientId)
    .digest("hex");
}

/** Create a Logs API request for visits data */
export async function createLogRequest(
  date1: string,
  date2: string,
  fields: string[] = [
    "ym:s:clientID",
    "ym:s:dateTime",
    "ym:s:URL",
    "ym:s:pageTitle",
    "ym:s:referer",
    "ym:s:UTMSource",
    "ym:s:UTMMedium",
    "ym:s:UTMCampaign",
    "ym:s:UTMContent",
    "ym:s:UTMTerm",
    "ym:s:deviceCategory",
    "ym:s:browser",
    "ym:s:operatingSystem",
    "ym:s:regionID",
    "ym:s:trafficSource",
    "ym:s:visits",
  ]
): Promise<number> {
  const http = getHttp();
  return withRetry(
    async () => {
      const res = await http.post(
        `/management/v1/counter/${cfg.YANDEX_COUNTER_ID}/logrequests`,
        null,
        {
          params: {
            date1,
            date2,
            fields: fields.join(","),
            source: "visits",
          },
        }
      );
      const requestId = (
        res.data as { log_request?: { request_id?: number } }
      )?.log_request?.request_id;
      if (!requestId) throw new Error("No request_id in response");
      log.info(
        { requestId },
        "[METRICA_CLIENT] Log request created for %s – %s",
        date1,
        date2
      );
      return requestId;
    },
    {
      maxAttempts: 3,
      baseDelayMs: 2_000,
      maxDelayMs: 30_000,
      abortOn: (err) => isHttpStatus(err, 400, 401, 403),
    }
  );
}

/** Poll until request is processed or timeout */
export async function pollLogRequest(
  requestId: number
): Promise<LogRequest> {
  const http = getHttp();

  for (let attempt = 0; attempt < POLL_MAX_ATTEMPTS; attempt++) {
    const res = await withRetry(
      () =>
        http.get(
          `/management/v1/counter/${cfg.YANDEX_COUNTER_ID}/logrequests/${requestId}`
        ),
      { maxAttempts: 3, baseDelayMs: 1_000, maxDelayMs: 10_000 }
    );

    const logReq = (
      res.data as { log_request?: LogRequest }
    )?.log_request;

    if (!logReq) throw new Error("Malformed poll response");

    if (logReq.status === "processed") {
      log.info(
        { requestId, partsCount: logReq.partsCount },
        "[METRICA_CLIENT] Log request processed"
      );
      return logReq;
    }

    if (logReq.status === "canceled" || logReq.status.startsWith("cleaned")) {
      throw new Error(
        `Log request ${requestId} in terminal failure state: ${logReq.status}`
      );
    }

    log.debug(
      { requestId, status: logReq.status, attempt },
      "[METRICA_CLIENT] Polling log request..."
    );
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }

  throw new Error(
    `Log request ${requestId} timed out after ${POLL_MAX_ATTEMPTS} polls`
  );
}

/** Download a single part as TSV lines */
export async function downloadPart(
  requestId: number,
  partNumber: number
): Promise<MetricaLogRow[]> {
  const http = getHttp();

  const res = await withRetry(
    () =>
      http.get(
        `/management/v1/counter/${cfg.YANDEX_COUNTER_ID}/logrequests/${requestId}/parts/${partNumber}/download`,
        { responseType: "text" }
      ),
    { maxAttempts: 3, baseDelayMs: 1_000, maxDelayMs: 20_000 }
  );

  const lines: string[] = (res.data as string)
    .split("\n")
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) return [];

  const headers = lines[0].split("\t");

  return lines.slice(1).map((line) => {
    const cols = line.split("\t");
    const get = (field: string): string =>
      cols[headers.indexOf(field)] ?? "";

    const rawClientId = get("ym:s:clientID");

    return {
      clientIdHash: hashClientId(rawClientId),
      dateTime: get("ym:s:dateTime"),
      url: get("ym:s:URL"),
      title: get("ym:s:pageTitle"),
      referer: get("ym:s:referer"),
      utmSource: get("ym:s:UTMSource"),
      utmMedium: get("ym:s:UTMMedium"),
      utmCampaign: get("ym:s:UTMCampaign"),
      utmContent: get("ym:s:UTMContent"),
      utmTerm: get("ym:s:UTMTerm"),
      goalId: "",
      goalReachDepth: 0,
      deviceCategory: get("ym:s:deviceCategory"),
      browser: get("ym:s:browser"),
      os: get("ym:s:operatingSystem"),
      regionId: parseInt(get("ym:s:regionID") || "0", 10),
      trafficSource: get("ym:s:trafficSource"),
      sessions: parseInt(get("ym:s:visits") || "0", 10),
    };
  });
}

/** Delete the log request from Yandex servers (required cleanup) */
export async function deleteLogRequest(requestId: number): Promise<void> {
  const http = getHttp();
  await http
    .delete(
      `/management/v1/counter/${cfg.YANDEX_COUNTER_ID}/logrequests/${requestId}`
    )
    .catch((err: Error) => {
      log.warn(
        { requestId, err: err.message },
        "[METRICA_CLIENT] Failed to delete log request (non-fatal)"
      );
    });
}

/**
 * Full pipeline: create → poll → download all parts → cleanup.
 * Returns all rows with PII already hashed.
 */
export async function fetchLogsForDate(
  date1: string,
  date2: string
): Promise<MetricaLogRow[]> {
  const requestId = await createLogRequest(date1, date2);
  const logReq = await pollLogRequest(requestId);
  const partsCount = logReq.partsCount ?? 1;

  const allRows: MetricaLogRow[] = [];
  for (let part = 0; part < partsCount; part++) {
    const rows = await downloadPart(requestId, part);
    allRows.push(...rows);
    log.debug(
      { part, rows: rows.length },
      "[METRICA_CLIENT] Downloaded part %d/%d",
      part + 1,
      partsCount
    );
  }

  await deleteLogRequest(requestId);
  log.info(
    { totalRows: allRows.length, date1, date2 },
    "[METRICA_CLIENT] Logs fetch complete"
  );

  return allRows;
}
