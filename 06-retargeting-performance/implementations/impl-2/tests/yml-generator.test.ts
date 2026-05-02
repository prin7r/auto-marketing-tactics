import { describe, it, expect } from "vitest";
import { generateYML, YMLOffer, YMLShop } from "../src/lib/yml.js";

const baseOffer: YMLOffer = {
  id: "SKU-001",
  url: "https://shop.example.com/product/001",
  price: 1990,
  currencyId: "RUB",
  categoryId: "10",
  name: "Test Product",
  description: "A great product",
  picture: "https://cdn.example.com/001.jpg",
  vendor: "ACME",
  available: true,
};

const baseShop: YMLShop = {
  name: "Test Shop",
  company: "Test Company",
  url: "https://shop.example.com",
  currencies: [{ id: "RUB", rate: "CBRF" }],
  categories: [{ id: "10", name: "Electronics" }],
  offers: [baseOffer],
};

describe("YML generator", () => {
  it("generates valid XML header", () => {
    const yml = generateYML(baseShop);
    expect(yml).toContain('<?xml version="1.0" encoding="UTF-8"');
    expect(yml).toContain("yml_catalog");
    expect(yml).toContain("<shop>");
  });

  it("includes required offer fields: url, price, currencyId, categoryId", () => {
    const yml = generateYML(baseShop);
    expect(yml).toContain("<url>https://shop.example.com/product/001</url>");
    expect(yml).toContain("<price>1990</price>");
    expect(yml).toContain("<currencyId>RUB</currencyId>");
    expect(yml).toContain("<categoryId>10</categoryId>");
  });

  it("includes offer name", () => {
    const yml = generateYML(baseShop);
    expect(yml).toContain("<name>Test Product</name>");
  });

  it("sets available attribute correctly when true", () => {
    const yml = generateYML(baseShop);
    expect(yml).toMatch(/available="true"/);
  });

  it("sets available=false for out-of-stock offer", () => {
    const shop: YMLShop = {
      ...baseShop,
      offers: [{ ...baseOffer, available: false }],
    };
    const yml = generateYML(shop);
    expect(yml).toMatch(/available="false"/);
  });

  it("includes vendor when provided", () => {
    const yml = generateYML(baseShop);
    expect(yml).toContain("<vendor>ACME</vendor>");
  });

  it("includes oldprice when provided", () => {
    const shop: YMLShop = {
      ...baseShop,
      offers: [{ ...baseOffer, oldPrice: 2500 }],
    };
    const yml = generateYML(shop);
    expect(yml).toContain("<oldprice>2500</oldprice>");
  });

  it("omits oldprice when not provided", () => {
    const yml = generateYML(baseShop);
    expect(yml).not.toContain("oldprice");
  });

  it("includes category in <categories> block", () => {
    const yml = generateYML(baseShop);
    expect(yml).toContain("Electronics");
    expect(yml).toMatch(/id="10"/);
  });

  it("includes parent category id when provided", () => {
    const shop: YMLShop = {
      ...baseShop,
      categories: [
        { id: "1", name: "Root" },
        { id: "10", name: "Electronics", parentId: "1" },
      ],
    };
    const yml = generateYML(shop);
    expect(yml).toMatch(/parentId="1"/);
  });

  it("encodes date in yml_catalog attribute", () => {
    const date = new Date("2026-04-18T10:00:00Z");
    const yml = generateYML(baseShop, date);
    expect(yml).toContain("2026-04-18");
  });

  it("handles multiple offers", () => {
    const shop: YMLShop = {
      ...baseShop,
      offers: [
        baseOffer,
        { ...baseOffer, id: "SKU-002", name: "Second Product", price: 4990 },
      ],
    };
    const yml = generateYML(shop);
    expect(yml).toContain("SKU-001");
    expect(yml).toContain("SKU-002");
    expect(yml).toContain("<price>4990</price>");
  });
});
