import { Worker, Job } from "bullmq";
import { getRedis, QUEUES } from "../lib/queue.js";
import { query } from "../lib/db.js";
import { logger } from "../lib/logger.js";
import { upsertSKUs } from "../clients/meta-catalog.js";
import { upsertProducts as upsertGMC } from "../clients/gmc.js";
import { upsertCriteoProducts } from "../clients/criteo.js";
import { env } from "../config.js";

interface SyncJobData {
  catalogId: string;
  skuCount: number;
  fullReplace: boolean;
}

/**
 * Differential catalog sync worker.
 * Computes delta vs last snapshot per platform, pushes only changed SKUs.
 */
export function startCatalogSyncWorker(): Worker {
  return new Worker<SyncJobData>(
    QUEUES.CATALOG_SYNC,
    async (job: Job<SyncJobData>) => {
      const { catalogId } = job.data;
      logger.info({ catalogId, jobId: job.id }, "[CATALOG_SYNC_WORKER] starting");

      // Load all active products for this catalog
      const products = await query<{
        sku: string; title: string; description: string; url: string;
        image_url: string; price: number; currency: string;
        availability: string; condition: string;
        brand: string | null; gtin: string | null;
        category_id: string | null; category_name: string | null;
        updated_at: Date;
      }>(
        `SELECT sku, title, description, url, image_url, price, currency,
                availability, condition, brand, gtin, category_id, category_name, updated_at
         FROM products WHERE catalog_id = $1 AND deleted_at IS NULL`,
        [catalogId]
      );

      if (products.rows.length === 0) {
        logger.warn({ catalogId }, "[CATALOG_SYNC_WORKER] no products found");
        return;
      }

      // Load last snapshot fingerprint per platform
      const snapshots = await query<{ platform: string; sku_fingerprints: Record<string, string> }>(
        `SELECT platform, sku_fingerprints FROM catalog_snapshots
         WHERE catalog_id = $1 ORDER BY synced_at DESC`,
        [catalogId]
      );

      const lastSnap: Record<string, Record<string, string>> = {};
      for (const s of snapshots.rows) {
        if (!lastSnap[s.platform]) lastSnap[s.platform] = s.sku_fingerprints ?? {};
      }

      // Compute fingerprint for each SKU (price + availability)
      const currentFingerprints: Record<string, string> = {};
      for (const p of products.rows) {
        currentFingerprints[p.sku] = `${p.price}|${p.availability}|${p.updated_at.getTime()}`;
      }

      // Determine changed SKUs vs each platform's last snapshot
      const platforms = ["meta", "gmc", "criteo"] as const;

      for (const platform of platforms) {
        const prev = lastSnap[platform] ?? {};
        const changedSkus = products.rows.filter(
          (p) => !prev[p.sku] || prev[p.sku] !== currentFingerprints[p.sku]
        );

        if (changedSkus.length === 0) {
          logger.info({ platform, catalogId }, "[CATALOG_SYNC_WORKER] no changes, skipping");
          continue;
        }

        logger.info({ platform, changed: changedSkus.length, total: products.rows.length }, "[CATALOG_SYNC_WORKER] pushing delta");

        let skusPushed = 0;
        let error: string | null = null;

        try {
          if (platform === "meta") {
            const result = await upsertSKUs(
              changedSkus.map((p) => ({
                id: p.sku,
                title: p.title,
                description: p.description,
                link: p.url,
                image_link: p.image_url,
                availability: p.availability === "in_stock" ? "in stock" : p.availability === "out_of_stock" ? "out of stock" : "preorder",
                condition: (p.condition as "new" | "used" | "refurbished"),
                price: `${p.price} ${p.currency}`,
                brand: p.brand ?? undefined,
                gtin: p.gtin ?? undefined,
              }))
            );
            skusPushed = result.success;
          } else if (platform === "gmc") {
            const result = await upsertGMC(
              changedSkus.map((p) => ({
                offerId: p.sku,
                title: p.title,
                description: p.description,
                link: p.url,
                imageLink: p.image_url,
                availability: p.availability === "in_stock" ? "in stock" : p.availability === "out_of_stock" ? "out of stock" : "preorder",
                condition: (p.condition as "new" | "used" | "refurbished"),
                price: { value: String(p.price), currency: p.currency },
                brand: p.brand ?? undefined,
                gtin: p.gtin ?? undefined,
              }))
            );
            skusPushed = result.inserted;
          } else if (platform === "criteo") {
            await upsertCriteoProducts({
              catalogId,
              products: changedSkus.map((p) => ({
                id: p.sku,
                title: p.title,
                description: p.description,
                url: p.url,
                imageUrl: p.image_url,
                price: p.price,
                currency: p.currency,
                availability: p.availability === "in_stock",
                brand: p.brand ?? undefined,
                gtin: p.gtin ?? undefined,
                categoryPath: p.category_name ?? undefined,
              })),
            });
            skusPushed = changedSkus.length;
          }
        } catch (err: unknown) {
          error = err instanceof Error ? err.message : String(err);
          logger.error({ platform, err: error }, "[CATALOG_SYNC_WORKER] platform push error");
        }

        // Record snapshot
        await query(
          `INSERT INTO catalog_snapshots (catalog_id, platform, sku_fingerprints, skus_pushed, error, synced_at)
           VALUES ($1, $2, $3, $4, $5, now())
           ON CONFLICT (catalog_id, platform) DO UPDATE
             SET sku_fingerprints=$3, skus_pushed=$4, error=$5, synced_at=now()`,
          [catalogId, platform, JSON.stringify(currentFingerprints), skusPushed, error]
        );
      }

      logger.info({ catalogId, jobId: job.id }, "[CATALOG_SYNC_WORKER] done");
    },
    { connection: getRedis(), concurrency: 2 }
  );
}
