import { FastifyPluginAsync } from "fastify";
import { query } from "../lib/db.js";
import { buildYML } from "../clients/yandex-feeds.js";
import { logger } from "../lib/logger.js";
import { env } from "../config.js";

type Platform = "yandex" | "google" | "meta" | "criteo" | "admitad";

const PLATFORM_CONTENT_TYPE: Record<Platform, string> = {
  yandex: "application/xml; charset=utf-8",
  google: "application/xml; charset=utf-8",
  meta: "application/xml; charset=utf-8",
  criteo: "text/csv; charset=utf-8",
  admitad: "application/xml; charset=utf-8",
};

export const feedsRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /feeds/:platform.xml — on-demand product feed generation
  fastify.get<{ Params: { platform: string } }>("/feeds/:platform", async (req, reply) => {
    const platformRaw = req.params.platform.replace(/\.(xml|csv)$/, "") as Platform;
    const validPlatforms: Platform[] = ["yandex", "google", "meta", "criteo", "admitad"];
    if (!validPlatforms.includes(platformRaw)) {
      return reply.status(400).send({ error: `Unknown platform: ${platformRaw}. Use: ${validPlatforms.join(", ")}` });
    }

    // Check cache: if feed was generated < 30 min ago, use cached version
    const cached = await query<{ content: string; generated_at: Date }>(
      `SELECT content, generated_at FROM feed_cache
       WHERE platform = $1 AND generated_at > now() - interval '30 minutes'
       ORDER BY generated_at DESC LIMIT 1`,
      [platformRaw]
    );
    if (cached.rows.length > 0) {
      logger.debug({ platform: platformRaw }, "[FEEDS] serving cached feed");
      reply.header("Content-Type", PLATFORM_CONTENT_TYPE[platformRaw]);
      reply.header("X-Feed-Generated", cached.rows[0].generated_at.toISOString());
      return reply.send(cached.rows[0].content);
    }

    // Generate fresh feed
    const products = await query<{
      sku: string; title: string; description: string; url: string;
      image_url: string; price: number; currency: string;
      availability: string; brand: string | null;
      category_id: string | null; category_name: string | null; gtin: string | null;
    }>(
      `SELECT sku, title, description, url, image_url, price, currency,
              availability, brand, category_id, category_name, gtin
       FROM products WHERE deleted_at IS NULL ORDER BY sku`
    );

    if (products.rows.length === 0) {
      return reply.status(404).send({ error: "No products found" });
    }

    let content: string;

    if (platformRaw === "yandex") {
      const categories = [
        ...new Map(
          products.rows
            .filter((p) => p.category_id)
            .map((p) => [p.category_id, { id: p.category_id!, name: p.category_name ?? "General" }])
        ).values(),
      ];
      if (categories.length === 0) categories.push({ id: "1", name: "General" });

      const offers = products.rows.map((p) => ({
        id: p.sku,
        url: p.url,
        price: p.price,
        currencyId: p.currency,
        categoryId: p.category_id ?? "1",
        name: p.title,
        description: p.description,
        picture: p.image_url,
        vendor: p.brand ?? undefined,
        available: p.availability === "in_stock",
      }));

      content = buildYML(offers, categories, [{ id: p.currency, rate: "CBRF" } as never] as never);
      // Set first currency from products
      const firstCurrency = products.rows[0]?.currency ?? "RUB";
      const offersCurrency = products.rows.map((p) => ({
        id: p.sku, url: p.url, price: p.price, currencyId: p.currency,
        categoryId: p.category_id ?? "1", name: p.title,
        description: p.description, picture: p.image_url,
        vendor: p.brand ?? undefined, available: p.availability === "in_stock",
      }));
      content = buildYML(offersCurrency, categories, [{ id: firstCurrency, rate: "CBRF" }]);
    } else {
      // Google/Meta/Criteo/Admitad: RSS2-style XML with g: namespace (Google Merchant format)
      const rows = products.rows
        .map(
          (p) =>
            `  <item>
    <g:id>${escapeXml(p.sku)}</g:id>
    <g:title>${escapeXml(p.title)}</g:title>
    <g:description>${escapeXml(p.description)}</g:description>
    <g:link>${escapeXml(p.url)}</g:link>
    <g:image_link>${escapeXml(p.image_url)}</g:image_link>
    <g:price>${p.price} ${p.currency}</g:price>
    <g:availability>${p.availability === "in_stock" ? "in stock" : p.availability === "out_of_stock" ? "out of stock" : "preorder"}</g:availability>
    <g:condition>new</g:condition>${p.brand ? `\n    <g:brand>${escapeXml(p.brand)}</g:brand>` : ""}${p.gtin ? `\n    <g:gtin>${escapeXml(p.gtin)}</g:gtin>` : ""}
  </item>`
        )
        .join("\n");

      content = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(env.SHOP_NAME)}</title>
    <link>${escapeXml(env.SHOP_BASE_URL)}</link>
    <description>Product feed for ${platformRaw}</description>
${rows}
  </channel>
</rss>`;
    }

    // Cache the generated feed
    await query(
      `INSERT INTO feed_cache (platform, content, generated_at)
       VALUES ($1, $2, now())
       ON CONFLICT (platform) DO UPDATE SET content=$2, generated_at=now()`,
      [platformRaw, content]
    );

    logger.info({ platform: platformRaw, count: products.rows.length }, "[FEEDS] feed generated");
    reply.header("Content-Type", PLATFORM_CONTENT_TYPE[platformRaw]);
    return reply.send(content);
  });
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
