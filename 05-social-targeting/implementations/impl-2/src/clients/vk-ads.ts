/**
 * VK Ads API v1 client (OAuth token auth)
 * Docs: https://vk.com/dev/ads
 *
 * Note: VK Ads is the unified platform (former VK Ads + myTarget merged under VK Реклама).
 * API base: https://api.vk.com/method/ads.*
 * All RU creatives must include ERID token (ФЗ-38).
 * Minimum deposit: ₽3 000 RUB (2026).
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const VK_API_BASE = "https://api.vk.com/method";
const VK_API_VERSION = "5.199";

interface VkResponse<T> {
  response?: T;
  error?: {
    error_code: number;
    error_msg: string;
  };
}

export class VkAdsClient {
  private http: AxiosInstance;
  private accountId: number;

  constructor() {
    this.accountId = config.VK_ADS_ACCOUNT_ID;
    this.http = axios.create({
      baseURL: VK_API_BASE,
      params: {
        access_token: config.VK_ADS_TOKEN,
        v: VK_API_VERSION,
      },
    });
  }

  private async call<T>(method: string, params: Record<string, unknown>): Promise<T> {
    const res = await this.http.post<VkResponse<T>>(
      `/${method}`,
      new URLSearchParams(
        Object.entries(params).reduce(
          (acc, [k, v]) => ({ ...acc, [k]: String(v) }),
          {} as Record<string, string>
        )
      )
    );

    if (res.data.error) {
      logger.error(
        { method, error: res.data.error },
        "[VK_ADS] API error"
      );
      throw new Error(
        `VK Ads API error ${res.data.error.error_code}: ${res.data.error.error_msg}`
      );
    }

    return res.data.response as T;
  }

  // --- Campaigns ---

  async createCampaign(params: {
    name: string;
    type: string;
    status: number; // 0=stopped, 1=running
    day_limit?: string;
    all_limit?: string;
  }) {
    return this.call<{ id: number }[]>("ads.createCampaigns", {
      account_id: this.accountId,
      data: JSON.stringify([params]),
    });
  }

  async getCampaigns(campaignIds?: number[]) {
    return this.call<unknown[]>("ads.getCampaigns", {
      account_id: this.accountId,
      ...(campaignIds ? { campaign_ids: JSON.stringify(campaignIds) } : {}),
    });
  }

  async updateCampaign(campaignId: number, updates: Record<string, unknown>) {
    return this.call<unknown>("ads.updateCampaigns", {
      account_id: this.accountId,
      data: JSON.stringify([{ id: campaignId, ...updates }]),
    });
  }

  // --- Ads ---

  async createAd(params: {
    name: string;
    body: string; // Must include "Реклама. Erid: XXXX" for RU
    title: string;
    link_url: string;
    campaign_id?: number;
    status?: number;
  }) {
    return this.call<{ id: number }[]>("ads.createAds", {
      account_id: this.accountId,
      data: JSON.stringify([
        {
          ...params,
          status: params.status ?? 0,
          ad_format: 9, // mobile wall post
        },
      ]),
    });
  }

  async getAds(campaignIds?: number[]) {
    return this.call<unknown[]>("ads.getAds", {
      account_id: this.accountId,
      ...(campaignIds ? { campaign_ids: JSON.stringify(campaignIds) } : {}),
    });
  }

  // --- Statistics ---

  async getStatistics(params: {
    ids_type: "office" | "campaign" | "ad" | "client";
    ids: number[];
    period: "day" | "month" | "overall";
    date_from: string; // YYYY-MM-DD
    date_to: string;
    stats_fields?: string[];
  }) {
    return this.call<unknown[]>("ads.getStatistics", {
      account_id: this.accountId,
      ids_type: params.ids_type,
      ids: params.ids.join(","),
      period: params.period,
      date_from: params.date_from,
      date_to: params.date_to,
      stats_fields: (params.stats_fields ?? [
        "impressions",
        "clicks",
        "spent",
        "reach",
        "ctr",
        "cpc",
      ]).join(","),
    });
  }

  // --- Audiences (Retargeting) ---

  async createRetargetingGroup(params: {
    name: string;
    lifetime: number; // days
  }) {
    return this.call<{ id: number }>("ads.createTargetGroup", {
      account_id: this.accountId,
      ...params,
    });
  }

  async importTargetContacts(groupId: number, contacts: string) {
    return this.call<{ result: number }>("ads.importTargetContacts", {
      account_id: this.accountId,
      target_group_id: groupId,
      contacts, // newline-separated hashed emails/phones
    });
  }

  // --- Budget ---

  async getBudget() {
    return this.call<{ amount: string; currency: string }>("ads.getBudget", {
      account_id: this.accountId,
    });
  }
}
