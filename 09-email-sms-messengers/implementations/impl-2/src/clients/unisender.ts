/**
 * Unisender REST API client
 * Docs: https://www.unisender.com/ru/support/api/common/
 * Pricing 2026: от 800₽/мес (до 1500 контактов), ~₽3,000 за 50k отправок
 */
import axios, { type AxiosInstance } from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.unisender.com/ru/api";

export type UnisenderContact = {
  email: string;
  name?: string;
  tags?: string[];
  listId?: number;
  fields?: Record<string, string>;
};

export type UnisenderSendResult = {
  job_id: string;
};

class UnisenderClient {
  private http: AxiosInstance;

  constructor() {
    this.http = axios.create({ baseURL: BASE_URL });
  }

  private params(extra: Record<string, unknown> = {}): URLSearchParams {
    const p = new URLSearchParams();
    p.set("api_key", env.UNISENDER_KEY);
    p.set("format", "json");
    for (const [k, v] of Object.entries(extra)) {
      p.set(k, String(v));
    }
    return p;
  }

  /** Subscribe (upsert) a contact to a list */
  async subscribe(contact: UnisenderContact): Promise<void> {
    const listId = contact.listId ?? env.UNISENDER_DEFAULT_LIST_ID;
    const fields: Record<string, string> = {
      email: contact.email,
      ...(contact.name ? { Name: contact.name } : {}),
      ...(contact.fields ?? {}),
    };

    const body = this.params({
      list_ids: String(listId),
      double_optin: 3, // silent re-subscribe (confirmed)
      overwrite: 1,
    });

    for (const [k, v] of Object.entries(fields)) {
      body.set(`fields[${k}]`, v);
    }
    if (contact.tags?.length) {
      body.set("tags", contact.tags.join(","));
    }

    await this.http.post("/subscribe", body);
    logger.debug({ email: contact.email }, "unisender:subscribe done");
  }

  /** Unsubscribe email from all lists */
  async unsubscribe(email: string): Promise<void> {
    await this.http.post("/unsubscribe", this.params({ contact: email }));
    logger.info({ email }, "unisender:unsubscribe done");
  }

  /** Send a single email via API (transactional-style, not mass) */
  async sendEmail(opts: {
    to: string;
    subject: string;
    body: string;
    fromName: string;
    fromEmail: string;
    listId?: number;
    listUnsubscribeUrl?: string;
  }): Promise<UnisenderSendResult> {
    const p = this.params({
      recipient_to: opts.to,
      sender_name: opts.fromName,
      sender_email: opts.fromEmail,
      subject: opts.subject,
      body: opts.body,
      list_id: String(opts.listId ?? env.UNISENDER_DEFAULT_LIST_ID),
      ...(opts.listUnsubscribeUrl
        ? { unsubscribe_url: opts.listUnsubscribeUrl }
        : {}),
    });
    const res = await this.http.post<{ result: { job_id: string } }>(
      "/sendEmail",
      p
    );
    logger.info({ to: opts.to, jobId: res.data.result.job_id }, "unisender:sendEmail done");
    return { job_id: res.data.result.job_id };
  }

  /** Get message delivery stats by job_id */
  async getMessageStatus(jobId: string): Promise<unknown> {
    const p = this.params({ job_id: jobId });
    const res = await this.http.post("/getMessageStatus", p);
    return res.data;
  }

  /** Import a batch of contacts (up to 500 per call) */
  async importContacts(
    contacts: UnisenderContact[],
    listId?: number
  ): Promise<void> {
    const targetList = listId ?? env.UNISENDER_DEFAULT_LIST_ID;
    const fieldNames = ["email", "Name"];
    const p = this.params({ list_id: String(targetList), double_optin: 3 });
    p.set("field_names[0]", "email");
    p.set("field_names[1]", "Name");

    contacts.forEach((c, i) => {
      p.set(`data[${i}][0]`, c.email);
      p.set(`data[${i}][1]`, c.name ?? "");
    });

    void fieldNames; // used above
    await this.http.post("/importContacts", p);
    logger.info({ count: contacts.length, listId: targetList }, "unisender:importContacts done");
  }
}

export const unisender = new UnisenderClient();
