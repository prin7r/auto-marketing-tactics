import axios, { AxiosInstance } from "axios";
import { createHmac } from "crypto";
import { getConfig } from "../config.js";
import { logger } from "../lib/logger.js";

/** Impact.com REST API v15 client.
 *
 * Docs: https://developer.impact.com/default#tag/Partners
 * Auth: HTTP Basic (AccountSid : AuthToken)
 */

const BASE_URL = "https://api.impact.com";

export interface ImpactPartnerCreateInput {
  email: string;
  name: string;
  /** mediaPartnerGroupId for the partner type */
  programId?: string;
}

export interface ImpactPartner {
  Id: string;
  Email: string;
  Name: string;
  Status: string;
  TrackingLink: string;
}

export interface ImpactConversion {
  Id: string;
  PartnerId: string;
  Amount: string;
  Currency: string;
  Status: string;
  EventDate: string;
  ClickDate: string;
  SubId1?: string;
  SubId2?: string;
  ClickId?: string;
}

export interface ImpactAction {
  ActionTrackerId: string;
  Amount: number;
  Currency: string;
  Status: string;
  EventDate: string;
  MediaPartnerId: string;
  ClickId: string;
}

export class ImpactClient {
  private readonly http: AxiosInstance;
  private readonly config: ReturnType<typeof getConfig>;

  constructor() {
    this.config = getConfig();
    this.http = axios.create({
      baseURL: `${BASE_URL}/Mediapartners/${this.config.IMPACT_SID}`,
      auth: {
        username: this.config.IMPACT_SID,
        password: this.config.IMPACT_AUTH_TOKEN,
      },
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      timeout: 15_000,
    });

    this.http.interceptors.response.use(
      (r) => r,
      (err) => {
        logger.error(
          { status: err.response?.status, data: err.response?.data, url: err.config?.url },
          "[IMPACT_CLIENT] request failed"
        );
        return Promise.reject(err);
      }
    );
  }

  async createPartner(input: ImpactPartnerCreateInput): Promise<ImpactPartner> {
    const payload: Record<string, string> = {
      Email: input.email,
      Name: input.name,
    };
    if (input.programId ?? this.config.IMPACT_PROGRAM_ID) {
      payload["ProgramId"] = input.programId ?? this.config.IMPACT_PROGRAM_ID;
    }
    const { data } = await this.http.post<{ Partner: ImpactPartner }>("/Partners", payload);
    logger.info({ partnerId: data.Partner.Id }, "[IMPACT_CLIENT] partner created");
    return data.Partner;
  }

  async getPartner(partnerId: string): Promise<ImpactPartner> {
    const { data } = await this.http.get<{ Partner: ImpactPartner }>(`/Partners/${partnerId}`);
    return data.Partner;
  }

  async getActions(startDate: string, endDate: string): Promise<ImpactAction[]> {
    const { data } = await this.http.get<{ Actions: ImpactAction[] }>("/Actions", {
      params: { ActionAffectType: "CONVERSION", StartDate: startDate, EndDate: endDate, PageSize: 500 },
    });
    return data.Actions ?? [];
  }

  async getConversions(startDate: string, endDate: string): Promise<ImpactConversion[]> {
    const { data } = await this.http.get<{ Conversions: ImpactConversion[] }>("/Conversions", {
      params: { StartDate: startDate, EndDate: endDate, PageSize: 500 },
    });
    return data.Conversions ?? [];
  }

  /** Verify HMAC-SHA256 signature from Impact.com postback webhook.
   *  Header: X-Impact-Signature
   */
  verifyPostbackSignature(rawBody: string, signature: string): boolean {
    const expected = createHmac("sha256", this.config.IMPACT_POSTBACK_SECRET)
      .update(rawBody)
      .digest("hex");
    // Constant-time compare
    if (expected.length !== signature.length) return false;
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(signature, "hex");
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a[i]! ^ b[i]!;
    }
    return diff === 0;
  }
}
