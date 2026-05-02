import { XMLBuilder } from "fast-xml-parser";

export interface YMLOffer {
  id: string;
  url: string;
  price: number;
  currencyId: string;
  categoryId: string;
  name: string;
  description?: string;
  picture?: string;
  vendor?: string;
  vendorCode?: string;
  available: boolean;
  oldPrice?: number;
  barcode?: string;
  sales_notes?: string;
}

export interface YMLShop {
  name: string;
  company: string;
  url: string;
  currencies: Array<{ id: string; rate: number | "CBRF" | "CBR" }>;
  categories: Array<{ id: string; name: string; parentId?: string }>;
  offers: YMLOffer[];
}

/**
 * Generates a Яндекс.Маркет YML feed.
 * Spec: https://yandex.ru/support/partnermarket/export/yml.html
 */
export function generateYML(shop: YMLShop, date: Date = new Date()): string {
  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    format: true,
    indentBy: "  ",
  });

  const currencies = shop.currencies.map((c) => ({
    currency: { "@_id": c.id, "@_rate": String(c.rate) },
  }));

  const categories = shop.categories.map((c) => {
    const cat: Record<string, unknown> = {
      "#text": c.name,
      "@_id": c.id,
    };
    if (c.parentId) cat["@_parentId"] = c.parentId;
    return { category: cat };
  });

  const offers = shop.offers.map((o) => {
    const offer: Record<string, unknown> = {
      "@_id": o.id,
      "@_available": o.available ? "true" : "false",
      url: o.url,
      price: o.price,
      currencyId: o.currencyId,
      categoryId: o.categoryId,
      name: o.name,
    };
    if (o.oldPrice !== undefined) offer["oldprice"] = o.oldPrice;
    if (o.picture) offer["picture"] = o.picture;
    if (o.description) offer["description"] = `<![CDATA[${o.description}]]>`;
    if (o.vendor) offer["vendor"] = o.vendor;
    if (o.vendorCode) offer["vendorCode"] = o.vendorCode;
    if (o.barcode) offer["barcode"] = o.barcode;
    if (o.sales_notes) offer["sales_notes"] = o.sales_notes;
    return { offer };
  });

  const dateStr = date.toISOString().replace("T", " ").substring(0, 19);

  const xml = builder.build({
    "?xml": { "@_version": "1.0", "@_encoding": "UTF-8" },
    yml_catalog: {
      "@_date": dateStr,
      shop: {
        name: shop.name,
        company: shop.company,
        url: shop.url,
        currencies: currencies,
        categories: categories,
        offers: offers,
      },
    },
  });

  return xml;
}
