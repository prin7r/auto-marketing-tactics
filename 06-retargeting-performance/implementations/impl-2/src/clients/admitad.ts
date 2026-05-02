import axios from "axios";
import { createHmac } from "node:crypto";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = "https://api.admitad.com";

/**
 * Admitad API client (statistics + postback verification).
 * Revenue model: 3–8% CPA rev-share per confirmed order.
 */

export interface AdmitadPostback {
  clickId: string;
  orderId: string;
  amount: string;
  currency: string;
  status: "pending" | "approved" | "declined";
  timestamp: number;
  signature: string;
}

/**
 * Verify HMAC-SHA256 signature on incoming Admitad postback.
 * signature = HMAC-SHA256(clickId + orderId + amount, ADMITAD_POSTBACK_SECRET)
 */
export function verifyPostbackSignature(postback: AdmitadPostback): boolean {
  const payload = `${postback.clickId}${postback.orderId}${postback.amount}`;
  const expected = createHmac("sha256", env.ADMITAD_POSTBACK_SECRET)
    .update(payload)
    .digest("hex");
  return expected === postback.signature;
}

/**
 * Fetch recent statistics from Admitad API (for reconciliation).
 */
export async function fetchStatistics(opts: {
  dateFrom: string;
  dateTo: string;
  campaignCode?: string;
  limit?: number;
  offset?: number;
}): Promise<unknown> {
  try {
    const resp = await axios.get(`${BASE}/statistics/campaigns/`, {
      headers: { Authorization: `Bearer ${env.ADMITAD_TOKEN}` },
      params: {
        date_start: opts.dateFrom,
        date_end: opts.dateTo,
        campaign: opts.campaignCode ?? env.ADMITAD_CAMPAIGN_CODE,
        limit: opts.limit ?? 500,
        offset: opts.offset ?? 0,
      },
    });
    return resp.data;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ err: msg }, "[ADMITAD] fetchStatistics error");
    throw err;
  }
}

/**
 * Fetch action list (conversions) for reconciliation.
 */
export async function fetchActions(opts: {
  dateFrom: string;
  dateTo: string;
  status?: "pending" | "approved" | "declined";
  limit?: number;
  offset?: number;
}): Promise<unknown> {
  try {
    const resp = await axios.get(`${BASE}/actions/`, {
      headers: { Authorization: `Bearer ${env.ADMITAD_TOKEN}` },
      params: {
        date_start: opts.dateFrom,
        date_end: opts.dateTo,
        campaign: env.ADMITAD_CAMPAIGN_CODE,
        ...(opts.status ? { status: opts.status } : {}),
        limit: opts.limit ?? 500,
        offset: opts.offset ?? 0,
      },
    });
    return resp.data;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ err: msg }, "[ADMITAD] fetchActions error");
    throw err;
  }
}
