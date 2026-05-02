/**
 * Demandbase Account Intelligence API client.
 * 2026 pricing: from ~$50,000/year (Enterprise ABM Platform).
 * Provides: IP-to-account resolution, buying stage prediction, intent signals.
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let client: AxiosInstance | null = null;

function getClient(): AxiosInstance {
  if (!client) {
    client = axios.create({
      baseURL: config.DEMANDBASE_BASE_URL,
      headers: {
        Authorization: `Token ${config.DEMANDBASE_TOKEN}`,
        "Content-Type": "application/json",
      },
      timeout: 10_000,
    });
  }
  return client;
}

export interface DemandbaseAccount {
  id: string;
  name: string;
  domain: string;
  industry?: string;
  employeeRange?: string;
  annualRevenue?: number;
  country?: string;
  buyingStage?: "awareness" | "consideration" | "decision" | "purchase";
  intentScore?: number;
  engagementScore?: number;
  registryData?: Record<string, unknown>;
}

export interface DemandbaseIPLookupResult {
  ip: string;
  account: DemandbaseAccount | null;
  confidence: number;
}

/**
 * Resolve an IP address to an account profile via Demandbase Identification API.
 * NOTE: IP addresses are treated as PII under ФЗ-152 and GDPR.
 * The raw IP is hashed before logging; the resolved account data is stored
 * with a 180-day TTL (DATA_RETENTION_DAYS env).
 */
export async function resolveIPToAccount(
  ip: string
): Promise<DemandbaseIPLookupResult> {
  try {
    const c = getClient();
    const res = await c.get<{ account: DemandbaseAccount; confidence: number }>(
      "/ip",
      { params: { ip } }
    );
    return {
      ip,
      account: res.data.account ?? null,
      confidence: res.data.confidence ?? 0,
    };
  } catch (err) {
    logger.warn({ err }, "[DEMANDBASE] IP resolution failed");
    return { ip, account: null, confidence: 0 };
  }
}

/**
 * Look up account intelligence by domain.
 */
export async function getAccountByDomain(
  domain: string
): Promise<DemandbaseAccount | null> {
  try {
    const c = getClient();
    const res = await c.get<{ account: DemandbaseAccount }>("/accounts/domain", {
      params: { domain },
    });
    return res.data.account ?? null;
  } catch (err) {
    logger.warn({ err, domain }, "[DEMANDBASE] domain lookup failed");
    return null;
  }
}

/**
 * Fetch intent signals for a list of account IDs.
 */
export async function getIntentSignals(
  accountIds: string[]
): Promise<Record<string, { topics: string[]; score: number }>> {
  try {
    const c = getClient();
    const res = await c.post<
      Record<string, { topics: string[]; score: number }>
    >("/intent/batch", { account_ids: accountIds });
    return res.data;
  } catch (err) {
    logger.warn({ err }, "[DEMANDBASE] intent signals fetch failed");
    return {};
  }
}
