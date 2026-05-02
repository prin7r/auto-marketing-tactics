import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let _http: AxiosInstance | null = null;

function getHttp(): AxiosInstance {
  if (!_http) {
    _http = axios.create({
      baseURL: config.BITRIX24_WEBHOOK,
      timeout: 15_000,
      headers: { "Content-Type": "application/json" },
    });
  }
  return _http;
}

interface Bx24Response<T> {
  result: T;
  error?: string;
  error_description?: string;
}

async function call<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const http = getHttp();
  const res = await http.post<Bx24Response<T>>(`${method}.json`, params);
  if (res.data.error) {
    throw new Error(`Bitrix24 ${method} error: ${res.data.error_description}`);
  }
  return res.data.result;
}

export interface Bx24Lead {
  ID?: string;
  TITLE: string;
  NAME?: string;
  LAST_NAME?: string;
  EMAIL?: Array<{ VALUE: string; VALUE_TYPE: string }>;
  PHONE?: Array<{ VALUE: string; VALUE_TYPE: string }>;
  SOURCE_ID?: string;
  STATUS_ID?: string;
  ASSIGNED_BY_ID?: string;
  UF_CRM_INN?: string;
  [key: string]: unknown;
}

export interface Bx24Contact {
  ID?: string;
  NAME?: string;
  LAST_NAME?: string;
  EMAIL?: Array<{ VALUE: string; VALUE_TYPE: string }>;
  PHONE?: Array<{ VALUE: string; VALUE_TYPE: string }>;
  COMPANY_TITLE?: string;
  [key: string]: unknown;
}

/** Fetch current user / profile to verify webhook credentials. */
export async function getProfile(): Promise<{ ID: string; NAME: string }> {
  return call<{ ID: string; NAME: string }>("profile");
}

/** Create a CRM lead. */
export async function createLead(lead: Bx24Lead): Promise<string> {
  const id = await call<string>("crm.lead.add", { fields: lead });
  logger.info({ leadId: id }, "Bitrix24 lead created");
  return id;
}

/** Get a CRM lead. */
export async function getLead(id: string): Promise<Bx24Lead | null> {
  try {
    return await call<Bx24Lead>("crm.lead.get", { id });
  } catch {
    return null;
  }
}

/** Update a CRM lead. */
export async function updateLead(
  id: string,
  fields: Partial<Bx24Lead>
): Promise<boolean> {
  const ok = await call<boolean>("crm.lead.update", { id, fields });
  logger.info({ leadId: id }, "Bitrix24 lead updated");
  return ok;
}

/** Create a CRM contact. */
export async function createContact(contact: Bx24Contact): Promise<string> {
  const id = await call<string>("crm.contact.add", { fields: contact });
  logger.info({ contactId: id }, "Bitrix24 contact created");
  return id;
}

/** List recent CRM lead changes since a given date (ISO string). */
export async function listLeadsSince(
  isoDate: string
): Promise<Bx24Lead[]> {
  return call<Bx24Lead[]>("crm.lead.list", {
    filter: { ">=DATE_MODIFY": isoDate },
    select: ["ID", "TITLE", "NAME", "LAST_NAME", "EMAIL", "PHONE", "STATUS_ID", "DATE_MODIFY"],
    order: { DATE_MODIFY: "ASC" },
  });
}
