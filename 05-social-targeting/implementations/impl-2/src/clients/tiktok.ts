/**
 * TikTok Business API v1.3 client
 * Docs: https://business-api.tiktok.com/portal/docs
 * Base URL: https://business-api.tiktok.com/open_api/v1.3/
 *
 * All responses follow: { code, message, data }
 * code === 0 means success.
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const TT_API_BASE = "https://business-api.tiktok.com/open_api/v1.3";

interface TikTokResponse<T> {
  code: number;
  message: string;
  data?: T;
}

export class TikTokClient {
  private http: AxiosInstance;
  private advertiserId: string;

  constructor() {
    this.advertiserId = config.TIKTOK_ADVERTISER_ID;
    this.http = axios.create({
      baseURL: TT_API_BASE,
      headers: {
        "Access-Token": config.TIKTOK_ACCESS_TOKEN,
        "Content-Type": "application/json",
      },
    });
  }

  private async call<T>(path: string, method: "get" | "post", params?: unknown): Promise<T> {
    const res = await (method === "get"
      ? this.http.get<TikTokResponse<T>>(path, { params: params as Record<string, string> })
      : this.http.post<TikTokResponse<T>>(path, params));

    if (res.data.code !== 0) {
      logger.error(
        { path, code: res.data.code, message: res.data.message },
        "[TIKTOK] API error"
      );
      throw new Error(`TikTok API error ${res.data.code}: ${res.data.message}`);
    }

    return res.data.data as T;
  }

  // --- Campaigns ---

  async createCampaign(params: {
    campaign_name: string;
    objective_type: string;
    operation_status: "ENABLE" | "DISABLE";
    budget_mode: "BUDGET_MODE_DAY" | "BUDGET_MODE_TOTAL";
    budget: number;
  }): Promise<{ campaign_id: string }> {
    return this.call("/campaign/create/", "post", {
      advertiser_id: this.advertiserId,
      ...params,
    });
  }

  async getCampaigns(params?: {
    campaign_ids?: string[];
    page?: number;
    page_size?: number;
  }): Promise<{ list: unknown[]; page_info: unknown }> {
    return this.call("/campaign/get/", "get", {
      advertiser_id: this.advertiserId,
      ...(params?.campaign_ids ? { filtering: JSON.stringify({ campaign_ids: params.campaign_ids }) } : {}),
      page: params?.page ?? 1,
      page_size: params?.page_size ?? 20,
    });
  }

  // --- AdGroups ---

  async createAdGroup(params: {
    campaign_id: string;
    adgroup_name: string;
    placement_type: "PLACEMENT_TYPE_AUTOMATIC" | "PLACEMENT_TYPE_NORMAL";
    optimization_goal: string;
    pacing: "PACING_MODE_SMOOTH" | "PACING_MODE_FAST";
    budget_mode: "BUDGET_MODE_DAY" | "BUDGET_MODE_TOTAL";
    budget: number;
    schedule_type: "SCHEDULE_START_END" | "SCHEDULE_FROM_NOW";
    schedule_start_time: string;
    location_ids: string[];
  }): Promise<{ adgroup_id: string }> {
    return this.call("/adgroup/create/", "post", {
      advertiser_id: this.advertiserId,
      ...params,
    });
  }

  // --- Reporting / Insights ---

  async getReport(params: {
    report_type: "BASIC" | "AUDIENCE" | "CATALOG";
    dimensions: string[];
    metrics: string[];
    start_date: string; // YYYY-MM-DD
    end_date: string;
    data_level?: "AUCTION_CAMPAIGN" | "AUCTION_ADGROUP" | "AUCTION_AD";
    campaign_ids?: string[];
    page?: number;
    page_size?: number;
  }): Promise<{ list: unknown[]; page_info: unknown }> {
    return this.call("/report/integrated/get/", "get", {
      advertiser_id: this.advertiserId,
      report_type: params.report_type,
      dimensions: JSON.stringify(params.dimensions),
      metrics: JSON.stringify(params.metrics),
      start_date: params.start_date,
      end_date: params.end_date,
      data_level: params.data_level ?? "AUCTION_CAMPAIGN",
      ...(params.campaign_ids
        ? { filtering: JSON.stringify([{ field_name: "campaign_id", filter_type: "IN", filter_value: JSON.stringify(params.campaign_ids) }]) }
        : {}),
      page: params.page ?? 1,
      page_size: params.page_size ?? 20,
    });
  }

  // --- Audiences ---

  async createCustomAudience(params: {
    audience_name: string;
    audience_type: "CUSTOMER_FILE_VALUE" | "APP_USERS" | "WEBSITE_VISITORS";
    file_path?: string; // for CUSTOMER_FILE
  }): Promise<{ audience_id: string }> {
    return this.call("/dmp/custom_audience/create/", "post", {
      advertiser_id: this.advertiserId,
      ...params,
    });
  }

  async uploadAudienceFile(params: {
    audience_id: string;
    id_type: "EMAIL_SHA256" | "PHONE_SHA256" | "MAID";
    data: string[]; // hashed values
  }): Promise<{ session_id: string }> {
    return this.call("/dmp/custom_audience/upload/", "post", {
      advertiser_id: this.advertiserId,
      audience_id: params.audience_id,
      id_type: params.id_type,
      batch_data: params.data,
    });
  }

  async createLookalikeAudience(params: {
    source_audience_id: string;
    country_code: string;
    audience_size: "NARROW" | "BALANCED" | "BROAD";
  }): Promise<{ audience_id: string }> {
    return this.call("/dmp/lookalike_audience/create/", "post", {
      advertiser_id: this.advertiserId,
      ...params,
    });
  }
}
