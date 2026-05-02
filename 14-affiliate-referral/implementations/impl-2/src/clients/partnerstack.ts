import axios, { AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * PartnerStack API v2 client.
 * Docs: https://docs.partnerstack.com/reference/
 * Auth: HTTP Basic (public_key : private_key)
 */

const BASE_URL = "https://api.partnerstack.com/api/v2";

export interface PartnerStackPartner {
  key: string;
  email: string;
  name: string;
  status: string;
  group_key: string;
  customer_key?: string;
  created_at: string;
}

export interface PartnerStackPartnerCreateInput {
  email: string;
  name: string;
  group_key?: string;
  customer_key?: string;
}

export interface PartnerStackReward {
  key: string;
  partner_key: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
  created_at: string;
}

export interface PartnerStackPayment {
  key: string;
  partner_key: string;
  amount: number;
  currency: string;
  status: string;
  payout_date: string;
}

export class PartnerStackClient {
  private readonly http: AxiosInstance;
  private readonly config: ReturnType<typeof getConfig>;

  constructor() {
    this.config = getConfig();
    this.http = axios.create({
      baseURL: BASE_URL,
      auth: {
        username: this.config.PARTNERSTACK_PUBLIC_KEY,
        password: this.config.PARTNERSTACK_PRIVATE_KEY,
      },
      headers: {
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
          "[PARTNERSTACK_CLIENT] request failed"
        );
        return Promise.reject(err);
      }
    );
  }

  async createPartner(input: PartnerStackPartnerCreateInput): Promise<PartnerStackPartner> {
    const { data } = await this.http.post<{ data: PartnerStackPartner }>("/partnerships", {
      email: input.email,
      name: input.name,
      group_key: input.group_key ?? this.config.PARTNERSTACK_GROUP_KEY,
      customer_key: input.customer_key,
    });
    logger.info({ key: data.data.key }, "[PARTNERSTACK_CLIENT] partner created");
    return data.data;
  }

  async getPartner(partnerKey: string): Promise<PartnerStackPartner> {
    const { data } = await this.http.get<{ data: PartnerStackPartner }>(`/partnerships/${partnerKey}`);
    return data.data;
  }

  async listRewards(partnerKey?: string, page = 1): Promise<PartnerStackReward[]> {
    const params: Record<string, string | number> = { limit: 250, page };
    if (partnerKey) params["partner_key"] = partnerKey;
    const { data } = await this.http.get<{ data: PartnerStackReward[] }>("/rewards", { params });
    return data.data ?? [];
  }

  async listPayments(partnerKey?: string): Promise<PartnerStackPayment[]> {
    const params: Record<string, string> = {};
    if (partnerKey) params["partner_key"] = partnerKey;
    const { data } = await this.http.get<{ data: PartnerStackPayment[] }>("/payments", { params });
    return data.data ?? [];
  }

  async listPartners(page = 1): Promise<PartnerStackPartner[]> {
    const { data } = await this.http.get<{ data: PartnerStackPartner[] }>("/partnerships", {
      params: { limit: 250, page },
    });
    return data.data ?? [];
  }
}
