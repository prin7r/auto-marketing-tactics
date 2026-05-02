import axios, { AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Everflow API v1 client.
 * Docs: https://developers.everflow.io/
 * Auth: X-Eflow-API-Key header
 */

const BASE_URL = "https://api.eflow.team/v1";

export interface EverflowOffer {
  network_offer_id: number;
  name: string;
  status: "active" | "paused" | "deleted";
  payout: number;
  currency: string;
  tracking_url: string;
}

export interface EverflowConversion {
  network_transaction_id: string;
  network_offer_id: number;
  network_affiliate_id: number;
  amount: number;
  currency: string;
  status: string;
  event_date: string;
  click_id: string;
  ip: string;
}

export interface EverflowAffiliate {
  network_affiliate_id: number;
  name: string;
  email: string;
  status: string;
}

export class EverflowClient {
  private readonly http: AxiosInstance;
  private readonly config: ReturnType<typeof getConfig>;

  constructor() {
    this.config = getConfig();
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        "X-Eflow-API-Key": this.config.EVERFLOW_API_KEY,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      timeout: 15_000,
    });

    this.http.interceptors.response.use(
      (r) => r,
      (err) => {
        logger.error(
          { status: err.response?.status, url: err.config?.url },
          "[EVERFLOW_CLIENT] request failed"
        );
        return Promise.reject(err);
      }
    );
  }

  async listOffers(): Promise<EverflowOffer[]> {
    const { data } = await this.http.get<{ offers: EverflowOffer[] }>("/networks/offers", {
      params: { network_id: this.config.EVERFLOW_NETWORK_ID, limit: 250 },
    });
    return data.offers ?? [];
  }

  async getOffer(offerId: number): Promise<EverflowOffer> {
    const { data } = await this.http.get<{ offer: EverflowOffer }>(
      `/networks/offers/${offerId}`
    );
    return data.offer;
  }

  async getConversions(startDate: string, endDate: string): Promise<EverflowConversion[]> {
    const { data } = await this.http.get<{ conversions: EverflowConversion[] }>(
      "/networks/reports/conversions",
      {
        params: {
          network_id: this.config.EVERFLOW_NETWORK_ID,
          from: startDate,
          to: endDate,
          limit: 500,
        },
      }
    );
    return data.conversions ?? [];
  }

  async getAffiliate(affiliateId: number): Promise<EverflowAffiliate> {
    const { data } = await this.http.get<{ affiliate: EverflowAffiliate }>(
      `/networks/affiliates/${affiliateId}`
    );
    return data.affiliate;
  }
}
