/**
 * Meta Marketing API v20 client
 * Docs: https://developers.facebook.com/docs/marketing-api/reference
 *
 * Handles:
 * - Campaign / AdSet / Ad CRUD
 * - Batch requests (up to 50 per batch)
 * - Insights with date range and fields
 * - Custom Audiences (upload hashed PII)
 * - Lookalike Audiences
 * - Ad Creatives
 * - Field-level error handling from batch responses
 */

import axios, { type AxiosInstance } from "axios";
import pLimit from "p-limit";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

export interface MetaBatchRequest {
  method: "GET" | "POST" | "DELETE";
  relative_url: string;
  body?: string;
}

export interface MetaBatchResponse {
  code: number;
  headers: Array<{ name: string; value: string }>;
  body: string;
}

export class MetaClient {
  private http: AxiosInstance;
  private baseUrl: string;
  private adAccountId: string;
  private limit = pLimit(5);

  constructor() {
    this.baseUrl = `https://graph.facebook.com/${config.META_API_VERSION}`;
    this.adAccountId = config.META_AD_ACCOUNT_ID;
    this.http = axios.create({
      baseURL: this.baseUrl,
      params: { access_token: config.META_ACCESS_TOKEN },
    });
  }

  // --- Campaign CRUD ---

  async createCampaign(params: {
    name: string;
    objective: string;
    status: "ACTIVE" | "PAUSED";
    special_ad_categories: string[];
  }) {
    const res = await this.http.post(`/${this.adAccountId}/campaigns`, params);
    return res.data as { id: string };
  }

  async getCampaign(campaignId: string, fields?: string[]) {
    const res = await this.http.get(`/${campaignId}`, {
      params: {
        fields: (fields ?? ["id", "name", "status", "objective"]).join(","),
      },
    });
    return res.data;
  }

  async updateCampaign(campaignId: string, updates: Record<string, unknown>) {
    const res = await this.http.post(`/${campaignId}`, updates);
    return res.data as { success: boolean };
  }

  // --- AdSet CRUD ---

  async createAdSet(params: {
    campaign_id: string;
    name: string;
    optimization_goal: string;
    billing_event: string;
    daily_budget: number; // cents
    targeting: Record<string, unknown>;
    status: "ACTIVE" | "PAUSED";
  }) {
    const res = await this.http.post(`/${this.adAccountId}/adsets`, params);
    return res.data as { id: string };
  }

  // --- Ad Creative ---

  async createAdCreative(params: {
    name: string;
    object_story_spec: Record<string, unknown>;
  }) {
    const res = await this.http.post(`/${this.adAccountId}/adcreatives`, params);
    return res.data as { id: string };
  }

  // --- Insights ---

  async getInsights(
    objectId: string,
    params: {
      fields: string[];
      level?: "campaign" | "adset" | "ad";
      date_preset?: string;
      time_range?: { since: string; until: string };
      limit?: number;
    }
  ) {
    const res = await this.http.get(`/${objectId}/insights`, {
      params: {
        fields: params.fields.join(","),
        level: params.level ?? "campaign",
        date_preset: params.date_preset,
        time_range: params.time_range
          ? JSON.stringify(params.time_range)
          : undefined,
        limit: params.limit ?? 100,
      },
    });
    return res.data as { data: unknown[]; paging?: unknown };
  }

  async getAdAccountInsights(params: {
    fields: string[];
    level?: "campaign" | "adset" | "ad";
    time_range: { since: string; until: string };
  }) {
    return this.getInsights(this.adAccountId, params);
  }

  // --- Batch requests (max 50 per batch per Meta API limits) ---

  async batch(requests: MetaBatchRequest[]): Promise<MetaBatchResponse[]> {
    if (requests.length > config.META_BATCH_SIZE) {
      throw new Error(
        `Batch size ${requests.length} exceeds Meta limit of ${config.META_BATCH_SIZE}`
      );
    }

    const res = await this.http.post("/", null, {
      params: {
        batch: JSON.stringify(requests),
        include_headers: false,
      },
    });

    const results = res.data as MetaBatchResponse[];

    // Log field-level errors
    for (const [i, r] of results.entries()) {
      if (r.code >= 400) {
        try {
          const errBody = JSON.parse(r.body);
          logger.warn(
            { batchIndex: i, code: r.code, error: errBody },
            "[META_BATCH] Batch item error"
          );
        } catch {
          logger.warn({ batchIndex: i, code: r.code }, "[META_BATCH] Batch item failed");
        }
      }
    }

    return results;
  }

  /**
   * Execute insights pulls in batches of up to META_BATCH_SIZE.
   * Returns parsed insight objects.
   */
  async batchInsights(
    objectIds: string[],
    fields: string[],
    timeRange: { since: string; until: string }
  ): Promise<Record<string, unknown>[]> {
    const results: Record<string, unknown>[] = [];
    const batchSize = config.META_BATCH_SIZE;

    for (let i = 0; i < objectIds.length; i += batchSize) {
      const chunk = objectIds.slice(i, i + batchSize);
      const requests: MetaBatchRequest[] = chunk.map((id) => ({
        method: "GET",
        relative_url: `${id}/insights?fields=${fields.join(",")}&time_range=${encodeURIComponent(JSON.stringify(timeRange))}`,
      }));

      const responses = await this.limit(() => this.batch(requests));

      for (const resp of responses) {
        if (resp.code === 200) {
          try {
            const parsed = JSON.parse(resp.body);
            if (parsed.data) results.push(...(parsed.data as Record<string, unknown>[]));
          } catch {
            // skip malformed
          }
        }
      }
    }

    return results;
  }

  // --- Custom Audiences ---

  async createCustomAudience(params: {
    name: string;
    subtype: "CUSTOM" | "LOOKALIKE" | "WEBSITE" | "ENGAGEMENT";
    description?: string;
    customer_file_source?: string;
  }) {
    const res = await this.http.post(`/${this.adAccountId}/customaudiences`, params);
    return res.data as { id: string };
  }

  async addCustomAudienceMembers(
    audienceId: string,
    schema: string[],
    data: string[][]
  ) {
    const res = await this.http.post(`/${audienceId}/users`, {
      schema,
      data,
    });
    return res.data as { audience_id: string; num_received: number; num_invalid_entries: number };
  }

  async createLookalikeAudience(params: {
    origin_audience_id: string;
    lookalike_spec: {
      country: string;
      ratio: number;
      type: string;
    };
  }) {
    const res = await this.http.post(`/${this.adAccountId}/customaudiences`, {
      subtype: "LOOKALIKE",
      ...params,
    });
    return res.data as { id: string };
  }

  // --- List all campaigns (for sync workers) ---

  async listCampaigns(fields?: string[]) {
    const res = await this.http.get(`/${this.adAccountId}/campaigns`, {
      params: {
        fields: (fields ?? ["id", "name", "status", "objective"]).join(","),
        limit: 200,
      },
    });
    return res.data as { data: unknown[]; paging?: unknown };
  }
}
