import axios, { AxiosInstance } from "axios";
import { createHmac } from "crypto";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Tinkoff Business API client for RUB affiliate payouts.
 * Docs: https://www.tinkoff.ru/business/open-api/
 *
 * Auth: Bearer token derived from HMAC-SHA256 signing of request body
 * with TINKOFF_SECRET_KEY, or OAuth2 (B2B).
 *
 * Note: Full OAuth2 flow requires redirect UI. For server-to-server payouts
 * the API uses a pre-authorized token from the Tinkoff Business cabinet.
 */

export interface TinkoffPayoutRequest {
  /** Recipient account number (расчётный счёт) */
  accountNumber: string;
  /** Recipient BIC (БИК) */
  bic: string;
  /** Amount in kopecks (RUB × 100) */
  amountKopecks: number;
  /** Payment purpose (назначение платежа) */
  purpose: string;
  /** External idempotency key */
  externalId: string;
}

export interface TinkoffPayoutResponse {
  transactionId: string;
  status: "SUCCESS" | "PENDING" | "REJECTED";
  errorCode?: string;
  errorMessage?: string;
}

export interface TinkoffAccountBalance {
  accountNumber: string;
  currency: "RUB";
  balance: number; // in kopecks
}

export class TinkoffClient {
  private readonly http: AxiosInstance;
  private readonly config: ReturnType<typeof getConfig>;

  constructor() {
    this.config = getConfig();
    this.http = axios.create({
      baseURL: this.config.TINKOFF_API_URL,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      timeout: 20_000,
    });

    this.http.interceptors.request.use((req) => {
      const timestamp = Date.now().toString();
      req.headers["X-Terminal-Key"] = this.config.TINKOFF_TERMINAL_KEY;
      req.headers["X-Timestamp"] = timestamp;
      req.headers["X-Signature"] = this.signRequest(
        JSON.stringify(req.data ?? {}),
        timestamp
      );
      return req;
    });

    this.http.interceptors.response.use(
      (r) => r,
      (err) => {
        logger.error(
          { status: err.response?.status, data: err.response?.data },
          "[TINKOFF_CLIENT] request failed"
        );
        return Promise.reject(err);
      }
    );
  }

  private signRequest(body: string, timestamp: string): string {
    return createHmac("sha256", this.config.TINKOFF_SECRET_KEY)
      .update(`${timestamp}.${body}`)
      .digest("hex");
  }

  async getBalance(): Promise<TinkoffAccountBalance[]> {
    const { data } = await this.http.get<{ accounts: TinkoffAccountBalance[] }>(
      "/v1/account/balance"
    );
    return data.accounts ?? [];
  }

  async createPayout(req: TinkoffPayoutRequest): Promise<TinkoffPayoutResponse> {
    const payload = {
      terminalKey: this.config.TINKOFF_TERMINAL_KEY,
      externalId: req.externalId,
      accountNumber: req.accountNumber,
      bic: req.bic,
      amount: req.amountKopecks,
      currency: "RUB",
      paymentPurpose: req.purpose,
    };
    const { data } = await this.http.post<TinkoffPayoutResponse>("/v1/payment/send", payload);
    logger.info(
      { txId: data.transactionId, status: data.status, externalId: req.externalId },
      "[TINKOFF_CLIENT] payout initiated"
    );
    return data;
  }

  async getPayoutStatus(transactionId: string): Promise<TinkoffPayoutResponse> {
    const { data } = await this.http.get<TinkoffPayoutResponse>(
      `/v1/payment/status/${transactionId}`
    );
    return data;
  }
}
