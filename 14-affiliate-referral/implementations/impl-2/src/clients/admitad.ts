import axios, { AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Admitad Advertiser API v3 client.
 * Docs: https://developers.admitad.com/en/document/advertiser-api/
 *
 * Auth: OAuth2 client_credentials flow.
 * Token URL: https://api.admitad.com/token/
 */

const BASE_URL = "https://api.admitad.com";
const TOKEN_URL = `${BASE_URL}/token/`;

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export interface AdmitadCampaign {
  id: number;
  name: string;
  status: string;
  site_url: string;
}

export interface AdmitadAction {
  id: string;
  advcampaign_id: number;
  payment: string;
  currency: string;
  action_date: string;
  status: string;
  webmaster_id: string;
  click_id: string;
}

export interface AdmitadStatistic {
  leads_sum: string;
  leads_count: number;
  clicks_count: number;
  advcampaign_id: number;
  date: string;
}

export class AdmitadClient {
  private readonly config: ReturnType<typeof getConfig>;
  private http: AxiosInstance | null = null;
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor() {
    this.config = getConfig();
  }

  private async ensureToken(): Promise<void> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60_000) return;

    const params = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.config.ADMITAD_CLIENT_ID,
      client_secret: this.config.ADMITAD_CLIENT_SECRET,
      scope: this.config.ADMITAD_SCOPE,
    });

    const { data } = await axios.post<TokenResponse>(TOKEN_URL, params, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 10_000,
    });

    this.accessToken = data.access_token;
    this.tokenExpiresAt = Date.now() + data.expires_in * 1000;

    this.http = axios.create({
      baseURL: BASE_URL,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: "application/json",
      },
      timeout: 15_000,
    });

    logger.debug("[ADMITAD_CLIENT] token refreshed");
  }

  private async getHttp(): Promise<AxiosInstance> {
    await this.ensureToken();
    return this.http!;
  }

  async getCampaigns(): Promise<AdmitadCampaign[]> {
    const http = await this.getHttp();
    const { data } = await http.get<{ results: AdmitadCampaign[] }>("/advcampaigns/", {
      params: { limit: 100 },
    });
    return data.results ?? [];
  }

  async getActions(dateFrom: string, dateTo: string, page = 1): Promise<AdmitadAction[]> {
    const http = await this.getHttp();
    const { data } = await http.get<{ results: AdmitadAction[] }>("/statistics/actions/", {
      params: {
        advcampaign_code: this.config.ADMITAD_CAMPAIGN_CODE,
        date_start: dateFrom,
        date_end: dateTo,
        limit: 500,
        offset: (page - 1) * 500,
      },
    });
    return data.results ?? [];
  }

  async getStatistics(dateFrom: string, dateTo: string): Promise<AdmitadStatistic[]> {
    const http = await this.getHttp();
    const { data } = await http.get<{ results: AdmitadStatistic[] }>("/statistics/advcampaigns/", {
      params: {
        advcampaign_code: this.config.ADMITAD_CAMPAIGN_CODE,
        date_start: dateFrom,
        date_end: dateTo,
      },
    });
    return data.results ?? [];
  }

  /** Verify Admitad postback key from query param ?postback_key=... */
  verifyPostbackKey(incomingKey: string): boolean {
    return incomingKey === this.config.ADMITAD_POSTBACK_KEY;
  }
}
