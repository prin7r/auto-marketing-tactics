/**
 * LinkedIn Marketing API v202403 client
 * Docs: https://learn.microsoft.com/en-us/linkedin/marketing/
 *
 * OAuth2 with refresh token flow.
 * Endpoints: https://api.linkedin.com/rest/
 *
 * Supports:
 * - Campaign Groups (top-level container)
 * - Campaigns
 * - Ad Analytics (pivot queries)
 * - Matched Audiences (contact list targeting)
 * - Lookalike Audiences
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const LI_API_BASE = "https://api.linkedin.com/rest";
const LI_AUTH_URL = "https://www.linkedin.com/oauth/v2/accessToken";
const LI_API_VERSION = "202403";

export class LinkedInClient {
  private http: AxiosInstance;
  private accountId: string;
  private accessToken: string;

  constructor() {
    this.accountId = config.LINKEDIN_ACCOUNT_ID;
    this.accessToken = config.LINKEDIN_ACCESS_TOKEN;
    this.http = axios.create({
      baseURL: LI_API_BASE,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "LinkedIn-Version": LI_API_VERSION,
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
      },
    });
  }

  /**
   * Refresh access token using refresh token.
   * Call when access token expires (usually 60 days).
   */
  async refreshAccessToken(): Promise<{ access_token: string; expires_in: number }> {
    const res = await axios.post(
      LI_AUTH_URL,
      new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: config.LINKEDIN_REFRESH_TOKEN,
        client_id: config.LINKEDIN_CLIENT_ID,
        client_secret: config.LINKEDIN_CLIENT_SECRET,
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const { access_token } = res.data as { access_token: string; expires_in: number };
    // Update the Authorization header for subsequent requests
    this.accessToken = access_token;
    this.http.defaults.headers.Authorization = `Bearer ${access_token}`;

    logger.info("[LINKEDIN] Access token refreshed");
    return res.data;
  }

  // --- Campaign Groups ---

  async createCampaignGroup(params: {
    name: string;
    status: "ACTIVE" | "PAUSED" | "ARCHIVED";
    runSchedule?: { start: number; end?: number };
  }) {
    const res = await this.http.post("/adCampaignGroups", {
      account: this.accountId,
      name: params.name,
      status: params.status,
      runSchedule: params.runSchedule,
    });
    return { id: res.data.id as string };
  }

  // --- Campaigns ---

  async createCampaign(params: {
    name: string;
    campaignGroupId: string;
    type: "TEXT_AD" | "SPONSORED_UPDATES" | "SPONSORED_INMAILS" | "DYNAMIC";
    objectiveType: string;
    dailyBudget: { amount: string; currencyCode: string };
    targeting: Record<string, unknown>;
    status: "ACTIVE" | "PAUSED" | "DRAFT";
  }) {
    const res = await this.http.post("/adCampaigns", {
      account: this.accountId,
      ...params,
    });
    return { id: res.data.id as string };
  }

  async listCampaigns(campaignGroupId?: string) {
    const params: Record<string, string> = {
      q: "search",
      search: JSON.stringify({
        account: { values: [this.accountId] },
        ...(campaignGroupId
          ? { campaignGroup: { values: [campaignGroupId] } }
          : {}),
      }),
    };

    const res = await this.http.get("/adCampaigns", { params });
    return res.data as { elements: unknown[]; paging?: unknown };
  }

  // --- Ad Analytics ---

  /**
   * LinkedIn Ad Analytics with pivot queries.
   * https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads-reporting/ads-reporting
   */
  async getAnalytics(params: {
    dateRange: { start: { year: number; month: number; day: number }; end: { year: number; month: number; day: number } };
    pivots: string[];
    fields: string[];
    campaigns?: string[];
  }) {
    const queryParams: Record<string, string> = {
      q: "analytics",
      dateRange: JSON.stringify(params.dateRange),
      pivot: params.pivots.join(","),
      fields: params.fields.join(","),
      accounts: this.accountId,
    };

    if (params.campaigns?.length) {
      queryParams.campaigns = params.campaigns.join(",");
    }

    const res = await this.http.get("/adAnalytics", { params: queryParams });
    return res.data as { elements: unknown[] };
  }

  // --- Matched Audiences ---

  async createMatchedAudience(params: {
    name: string;
    type: "LIST" | "WEBSITE";
    listPayload?: {
      schema: string[];
      data: string[][];
    };
  }) {
    const res = await this.http.post("/dmpSegments", {
      name: params.name,
      account: this.accountId,
      type: params.type,
      accessPolicy: "PRIVATE",
      ...(params.listPayload ? { elements: params.listPayload.data } : {}),
    });
    return { id: res.data.id as string };
  }

  async createLookalikeAudience(params: {
    name: string;
    sourceAudienceId: string;
    country: string;
  }) {
    const res = await this.http.post("/dmpSegments", {
      name: params.name,
      account: this.accountId,
      type: "LOOKALIKE",
      sourceSegment: params.sourceAudienceId,
      targetingGeographies: [{ country: params.country }],
    });
    return { id: res.data.id as string };
  }
}
