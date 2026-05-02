import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

interface TokenStore {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

let _store: TokenStore = {
  accessToken: "",
  refreshToken: config.AMOCRM_REFRESH_TOKEN,
  expiresAt: 0,
};

let _axios: AxiosInstance | null = null;

function buildAxios(accessToken: string): AxiosInstance {
  return axios.create({
    baseURL: `https://${config.AMOCRM_SUBDOMAIN}.amocrm.ru/api/v4`,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    timeout: 15_000,
  });
}

async function refreshTokens(): Promise<void> {
  const res = await axios.post<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }>(`https://${config.AMOCRM_SUBDOMAIN}.amocrm.ru/oauth2/access_token`, {
    client_id: config.AMOCRM_CLIENT_ID,
    client_secret: config.AMOCRM_CLIENT_SECRET,
    grant_type: "refresh_token",
    refresh_token: _store.refreshToken,
    redirect_uri: "https://localhost",
  });
  _store = {
    accessToken: res.data.access_token,
    refreshToken: res.data.refresh_token,
    expiresAt: Date.now() + res.data.expires_in * 1000 - 60_000,
  };
  _axios = buildAxios(_store.accessToken);
  logger.info("amoCRM tokens refreshed");
}

async function getAxios(): Promise<AxiosInstance> {
  if (Date.now() >= _store.expiresAt) await refreshTokens();
  if (!_axios) _axios = buildAxios(_store.accessToken);
  return _axios;
}

export interface AmoLead {
  id?: number;
  name: string;
  price?: number;
  status_id?: number;
  pipeline_id?: number;
  responsible_user_id?: number;
  custom_fields_values?: Array<{
    field_id: number;
    values: Array<{ value: string }>;
  }>;
  [key: string]: unknown;
}

export interface AmoContact {
  id?: number;
  name: string;
  first_name?: string;
  last_name?: string;
  custom_fields_values?: Array<{
    field_id: number;
    field_code?: string;
    values: Array<{ value: string; enum_code?: string }>;
  }>;
}

/** Create a lead in amoCRM. */
export async function createLead(lead: AmoLead): Promise<number> {
  const http = await getAxios();
  const res = await http.post<{ _embedded: { leads: Array<{ id: number }> } }>(
    "/leads",
    [lead]
  );
  const id = res.data._embedded.leads[0].id;
  logger.info({ leadId: id }, "amoCRM lead created");
  return id;
}

/** Get a lead by ID. */
export async function getLead(leadId: number): Promise<AmoLead | null> {
  const http = await getAxios();
  try {
    const res = await http.get<AmoLead>(`/leads/${leadId}`);
    return res.data;
  } catch {
    return null;
  }
}

/** Create or update a contact in amoCRM. */
export async function upsertContact(contact: AmoContact): Promise<number> {
  const http = await getAxios();
  const res = await http.post<{
    _embedded: { contacts: Array<{ id: number }> };
  }>("/contacts", [contact]);
  const id = res.data._embedded.contacts[0].id;
  logger.info({ contactId: id }, "amoCRM contact upserted");
  return id;
}

/** List pipelines. */
export async function getPipelines(): Promise<
  Array<{ id: number; name: string }>
> {
  const http = await getAxios();
  const res = await http.get<{
    _embedded: { pipelines: Array<{ id: number; name: string }> };
  }>("/leads/pipelines");
  return res.data._embedded.pipelines;
}
