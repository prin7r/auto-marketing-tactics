/**
 * ERID / ОРД Mediator client
 * ФЗ-38 "О рекламе": all RU ad materials must have ERID token since 01.09.2023
 * Fine: up to ₽500 000 per material without ERID.
 *
 * Supported providers:
 *   - VK ОРД: ord.vk.com/api/v1/
 *   - Yandex ОРД: yadv-ord.yandex.ru/api/v1/ (placeholder)
 *   - МТС ОРД: ord.mts.ru/api/v1/ (placeholder)
 *
 * Monthly reporting obligation: by 30th of following month submit impressions
 * report to ОРД (see worker tg-ads-sync and vk-sync for automated reporting).
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const ORD_BASE_URLS: Record<string, string> = {
  vk: "https://ord.vk.com/api/v1",
  yandex: "https://yadv-ord.yandex.ru/api/v1",
  mts: "https://ord.mts.ru/api/v1",
};

export interface EridRegistrationResult {
  erid_token: string;
  provider: string;
  ord_creative_id: string;
  registered_at: string;
}

export interface ImpressionReport {
  erid_token: string;
  impressions: number;
  period_from: string; // YYYY-MM-DD
  period_to: string;
}

export class EridOrdClient {
  private http: AxiosInstance;
  private provider: string;
  private mediatorId: string;

  constructor() {
    this.provider = config.ERID_ORD_PROVIDER;
    this.mediatorId = config.ERID_MEDIATOR_ID;
    const baseUrl = ORD_BASE_URLS[this.provider] ?? ORD_BASE_URLS.vk;

    this.http = axios.create({
      baseURL: baseUrl,
      headers: {
        Authorization: `Bearer ${config.ERID_ORD_TOKEN}`,
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Register a creative with ОРД and obtain ERID token.
   * The token MUST be included in the final ad material as:
   *   "Реклама. Erid: <token>"
   */
  async registerCreative(params: {
    advertiser_name: string;
    creative_name: string;
    creative_text: string;
    destination_url: string;
    platform: string;
  }): Promise<EridRegistrationResult> {
    const body = {
      mediator_id: this.mediatorId,
      advertiser: {
        name: params.advertiser_name,
      },
      creative: {
        name: params.creative_name,
        text: params.creative_text,
        destination_url: params.destination_url,
        placement_type: mapPlatformToPlacementType(params.platform),
      },
    };

    const res = await this.http.post<{
      erid: string;
      creative_id: string;
      registered_at: string;
    }>("/creatives/register", body);

    logger.info(
      { erid: res.data.erid, creativeName: params.creative_name },
      "[ERID] Creative registered with ОРД"
    );

    return {
      erid_token: res.data.erid,
      provider: this.provider,
      ord_creative_id: res.data.creative_id,
      registered_at: res.data.registered_at,
    };
  }

  /**
   * Submit monthly impression report to ОРД.
   * Must be submitted by 30th of the following month.
   */
  async submitImpressionReport(reports: ImpressionReport[]): Promise<void> {
    await this.http.post("/impressions/report", {
      mediator_id: this.mediatorId,
      reports: reports.map((r) => ({
        erid: r.erid_token,
        impressions: r.impressions,
        period_from: r.period_from,
        period_to: r.period_to,
      })),
    });

    logger.info(
      { count: reports.length },
      "[ERID] Monthly impression report submitted to ОРД"
    );
  }

  /**
   * Check registration status of a creative by ERID token.
   */
  async getStatus(eridToken: string): Promise<{
    status: "registered" | "active" | "rejected";
    comment?: string;
  }> {
    const res = await this.http.get<{
      status: string;
      comment?: string;
    }>(`/creatives/${eridToken}/status`);

    return res.data as { status: "registered" | "active" | "rejected"; comment?: string };
  }
}

function mapPlatformToPlacementType(platform: string): string {
  const map: Record<string, string> = {
    vk: "social_network",
    telegram: "messenger",
    meta: "social_network",
    linkedin: "social_network",
    tiktok: "video_hosting",
  };
  return map[platform] ?? "other";
}
