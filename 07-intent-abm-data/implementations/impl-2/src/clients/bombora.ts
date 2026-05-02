/**
 * Bombora Company Surge REST API client
 *
 * Docs: https://developer.bombora.com/company-surge
 * Auth: API key in X-API-Key header
 * Base: https://api.bombora.com/rest/v1
 *
 * Company Surge® identifies companies showing elevated research activity
 * on specific topics across Bombora's co-op network of 5,000+ B2B sites.
 *
 * Surge score 0–100:
 *   0–30   normal baseline activity
 *   31–60  moderate interest
 *   61–80  elevated intent — qualify and watch
 *   81–100 strong surge — immediate outreach recommended
 *
 * 2026 pricing: $24,000+/year ($2,000+/mo) enterprise contract.
 * Also included via Cognism Platinum Intent add-on (verify before buying direct).
 *
 * GDPR: Bombora processes company-level data only, not individual PII.
 * Legitimate interest basis applies; no consent required for company-level signals.
 */

import axios, { type AxiosInstance } from "axios";
import pRetry from "p-retry";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.bombora.com/rest/v1";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BomboraSurgeRecord {
  domain: string;
  company_name: string;
  topics: BomboraTopic[];
  /** Unix timestamp of latest surge detection */
  surge_date: number;
  /** Geographic cluster for compliance routing */
  country: string | null;
}

export interface BomboraTopic {
  topic_id: string;
  topic_name: string;
  /** 0–100 normalized surge intensity */
  surge_score: number;
  /** Week-over-week delta: positive = intensifying, negative = cooling */
  score_delta: number;
  /** Number of days with above-baseline activity in last 30d */
  active_days: number;
}

export interface BomboraTopicVelocity {
  topic_id: string;
  topic_name: string;
  /** Moving average surge over last 7 days */
  velocity_7d: number;
  /** Moving average surge over last 30 days */
  velocity_30d: number;
  /** Trending direction */
  trend: "rising" | "stable" | "falling";
  /** Number of accounts surging on this topic */
  account_count: number;
}

export interface BomboraSurgeResponse {
  companies: BomboraSurgeRecord[];
  total: number;
  page: number;
  page_size: number;
  generated_at: string;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export class BomboraClient {
  private readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        "X-API-Key": config.BOMBORA_API_KEY,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      timeout: 60_000, // Surge API can be slow on large account lists
    });
  }

  /**
   * Fetch companies currently surging on the configured topic IDs.
   * Paginates automatically until all results are collected.
   */
  async getSurgingCompanies(params: {
    topicIds: string[];
    minSurgeScore?: number;
    countries?: string[];
    maxResults?: number;
  }): Promise<BomboraSurgeRecord[]> {
    const { topicIds, minSurgeScore = 50, countries, maxResults = 2000 } = params;

    if (topicIds.length === 0) {
      logger.warn("[BOMBORA] No topic IDs configured — returning empty surge list");
      return [];
    }

    const allCompanies: BomboraSurgeRecord[] = [];
    let page = 1;
    const pageSize = 100;

    while (allCompanies.length < maxResults) {
      const batch = await pRetry(
        async () => {
          const res = await this.http.post<BomboraSurgeResponse>(`/company-surge`, {
            topic_ids: topicIds,
            min_surge_score: minSurgeScore,
            countries: countries ?? undefined,
            page,
            page_size: pageSize,
          });
          return res.data;
        },
        {
          retries: 3,
          minTimeout: 2_000,
          onFailedAttempt: (err) => {
            logger.warn({ page, attempt: err.attemptNumber }, "[BOMBORA] Retry surge fetch");
          },
        }
      );

      allCompanies.push(...batch.companies);

      if (batch.companies.length < pageSize || allCompanies.length >= batch.total) {
        break;
      }
      page++;
    }

    logger.info({ count: allCompanies.length, topics: topicIds.length }, "[BOMBORA] Surge companies fetched");
    return allCompanies.slice(0, maxResults);
  }

  /**
   * Get topic velocity — how each topic's surge is trending.
   * Used by the surge worker to compute topic_velocity field.
   */
  async getTopicVelocity(topicIds: string[]): Promise<BomboraTopicVelocity[]> {
    if (topicIds.length === 0) return [];

    return pRetry(
      async () => {
        const res = await this.http.post<{ topics: BomboraTopicVelocity[] }>(`/topics/velocity`, {
          topic_ids: topicIds,
        });
        return res.data.topics ?? [];
      },
      { retries: 2 }
    );
  }

  /**
   * Look up surge score for a specific domain + topic list.
   * Used to refresh a single account without a full batch pull.
   */
  async getDomainSurge(domain: string, topicIds: string[]): Promise<BomboraSurgeRecord | null> {
    return pRetry(
      async () => {
        const res = await this.http.get<{ company: BomboraSurgeRecord | null }>(`/company-surge/domain`, {
          params: { domain, topic_ids: topicIds.join(",") },
        });
        return res.data.company ?? null;
      },
      { retries: 2 }
    ).catch((err) => {
      logger.warn({ domain, error: err.message }, "[BOMBORA] Domain surge lookup failed");
      return null;
    });
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

let _instance: BomboraClient | null = null;
export function getBomboraClient(): BomboraClient {
  if (!_instance) _instance = new BomboraClient();
  return _instance;
}
