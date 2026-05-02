#!/usr/bin/env deno run --allow-net --allow-env --allow-read --allow-write
/**
 * Яндекс.Маркет YML Generator
 *
 * Generates a valid Yandex Market Language (YML) feed from normalized
 * catalog_products records. Called by n8n Workflow 1 (catalog sync).
 *
 * Spec: https://yandex.ru/support/partnermarket/yml/about.html
 * Required fields: id, url, price, currencyId, categoryId, picture, name
 *
 * Usage:
 *   deno run --allow-net --allow-env --allow-write ai-scripts/yml-builder.ts \
 *     --input='[...products JSON...]' --output=/tmp/yandex-market.yml
 *   # OR read from stdin:
 *   echo '[...]' | deno run ... ai-scripts/yml-builder.ts --output=/tmp/feed.yml
 *   # Validate only:
 *   deno run ... ai-scripts/yml-builder.ts --validate --input='...'
 */

import { parseArgs } from "https://deno.land/std@0.224.0/cli/parse_args.ts";

interface CatalogProduct {
  shopify_product_id: string;
  shopify_variant_id: string;
  sku: string;
  title: string;
  description: string;
  brand: string;
  category: string;
  price_usd: number;
  sale_price_usd?: number | null;
  availability: "in stock" | "out of stock";
  inventory_qty: number;
  image_url: string;
  product_url: string;
  gtin?: string | null;
  weight_kg?: number | null;
}

interface YmlOffer {
  id: string;
  url: string;
  price: number;
  oldprice?: number;
  currencyId: string;
  categoryId: string;
  picture: string;
  name: string;
  description: string;
  vendor?: string;
  vendorCode?: string;
  barcode?: string;
  weight?: number;
  available: boolean;
}

// Category mapping: Shopify product_type → Yandex Market category hierarchy
const CATEGORY_MAP: Record<string, { id: string; name: string }> = {
  "Clothing": { id: "101", name: "Одежда" },
  "Shoes": { id: "102", name: "Обувь" },
  "Electronics": { id: "201", name: "Электроника" },
  "Phones": { id: "202", name: "Телефоны" },
  "Computers": { id: "203", name: "Компьютеры" },
  "Home & Garden": { id: "301", name: "Дом и сад" },
  "Sports": { id: "401", name: "Спорт и отдых" },
  "Beauty": { id: "501", name: "Красота и здоровье" },
  "Toys": { id: "601", name: "Игрушки" },
  "Books": { id: "701", name: "Книги" },
  "General": { id: "999", name: "Прочее" },
};

// Exchange rate placeholder — in production, fetch from CBR API
// TODO: verify current CBR rate at launch
const USD_TO_RUB = parseFloat(Deno.env.get("USD_TO_RUB") || "90");

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function productToOffer(product: CatalogProduct): YmlOffer {
  const cat = CATEGORY_MAP[product.category] || CATEGORY_MAP["General"];
  const priceRub = Math.round(product.price_usd * USD_TO_RUB);
  const oldPriceRub = product.sale_price_usd
    ? Math.round(product.sale_price_usd * USD_TO_RUB)
    : undefined;

  return {
    id: `${product.shopify_variant_id}`,
    url: product.product_url,
    price: priceRub,
    ...(oldPriceRub && oldPriceRub > priceRub ? { oldprice: oldPriceRub } : {}),
    currencyId: "RUR",
    categoryId: cat.id,
    picture: product.image_url,
    name: product.title,
    description: product.description.substring(0, 3000),
    ...(product.brand ? { vendor: product.brand } : {}),
    ...(product.sku ? { vendorCode: product.sku } : {}),
    ...(product.gtin ? { barcode: product.gtin } : {}),
    ...(product.weight_kg ? { weight: product.weight_kg } : {}),
    available: product.availability === "in stock",
  };
}

function buildYml(products: CatalogProduct[], shopName: string, shopUrl: string): string {
  const now = new Date().toISOString();

  // Collect unique categories
  const usedCategories = new Set<string>();
  const offers = products
    .filter((p) => p.price_usd > 0 && p.image_url && p.product_url)
    .map((p) => {
      const offer = productToOffer(p);
      const cat = CATEGORY_MAP[p.category] || CATEGORY_MAP["General"];
      usedCategories.add(JSON.stringify(cat));
      return offer;
    });

  const categoriesXml = Array.from(usedCategories)
    .map((catJson) => {
      const cat = JSON.parse(catJson) as { id: string; name: string };
      return `      <category id="${cat.id}">${escapeXml(cat.name)}</category>`;
    })
    .join("\n");

  const currenciesXml = `
      <currency id="RUR" rate="1"/>
      <currency id="USD" rate="${USD_TO_RUB}"/>`;

  const offersXml = offers
    .map((offer) => {
      const availAttr = offer.available ? 'available="true"' : 'available="false"';
      return `
      <offer id="${escapeXml(offer.id)}" ${availAttr}>
        <url>${escapeXml(offer.url)}</url>
        <price>${offer.price}</price>
        ${offer.oldprice ? `<oldprice>${offer.oldprice}</oldprice>` : ""}
        <currencyId>${offer.currencyId}</currencyId>
        <categoryId>${offer.categoryId}</categoryId>
        <picture>${escapeXml(offer.picture)}</picture>
        <name>${escapeXml(offer.name)}</name>
        <description><![CDATA[${offer.description}]]></description>
        ${offer.vendor ? `<vendor>${escapeXml(offer.vendor)}</vendor>` : ""}
        ${offer.vendorCode ? `<vendorCode>${escapeXml(offer.vendorCode)}</vendorCode>` : ""}
        ${offer.barcode ? `<barcode>${escapeXml(offer.barcode)}</barcode>` : ""}
        ${offer.weight ? `<weight>${offer.weight}</weight>` : ""}
        <delivery>true</delivery>
        <pickup>false</pickup>
        <store>false</store>
        <adult>false</adult>
        <age unit="year">0</age>
      </offer>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE yml_catalog SYSTEM "shops.dtd">
<yml_catalog date="${now}">
  <shop>
    <name>${escapeXml(shopName)}</name>
    <company>${escapeXml(shopName)}</company>
    <url>${escapeXml(shopUrl)}</url>
    <currencies>${currenciesXml}
    </currencies>
    <categories>
${categoriesXml}
    </categories>
    <delivery-options>
      <option cost="0" days="3-7"/>
    </delivery-options>
    <offers>
${offersXml}
    </offers>
  </shop>
</yml_catalog>`;
}

function validateYml(products: CatalogProduct[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  products.forEach((p, idx) => {
    if (!p.shopify_variant_id) errors.push(`[${idx}] missing shopify_variant_id`);
    if (!p.product_url) errors.push(`[${idx}] missing product_url`);
    if (!p.price_usd || p.price_usd <= 0) errors.push(`[${idx}] invalid price_usd: ${p.price_usd}`);
    if (!p.image_url) errors.push(`[${idx}] missing image_url`);
    if (!p.title) errors.push(`[${idx}] missing title`);
    if (!p.category) errors.push(`[${idx}] missing category`);
  });

  return { valid: errors.length === 0, errors };
}

// ─── Main ────────────────────────────────────────────────────────────────────

const args = parseArgs(Deno.args, {
  string: ["input", "output"],
  boolean: ["validate", "help"],
});

if (args.help) {
  console.log("Usage: yml-builder.ts --input='[...]' --output=/tmp/feed.yml [--validate]");
  Deno.exit(0);
}

let rawInput = args.input;
if (!rawInput) {
  // Read from stdin if no --input flag
  const decoder = new TextDecoder();
  const inputBytes = new Uint8Array(1024 * 1024 * 10); // 10MB max
  let bytesRead = 0;
  const stdinFile = Deno.stdin;
  // deno-lint-ignore no-deprecated-deno-api
  bytesRead = await Deno.read(stdinFile.rid, inputBytes) ?? 0;
  rawInput = decoder.decode(inputBytes.subarray(0, bytesRead)).trim();
}

if (!rawInput) {
  console.error("No input provided. Use --input='[...]' or pipe via stdin.");
  Deno.exit(1);
}

let products: CatalogProduct[];
try {
  products = JSON.parse(rawInput);
  if (!Array.isArray(products)) throw new Error("Input must be a JSON array");
} catch (e) {
  console.error(`Failed to parse input JSON: ${e.message}`);
  Deno.exit(1);
}

const validation = validateYml(products);
if (!validation.valid) {
  console.warn(`[YML_BUILDER_WARN] Validation issues (${validation.errors.length}):`);
  validation.errors.slice(0, 20).forEach((e) => console.warn("  " + e));
  if (validation.errors.length > 20) {
    console.warn(`  ... and ${validation.errors.length - 20} more`);
  }
}

if (args.validate) {
  console.log(JSON.stringify({ valid: validation.valid, errorCount: validation.errors.length }));
  Deno.exit(validation.valid ? 0 : 1);
}

const shopName = Deno.env.get("STORE_NAME") || "My Store";
const shopUrl = `https://${Deno.env.get("SHOPIFY_STORE_DOMAIN") || "example.com"}`;

const yml = buildYml(products, shopName, shopUrl);

if (args.output) {
  await Deno.writeTextFile(args.output, yml, { create: true });
  console.log(`[YML_BUILDER] Written ${products.length} offers to ${args.output}`);
} else {
  console.log(yml);
}
