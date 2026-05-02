import axios, { AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Where.is RU affiliate network API client.
 * Where.is is a CIS-focused CPA network.
 * Docs: https://where.is/api (internal)
 * Auth: api_key query param or Authorization header
 */

const BASE_URL = "https://api.where.is/v1";

export interface WhereIsOffer {
  id: string;
  name: string;
  status: "active" | "paused";
  payout_type: "cpa" | "cpl" | "cps" | "cpc";
  payout_amount: number;
  currency: "RUB" | "USD" | "EUR";
}

export interface WhereIsConversion {
  id: string;
  offer_id: string;
  webmaster_id: string;
  amount: number;
  currency: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  click_id: string;
  subid1?: string;
}

export interface WhereIsWebmaster {
  id: string;
  email: string;
  name: string;
  status: string;
  traffic_sources: string[];
}

export class WhereIsClient {
  private readonly http: AxiosInstance;
  private readonly config: ReturnType<typeof getConfig>;

  constructor() {
    this.config = getConfig();
    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        Authorization: `Bearer ${this.config.WHERE_IS_API_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      params: { api_key: this.config.WHERE_IS_API_KEY },
      timeout: 15_000,
    });

    this.http.interceptors.response.use(
      (r) => r,
      (err) => {
        logger.error(
          { status: err.response?.status, url: err.config?.url },
          "[WHERE_IS_CLIENT] request failed"
        );
        return Promise.reject(err);
      }
    );
  }

  async listOffers(): Promise<WhereIsOffer[]> {
    const { data } = await this.http.get<{ data: WhereIsOffer[] }>("/offers");
    return data.data ?? [];
  }

  async getConversions(dateFrom: string, dateTo: string): Promise<WhereIsConversion[]> {
    const { data } = await this.http.get<{ data: WhereIsConversion[] }>("/conversions", {
      params: { date_from: dateFrom, date_to: dateTo, per_page: 500 },
    });
    return data.data ?? [];
  }

  async getWebmaster(webmasterId: string): Promise<WhereIsWebmaster> {
    const { data } = await this.http.get<{ data: WhereIsWebmaster }>(
      `/webmasters/${webmasterId}`
    );
    return data.data;
  }
}
