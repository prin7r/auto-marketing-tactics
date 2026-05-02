/**
 * SMS.ru REST API client
 * Docs: https://sms.ru/?panel=api
 * Pricing 2026: от 1.5₽/SMS (усреднено), зависит от оператора и баланса
 */
import axios, { type AxiosInstance } from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://sms.ru";

export type SmsRuSendResult = {
  status: "OK" | "ERROR";
  statusCode?: number;
  smsId?: string;
  balance?: number;
  errorText?: string;
};

export type SmsRuStatusResult = {
  status: string;
  statusCode: number;
  statusText: string;
  costPerMessage?: number;
};

class SmsRuClient {
  private http: AxiosInstance;

  constructor() {
    this.http = axios.create({ baseURL: BASE_URL });
  }

  /**
   * Send a single SMS
   * @param to - Phone in international format, e.g. +79001234567
   * @param text - SMS body (up to 160 chars per segment)
   * @param erid - ERID token for ФЗ-38 compliance on promo SMS
   */
  async send(to: string, text: string, erid?: string): Promise<SmsRuSendResult> {
    const params = new URLSearchParams({
      api_id: env.SMSRU_API_ID,
      to,
      msg: erid ? `${text} Реклама ERID:${erid}` : text,
      from: env.SMSRU_FROM,
      json: "1",
    });

    const res = await this.http.post<{
      status: string;
      status_code: number;
      sms: Record<string, { status: string; status_code: number; sms_id: string }>;
      balance: number;
    }>("/sms/send", params);

    const smsData = Object.values(res.data.sms)[0];
    if (res.data.status !== "OK" || !smsData) {
      logger.error({ to, statusCode: res.data.status_code }, "sms.ru:send failed");
      return { status: "ERROR", statusCode: res.data.status_code, errorText: "Send failed" };
    }

    logger.info({ to, smsId: smsData.sms_id, balance: res.data.balance }, "sms.ru:send ok");
    return { status: "OK", smsId: smsData.sms_id, balance: res.data.balance };
  }

  /** Send to multiple recipients (up to 100 per call) */
  async sendBulk(
    recipients: Array<{ to: string; text: string }>,
    erid?: string
  ): Promise<Map<string, SmsRuSendResult>> {
    const results = new Map<string, SmsRuSendResult>();

    // sms.ru supports multi-to with same message; for different messages send individually
    for (const r of recipients) {
      const res = await this.send(r.to, r.text, erid);
      results.set(r.to, res);
    }

    return results;
  }

  /** Check delivery status by sms_id */
  async status(smsId: string): Promise<SmsRuStatusResult> {
    const params = new URLSearchParams({
      api_id: env.SMSRU_API_ID,
      sms_id: smsId,
      json: "1",
    });
    const res = await this.http.post<{
      sms: Record<string, { status: string; status_code: number; status_text: string; cost: string }>;
    }>("/sms/status", params);

    const sms = Object.values(res.data.sms)[0];
    return {
      status: sms.status,
      statusCode: sms.status_code,
      statusText: sms.status_text,
      costPerMessage: parseFloat(sms.cost),
    };
  }

  /** Get current account balance */
  async balance(): Promise<number> {
    const params = new URLSearchParams({ api_id: env.SMSRU_API_ID, json: "1" });
    const res = await this.http.post<{ balance: number }>("/my/balance", params);
    return res.data.balance;
  }
}

export const smsRu = new SmsRuClient();
