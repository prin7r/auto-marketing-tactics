import axios, { AxiosInstance } from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const TOKEN_URL = "https://api.criteo.com/oauth2/token";
const BASE_URL = "https://api.criteo.com/2024-07";

interface TokenResponse {
  access_token: string;
  expires_in: number;
}

let _token: string | null = null;
let _tokenExpiry = 0;

async function getToken(): Promise<string> {
  if (_token && Date.now() < _tokenExpiry - 30_000) return _token;

  const params = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: env.CRITEO_CLIENT_ID,
    client_secret: env.CRITEO_CLIENT_SECRET,
  });

  const resp = await axios.post<TokenResponse>(TOKEN_URL, params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  _token = resp.data.access_token;
  _tokenExpiry = Date.now() + resp.data.expires_in * 1000;
  logger.debug("[CRITEO] OAuth token refreshed");
  return _token;
}

function getClient(): AxiosInstance {
  const client = axios.create({ baseURL: BASE_URL });
  client.interceptors.request.use(async (cfg) => {
    cfg.headers["Authorization"] = `Bearer ${await getToken()}`;
    cfg.headers["Content-Type"] = "application/json";
    return cfg;
  });
  return client;
}

export interface CriteoProductSet {
  catalogId: string;
  products: Array<{
    id: string;
    title: string;
    description: string;
    url: string;
    imageUrl: string;
    price: number;
    currency: string;
    availability: boolean;
    categoryPath?: string;
    brand?: string;
    gtin?: string;
  }>;
}

/**
 * Upsert products into Criteo catalog via MAPI v2.
 * Criteo charges ~15% fee on media spend — no per-API cost.
 */
export async function upsertCriteoProducts(data: CriteoProductSet): Promise<void> {
  const client = getClient();
  const BATCH = 100;

  for (let i = 0; i < data.products.length; i += BATCH) {
    const batch = data.products.slice(i, i + BATCH);
    const payload = {
      data: {
        type: "ProductInput",
        attributes: {
          catalogId: data.catalogId,
          products: batch.map((p) => ({
            id: p.id,
            title: p.title,
            description: p.description,
            url: p.url,
            imageUrl: p.imageUrl,
            price: `${p.price} ${p.currency}`,
            availability: p.availability ? "InStock" : "OutOfStock",
            ...(p.categoryPath ? { categoryPath: p.categoryPath } : {}),
            ...(p.brand ? { brand: p.brand } : {}),
            ...(p.gtin ? { gtin: p.gtin } : {}),
          })),
        },
      },
    };

    try {
      await client.post(`/product-sets/${data.catalogId}/products`, payload);
      logger.info({ batchStart: i, count: batch.length }, "[CRITEO] products upserted");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ err: msg, batchStart: i }, "[CRITEO] upsert error");
    }
  }
}

export async function getCriteoCatalogStatus(catalogId: string): Promise<unknown> {
  const client = getClient();
  const resp = await client.get(`/product-sets/${catalogId}`);
  return resp.data;
}
