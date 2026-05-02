/**
 * Customer.io client — wraps Track API v1 (events/identify) + App API v1 (transactional)
 * Docs: https://customer.io/docs/api/track/ and https://customer.io/docs/api/app/
 */
import axios, { type AxiosInstance } from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const TRACK_BASE = "https://track.customer.io/api/v1";
const APP_BASE = "https://api.customer.io/v1";

function trackAuth(): string {
  return Buffer.from(
    `${env.CUSTOMERIO_SITE_ID}:${env.CUSTOMERIO_API_KEY}`
  ).toString("base64");
}

function appAuth(): string {
  return `Bearer ${env.CUSTOMERIO_APP_API_KEY}`;
}

export type CioIdentifyPayload = {
  id: string;
  email?: string;
  phone?: string;
  [key: string]: unknown;
};

export type CioEventPayload = {
  customerId: string;
  name: string;
  data?: Record<string, unknown>;
};

export type CioTransactionalPayload = {
  to: string;
  transactional_message_id: string | number;
  identifiers?: { id?: string; email?: string };
  message_data?: Record<string, unknown>;
  headers?: Record<string, string>;
};

export type CioJourneyPayload = {
  customerId: string;
  campaignId: string;
  data?: Record<string, unknown>;
};

class CustomerIoClient {
  private track: AxiosInstance;
  private app: AxiosInstance;

  constructor() {
    this.track = axios.create({
      baseURL: TRACK_BASE,
      headers: { Authorization: `Basic ${trackAuth()}`, "Content-Type": "application/json" },
    });
    this.app = axios.create({
      baseURL: APP_BASE,
      headers: { Authorization: appAuth(), "Content-Type": "application/json" },
    });
  }

  /** Upsert a person in Customer.io workspace */
  async identify(payload: CioIdentifyPayload): Promise<void> {
    const { id, ...attributes } = payload;
    await this.track.put(`/customers/${encodeURIComponent(id)}`, attributes);
    logger.debug({ customerId: id }, "cio:identify done");
  }

  /** Track an event for a known customer */
  async track_event(payload: CioEventPayload): Promise<void> {
    await this.track.post(
      `/customers/${encodeURIComponent(payload.customerId)}/events`,
      { name: payload.name, data: payload.data ?? {} }
    );
    logger.debug({ customerId: payload.customerId, event: payload.name }, "cio:track_event done");
  }

  /** Send a transactional message immediately */
  async sendTransactional(payload: CioTransactionalPayload): Promise<string> {
    const res = await this.app.post<{ delivery_id: string }>(
      "/send/email",
      payload
    );
    logger.info({ deliveryId: res.data.delivery_id }, "cio:transactional sent");
    return res.data.delivery_id;
  }

  /** Trigger a Customer.io Journey (campaign) for a person */
  async triggerJourney(payload: CioJourneyPayload): Promise<void> {
    await this.app.post(`/campaigns/${payload.campaignId}/triggers`, {
      customers: [{ id: payload.customerId, ...payload.data }],
    });
    logger.info({ customerId: payload.customerId, campaignId: payload.campaignId }, "cio:journey triggered");
  }

  /** Delete a customer (GDPR right to erasure) */
  async deleteCustomer(customerId: string): Promise<void> {
    await this.track.delete(`/customers/${encodeURIComponent(customerId)}`);
    logger.info({ customerId }, "cio:customer deleted");
  }
}

export const customerIo = new CustomerIoClient();
