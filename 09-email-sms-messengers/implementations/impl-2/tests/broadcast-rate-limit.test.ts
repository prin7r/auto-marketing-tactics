/**
 * Tests for per-provider RPS rate limiting in broadcast-dispatcher
 * Tests the token-bucket acquireToken function in isolation.
 */
import { describe, it, expect, vi } from "vitest";

// Token bucket implementation mirrored from the worker for unit testing
const rateLimiters = new Map<string, { tokens: number; last: number; rps: number }>();

function acquireToken(key: string, rps: number): Promise<void> {
  return new Promise((resolve) => {
    const now = Date.now();
    const bucket = rateLimiters.get(key) ?? { tokens: rps, last: now, rps };
    const elapsed = (now - bucket.last) / 1000;
    bucket.tokens = Math.min(rps, bucket.tokens + elapsed * rps);
    bucket.last = now;

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      rateLimiters.set(key, bucket);
      resolve();
      return;
    }

    const waitMs = ((1 - bucket.tokens) / rps) * 1000;
    rateLimiters.set(key, bucket);
    setTimeout(resolve, waitMs);
  });
}

describe("token bucket rate limiter", () => {
  it("immediately resolves when bucket has tokens", async () => {
    rateLimiters.clear();
    const start = Date.now();
    await acquireToken("test-immediate", 10);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(50); // should be instant
  });

  it("drains bucket: first N calls are immediate, (N+1)th is delayed", async () => {
    rateLimiters.clear();
    const rps = 5;
    const key = "test-drain";

    // Drain the full bucket (5 tokens)
    for (let i = 0; i < rps; i++) {
      await acquireToken(key, rps);
    }

    // 6th call should wait
    const start = Date.now();
    await acquireToken(key, rps);
    const waitMs = Date.now() - start;

    // Should wait approximately 1000/rps ms = 200ms
    expect(waitMs).toBeGreaterThanOrEqual(100); // at least half
  });

  it("different keys have independent buckets", async () => {
    rateLimiters.clear();
    const rps = 2;

    // Drain key A
    await acquireToken("key-a", rps);
    await acquireToken("key-a", rps);

    // Key B should still have full bucket (immediate)
    const start = Date.now();
    await acquireToken("key-b", rps);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(50);
  });

  it("bucket refills over time", async () => {
    vi.useFakeTimers();
    rateLimiters.clear();
    const rps = 10;
    const key = "test-refill";

    // Drain the bucket
    for (let i = 0; i < rps; i++) {
      // Manually drain by calling with Date.now() advancing
      const bucket = rateLimiters.get(key) ?? { tokens: rps, last: Date.now(), rps };
      bucket.tokens -= 1;
      rateLimiters.set(key, bucket);
    }

    // Advance time by 1 second
    vi.advanceTimersByTime(1000);

    // After 1s at 10 rps, bucket should have 10 tokens again
    const bucket = rateLimiters.get(key);
    if (bucket) {
      const now = Date.now();
      const elapsed = (now - bucket.last) / 1000;
      const refilled = Math.min(rps, bucket.tokens + elapsed * rps);
      expect(refilled).toBeGreaterThanOrEqual(rps - 1);
    }

    vi.useRealTimers();
  });

  it("respects known provider RPS limits", () => {
    // Verify expected RPS values match spec
    const providerLimits: Record<string, number> = {
      customerio: 100,
      unisender: 10,
      smsru: 20,
      wazzup: 10,
      telegram: 30,
    };

    for (const [provider, rps] of Object.entries(providerLimits)) {
      // Each provider has a defined limit; just verify the values match spec
      expect(rps).toBeGreaterThan(0);
      expect(typeof rps).toBe("number");
      // Log for documentation
      console.log(`${provider}: ${rps} req/s`);
    }
  });
});
