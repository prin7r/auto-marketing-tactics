/**
 * Apollo.io API client — people search + company enrichment + credit tracking
 *
 * Docs: https://apolloio.github.io/apollo-api-docs/
 * Auth: X-Api-Key header
 * Rate limits: Professional — 50 req/min; credit tracking mandatory to avoid overrun.
 *
 * 2026 pricing: $99/seat/mo (Professional); enrichment credits included per plan.
 * Credit deduction: 1 credit per enriched contact email; tech stack lookup = 0 credits.
 *
 * GDPR note: Apollo covers US/APAC better than Cognism. For EU contacts, prefer
 * Cognism data and use Apollo for tech stack and org chart only (no PII).
 */

import axios, { type AxiosInstance } from "axios";
import pRetry, { AbortError } from "p-retry";
import pLimit from "p-limit";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.apollo.io/v1";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApolloOrganization {
  id: string;
  name: string;
  domain: string;
  industry: string | null;
  employee_count: number | null;
  annual_revenue: number | null;
  country: string | null;
  city: string | null;
  linkedin_url: string | null;
  technologies: string[];
  keywords: string[];
  founded_year: number | null;
}

export interface ApolloPerson {
  id: string;
  first_name: string;
  last_name: string;
  title: string | null;
  seniority: string | null;
  departments: string[];
  email: string | null;
  email_status: "verified" | "unverified" | "likely_to_engage" | "do_not_email" | null;
  phone_numbers: Array<{ raw_number: string; type: string }>;
  linkedin_url: string | null;
  organization: { name: string; domain: string } | null;
}

export interface ApolloSearchParams {
  domain?: string;
  person_titles?: string[];
  person_seniorities?: string[];
  contact_email_status?: string[];
  q_organization_keyword_tags?: string[];
  employee_ranges?: string[];
  per_page?: number;
  page?: number;
}

export interface ApolloCreditStatus {
  used_today: number;
  daily_budget: number;
  remaining: number;
  reset_at: string;
}

// ─── Credit tracker (module-level, shared across all instances) ────────────────

let creditsUsedToday = 0;
let creditResetDate = new Date().toDateString();

function checkAndResetCredits(): void {
  const today = new Date().toDateString();
  if (today !== creditResetDate) {
    creditsUsedToday = 0;
    creditResetDate = today;
    logger.info("[APOLLO] Daily credit counter reset");
  }
}

export function deductCredits(amount: number): void {
  checkAndResetCredits();
  creditsUsedToday += amount;
  logger.debug({ used: creditsUsedToday, budget: config.APOLLO_DAILY_CREDIT_BUDGET }, "[APOLLO] Credits deducted");
}

export function getCreditStatus(): ApolloCreditStatus {
  checkAndResetCredits();
  return {
    used_today: creditsUsedToday,
    daily_budget: config.APOLLO_DAILY_CREDIT_BUDGET,
    remaining: Math.max(0, config.APOLLO_DAILY_CREDIT_BUDGET - creditsUsedToday),
    reset_at: new Date(new Date().setHours(24, 0, 0, 0)).toISOString(),
  };
}

// ─── Client ───────────────────────────────────────────────────────────────────

export class ApolloClient {
  private readonly http: AxiosInstance;
  private readonly limit = pLimit(10); // Apollo: 50 req/min → conservative

  constructor() {
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        "X-Api-Key": config.APOLLO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      timeout: 20_000,
    });
  }

  /** Enrich a company domain → org data + tech stack (0 credits) */
  async enrichOrganization(domain: string): Promise<ApolloOrganization | null> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.http.post<{ organization: ApolloOrganization | null }>(
            `/organizations/enrich`,
            { domain }
          );
          return res.data.organization ?? null;
        },
        {
          retries: 3,
          onFailedAttempt: (err) => {
            if (err.response?.status === 422) throw new AbortError(`Invalid domain: ${domain}`);
            logger.debug({ domain, attempt: err.attemptNumber }, "[APOLLO] Retry org enrichment");
          },
        }
      ).catch((err) => {
        logger.warn({ domain, error: err.message }, "[APOLLO] Org enrichment failed");
        return null;
      })
    );
  }

  /**
   * Search for people matching criteria.
   * Each result with email revealed costs 1 credit.
   * Pass contact_email_status to control credit consumption.
   */
  async searchPeople(
    params: ApolloSearchParams,
    revealEmails = false
  ): Promise<ApolloPerson[]> {
    // Credit guard
    const status = getCreditStatus();
    if (status.remaining < 10) {
      logger.warn({ remaining: status.remaining }, "[APOLLO] Daily credit budget nearly exhausted — skipping search");
      return [];
    }

    return this.limit(() =>
      pRetry(
        async () => {
          const body: Record<string, unknown> = {
            ...params,
            per_page: Math.min(params.per_page ?? 25, 100),
            page: params.page ?? 1,
            reveal_personal_emails: false, // B2B only — never reveal personal emails
            reveal_phone_number: false,
          };

          // Only reveal work emails when explicitly requested and credits available
          if (revealEmails) {
            body.contact_email_status = params.contact_email_status ?? ["verified", "likely_to_engage"];
          }

          const res = await this.http.post<{ people: ApolloPerson[]; pagination: { total_entries: number } }>(
            `/mixed_people/search`,
            body
          );

          const people = res.data.people ?? [];

          // Deduct credits for revealed emails
          if (revealEmails) {
            const withEmail = people.filter((p) => p.email && p.email_status !== "do_not_email").length;
            deductCredits(withEmail);
          }

          return people;
        },
        {
          retries: 2,
          onFailedAttempt: (err) => {
            if (err.response?.status === 429) {
              logger.warn("[APOLLO] Rate limited");
            }
          },
        }
      ).catch((err) => {
        logger.error({ error: err.message }, "[APOLLO] People search failed");
        return [];
      })
    );
  }

  /** Get tech stack for a domain — no credit cost */
  async getTechStack(domain: string): Promise<string[]> {
    const org = await this.enrichOrganization(domain);
    return org?.technologies ?? [];
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

let _instance: ApolloClient | null = null;
export function getApolloClient(): ApolloClient {
  if (!_instance) _instance = new ApolloClient();
  return _instance;
}
