import { describe, it, expect } from "vitest";

// Delta computation logic extracted for unit testing
// Mirrors the fingerprint logic in catalog-sync.worker.ts

interface Product {
  sku: string;
  price: number;
  availability: string;
  updatedAt: number;
}

function computeFingerprint(p: Product): string {
  return `${p.price}|${p.availability}|${p.updatedAt}`;
}

function computeDelta(
  current: Product[],
  prevFingerprints: Record<string, string>
): { changed: Product[]; unchanged: Product[]; deleted: string[] } {
  const currentSkus = new Set(current.map((p) => p.sku));

  const changed = current.filter((p) => {
    const fp = computeFingerprint(p);
    return !prevFingerprints[p.sku] || prevFingerprints[p.sku] !== fp;
  });

  const unchanged = current.filter((p) => {
    const fp = computeFingerprint(p);
    return prevFingerprints[p.sku] && prevFingerprints[p.sku] === fp;
  });

  const deleted = Object.keys(prevFingerprints).filter((sku) => !currentSkus.has(sku));

  return { changed, unchanged, deleted };
}

const baseProducts: Product[] = [
  { sku: "A001", price: 100, availability: "in_stock", updatedAt: 1000 },
  { sku: "A002", price: 200, availability: "in_stock", updatedAt: 1000 },
  { sku: "A003", price: 300, availability: "out_of_stock", updatedAt: 1000 },
];

describe("differential sync delta computation", () => {
  it("marks all SKUs as changed when no previous snapshot", () => {
    const { changed, unchanged } = computeDelta(baseProducts, {});
    expect(changed).toHaveLength(3);
    expect(unchanged).toHaveLength(0);
  });

  it("marks no SKUs as changed when fingerprints are identical", () => {
    const prev: Record<string, string> = {};
    for (const p of baseProducts) prev[p.sku] = computeFingerprint(p);

    const { changed, unchanged } = computeDelta(baseProducts, prev);
    expect(changed).toHaveLength(0);
    expect(unchanged).toHaveLength(3);
  });

  it("detects price change", () => {
    const prev: Record<string, string> = {};
    for (const p of baseProducts) prev[p.sku] = computeFingerprint(p);

    const updated = baseProducts.map((p) =>
      p.sku === "A001" ? { ...p, price: 150 } : p
    );
    const { changed } = computeDelta(updated, prev);
    expect(changed).toHaveLength(1);
    expect(changed[0].sku).toBe("A001");
  });

  it("detects availability change", () => {
    const prev: Record<string, string> = {};
    for (const p of baseProducts) prev[p.sku] = computeFingerprint(p);

    const updated = baseProducts.map((p) =>
      p.sku === "A002" ? { ...p, availability: "out_of_stock" } : p
    );
    const { changed } = computeDelta(updated, prev);
    expect(changed).toHaveLength(1);
    expect(changed[0].sku).toBe("A002");
  });

  it("detects new SKU as changed", () => {
    const prev: Record<string, string> = {};
    for (const p of baseProducts) prev[p.sku] = computeFingerprint(p);

    const withNew: Product[] = [
      ...baseProducts,
      { sku: "A004", price: 400, availability: "in_stock", updatedAt: 2000 },
    ];
    const { changed } = computeDelta(withNew, prev);
    expect(changed.some((p) => p.sku === "A004")).toBe(true);
  });

  it("detects deleted SKUs", () => {
    const prev: Record<string, string> = {};
    for (const p of baseProducts) prev[p.sku] = computeFingerprint(p);

    const withoutA003 = baseProducts.filter((p) => p.sku !== "A003");
    const { deleted } = computeDelta(withoutA003, prev);
    expect(deleted).toContain("A003");
    expect(deleted).toHaveLength(1);
  });

  it("handles empty product list with previous snapshot", () => {
    const prev = { "A001": "100|in_stock|1000" };
    const { changed, unchanged, deleted } = computeDelta([], prev);
    expect(changed).toHaveLength(0);
    expect(unchanged).toHaveLength(0);
    expect(deleted).toContain("A001");
  });

  it("handles multiple simultaneous changes", () => {
    const prev: Record<string, string> = {};
    for (const p of baseProducts) prev[p.sku] = computeFingerprint(p);

    const updated = baseProducts.map((p) => ({ ...p, price: p.price + 50 }));
    const { changed } = computeDelta(updated, prev);
    expect(changed).toHaveLength(3);
  });

  it("fingerprint is stable for same inputs", () => {
    const p: Product = { sku: "X", price: 999, availability: "in_stock", updatedAt: 12345 };
    expect(computeFingerprint(p)).toBe(computeFingerprint(p));
  });
});
