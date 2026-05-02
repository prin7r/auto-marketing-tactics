import { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { query } from "../lib/db.js";
import { getQueue, QUEUES } from "../lib/queue.js";
import { logger } from "../lib/logger.js";

const SKUSchema = z.object({
  sku: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(""),
  url: z.string().url(),
  imageUrl: z.string().url(),
  price: z.number().positive(),
  currency: z.string().length(3).default("USD"),
  availability: z.enum(["in_stock", "out_of_stock", "preorder"]).default("in_stock"),
  condition: z.enum(["new", "used", "refurbished"]).default("new"),
  brand: z.string().optional(),
  gtin: z.string().optional(),
  categoryId: z.string().optional(),
  categoryName: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

const SyncBodySchema = z.object({
  catalogId: z.string().min(1),
  products: z.array(SKUSchema).min(1).max(10000),
  fullReplace: z.boolean().default(false),
});

export const catalogRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /catalog/sync — upsert SKU set, enqueue differential sync job
  fastify.post("/catalog/sync", async (req, reply) => {
    const apiKey = req.headers["x-api-key"];
    if (apiKey !== process.env.INTERNAL_API_KEY) {
      return reply.status(401).send({ error: "Unauthorized" });
    }

    const parsed = SyncBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Validation failed", details: parsed.error.flatten() });
    }

    const { catalogId, products, fullReplace } = parsed.data;

    // Upsert products into DB
    for (const p of products) {
      await query(
        `INSERT INTO products (sku, catalog_id, title, description, url, image_url, price, currency,
          availability, condition, brand, gtin, category_id, category_name, tags, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::text[],now())
         ON CONFLICT (sku, catalog_id) DO UPDATE SET
           title=$3, description=$4, url=$5, image_url=$6, price=$7, currency=$8,
           availability=$9, condition=$10, brand=$11, gtin=$12, category_id=$13,
           category_name=$14, tags=$15::text[], updated_at=now()`,
        [
          p.sku, catalogId, p.title, p.description, p.url, p.imageUrl,
          p.price, p.currency, p.availability, p.condition,
          p.brand ?? null, p.gtin ?? null, p.categoryId ?? null,
          p.categoryName ?? null, `{${p.tags.join(",")}}`,
        ]
      );
    }

    // If fullReplace, mark products not in this batch as deleted
    if (fullReplace) {
      const skus = products.map((p) => p.sku);
      await query(
        `UPDATE products SET deleted_at = now()
         WHERE catalog_id = $1 AND sku != ALL($2::text[]) AND deleted_at IS NULL`,
        [catalogId, skus]
      );
    }

    // Enqueue differential sync job
    const queue = getQueue(QUEUES.CATALOG_SYNC);
    const job = await queue.add("sync", { catalogId, skuCount: products.length, fullReplace });

    logger.info({ catalogId, skuCount: products.length, jobId: job.id }, "[CATALOG_SYNC] sync job enqueued");

    return reply.status(202).send({ jobId: job.id, catalogId, skuCount: products.length, status: "queued" });
  });

  // GET /catalog/:id/status — per-catalog sync status + platform push state
  fastify.get<{ Params: { id: string } }>("/catalog/:id/status", async (req, reply) => {
    const { id } = req.params;
    const result = await query(
      `SELECT
         COUNT(*) FILTER (WHERE deleted_at IS NULL) AS active_skus,
         COUNT(*) FILTER (WHERE deleted_at IS NOT NULL) AS deleted_skus,
         MAX(updated_at) AS last_updated
       FROM products WHERE catalog_id = $1`,
      [id]
    );
    if (!result.rows[0]) return reply.status(404).send({ error: "Catalog not found" });

    const snaps = await query(
      `SELECT platform, synced_at, skus_pushed, error
       FROM catalog_snapshots WHERE catalog_id = $1 ORDER BY synced_at DESC LIMIT 10`,
      [id]
    );

    return reply.send({
      catalogId: id,
      ...result.rows[0],
      platformSyncs: snaps.rows,
    });
  });
};
