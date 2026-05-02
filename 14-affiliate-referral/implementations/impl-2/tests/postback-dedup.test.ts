import { describe, it, expect, beforeAll, afterAll } from "vitest";

/**
 * Tests for click_id idempotency / postback deduplication logic.
 *
 * We test the dedup logic in isolation — no real Redis or DB needed.
 * The pattern is: set a key on first call (NX), return null on second call.
 */

// ── Mock Redis ────────────────────────────────────────────────────────────────
class MockRedis {
  private store: Map<string, string> = new Map();

  async set(
    key: string,
    value: string,
    exMode?: string,
    exVal?: number,
    nxMode?: string
  ): Promise<string | null> {
    if (nxMode === "NX") {
      if (this.store.has(key)) return null;
      this.store.set(key, value);
      return "OK";
    }
    this.store.set(key, value);
    return "OK";
  }

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async del(key: string): Promise<number> {
    return this.store.delete(key) ? 1 : 0;
  }

  clear() {
    this.store.clear();
  }
}

// ── Deduplicated postback processor (mirrors conversions route logic) ─────────
async function processPostback(
  redis: MockRedis,
  network: string,
  clickId: string
): Promise<{ status: "processed" | "duplicate" }> {
  const dedupKey = `postback:dedup:${network}:${clickId}`;
  const result = await redis.set(dedupKey, "1", "EX", 86400 * 30, undefined);
  if (result === null) {
    // NX returned null → already exists
    return { status: "duplicate" };
  }
  // First time — would proceed with DB insert in real code
  return { status: "processed" };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

let redis: MockRedis;

beforeAll(() => {
  redis = new MockRedis();
});

afterAll(() => {
  redis.clear();
});

describe("postback deduplication — click_id idempotency", () => {
  it("processes a new click_id successfully", async () => {
    const result = await processPostback(redis, "impact", "click_abc_001");
    expect(result.status).toBe("processed");
  });

  it("deduplicates the same click_id on second call", async () => {
    const clickId = "click_abc_002";
    const first = await processPostback(redis, "impact", clickId);
    const second = await processPostback(redis, "impact", clickId);
    expect(first.status).toBe("processed");
    expect(second.status).toBe("duplicate");
  });

  it("same click_id on different networks are treated independently", async () => {
    const clickId = "shared_click_003";
    const impactResult = await processPostback(redis, "impact", clickId);
    const admitadResult = await processPostback(redis, "admitad", clickId);
    expect(impactResult.status).toBe("processed");
    expect(admitadResult.status).toBe("processed");
  });

  it("multiple different click_ids all process successfully", async () => {
    const ids = ["cl_001", "cl_002", "cl_003", "cl_004", "cl_005"];
    const results = await Promise.all(
      ids.map((id) => processPostback(redis, "partnerstack", id))
    );
    expect(results.every((r) => r.status === "processed")).toBe(true);
  });

  it("repeated same click_id always returns duplicate after first", async () => {
    const clickId = "repeat_click_777";
    await processPostback(redis, "everflow", clickId);
    for (let i = 0; i < 5; i++) {
      const result = await processPostback(redis, "everflow", clickId);
      expect(result.status).toBe("duplicate");
    }
  });

  it("handles high-concurrency scenario without double-processing", async () => {
    const clickId = "concurrent_click_999";
    const concurrentCalls = 10;
    const results = await Promise.all(
      Array.from({ length: concurrentCalls }, () =>
        processPostback(redis, "where_is", clickId)
      )
    );
    const processedCount = results.filter((r) => r.status === "processed").length;
    const duplicateCount = results.filter((r) => r.status === "duplicate").length;
    // Exactly one should succeed; rest are duplicates
    expect(processedCount).toBe(1);
    expect(duplicateCount).toBe(concurrentCalls - 1);
  });
});

describe("dedup key scoping", () => {
  it("dedup key format is network-scoped", async () => {
    // Verify keys don't bleed between networks
    const clickId = "scope_test_001";
    const r1 = await processPostback(redis, "impact", clickId);
    const r2 = await processPostback(redis, "impact", clickId);
    const r3 = await processPostback(redis, "admitad", clickId);
    const r4 = await processPostback(redis, "admitad", clickId);

    expect(r1.status).toBe("processed");
    expect(r2.status).toBe("duplicate");
    expect(r3.status).toBe("processed");  // different network = new key
    expect(r4.status).toBe("duplicate");
  });
});
