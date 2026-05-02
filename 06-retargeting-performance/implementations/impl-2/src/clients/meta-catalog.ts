import axios from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = "https://graph.facebook.com/v22.0";
const BATCH_SIZE = 50;

export interface MetaSKU {
  id: string;               // retailer_id
  title: string;
  description: string;
  link: string;
  image_link: string;
  availability: "in stock" | "out of stock" | "preorder";
  condition: "new" | "used" | "refurbished";
  price: string;            // "29.99 USD"
  brand?: string;
  gtin?: string;
  custom_label_0?: string;
}

/**
 * Batch-upsert SKUs into Meta Product Catalog.
 * Max 50 items per request per Meta Graph API v22.
 */
export async function upsertSKUs(skus: MetaSKU[]): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (let i = 0; i < skus.length; i += BATCH_SIZE) {
    const batch = skus.slice(i, i + BATCH_SIZE);
    const requests = batch.map((sku) => ({
      method: "POST",
      relative_url: `${env.META_CATALOG_ID}/products`,
      body: Object.entries({
        retailer_id: sku.id,
        name: sku.title,
        description: sku.description,
        url: sku.link,
        image_url: sku.image_link,
        availability: sku.availability,
        condition: sku.condition,
        price: parseFloat(sku.price.split(" ")[0]) * 100, // in cents
        currency: sku.price.split(" ")[1] ?? "USD",
        brand: sku.brand ?? "",
        ...(sku.gtin ? { gtin: sku.gtin } : {}),
        ...(sku.custom_label_0 ? { custom_label_0: sku.custom_label_0 } : {}),
      })
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
        .join("&"),
    }));

    try {
      const resp = await axios.post(
        `${BASE}/${env.META_CATALOG_ID}/batch`,
        { requests },
        { params: { access_token: env.META_ACCESS_TOKEN } }
      );
      const results: Array<{ code: number }> = resp.data;
      for (const r of results) {
        if (r.code >= 200 && r.code < 300) success++;
        else failed++;
      }
      logger.info({ batchIndex: i / BATCH_SIZE, success, failed }, "[META_CATALOG] batch upsert result");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ err: msg, batchStart: i }, "[META_CATALOG] batch upsert error");
      failed += batch.length;
    }
  }

  return { success, failed };
}

/**
 * Delete SKUs from Meta catalog by retailer_id list.
 */
export async function deleteSKUs(retailerIds: string[]): Promise<void> {
  for (let i = 0; i < retailerIds.length; i += BATCH_SIZE) {
    const batch = retailerIds.slice(i, i + BATCH_SIZE);
    const requests = batch.map((id) => ({
      method: "DELETE",
      relative_url: `${env.META_CATALOG_ID}/products`,
      body: `retailer_id=${encodeURIComponent(id)}`,
    }));
    try {
      await axios.post(
        `${BASE}/${env.META_CATALOG_ID}/batch`,
        { requests },
        { params: { access_token: env.META_ACCESS_TOKEN } }
      );
      logger.info({ count: batch.length, batchStart: i }, "[META_CATALOG] deleted SKUs");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ err: msg }, "[META_CATALOG] delete error");
    }
  }
}
