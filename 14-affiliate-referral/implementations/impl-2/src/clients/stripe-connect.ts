import axios, { AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Stripe Connect client for US/global affiliate payouts.
 * Uses Stripe Transfers API to send funds to connected accounts.
 * Docs: https://stripe.com/docs/connect/account-transfers
 */

const BASE_URL = "https://api.stripe.com/v1";

export interface StripeTransfer {
  id: string;
  amount: number; // in cents
  currency: string;
  destination: string; // Stripe connected account ID
  description?: string;
  metadata?: Record<string, string>;
  created: number;
}

export interface StripeConnectedAccount {
  id: string;
  email: string;
  type: string;
  payouts_enabled: boolean;
  charges_enabled: boolean;
  details_submitted: boolean;
}

export interface StripeAccountLinkInput {
  account: string;
  refresh_url: string;
  return_url: string;
  type: "account_onboarding" | "account_update";
}

export interface StripeAccountLink {
  url: string;
  expires_at: number;
}

export class StripeConnectClient {
  private readonly http: AxiosInstance;
  private readonly config: ReturnType<typeof getConfig>;

  constructor() {
    this.config = getConfig();
    this.http = axios.create({
      baseURL: BASE_URL,
      auth: { username: this.config.STRIPE_SECRET_KEY, password: "" },
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Stripe-Version": "2024-12-18.acacia",
      },
      timeout: 20_000,
    });

    this.http.interceptors.response.use(
      (r) => r,
      (err) => {
        logger.error(
          { status: err.response?.status, type: err.response?.data?.error?.type },
          "[STRIPE_CONNECT] request failed"
        );
        return Promise.reject(err);
      }
    );
  }

  private toFormEncoded(obj: Record<string, string | number | undefined>): string {
    return Object.entries(obj)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join("&");
  }

  async createExpressAccount(email: string): Promise<StripeConnectedAccount> {
    const body = this.toFormEncoded({
      type: "express",
      email,
      "capabilities[transfers][requested]": "true",
    });
    const { data } = await this.http.post<StripeConnectedAccount>("/accounts", body);
    logger.info({ accountId: data.id }, "[STRIPE_CONNECT] express account created");
    return data;
  }

  async getAccount(accountId: string): Promise<StripeConnectedAccount> {
    const { data } = await this.http.get<StripeConnectedAccount>(`/accounts/${accountId}`);
    return data;
  }

  async createAccountLink(input: StripeAccountLinkInput): Promise<StripeAccountLink> {
    const body = this.toFormEncoded({
      account: input.account,
      refresh_url: input.refresh_url,
      return_url: input.return_url,
      type: input.type,
    });
    const { data } = await this.http.post<StripeAccountLink>("/account_links", body);
    return data;
  }

  async createTransfer(
    destinationAccountId: string,
    amountCents: number,
    currency: string,
    description?: string,
    metadata?: Record<string, string>
  ): Promise<StripeTransfer> {
    const body: Record<string, string | number> = {
      amount: amountCents,
      currency: currency.toLowerCase(),
      destination: destinationAccountId,
    };
    if (description) body["description"] = description;
    if (metadata) {
      for (const [k, v] of Object.entries(metadata)) {
        body[`metadata[${k}]`] = v;
      }
    }
    const { data } = await this.http.post<StripeTransfer>(
      "/transfers",
      this.toFormEncoded(body)
    );
    logger.info(
      { transferId: data.id, amount: data.amount, currency: data.currency, dest: data.destination },
      "[STRIPE_CONNECT] transfer created"
    );
    return data;
  }

  async listTransfers(limit = 100): Promise<StripeTransfer[]> {
    const { data } = await this.http.get<{ data: StripeTransfer[] }>("/transfers", {
      params: { limit },
    });
    return data.data ?? [];
  }
}
