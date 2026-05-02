/**
 * МТС ОРД (ord.mts.ru) API client — ERID registration (ФЗ-38 compliance)
 *
 * Every Russian influencer paid post MUST have an ERID token registered
 * BEFORE publishing. Fine exposure: ₽100,000–500,000 per unmarked post.
 *
 * Flow:
 *   1. Register advertiser (once, free, ~1 business day approval)
 *   2. Register creative (text + media) → get ERID token (instant–24h)
 *   3. Influencer includes in post: "Реклама. Erid: TOKEN. Legal entity name"
 *   4. File ЕРИР report within 30 days of campaign end
 */

import axios, { AxiosInstance } from "axios";
import { getLogger } from "../lib/logger.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OrdCreativeRegistration {
  creativeId: string;
  eridToken: string;
  status: "pending" | "approved" | "rejected";
  registeredAt: string;
  expiresAt?: string;
}

export interface OrdAdvertiser {
  advertiserId: string;
  name: string;
  inn: string;
  status: "active" | "pending" | "rejected";
}

export interface OrdContractRegistration {
  contractId: string;
  advertiserId: string;
  agentId?: string;
  publisherId: string;
  amount: number;
  currency: "RUB";
  startDate: string;
  endDate: string;
  status: "active" | "pending";
}

export interface OrdCampaignReport {
  reportId: string;
  contractId: string;
  creativeId: string;
  publishDate: string;
  platform: string;
  reach: number;
  submittedAt: string;
}

// ─── Raw API shapes ───────────────────────────────────────────────────────────

interface OrdAuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface OrdCreativeRaw {
  id: string;
  erid: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  expires_at?: string;
}

interface OrdAdvertiserRaw {
  id: string;
  legal_name: string;
  inn: string;
  status: "active" | "pending" | "rejected";
}

interface OrdContractRaw {
  id: string;
  advertiser_id: string;
  agent_id?: string;
  publisher_id: string;
  amount: number;
  currency: "RUB";
  start_date: string;
  end_date: string;
  status: "active" | "pending";
}

// ─── Client ───────────────────────────────────────────────────────────────────

export class MtsOrdClient {
  private readonly http: AxiosInstance;
  private readonly log = getLogger().child({ module: "mts-ord" });
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor(
    private readonly login: string,
    private readonly password: string,
    baseUrl: string = "https://ord.mts.ru/api/v1"
  ) {
    this.http = axios.create({
      baseURL: baseUrl,
      timeout: 20_000,
      headers: { "Content-Type": "application/json" },
    });
  }

  private async ensureAuth(): Promise<void> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60_000) {
      return;
    }

    const response = await this.http.post<OrdAuthResponse>("/auth/token", {
      login: this.login,
      password: this.password,
    });

    this.accessToken = response.data.access_token;
    this.tokenExpiresAt = Date.now() + response.data.expires_in * 1000;
    this.log.debug("MTS ORD auth token refreshed");
  }

  private authHeaders(): Record<string, string> {
    if (!this.accessToken) throw new Error("MTS ОРД not authenticated");
    return { Authorization: `Bearer ${this.accessToken}` };
  }

  // ─── Advertiser ─────────────────────────────────────────────────────────────

  async registerAdvertiser(params: {
    legalName: string;
    inn: string;
    contactEmail: string;
    contactPhone: string;
  }): Promise<OrdAdvertiser> {
    await this.ensureAuth();
    const response = await this.http.post<OrdAdvertiserRaw>(
      "/advertisers",
      {
        legal_name: params.legalName,
        inn: params.inn,
        contact_email: params.contactEmail,
        contact_phone: params.contactPhone,
      },
      { headers: this.authHeaders() }
    );
    const a = response.data;
    this.log.info({ advertiserId: a.id, inn: a.inn }, "MTS ORD advertiser registered");
    return { advertiserId: a.id, name: a.legal_name, inn: a.inn, status: a.status };
  }

  async getAdvertiser(advertiserId: string): Promise<OrdAdvertiser> {
    await this.ensureAuth();
    const response = await this.http.get<OrdAdvertiserRaw>(
      `/advertisers/${advertiserId}`,
      { headers: this.authHeaders() }
    );
    const a = response.data;
    return { advertiserId: a.id, name: a.legal_name, inn: a.inn, status: a.status };
  }

  // ─── Contract ────────────────────────────────────────────────────────────────

  async registerContract(params: {
    advertiserId: string;
    publisherId: string;
    agentId?: string;
    amount: number;
    startDate: string; // YYYY-MM-DD
    endDate: string;   // YYYY-MM-DD
  }): Promise<OrdContractRegistration> {
    await this.ensureAuth();
    const response = await this.http.post<OrdContractRaw>(
      "/contracts",
      {
        advertiser_id: params.advertiserId,
        publisher_id: params.publisherId,
        agent_id: params.agentId,
        amount: params.amount,
        currency: "RUB",
        start_date: params.startDate,
        end_date: params.endDate,
      },
      { headers: this.authHeaders() }
    );
    const c = response.data;
    this.log.info({ contractId: c.id }, "MTS ORD contract registered");
    return {
      contractId: c.id,
      advertiserId: c.advertiser_id,
      agentId: c.agent_id,
      publisherId: c.publisher_id,
      amount: c.amount,
      currency: c.currency,
      startDate: c.start_date,
      endDate: c.end_date,
      status: c.status,
    };
  }

  // ─── Creative / ERID ─────────────────────────────────────────────────────────

  /**
   * Register a creative and receive an ERID token.
   * Must be called BEFORE the influencer publishes the post.
   * The ERID must appear in the post as: "Реклама. Erid: <TOKEN>. <Legal name>"
   */
  async registerCreative(params: {
    contractId: string;
    advertiserId: string;
    title: string;
    text: string;
    mediaUrls?: string[];
    platform: string;
    targetUrl?: string;
  }): Promise<OrdCreativeRegistration> {
    await this.ensureAuth();
    const response = await this.http.post<OrdCreativeRaw>(
      "/creatives",
      {
        contract_id: params.contractId,
        advertiser_id: params.advertiserId,
        title: params.title,
        text: params.text,
        media_urls: params.mediaUrls ?? [],
        platform: params.platform,
        target_url: params.targetUrl,
      },
      { headers: this.authHeaders() }
    );
    const c = response.data;
    this.log.info(
      { creativeId: c.id, erid: c.erid, status: c.status },
      "MTS ORD creative registered — ERID obtained"
    );
    return {
      creativeId: c.id,
      eridToken: c.erid,
      status: c.status,
      registeredAt: c.created_at,
      expiresAt: c.expires_at,
    };
  }

  async getCreativeStatus(creativeId: string): Promise<OrdCreativeRegistration> {
    await this.ensureAuth();
    const response = await this.http.get<OrdCreativeRaw>(
      `/creatives/${creativeId}`,
      { headers: this.authHeaders() }
    );
    const c = response.data;
    return {
      creativeId: c.id,
      eridToken: c.erid,
      status: c.status,
      registeredAt: c.created_at,
      expiresAt: c.expires_at,
    };
  }

  // ─── ЕРИР Campaign Report ────────────────────────────────────────────────────

  /**
   * Submit ЕРИР campaign report. Must be filed within 30 days of campaign end.
   */
  async submitCampaignReport(params: {
    contractId: string;
    creativeId: string;
    publishDate: string; // ISO date
    platform: string;
    reach: number;
  }): Promise<OrdCampaignReport> {
    await this.ensureAuth();
    const response = await this.http.post<{
      report_id: string;
      submitted_at: string;
    }>(
      "/reports",
      {
        contract_id: params.contractId,
        creative_id: params.creativeId,
        publish_date: params.publishDate,
        platform: params.platform,
        reach: params.reach,
      },
      { headers: this.authHeaders() }
    );
    this.log.info(
      { reportId: response.data.report_id, creativeId: params.creativeId },
      "MTS ORD ЕРИР report submitted"
    );
    return {
      reportId: response.data.report_id,
      contractId: params.contractId,
      creativeId: params.creativeId,
      publishDate: params.publishDate,
      platform: params.platform,
      reach: params.reach,
      submittedAt: response.data.submitted_at,
    };
  }

  /** Build the mandatory Russian disclosure string for influencer posts */
  static buildDisclosure(eridToken: string, advertiserLegalName: string): string {
    return `Реклама. Erid: ${eridToken}. ${advertiserLegalName}`;
  }
}
