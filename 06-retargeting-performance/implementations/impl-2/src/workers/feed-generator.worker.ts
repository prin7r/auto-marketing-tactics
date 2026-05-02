import { Worker, Job } from "bullmq";
import { getRedis, QUEUES } from "../lib/queue.js";
import { query } from "../lib/db.js";
import { buildYML } from "../clients/yandex-feeds.js";
import { updateFeedUrl } from "../clients/yandex-feeds.js";
import { logger } from "../lib/logger.js";
import { env } from "../config.js";

interface FeedGenJobData {
  platforms?: string[];
}

const PLATFORMS = ["yandex", "google", "meta", "criteo", "admitad"] as const;

/**
 * Feed generator worker — periodically regenerates XML/CSV feeds
 * for DSPs that require a URL (Яндекс.Директ, Criteo, Admitad).
 */
export function startFeedGeneratorWorker(): Worker {
  return new Worker<FeedGenJobData>(
    QUEUES.FEED_GENERATE,
    async (job: Job<FeedGenJobData>) => {
      const platforms = (job.data.platforms ?? [...PLATFORMS]) as typeof PLATFORMS[number][];
      logger.info({ platforms, jobId: job.id }, "[FEED_GENERATOR_WORKER] starting");

      const products = await query<{
        sku: string; title: string; description: string; url: string;
        image_url: string; price: number; currency: string;
        availability: string; brand: string | null; gtin: string | null;
        category_id: string | null; category_name: string | null;
      }>(
        `SELECT sku, title, description, url, image_url, price, currency,
                availability, brand, gtin, category_id, category_name
         FROM products WHERE deleted_at IS NULL ORDER BY sku`
      );

      if (products.rows.length === 0) {
        logger.warn({ jobId: job.id }, "[FEED_GENERATOR_WORKER] no products, skipping");
        return;
      }

      for (const platform of platforms) {
        let content: string;

        if (platform === "yandex") {
          const categories = [
            ...new Map(
              products.rows
                .filter((p) => p.category_id)
                .map((p) => [p.category_id, { id: p.category_id!, name: p.category_name ?? "General" }])
            ).values(),
          ];
          if (categories.length === 0) categories.push({ id: "1", name: "General" });

          const firstCurrency = products.rows[0]?.currency ?? "RUB";
          const offers = products.rows.map((p) => ({
            id: p.sku, url: p.url, price: p.price, currencyId: p.currency,
            categoryId: p.category_id ?? "1", name: p.title,
            description: p.description, picture: p.image_url,
            vendor: p.brand ?? undefined, available: p.availability === "in_stock",
          }));
          content = buildYML(offers, categories, [{ id: firstCurrency, rate: "CBRF" }]);
        } else {
          // Google-compatible RSS2 XML for all other platforms
          const rows = products.rows
            .map((p) => `  <item>
    <g:id>${p.sku}</g:id>
    <g:title><![CDATA[${p.title}]]></g:title>
    <g:description><![CDATA[${p.description}]]></g:description>
    <g:link>${p.url}</g:link>
    <g:image_link>${p.image_url}</g:image_link>
    <g:price>${p.price} ${p.currency}</g:price>
    <g:availability>${p.availability === "in_stock" ? "in stock" : "out of stock"}</g:availability>
    <g:condition>new</g:condition>${p.brand ? `\n    <g:brand><![CDATA[${p.brand}]]></g:brand>` : ""}${p.gtin ? `\n    <g:gtin>${p.gtin}</g:gtin>` : ""}
  </item>`)
            .join("\n");
          content = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${env.SHOP_NAME}</title>
    <link>${env.SHOP_BASE_URL}</link>
    <description>Product feed for ${platform}</description>
${rows}
  </channel>
</rss>`;
        }

        await query(
          `INSERT INTO feed_cache (platform, content, generated_at)
           VALUES ($1, $2, now())
           ON CONFLICT (platform) DO UPDATE SET content=$2, generated_at=now()`,
          [platform, content]
        );
        logger.info({ platform, count: products.rows.length }, "[FEED_GENERATOR_WORKER] feed cached");

        // For Yandex: push updated feed URL to Директ
        if (platform === "yandex") {
          const feedUrl = `${env.SHOP_BASE_URL}/feeds/yandex`;
          try {
            await updateFeedUrl(feedUrl);
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            logger.warn({ err: msg }, "[FEED_GENERATOR_WORKER] Yandex feed URL update failed (non-fatal)");
          }
        }
      }

      logger.info({ jobId: job.id }, "[FEED_GENERATOR_WORKER] done");
    },
    { connection: getRedis(), concurrency: 1 }
  );
}
