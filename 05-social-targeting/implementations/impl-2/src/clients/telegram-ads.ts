/**
 * Telegram Ads Platform REST client
 * Endpoint: https://promote.telegram.org/api/
 *
 * Telegram Ads (officially "Telegram Promote") supports:
 * - Text-only ads (160 chars)
 * - Channel targeting
 * - Interest-based targeting
 *
 * Minimum deposit: €500 (2026); minimum CPM ~€2.
 * Payout is in TON or EUR depending on account type.
 *
 * ERID is required for all ads targeting RU audiences (ФЗ-38).
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const TG_ADS_BASE = "https://promote.telegram.org/api";

export interface TelegramAdsCampaign {
  id: string;
  name: string;
  status: "active" | "paused" | "draft";
  daily_budget_eur: number;
}

export interface TelegramAdsStats {
  date: string;
  impressions: number;
  clicks: number;
  spend_eur: number;
  cpm_eur: number;
}

export class TelegramAdsClient {
  private http: AxiosInstance;
  private ownerId: string;

  constructor() {
    this.ownerId = config.TG_ADS_OWNER_ID;
    this.http = axios.create({
      baseURL: TG_ADS_BASE,
      headers: {
        Authorization: `Bearer ${config.TG_ADS_TOKEN}`,
        "Content-Type": "application/json",
      },
    });
  }

  private async request<T>(
    method: "get" | "post" | "put" | "delete",
    path: string,
    data?: unknown
  ): Promise<T> {
    const res = await this.http[method]<{ ok: boolean; result?: T; error?: string }>(
      path,
      data
    );
    if (!res.data.ok) {
      const err = `Telegram Ads API error: ${res.data.error ?? "unknown"}`;
      logger.error({ path, error: res.data.error }, "[TG_ADS] API error");
      throw new Error(err);
    }
    return res.data.result as T;
  }

  // --- Campaigns ---

  async createCampaign(params: {
    name: string;
    daily_budget_eur: number;
    target_channels?: string[]; // Telegram channel usernames
    target_interests?: string[];
    ad_text?: string; // max 160 chars
  }): Promise<TelegramAdsCampaign> {
    return this.request("post", `/owners/${this.ownerId}/campaigns`, params);
  }

  async listCampaigns(): Promise<TelegramAdsCampaign[]> {
    return this.request("get", `/owners/${this.ownerId}/campaigns`);
  }

  async getCampaign(campaignId: string): Promise<TelegramAdsCampaign> {
    return this.request("get", `/owners/${this.ownerId}/campaigns/${campaignId}`);
  }

  async updateCampaign(
    campaignId: string,
    updates: Partial<TelegramAdsCampaign>
  ): Promise<TelegramAdsCampaign> {
    return this.request(
      "put",
      `/owners/${this.ownerId}/campaigns/${campaignId}`,
      updates
    );
  }

  // --- Statistics ---

  async getStats(params: {
    campaign_id?: string;
    date_from: string; // YYYY-MM-DD
    date_to: string;
  }): Promise<TelegramAdsStats[]> {
    const path = params.campaign_id
      ? `/owners/${this.ownerId}/campaigns/${params.campaign_id}/stats`
      : `/owners/${this.ownerId}/stats`;

    return this.request("get", path, {
      params: { date_from: params.date_from, date_to: params.date_to },
    });
  }

  // --- Balance ---

  async getBalance(): Promise<{ balance_eur: number; currency: string }> {
    return this.request("get", `/owners/${this.ownerId}/balance`);
  }
}
