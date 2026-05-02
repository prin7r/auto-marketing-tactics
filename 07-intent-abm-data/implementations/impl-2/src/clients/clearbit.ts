/**
 * Clearbit client — Reveal (reverse-IP → company) + Prospector (email finder fallback)
 *
 * Docs: https://clearbit.com/docs
 * Auth: Basic auth with API key as username, empty password
 * Note: Clearbit was acquired by HubSpot in 2023. API active as of 2026.
 *       Monitor HubSpot deprecation announcements for migration timeline.
 *
 * Reveal: identifies company from visitor IP (anonymous visitor de-anonymization)
 * Prospector: finds business contacts by domain + role (fallback when Cognism misses)
 *
 * 2026 pricing: Reveal $200–$600/mo; Prospector $200–$500/mo (usage-based).
 *
 * GDPR: Reveal resolves to company level (not individuals) — legitimate interest.
 * Prospector returns business contacts — legitimate interest for B2B.
 */

import axios, { type AxiosInstance } from "axios";
import pRetry from "p-retry";
import pLimit from "p-limit";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const REVEAL_BASE = "https://reveal.clearbit.com/v1";
const ENRICHMENT_BASE = "https://company.clearbit.com/v2";
const PROSPECTOR_BASE = "https://prospector.clearbit.com/v2";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ClearbitCompany {
  id: string;
  domain: string;
  name: string;
  legalName: string | null;
  description: string | null;
  industry: string | null;
  subIndustry: string | null;
  employeesRange: string | null;
  estimatedAnnualRevenue: string | null;
  metrics: {
    employees: number | null;
    employeesRange: string | null;
    annualRevenue: number | null;
    raised: number | null;
  };
  category: {
    sector: string | null;
    industryGroup: string | null;
    industry: string | null;
    subIndustry: string | null;
    naicsCode: string | null;
    sicCode: string | null;
  };
  geo: {
    country: string | null;
    countryCode: string | null;
    city: string | null;
    state: string | null;
  };
  tech: string[];
  linkedin: { handle: string | null };
  type: string | null;
  foundedYear: number | null;
}

export interface ClearbitRevealResult {
  ip: string;
  company: ClearbitCompany | null;
  /** Confidence 0–1 */
  confidence: number;
  role: string | null;
}

export interface ClearbitProspect {
  id: string;
  name: { fullName: string; givenName: string; familyName: string };
  email: string | null;
  verified: boolean;
  title: string | null;
  role: string | null;
  seniority: string | null;
  linkedin: string | null;
  phone: string | null;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export class ClearbitClient {
  private readonly revealHttp: AxiosInstance;
  private readonly enrichHttp: AxiosInstance;
  private readonly prospectHttp: AxiosInstance;
  private readonly limit = pLimit(10);

  constructor() {
    const auth = { username: config.CLEARBIT_KEY, password: "" };

    this.revealHttp = axios.create({
      baseURL: REVEAL_BASE,
      auth,
      timeout: 5_000, // Reveal is real-time; fail fast
    });

    this.enrichHttp = axios.create({
      baseURL: ENRICHMENT_BASE,
      auth,
      timeout: 15_000,
    });

    this.prospectHttp = axios.create({
      baseURL: PROSPECTOR_BASE,
      auth,
      timeout: 20_000,
    });
  }

  /**
   * Reverse-IP → company identity (Clearbit Reveal)
   * Used for real-time website visitor de-anonymization.
   * Returns null if IP cannot be resolved (< 30% of B2B IPs are identifiable).
   */
  async revealIp(ip: string): Promise<ClearbitRevealResult | null> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.revealHttp.get<ClearbitRevealResult>(`/companies/find`, {
            params: { ip },
          });
          return res.data;
        },
        {
          retries: 2,
          shouldRetry: (err) => {
            // 404 = unknown IP; 422 = private/localhost — don't retry
            const status = (err as { response?: { status?: number } }).response?.status;
            return status !== 404 && status !== 422;
          },
        }
      ).catch((err) => {
        const status = (err as { response?: { status?: number } }).response?.status;
        if (status !== 404 && status !== 422) {
          logger.warn({ error: err.message }, "[CLEARBIT] Reveal failed");
        }
        return null;
      })
    );
  }

  /** Enrich a company domain → full firmographic profile */
  async enrichCompany(domain: string): Promise<ClearbitCompany | null> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.enrichHttp.get<ClearbitCompany>(`/companies/find`, {
            params: { domain },
          });
          return res.data;
        },
        { retries: 2 }
      ).catch((err) => {
        logger.warn({ domain, error: err.message }, "[CLEARBIT] Company enrichment failed");
        return null;
      })
    );
  }

  /**
   * Clearbit Prospector — find contacts at a domain.
   * Fallback when Cognism contact search returns no results.
   * Returns only business (non-personal) emails.
   */
  async findProspects(params: {
    domain: string;
    role?: string;
    seniority?: string;
    title?: string;
    limit?: number;
  }): Promise<ClearbitProspect[]> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.prospectHttp.get<{ results: ClearbitProspect[] }>(`/people/search`, {
            params: {
              domain: params.domain,
              role: params.role,
              seniority: params.seniority,
              title: params.title,
              limit: Math.min(params.limit ?? 10, 50),
            },
          });
          return res.data.results ?? [];
        },
        { retries: 2 }
      ).catch((err) => {
        logger.warn({ domain: params.domain, error: err.message }, "[CLEARBIT] Prospector failed");
        return [];
      })
    );
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

let _instance: ClearbitClient | null = null;
export function getClearbitClient(): ClearbitClient {
  if (!_instance) _instance = new ClearbitClient();
  return _instance;
}
