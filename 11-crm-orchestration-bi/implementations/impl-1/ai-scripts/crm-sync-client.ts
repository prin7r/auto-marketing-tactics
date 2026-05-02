/**
 * CRM Orchestration — Unified CRM Sync Client
 *
 * Thin wrapper around HubSpot v3, amoCRM v4, Bitrix24 REST APIs.
 * Handles auth, rate limiting, error normalisation.
 *
 * Usage:
 *   const crm = new CrmSyncClient({ hubspot: true, amocrm: true, bitrix24: true });
 *   await crm.upsertContact({ email: '...', ... });
 */

export interface CrmContact {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  title?: string;
  inn?: string;                   // RU only
  score?: number;
  tier?: "hot" | "warm" | "cold";
  lifecycleStage?: string;
  churnRiskScore?: number;
  healthScore?: number;
  externalId?: string;            // your internal lead ID
  market?: "ru" | "global";
}

export interface CrmNote {
  contactId: string;
  crmType: "hubspot" | "amocrm" | "bitrix24";
  body: string;
  ownerId?: string;
}

export interface UpsertResult {
  success: boolean;
  crmType: "hubspot" | "amocrm" | "bitrix24";
  crmId?: string;
  error?: string;
  statusCode?: number;
}

// ─── Config ───────────────────────────────────────────────────────────────────

interface CrmSyncClientConfig {
  hubspot?: boolean;
  amocrm?: boolean;
  bitrix24?: boolean;
  // Override env vars in tests
  hubspotToken?: string;
  amocrmToken?: string;
  amocrmSubdomain?: string;
  bitrix24Webhook?: string;
  rateLimitMs?: number;    // delay between calls, default 200ms
}

// ─── HubSpot v3 ───────────────────────────────────────────────────────────────

async function hubspotUpsertContact(
  contact: CrmContact,
  token: string,
): Promise<UpsertResult> {
  const props: Record<string, string> = {
    email: contact.email,
    ...(contact.firstName  && { firstname: contact.firstName }),
    ...(contact.lastName   && { lastname: contact.lastName }),
    ...(contact.phone      && { phone: contact.phone }),
    ...(contact.company    && { company: contact.company }),
    ...(contact.title      && { jobtitle: contact.title }),
    ...(contact.score != null && { lead_score_custom: String(contact.score) }),
    ...(contact.tier       && { lead_tier: contact.tier }),
    ...(contact.lifecycleStage && { lifecyclestage: contact.lifecycleStage }),
    ...(contact.churnRiskScore != null && { churn_risk_score: String(contact.churnRiskScore) }),
    ...(contact.healthScore != null && { health_score: String(contact.healthScore) }),
  };

  // Try search first (upsert by email)
  // HubSpot v3: POST /crm/v3/objects/contacts/search
  const searchRes = await fetch(
    "https://api.hubapi.com/crm/v3/objects/contacts/search",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filterGroups: [{
          filters: [{ propertyName: "email", operator: "EQ", value: contact.email }],
        }],
        properties: ["id", "email"],
        limit: 1,
      }),
    },
  );

  if (!searchRes.ok) {
    return {
      success: false, crmType: "hubspot",
      error: `Search failed: ${searchRes.status}`, statusCode: searchRes.status,
    };
  }

  const searchBody = await searchRes.json();
  const existing = searchBody.results?.[0];

  let res: Response;
  if (existing) {
    // PATCH existing contact
    res = await fetch(
      `https://api.hubapi.com/crm/v3/objects/contacts/${existing.id}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ properties: props }),
      },
    );
  } else {
    // POST new contact
    res = await fetch("https://api.hubapi.com/crm/v3/objects/contacts", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ properties: props }),
    });
  }

  if (!res.ok) {
    const errBody = await res.text();
    return { success: false, crmType: "hubspot", error: errBody, statusCode: res.status };
  }

  const body = await res.json();
  return { success: true, crmType: "hubspot", crmId: String(body.id) };
}

// ─── amoCRM v4 ────────────────────────────────────────────────────────────────

async function amocrmUpsertLead(
  contact: CrmContact,
  token: string,
  subdomain: string,
  cfEmailId: number,
  cfPhoneId: number,
  cfScoreId: number,
): Promise<UpsertResult> {
  const base = `https://${subdomain}.amocrm.ru/api/v4`;

  // Search for existing contact by email
  // amoCRM v4: GET /api/v4/contacts?query=email
  const searchUrl = `${base}/contacts?query=${encodeURIComponent(contact.email)}&limit=1`;
  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  let existingContactId: number | null = null;
  if (searchRes.ok) {
    const sb = await searchRes.json();
    existingContactId = sb._embedded?.contacts?.[0]?.id ?? null;
  }

  const customFields = [
    { field_id: cfEmailId, values: [{ value: contact.email }] },
    ...(contact.phone ? [{ field_id: cfPhoneId, values: [{ value: contact.phone }] }] : []),
    ...(contact.score != null ? [{ field_id: cfScoreId, values: [{ value: String(contact.score) }] }] : []),
  ];

  if (existingContactId) {
    // PATCH existing contact
    const patchRes = await fetch(`${base}/contacts/${existingContactId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: contact.firstName ?? "",
        last_name: contact.lastName ?? "",
        custom_fields_values: customFields,
      }),
    });
    if (!patchRes.ok) {
      return { success: false, crmType: "amocrm", statusCode: patchRes.status };
    }
    return { success: true, crmType: "amocrm", crmId: String(existingContactId) };
  }

  // POST new lead with embedded contact
  // TODO: verify amoCRM v4 — leads require pipeline_id + status_id from env
  const pipelineId = parseInt(Deno.env.get("AMOCRM_PIPELINE_ID") || "0");
  const statusId   = parseInt(Deno.env.get("AMOCRM_STATUS_NEW") || "142");

  const createRes = await fetch(`${base}/leads`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([{
      name: `${contact.company || contact.email} — inbound`,
      pipeline_id: pipelineId,
      status_id: statusId,
      _embedded: {
        contacts: [{
          first_name: contact.firstName ?? "",
          last_name: contact.lastName ?? "",
          custom_fields_values: customFields,
        }],
      },
    }]),
  });

  if (!createRes.ok) {
    const err = await createRes.text();
    return { success: false, crmType: "amocrm", error: err, statusCode: createRes.status };
  }

  const createBody = await createRes.json();
  const leadId = createBody._embedded?.leads?.[0]?.id;
  return { success: true, crmType: "amocrm", crmId: String(leadId) };
}

// ─── Bitrix24 ─────────────────────────────────────────────────────────────────

async function bitrix24UpsertLead(
  contact: CrmContact,
  webhookUrl: string,
): Promise<UpsertResult> {
  // Search: crm.lead.list.json?filter[EMAIL]=...
  const searchUrl = `${webhookUrl}crm.lead.list.json?filter[EMAIL]=${encodeURIComponent(contact.email)}&select[]=ID&select[]=EMAIL`;
  const searchRes = await fetch(searchUrl);

  let existingId: string | null = null;
  if (searchRes.ok) {
    const sb = await searchRes.json();
    existingId = sb.result?.[0]?.ID ?? null;
  }

  const fields: Record<string, unknown> = {
    TITLE: `${contact.company || contact.email} — inbound`,
    NAME: contact.firstName ?? "",
    LAST_NAME: contact.lastName ?? "",
    EMAIL: [{ VALUE: contact.email, VALUE_TYPE: "WORK" }],
    ...(contact.phone && { PHONE: [{ VALUE: contact.phone, VALUE_TYPE: "WORK" }] }),
    ...(contact.inn && { UF_CRM_INN: contact.inn }),
    ...(contact.score != null && { UF_CRM_LEAD_SCORE: String(contact.score) }),
    ...(contact.lifecycleStage && { UF_CRM_LIFECYCLE: contact.lifecycleStage }),
  };

  const endpoint = existingId
    ? `${webhookUrl}crm.lead.update.json`
    : `${webhookUrl}crm.lead.add.json`;

  const body: Record<string, unknown> = { fields };
  if (existingId) body["id"] = existingId;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return { success: false, crmType: "bitrix24", statusCode: res.status };
  }

  const resBody = await res.json();
  const crmId = existingId ?? String(resBody.result);
  return { success: true, crmType: "bitrix24", crmId };
}

// ─── Unified client ───────────────────────────────────────────────────────────

export class CrmSyncClient {
  private cfg: Required<CrmSyncClientConfig>;

  constructor(cfg: CrmSyncClientConfig = {}) {
    this.cfg = {
      hubspot: cfg.hubspot ?? true,
      amocrm: cfg.amocrm ?? false,
      bitrix24: cfg.bitrix24 ?? false,
      hubspotToken: cfg.hubspotToken ?? Deno.env.get("HUBSPOT_ACCESS_TOKEN") ?? "",
      amocrmToken: cfg.amocrmToken ?? Deno.env.get("AMOCRM_ACCESS_TOKEN") ?? "",
      amocrmSubdomain: cfg.amocrmSubdomain ?? Deno.env.get("AMOCRM_SUBDOMAIN") ?? "",
      bitrix24Webhook: cfg.bitrix24Webhook ?? Deno.env.get("BITRIX24_WEBHOOK_INBOUND") ?? "",
      rateLimitMs: cfg.rateLimitMs ?? 200,
    };
  }

  async upsertContact(contact: CrmContact): Promise<UpsertResult[]> {
    const results: UpsertResult[] = [];

    if (this.cfg.hubspot && this.cfg.hubspotToken) {
      const r = await hubspotUpsertContact(contact, this.cfg.hubspotToken);
      results.push(r);
      await this._sleep(this.cfg.rateLimitMs);
    }

    if (this.cfg.amocrm && this.cfg.amocrmToken) {
      const r = await amocrmUpsertLead(
        contact,
        this.cfg.amocrmToken,
        this.cfg.amocrmSubdomain,
        parseInt(Deno.env.get("AMOCRM_CF_EMAIL") || "1001"),
        parseInt(Deno.env.get("AMOCRM_CF_PHONE") || "1002"),
        parseInt(Deno.env.get("AMOCRM_CF_SCORE") || "1004"),
      );
      results.push(r);
      await this._sleep(this.cfg.rateLimitMs);
    }

    if (this.cfg.bitrix24 && this.cfg.bitrix24Webhook) {
      const r = await bitrix24UpsertLead(contact, this.cfg.bitrix24Webhook);
      results.push(r);
    }

    return results;
  }

  async addNote(note: CrmNote): Promise<UpsertResult> {
    if (note.crmType === "hubspot") {
      // HubSpot v3 notes: POST /crm/v3/objects/notes
      const res = await fetch("https://api.hubapi.com/crm/v3/objects/notes", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.cfg.hubspotToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          properties: {
            hs_note_body: note.body,
            hs_timestamp: Date.now(),
          },
          associations: [{
            to: { id: note.contactId },
            types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 202 }],
          }],
        }),
      });
      return { success: res.ok, crmType: "hubspot", statusCode: res.status };
    }

    if (note.crmType === "amocrm") {
      const base = `https://${this.cfg.amocrmSubdomain}.amocrm.ru/api/v4`;
      const res = await fetch(`${base}/leads/notes`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.cfg.amocrmToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([{
          entity_id: parseInt(note.contactId),
          note_type: "common",
          params: { text: note.body },
        }]),
      });
      return { success: res.ok, crmType: "amocrm", statusCode: res.status };
    }

    if (note.crmType === "bitrix24") {
      const res = await fetch(`${this.cfg.bitrix24Webhook}crm.timeline.comment.add.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: {
            ENTITY_ID: note.contactId,
            ENTITY_TYPE: "lead",
            COMMENT: note.body,
          },
        }),
      });
      return { success: res.ok, crmType: "bitrix24", statusCode: res.status };
    }

    return { success: false, crmType: note.crmType, error: "unknown crm type" };
  }

  private _sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
