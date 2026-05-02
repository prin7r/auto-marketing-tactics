import { google } from "googleapis";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const SCOPES = ["https://www.googleapis.com/auth/content"];

function getAuth() {
  const key = env.GMC_SERVICE_ACCOUNT.startsWith("{")
    ? JSON.parse(env.GMC_SERVICE_ACCOUNT)
    : JSON.parse(Buffer.from(env.GMC_SERVICE_ACCOUNT, "base64").toString("utf-8"));

  return new google.auth.GoogleAuth({
    credentials: key,
    scopes: SCOPES,
  });
}

export interface GMCProduct {
  offerId: string;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  availability: "in stock" | "out of stock" | "preorder";
  condition: "new" | "used" | "refurbished";
  price: { value: string; currency: string };
  brand?: string;
  gtin?: string;
  mpn?: string;
  productTypes?: string[];
  customLabels?: { label0?: string; label1?: string };
}

const BATCH_SIZE = 1000; // GMC custombatch max

/**
 * Upsert products in Google Merchant Center via custombatch insert.
 */
export async function upsertProducts(products: GMCProduct[]): Promise<{ inserted: number; errors: number }> {
  const auth = getAuth();
  const content = google.content({ version: "v2.1", auth });
  let inserted = 0;
  let errors = 0;

  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = products.slice(i, i + BATCH_SIZE);
    const entries = batch.map((p, idx) => ({
      batchId: idx + 1,
      merchantId: env.GMC_MERCHANT_ID,
      method: "insert" as const,
      product: {
        offerId: p.offerId,
        title: p.title,
        description: p.description,
        link: p.link,
        imageLink: p.imageLink,
        availability: p.availability,
        condition: p.condition,
        price: p.price,
        brand: p.brand,
        gtin: p.gtin,
        mpn: p.mpn,
        productTypes: p.productTypes,
        customLabel0: p.customLabels?.label0,
        customLabel1: p.customLabels?.label1,
        channel: "online",
        contentLanguage: "en",
        targetCountry: "US",
      },
    }));

    try {
      const resp = await content.products.custombatch({ requestBody: { entries } });
      const batchResp = resp.data.entries ?? [];
      for (const e of batchResp) {
        if (e.errors && e.errors.errors && e.errors.errors.length > 0) {
          logger.warn({ offerId: batch[e.batchId! - 1]?.offerId, errs: e.errors.errors }, "[GMC] product insert error");
          errors++;
        } else {
          inserted++;
        }
      }
      logger.info({ batchStart: i, inserted, errors }, "[GMC] custombatch upsert done");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ err: msg, batchStart: i }, "[GMC] custombatch error");
      errors += batch.length;
    }
  }

  return { inserted, errors };
}

/**
 * Get product statuses for a list of offerIds (for diagnostics).
 */
export async function getProductStatuses(offerIds: string[]): Promise<Array<{ offerId: string; status: string }>> {
  const auth = getAuth();
  const content = google.content({ version: "v2.1", auth });

  const entries = offerIds.slice(0, 1000).map((id, idx) => ({
    batchId: idx + 1,
    merchantId: env.GMC_MERCHANT_ID,
    productId: `online:en:US:${id}`,
  }));

  const resp = await content.productstatuses.custombatch({ requestBody: { entries } });
  return (resp.data.entries ?? []).map((e) => ({
    offerId: e.productStatus?.productId ?? "",
    status: e.productStatus?.creationDate ? "active" : "pending",
  }));
}
