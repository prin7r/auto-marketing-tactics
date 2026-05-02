/**
 * Mindbox API client
 * Docs: https://developers.mindbox.ru/
 * Pricing 2026: от 40,000₽/мес (ориентировочно для базового плана)
 */
import axios, { type AxiosInstance } from "axios";
import { createHmac } from "crypto";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.mindbox.ru/v3";

export type MindboxCustomerData = {
  email?: string;
  mobilePhone?: string;
  lastName?: string;
  firstName?: string;
  middleName?: string;
  sex?: "male" | "female" | "unknown";
  birthDate?: string; // ISO date
  subscriptions?: MindboxSubscription[];
  customFields?: Record<string, unknown>;
};

export type MindboxSubscription = {
  brand?: string;
  pointOfContact: "Email" | "Sms" | "Viber" | "Webpush" | "MobilePush";
  topic?: string;
  isSubscribed: boolean;
};

export type MindboxOperationResult = {
  status: "Success" | "ValidationError" | "AuthenticationError" | string;
  customer?: { processingStatus: string };
};

class MindboxClient {
  private http: AxiosInstance;

  constructor() {
    this.http = axios.create({ baseURL: BASE_URL });
  }

  private authHeader(body: string): string {
    const sig = createHmac("sha256", env.MINDBOX_SECRET)
      .update(body)
      .digest("hex");
    return `Mindbox endpointId="${env.MINDBOX_ENDPOINT_ID}", sig="${sig}"`;
  }

  private async call<T = MindboxOperationResult>(
    operation: string,
    body: Record<string, unknown>,
    deviceUUID?: string
  ): Promise<T> {
    const payload = JSON.stringify(body);
    const res = await this.http.post<T>(
      `/operations/sync?endpointId=${env.MINDBOX_ENDPOINT_ID}&operation=${operation}`,
      payload,
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: this.authHeader(payload),
          Accept: "application/json",
          ...(deviceUUID ? { "X-Device-UUID": deviceUUID } : {}),
        },
      }
    );
    return res.data;
  }

  /** Create or update a customer profile */
  async upsertCustomer(
    externalId: string,
    data: MindboxCustomerData
  ): Promise<MindboxOperationResult> {
    const result = await this.call("Website.SetCustomerData", {
      customer: {
        ids: { externalId },
        email: data.email,
        mobilePhone: data.mobilePhone,
        lastName: data.lastName,
        firstName: data.firstName,
        middleName: data.middleName,
        sex: data.sex,
        birthDate: data.birthDate,
        customFields: data.customFields ?? {},
        subscriptions: data.subscriptions ?? [],
      },
    });
    logger.debug({ externalId }, "mindbox:upsertCustomer done");
    return result;
  }

  /** Track a custom event for a customer */
  async trackEvent(
    externalId: string,
    operationName: string,
    data: Record<string, unknown>
  ): Promise<MindboxOperationResult> {
    const result = await this.call(operationName, {
      customer: { ids: { externalId } },
      ...data,
    });
    logger.debug({ externalId, op: operationName }, "mindbox:trackEvent done");
    return result;
  }

  /** Set subscription preferences for a contact */
  async setSubscription(
    externalId: string,
    subscriptions: MindboxSubscription[]
  ): Promise<void> {
    await this.call("Website.UpdateCustomerSubscriptions", {
      customer: { ids: { externalId }, subscriptions },
    });
    logger.info({ externalId }, "mindbox:setSubscription done");
  }
}

export const mindbox = new MindboxClient();
