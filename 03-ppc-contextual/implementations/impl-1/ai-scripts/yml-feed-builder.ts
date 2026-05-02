/**
 * yml-feed-builder.ts
 * Product catalog → valid YML XML feed for Яндекс.Маркет / Яндекс.Директ.
 *
 * YML spec: https://yandex.ru/support/market/export/yml.html
 * TODO: verify — check current YML spec version on Яндекс.Маркет docs (2026)
 *
 * Supported offer types: simple (vendor.model), book, audio-book, artist.title, tour, event-ticket
 * This builder focuses on the most common "simple" offer type for retail e-commerce.
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface YmlShopConfig {
  name: string;           // Human-readable shop name, max 20 chars
  company: string;        // Legal entity name
  url: string;            // Shop homepage URL (https)
  platform?: string;      // e-commerce platform name (optional)
  version?: string;       // platform version (optional)
  agency?: string;        // agency name if applicable
  email?: string;         // shop email
  currencies: YmlCurrency[];
  categories: YmlCategory[];
  deliveryOptions?: YmlDeliveryOption[];
  pickupOptions?: YmlPickupOption[];
  enableAutoDiscounts?: boolean;
}

export interface YmlCurrency {
  id: "RUB" | "USD" | "EUR" | "UAH" | "KZT" | "BYR";
  rate: "1" | "CBRF" | "CB" | number;  // 1 for base, CBRF/CB for Яндекс rate, or fixed number
  plus?: number;  // markup percentage over rate
}

export interface YmlCategory {
  id: string;
  name: string;
  parentId?: string;
}

export interface YmlDeliveryOption {
  cost: number;        // delivery cost in base currency
  days: string;        // e.g. "1-3", "5", "0"
  orderBefore?: number; // hour of day (0-23) before which order qualifies for this delivery
}

export interface YmlPickupOption {
  cost: number;
  days: string;
  orderBefore?: number;
}

export interface YmlOffer {
  id: string;              // unique offer identifier
  available: boolean;
  bid?: number;            // optional bid in YML (kopecks), TODO: verify if still used
  url: string;
  price: number;
  oldPrice?: number;
  priceFrom?: boolean;     // if price is "from" (для диапазонов цен)
  currencyId: string;
  categoryId: string;
  picture: string;         // primary image URL
  additionalPictures?: string[]; // up to 9 additional
  delivery?: boolean;
  pickup?: boolean;
  deliveryOptions?: YmlDeliveryOption[];
  name: string;
  vendor?: string;
  vendorCode?: string;
  model?: string;
  description?: string;
  salesNotes?: string;     // special conditions, max 50 chars
  manufacturerWarranty?: boolean;
  countryOfOrigin?: string;
  barcode?: string | string[];   // EAN/UPC/GTIN
  params?: Array<{ name: string; value: string; unit?: string }>;
  condition?: { type: "likenew" | "used"; reason?: string; quality?: "perfect" | "good" | "bad" };
  downloadable?: boolean;
  adult?: boolean;
  age?: { unit: "year" | "month"; value: number };
  weight?: number;         // kg
  dimensions?: { length: number; width: number; height: number }; // cm
}

// ─── XML escaping ─────────────────────────────────────────────────────────────

function escXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cdata(value: string): string {
  // CDATA is used for description to allow HTML content
  // Sanitize: remove ]]> sequences that would break CDATA
  return `<![CDATA[${value.replace(/]]>/g, "]]&gt;")}]]>`;
}

// ─── Category tree builder ────────────────────────────────────────────────────

function buildCategoriesXml(categories: YmlCategory[], indent = "    "): string {
  return categories
    .map((cat) => {
      const parentAttr = cat.parentId ? ` parentId="${escXml(cat.parentId)}"` : "";
      return `${indent}<category id="${escXml(cat.id)}"${parentAttr}>${escXml(cat.name)}</category>`;
    })
    .join("\n");
}

// ─── Delivery options builder ─────────────────────────────────────────────────

function buildDeliveryOption(opt: YmlDeliveryOption, tag = "option"): string {
  const orderBefore = opt.orderBefore != null ? ` order-before="${opt.orderBefore}"` : "";
  return `<${tag} cost="${opt.cost}" days="${escXml(opt.days)}"${orderBefore}/>`;
}

// ─── Offer builder ────────────────────────────────────────────────────────────

function buildOfferXml(offer: YmlOffer, indent = "  "): string {
  const lines: string[] = [];
  const i = indent;
  const i2 = indent + "  ";

  const availAttr = offer.available ? "true" : "false";
  const bidAttr = offer.bid != null ? ` bid="${offer.bid}"` : "";
  lines.push(`${i}<offer id="${escXml(offer.id)}" available="${availAttr}"${bidAttr}>`);

  lines.push(`${i2}<url>${escXml(offer.url)}</url>`);
  lines.push(`${i2}<price${offer.priceFrom ? ' from="true"' : ""}>${offer.price.toFixed(2)}</price>`);

  if (offer.oldPrice != null) {
    lines.push(`${i2}<oldprice>${offer.oldPrice.toFixed(2)}</oldprice>`);
  }

  lines.push(`${i2}<currencyId>${escXml(offer.currencyId)}</currencyId>`);
  lines.push(`${i2}<categoryId>${escXml(offer.categoryId)}</categoryId>`);
  lines.push(`${i2}<picture>${escXml(offer.picture)}</picture>`);

  (offer.additionalPictures || []).slice(0, 9).forEach((pic) => {
    lines.push(`${i2}<picture>${escXml(pic)}</picture>`);
  });

  if (offer.delivery != null) {
    lines.push(`${i2}<delivery>${offer.delivery}</delivery>`);
  }
  if (offer.pickup != null) {
    lines.push(`${i2}<pickup>${offer.pickup}</pickup>`);
  }

  if (offer.deliveryOptions && offer.deliveryOptions.length > 0) {
    lines.push(`${i2}<delivery-options>`);
    offer.deliveryOptions.forEach((opt) => {
      lines.push(`${i2}  ${buildDeliveryOption(opt)}`);
    });
    lines.push(`${i2}</delivery-options>`);
  }

  lines.push(`${i2}<name>${escXml(offer.name)}</name>`);

  if (offer.vendor) lines.push(`${i2}<vendor>${escXml(offer.vendor)}</vendor>`);
  if (offer.vendorCode) lines.push(`${i2}<vendorCode>${escXml(offer.vendorCode)}</vendorCode>`);
  if (offer.model) lines.push(`${i2}<model>${escXml(offer.model)}</model>`);

  if (offer.description) {
    lines.push(`${i2}<description>${cdata(offer.description)}</description>`);
  }

  if (offer.salesNotes) {
    const notes = offer.salesNotes.slice(0, 50);
    lines.push(`${i2}<sales_notes>${escXml(notes)}</sales_notes>`);
  }

  if (offer.manufacturerWarranty != null) {
    lines.push(`${i2}<manufacturer_warranty>${offer.manufacturerWarranty}</manufacturer_warranty>`);
  }

  if (offer.countryOfOrigin) {
    lines.push(`${i2}<country_of_origin>${escXml(offer.countryOfOrigin)}</country_of_origin>`);
  }

  const barcodes = Array.isArray(offer.barcode) ? offer.barcode : offer.barcode ? [offer.barcode] : [];
  barcodes.forEach((bc) => lines.push(`${i2}<barcode>${escXml(bc)}</barcode>`));

  (offer.params || []).forEach((p) => {
    const unit = p.unit ? ` unit="${escXml(p.unit)}"` : "";
    lines.push(`${i2}<param name="${escXml(p.name)}"${unit}>${escXml(p.value)}</param>`);
  });

  if (offer.condition) {
    const quality = offer.condition.quality ? ` quality="${offer.condition.quality}"` : "";
    lines.push(`${i2}<condition type="${offer.condition.type}"${quality}>`);
    if (offer.condition.reason) {
      lines.push(`${i2}  <reason>${escXml(offer.condition.reason)}</reason>`);
    }
    lines.push(`${i2}</condition>`);
  }

  if (offer.downloadable) lines.push(`${i2}<downloadable>true</downloadable>`);
  if (offer.adult) lines.push(`${i2}<adult>true</adult>`);

  if (offer.age) {
    lines.push(`${i2}<age unit="${offer.age.unit}">${offer.age.value}</age>`);
  }

  if (offer.weight != null) {
    lines.push(`${i2}<weight>${offer.weight.toFixed(3)}</weight>`);
  }

  if (offer.dimensions) {
    const { length, width, height } = offer.dimensions;
    lines.push(`${i2}<dimensions>${length}/${width}/${height}</dimensions>`);
  }

  lines.push(`${i}</offer>`);
  return lines.join("\n");
}

// ─── Main feed builder ────────────────────────────────────────────────────────

export interface BuildFeedOptions {
  shop: YmlShopConfig;
  offers: YmlOffer[];
  /** Override the date string in yml_catalog; defaults to current datetime */
  dateOverride?: string;
}

export interface FeedBuildResult {
  xml: string;
  totalOffers: number;
  availableOffers: number;
  skippedOffers: number;
  warnings: string[];
  generatedAt: string;
}

export function buildYmlFeed(options: BuildFeedOptions): FeedBuildResult {
  const { shop, offers } = options;
  const warnings: string[] = [];
  const now = options.dateOverride || new Date().toISOString().replace("T", " ").slice(0, 19);

  // Validate shop name length
  if (shop.name.length > 20) {
    warnings.push(`shop.name exceeds 20 chars (${shop.name.length}); Яндекс.Маркет may reject`);
  }

  // Validate offers
  const validOffers: YmlOffer[] = [];
  let skipped = 0;

  for (const offer of offers) {
    if (!offer.id || !offer.url || !offer.name || !offer.price || !offer.categoryId || !offer.picture) {
      warnings.push(`Offer ${offer.id || "?"} skipped: missing required field`);
      skipped++;
      continue;
    }
    if (offer.price <= 0) {
      warnings.push(`Offer ${offer.id} skipped: invalid price ${offer.price}`);
      skipped++;
      continue;
    }
    if (!offer.picture.startsWith("http")) {
      warnings.push(`Offer ${offer.id}: picture URL does not start with http`);
    }
    validOffers.push(offer);
  }

  // Build currencies section
  const currenciesXml = shop.currencies
    .map((c) => `      <currency id="${c.id}" rate="${c.rate}"${c.plus ? ` plus="${c.plus}"` : ""}/>`)
    .join("\n");

  // Build delivery options
  const deliveryXml = shop.deliveryOptions && shop.deliveryOptions.length > 0
    ? `    <delivery-options>\n${shop.deliveryOptions.map((o) => `      ${buildDeliveryOption(o)}`).join("\n")}\n    </delivery-options>`
    : "";

  const pickupXml = shop.pickupOptions && shop.pickupOptions.length > 0
    ? `    <pickup-options>\n${shop.pickupOptions.map((o) => `      ${buildDeliveryOption(o, "option")}`).join("\n")}\n    </pickup-options>`
    : "";

  const autoDiscounts = shop.enableAutoDiscounts
    ? "    <enable_auto_discounts>true</enable_auto_discounts>"
    : "";

  const offersXml = validOffers.map((o) => buildOfferXml(o, "      ")).join("\n");

  const xml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE yml_catalog SYSTEM "shops.dtd">`,
    `<yml_catalog date="${escXml(now)}">`,
    `  <shop>`,
    `    <name>${escXml(shop.name)}</name>`,
    `    <company>${escXml(shop.company)}</company>`,
    `    <url>${escXml(shop.url)}</url>`,
    shop.platform ? `    <platform>${escXml(shop.platform)}</platform>` : "",
    shop.agency ? `    <agency>${escXml(shop.agency)}</agency>` : "",
    shop.email ? `    <email>${escXml(shop.email)}</email>` : "",
    `    <currencies>`,
    currenciesXml,
    `    </currencies>`,
    `    <categories>`,
    buildCategoriesXml(shop.categories, "      "),
    `    </categories>`,
    deliveryXml,
    pickupXml,
    autoDiscounts,
    `    <offers>`,
    offersXml,
    `    </offers>`,
    `  </shop>`,
    `</yml_catalog>`,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    xml,
    totalOffers: offers.length,
    availableOffers: validOffers.filter((o) => o.available).length,
    skippedOffers: skipped,
    warnings,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Validate a built YML feed string for common issues.
 * Does not parse the full XML — lightweight string-based checks.
 */
export function validateFeed(xml: string): { valid: boolean; issues: string[] } {
  const issues: string[] = [];

  if (!xml.includes("<?xml version")) issues.push("Missing XML declaration");
  if (!xml.includes("<yml_catalog")) issues.push("Missing yml_catalog root element");
  if (!xml.includes("<shop>")) issues.push("Missing shop element");
  if (!xml.includes("<offers>")) issues.push("Missing offers element");
  if (!xml.includes("<currencies>")) issues.push("Missing currencies element");
  if (!xml.includes("<categories>")) issues.push("Missing categories element");

  // Check for obvious XML breakage
  const openTags = (xml.match(/<offer /g) || []).length;
  const closeTags = (xml.match(/<\/offer>/g) || []).length;
  if (openTags !== closeTags) {
    issues.push(`Offer tag mismatch: ${openTags} open, ${closeTags} close`);
  }

  return { valid: issues.length === 0, issues };
}
