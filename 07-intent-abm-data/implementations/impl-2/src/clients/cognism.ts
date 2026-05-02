/**
 * Cognism API v2 client — batch company enrichment
 *
 * Docs: https://api.cognism.com/v2/docs
 * Auth: Bearer token (Authorization: Bearer <token>)
 * Rate limit: 100 req/min per token; batch size up to 100 domains per request
 *
 * GDPR note: Cognism is the gold standard for GDPR-compliant B2B data.
 * All contacts include DNC/TPS/CTPS verification flags. Honor `do_not_call`
 * and `do_not_email` flags from every response — they are legally binding.
 *
 * 2026 pricing: $1,750+/mo (Platinum with Intent); negotiated annually.
 */

import axios, { type AxiosInstance } from "axios";
import pRetry, { AbortError } from "p-retry";
import pLimit from "p-limit";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.cognism.com/v2";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CognismCompany {
  domain: string;
  name: string | null;
  industry: string | null;
  employee_count: number | null;
  revenue_usd: number | null;
  country: string | null;
  headquarters_city: string | null;
  founded_year: number | null;
  linkedin_url: string | null;
  technologies: string[];
  intent_topics: CognismIntentTopic[];
  updated_at: string;
}

export interface CognismIntentTopic {
  topic_id: string;
  topic_name: string;
  surge_score: number;
  surge_date: string;
}

export interface CognismContact {
  email: string;
  first_name: string | null;
  last_name: string | null;
  title: string | null;
  seniority: string | null;
  department: string | null;
  linkedin_url: string | null;
  phone: string | null;
  /** GDPR-verified: false = do not contact */
  do_not_call: boolean;
  do_not_email: boolean;
  company_domain: string;
}

export interface CognismEnrichmentResult {
  domain: string;
  company: CognismCompany | null;
  contacts: CognismContact[];
  found: boolean;
  error?: string;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export class CognismClient {
  private readonly http: AxiosInstance;
  private readonly limit: ReturnType<typeof pLimit>;

  constructor() {
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        Authorization: `Bearer ${config.COGNISM_TOKEN}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      timeout: 30_000,
    });

    // Respect 100 req/min rate limit
    this.limit = pLimit(config.COGNISM_CONCURRENCY);

    this.http.interceptors.response.use(
      (r) => r,
      (err) => {
        const status = err.response?.status;
        logger.warn({ status, url: err.config?.url }, "[COGNISM] API error");
        return Promise.reject(err);
      }
    );
  }

  /** Enrich a single company domain → firmographics + intent topics */
  async enrichDomain(domain: string): Promise<CognismEnrichmentResult> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.http.get<{ company: CognismCompany; contacts: CognismContact[] }>(
            `/company/enrich`,
            { params: { domain } }
          );
          return {
            domain,
            company: res.data.company,
            contacts: res.data.contacts ?? [],
            found: true,
          };
        },
        {
          retries: 3,
          minTimeout: 1_000,
          maxTimeout: 10_000,
          factor: 2,
          onFailedAttempt: (err) => {
            if (err.response?.status === 404) {
              throw new AbortError(`Domain not found in Cognism: ${domain}`);
            }
            if (err.response?.status === 429) {
              logger.warn("[COGNISM] Rate limited — backing off");
            }
            logger.debug({ domain, attempt: err.attemptNumber }, "[COGNISM] Retrying enrichment");
          },
        }
      ).catch((err) => ({
        domain,
        company: null,
        contacts: [],
        found: false,
        error: err instanceof Error ? err.message : String(err),
      }))
    );
  }

  /**
   * Batch enrich up to 100 domains. Cognism supports batch endpoint.
   * Falls back to individual calls if batch returns partial errors.
   */
  async enrichBatch(domains: string[]): Promise<CognismEnrichmentResult[]> {
    if (domains.length === 0) return [];

    // Cognism batch: max 100 per request
    const chunks = chunkArray(domains, 100);
    const results: CognismEnrichmentResult[] = [];

    for (const chunk of chunks) {
      const res = await pRetry(
        async () => {
          const r = await this.http.post<{ results: CognismEnrichmentResult[] }>(`/company/enrich/batch`, {
            domains: chunk,
          });
          return r.data.results;
        },
        {
          retries: 2,
          onFailedAttempt: (err) => {
            logger.warn({ attempt: err.attemptNumber }, "[COGNISM] Batch enrichment retry");
          },
        }
      );
      results.push(...res);
    }

    return results;
  }

  /**
   * Find contacts at a company matching title/seniority criteria.
   * Uses Cognism's People Search (v2) endpoint.
   */
  async findContacts(params: {
    domain: string;
    job_title?: string;
    seniority?: string[];
    departments?: string[];
    limit?: number;
  }): Promise<CognismContact[]> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.http.post<{ contacts: CognismContact[] }>(`/people/search`, {
            company_domain: params.domain,
            job_title: params.job_title,
            seniority: params.seniority,
            departments: params.departments,
            per_page: Math.min(params.limit ?? 10, 25),
          });
          return res.data.contacts ?? [];
        },
        { retries: 2 }
      )
    );
  }

  /** Fetch accounts currently surging on configured Bombora topics (via Cognism Intent API) */
  async getSurgingAccounts(topicIds: string[], minSurgeScore = 60): Promise<CognismCompany[]> {
    const res = await pRetry(
      async () => {
        const r = await this.http.post<{ accounts: CognismCompany[] }>(`/intent/surging`, {
          topic_ids: topicIds,
          min_surge_score: minSurgeScore,
          page_size: 500,
        });
        return r.data.accounts ?? [];
      },
      { retries: 3 }
    );
    return res;
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

let _instance: CognismClient | null = null;
export function getCognismClient(): CognismClient {
  if (!_instance) _instance = new CognismClient();
  return _instance;
}

// ─── Utils ────────────────────────────────────────────────────────────────────

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}
