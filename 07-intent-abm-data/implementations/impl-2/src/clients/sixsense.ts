/**
 * 6sense API client — account intelligence, segments, buying-stage prediction
 *
 * Docs: https://6sense.com/developers/
 * Auth: Bearer token (API key)
 * Base: https://api.6sense.com/v3
 *
 * 6sense uses AI to predict buying stage (Awareness → Consideration → Decision → Purchase)
 * from dark-funnel signals: G2, TechTarget, Capterra, review sites, news mentions.
 *
 * 2026 pricing: $60,000+/year enterprise; API access from ~$5,000/mo developer tier.
 *
 * GDPR: 6sense processes company-level and anonymous cookie-based signals.
 * Account-level data (not individual PII) — legitimate interest applies.
 */

import axios, { type AxiosInstance } from "axios";
import pRetry from "p-retry";
import pLimit from "p-limit";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.6sense.com/v3";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SixsenseBuyingStage = "awareness" | "consideration" | "decision" | "purchase";

export interface SixsenseAccount {
  domain: string;
  company_name: string;
  buying_stage: SixsenseBuyingStage | null;
  /** 6QA: Qualified Account flag — 6sense's highest confidence signal */
  is_6qa: boolean;
  /** Account fit score 0–100 (ICP match per your 6sense config) */
  fit_score: number;
  /** Intent score 0–100 */
  intent_score: number;
  /** Engagement score 0–100 (web + content + ads) */
  engagement_score: number;
  /** Topics showing intent activity */
  intent_topics: SixsenseIntentTopic[];
  /** Predicted decision-maker personas active */
  active_personas: string[];
  country: string | null;
  employee_range: string | null;
  industry: string | null;
  updated_at: string;
}

export interface SixsenseIntentTopic {
  topic: string;
  /** Days active in last 30d */
  days_active: number;
  /** 0–100 normalized intensity */
  intensity_score: number;
}

export interface SixsenseSegment {
  segment_id: string;
  name: string;
  description: string | null;
  account_count: number;
  created_at: string;
  updated_at: string;
}

export interface SixsenseSegmentAccounts {
  segment_id: string;
  accounts: SixsenseAccount[];
  total: number;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export class SixsenseClient {
  private readonly http: AxiosInstance;
  private readonly limit = pLimit(5); // conservative: 6sense rate limits undocumented

  constructor() {
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        Authorization: `Bearer ${config.SIXSENSE_API_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      timeout: 30_000,
    });
  }

  /** List all configured segments */
  async listSegments(): Promise<SixsenseSegment[]> {
    return pRetry(
      async () => {
        const res = await this.http.get<{ segments: SixsenseSegment[] }>(`/segments`);
        return res.data.segments ?? [];
      },
      { retries: 2 }
    );
  }

  /**
   * Get accounts in a segment with their buying-stage scores.
   * Paginates automatically.
   */
  async getSegmentAccounts(segmentId: string, maxResults = 1000): Promise<SixsenseAccount[]> {
    const accounts: SixsenseAccount[] = [];
    let page = 1;
    const pageSize = 100;

    while (accounts.length < maxResults) {
      const batch = await pRetry(
        async () => {
          const res = await this.http.get<SixsenseSegmentAccounts>(
            `/segments/${segmentId}/accounts`,
            { params: { page, page_size: pageSize } }
          );
          return res.data;
        },
        {
          retries: 3,
          onFailedAttempt: (err) => {
            logger.warn({ segmentId, page, attempt: err.attemptNumber }, "[6SENSE] Retry segment fetch");
          },
        }
      );

      accounts.push(...batch.accounts);
      if (batch.accounts.length < pageSize || accounts.length >= batch.total) break;
      page++;
    }

    return accounts.slice(0, maxResults);
  }

  /** Get 6sense intelligence for a specific account domain */
  async getAccountIntelligence(domain: string): Promise<SixsenseAccount | null> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.http.get<{ account: SixsenseAccount | null }>(
            `/accounts/intelligence`,
            { params: { domain } }
          );
          return res.data.account ?? null;
        },
        { retries: 2 }
      ).catch((err) => {
        logger.warn({ domain, error: err.message }, "[6SENSE] Account intelligence lookup failed");
        return null;
      })
    );
  }

  /**
   * Reverse-IP: resolve visitor IP to company via 6sense Reveal.
   * Used by the identity resolution endpoint.
   */
  async resolveIpToCompany(ip: string): Promise<SixsenseAccount | null> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.http.post<{ account: SixsenseAccount | null }>(`/ip/identify`, { ip });
          return res.data.account ?? null;
        },
        { retries: 2 }
      ).catch((err) => {
        logger.warn({ error: err.message }, "[6SENSE] IP resolve failed");
        return null;
      })
    );
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

let _instance: SixsenseClient | null = null;
export function getSixsenseClient(): SixsenseClient {
  if (!_instance) _instance = new SixsenseClient();
  return _instance;
}
