/**
 * LinkedIn Sales Navigator — safe API usage via LinkedIn Marketing Developer Platform
 *
 * Docs: https://developer.linkedin.com/product-catalog/sales-navigator
 *       https://learn.microsoft.com/en-us/linkedin/marketing/
 *
 * Auth: OAuth 2.0 Bearer token (LinkedIn Marketing Developer Platform access)
 *
 * SAFETY NOTE: LinkedIn has strict scraping policies. This client uses ONLY
 * official LinkedIn APIs — no browser automation, no scraping, no automation
 * of UI flows. All usage must comply with LinkedIn's API Terms of Service.
 *
 * Approved uses via API:
 *   - Account/person search (Sales Navigator API)
 *   - Real-time alerts (account updates, job changes)
 *   - Matched Audience uploads (Marketing API v2)
 *   - Sponsored Content creation via Campaign Manager API
 *
 * 2026 pricing: Sales Navigator Team $150–$400/seat/mo; Enterprise negotiated.
 *
 * GDPR: LinkedIn is the data controller for member data. As a data processor
 * (API consumer), you are bound by LinkedIn DPA. No bulk PII download or
 * storage of full profiles — store only domain, role, and LI member URN.
 */

import axios, { type AxiosInstance } from "axios";
import pRetry from "p-retry";
import pLimit from "p-limit";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const MARKETING_BASE = "https://api.linkedin.com/v2";
const SN_BASE = "https://api.linkedin.com/v2/salesNavigator";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LinkedInAccount {
  /** LinkedIn company URN: urn:li:organization:<id> */
  urn: string;
  name: string;
  domain: string | null;
  industry: string | null;
  employeeCount: number | null;
  headquarters: string | null;
}

export interface LinkedInPersonAlert {
  type: "JOB_CHANGE" | "PROMOTION" | "NEW_HIRE" | "COMPANY_NEWS" | "SHARE_MENTION";
  person_urn: string;
  person_name: string;
  company_urn: string;
  company_name: string;
  description: string;
  occurred_at: string;
}

export interface MatchedAudienceUploadResult {
  audience_id: string;
  status: "PROCESSING" | "READY" | "FAILED";
  record_count: number;
  matched_count: number | null;
}

export interface LinkedInCampaignStatus {
  campaign_id: string;
  name: string;
  status: "ACTIVE" | "PAUSED" | "ARCHIVED";
  spend_today_usd: number;
  impressions_today: number;
  clicks_today: number;
}

// ─── Client ───────────────────────────────────────────────────────────────────

export class LinkedInSNClient {
  private readonly marketingHttp: AxiosInstance;
  private readonly snHttp: AxiosInstance;
  private readonly limit = pLimit(5); // LinkedIn Marketing API: strict rate limits

  constructor() {
    const headers = {
      Authorization: `Bearer ${config.LINKEDIN_SN_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    };

    this.marketingHttp = axios.create({ baseURL: MARKETING_BASE, headers, timeout: 30_000 });
    this.snHttp = axios.create({ baseURL: SN_BASE, headers, timeout: 20_000 });
  }

  /**
   * Search for Sales Navigator accounts matching criteria.
   * Uses officialLinkedIn Sales Navigator v2 API.
   */
  async searchAccounts(params: {
    keywords?: string;
    industries?: string[];
    companyHeadcountRanges?: string[];
    geographyIds?: string[];
    pageSize?: number;
  }): Promise<LinkedInAccount[]> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.snHttp.post<{ elements: LinkedInAccount[] }>(`/accounts/search`, {
            query: {
              keywords: params.keywords,
              filters: {
                industry: params.industries?.map((i) => ({ type: "INCLUDE", values: [{ text: i }] })),
                companyHeadcountRange: params.companyHeadcountRanges?.map((r) => ({ text: r })),
                geography: params.geographyIds?.map((g) => ({ urn: g })),
              },
            },
            count: Math.min(params.pageSize ?? 25, 100),
          });
          return res.data.elements ?? [];
        },
        { retries: 2 }
      ).catch((err) => {
        logger.warn({ error: err.message }, "[LINKEDIN] Account search failed");
        return [];
      })
    );
  }

  /**
   * Get real-time alerts for a list of account URNs.
   * Surfaces: job changes, company news, hiring signals.
   */
  async getAccountAlerts(accountUrns: string[]): Promise<LinkedInPersonAlert[]> {
    if (accountUrns.length === 0) return [];

    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.snHttp.post<{ elements: LinkedInPersonAlert[] }>(`/alerts`, {
            account_urns: accountUrns.slice(0, 100), // max 100 per request
            alert_types: ["JOB_CHANGE", "PROMOTION", "NEW_HIRE", "SHARE_MENTION"],
          });
          return res.data.elements ?? [];
        },
        { retries: 2 }
      ).catch((err) => {
        logger.warn({ error: err.message }, "[LINKEDIN] Alerts fetch failed");
        return [];
      })
    );
  }

  /**
   * Upload a matched audience to LinkedIn Campaign Manager.
   * Accepts domain list (company matching) or email list (contact matching).
   *
   * LinkedIn minimum: 300 records for meaningful match. Under 300 → upload
   * accepted but audience may not activate for ads.
   *
   * GDPR: emails must be hashed (SHA-256) before upload when using email matching.
   */
  async uploadMatchedAudience(params: {
    accountId: string;
    name: string;
    /** Company domains (no hashing required) */
    domains?: string[];
    /** SHA-256 hashed lowercase emails */
    hashedEmails?: string[];
  }): Promise<MatchedAudienceUploadResult> {
    return this.limit(() =>
      pRetry(
        async () => {
          const elements = [
            ...(params.domains?.map((d) => ({ companyWebsite: d })) ?? []),
            ...(params.hashedEmails?.map((e) => ({ hashedEmail: e })) ?? []),
          ];

          if (elements.length < 300) {
            logger.warn(
              { count: elements.length },
              "[LINKEDIN] Audience < 300 records — match rate may be too low for activation"
            );
          }

          const res = await this.marketingHttp.post<MatchedAudienceUploadResult>(
            `/dmpSegments`,
            {
              account: `urn:li:sponsoredAccount:${params.accountId}`,
              name: params.name,
              type: "DMP",
              elements,
            }
          );
          return res.data;
        },
        { retries: 2 }
      )
    );
  }

  /** Get active campaign status for monitoring */
  async getCampaignStatus(accountId: string): Promise<LinkedInCampaignStatus[]> {
    return this.limit(() =>
      pRetry(
        async () => {
          const res = await this.marketingHttp.get<{ elements: LinkedInCampaignStatus[] }>(`/adCampaignsV2`, {
            params: {
              q: "search",
              search: JSON.stringify({ account: { values: [`urn:li:sponsoredAccount:${accountId}`] } }),
              fields: "id,name,status,dailyBudget",
              count: 50,
            },
          });
          return res.data.elements ?? [];
        },
        { retries: 2 }
      ).catch((err) => {
        logger.warn({ error: err.message }, "[LINKEDIN] Campaign status fetch failed");
        return [];
      })
    );
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

let _instance: LinkedInSNClient | null = null;
export function getLinkedInSNClient(): LinkedInSNClient {
  if (!_instance) _instance = new LinkedInSNClient();
  return _instance;
}
