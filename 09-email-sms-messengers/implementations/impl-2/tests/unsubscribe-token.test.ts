/**
 * Tests for HMAC-signed unsubscribe tokens
 */
import { describe, it, expect, beforeAll } from "vitest";

// Set up required env before importing config
beforeAll(() => {
  process.env.UNSUB_TOKEN_SECRET = "a".repeat(64);
  // Minimal env to satisfy zod schema
  const stub = "stub";
  const stubs = {
    CUSTOMERIO_SITE_ID: stub,
    CUSTOMERIO_API_KEY: stub,
    CUSTOMERIO_APP_API_KEY: stub,
    UNISENDER_KEY: stub,
    MINDBOX_ENDPOINT_ID: stub,
    MINDBOX_SECRET: stub,
    SMSRU_API_ID: stub,
    WAZZUP_KEY: stub,
    WAZZUP_CHANNEL_ID: stub,
    TELEGRAM_BOT_TOKEN: "123456:STUB",
    VAPID_PUBLIC_KEY: stub,
    VAPID_PRIVATE_KEY: stub,
    VAPID_SUBJECT: "mailto:test@example.com",
    APNS_TEAM_ID: stub,
    APNS_KEY_ID: stub,
    APNS_PRIVATE_KEY_BASE64: Buffer.from("stub").toString("base64"),
    APNS_BUNDLE_ID: "com.test.app",
    FCM_SERVICE_ACCOUNT_BASE64: Buffer.from(JSON.stringify({ project_id: "proj" })).toString("base64"),
    DKIM_PRIVATE_KEY_BASE64: Buffer.from("stub").toString("base64"),
    DKIM_DOMAIN: "example.com",
    DATABASE_URL: "postgresql://x:x@localhost:5432/x",
    REDIS_URL: "redis://localhost:6379",
    SERVICE_BASE_URL: "https://example.com",
    UNSUB_TOKEN_SECRET: "a".repeat(64),
  };
  for (const [k, v] of Object.entries(stubs)) {
    process.env[k] = v;
  }
});

// Dynamic import after env is set
const { signUnsubscribeToken, verifyUnsubscribeToken } = await import(
  "../src/lib/unsubscribe-token.js"
);

describe("signUnsubscribeToken", () => {
  it("produces a non-empty token string with a dot separator", () => {
    const token = signUnsubscribeToken({ subscriberId: "user-123", channel: "email" });
    expect(token).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it("produces different tokens for different subscribers", () => {
    const t1 = signUnsubscribeToken({ subscriberId: "user-1", channel: "email" });
    const t2 = signUnsubscribeToken({ subscriberId: "user-2", channel: "email" });
    expect(t1).not.toBe(t2);
  });

  it("produces different tokens for different channels", () => {
    const t1 = signUnsubscribeToken({ subscriberId: "user-1", channel: "email" });
    const t2 = signUnsubscribeToken({ subscriberId: "user-1", channel: "sms" });
    expect(t1).not.toBe(t2);
  });
});

describe("verifyUnsubscribeToken", () => {
  it("round-trips: sign then verify returns original payload", () => {
    const original = { subscriberId: "user-abc", channel: "email" } as const;
    const token = signUnsubscribeToken(original);
    const result = verifyUnsubscribeToken(token);
    expect(result).toEqual(original);
  });

  it("returns null for an invalid token (tampered payload)", () => {
    const token = signUnsubscribeToken({ subscriberId: "user-x", channel: "all" });
    // Flip one character in the payload portion
    const [payload, sig] = token.split(".");
    const tampered = payload!.slice(0, -1) + (payload!.slice(-1) === "A" ? "B" : "A") + "." + sig;
    expect(verifyUnsubscribeToken(tampered)).toBeNull();
  });

  it("returns null for a token with a tampered signature", () => {
    const token = signUnsubscribeToken({ subscriberId: "user-y", channel: "sms" });
    const [payload, sig] = token.split(".");
    const tamperedSig = sig!.slice(0, -1) + (sig!.slice(-1) === "Z" ? "A" : "Z");
    expect(verifyUnsubscribeToken(`${payload}.${tamperedSig}`)).toBeNull();
  });

  it("returns null for a completely malformed token", () => {
    expect(verifyUnsubscribeToken("not-a-valid-token")).toBeNull();
    expect(verifyUnsubscribeToken("")).toBeNull();
    expect(verifyUnsubscribeToken("onlyone")).toBeNull();
  });

  it("correctly extracts all supported channel values", () => {
    const channels = ["email", "sms", "push", "telegram", "whatsapp", "all"] as const;
    for (const channel of channels) {
      const token = signUnsubscribeToken({ subscriberId: "user-multi", channel });
      const result = verifyUnsubscribeToken(token);
      expect(result?.channel).toBe(channel);
    }
  });
});
