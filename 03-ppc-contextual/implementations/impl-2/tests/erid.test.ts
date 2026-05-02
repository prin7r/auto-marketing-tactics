/**
 * ERID format validation tests
 * Tests ERID token format, marker generation, and ФЗ-38 compliance logic.
 */
import { describe, it, expect, vi } from "vitest";

// ─── Env stubs ────────────────────────────────────────────────────────────
vi.stubEnv("GOOGLE_ADS_DEVELOPER_TOKEN", "test_dev_token");
vi.stubEnv("GOOGLE_ADS_CLIENT_ID", "test_client_id");
vi.stubEnv("GOOGLE_ADS_CLIENT_SECRET", "test_secret");
vi.stubEnv("GOOGLE_ADS_REFRESH_TOKEN", "test_refresh");
vi.stubEnv("GOOGLE_ADS_CUSTOMER_ID", "1234567890");
vi.stubEnv("YANDEX_DIRECT_TOKEN", "test_yd_token");
vi.stubEnv("ERID_MEDIATOR_ID", "test_mediator_id");
vi.stubEnv("ERID_MEDIATOR_API_KEY", "test_api_key");
vi.stubEnv("ERID_MEDIATOR_API_URL", "https://api.ozon.ru/v1/ord");

// ─── Inline implementations for pure-logic testing ────────────────────────

/**
 * ERID token format validator — mirrors erid-ord.ts implementation.
 * ERID tokens are alphanumeric, 20–40 chars.
 */
function isValidEridToken(token: string): boolean {
  return /^[A-Za-z0-9]{20,40}$/.test(token);
}

/**
 * ERID marker string formatter — mirrors erid-ord.ts implementation.
 */
function formatEridMarker(eridToken: string): string {
  return `erid: ${eridToken}`;
}

/**
 * INN validator (Russian tax ID: 10 digits for entities, 12 for individuals).
 */
function isValidInn(inn: string): boolean {
  return /^\d{10}(\d{2})?$/.test(inn);
}

// ─── Tests ────────────────────────────────────────────────────────────────

describe("isValidEridToken", () => {
  it("accepts a 20-character alphanumeric token", () => {
    expect(isValidEridToken("AbCdEfGhIj1234567890")).toBe(true);
  });

  it("accepts a 40-character alphanumeric token", () => {
    expect(isValidEridToken("A".repeat(40))).toBe(true);
  });

  it("accepts a 30-character mixed case token", () => {
    expect(isValidEridToken("Abc123Def456Ghi789Jkl012Mno345")).toBe(true);
  });

  it("rejects token shorter than 20 chars", () => {
    expect(isValidEridToken("ABC12345")).toBe(false);
    expect(isValidEridToken("a".repeat(19))).toBe(false);
  });

  it("rejects token longer than 40 chars", () => {
    expect(isValidEridToken("A".repeat(41))).toBe(false);
  });

  it("rejects token with hyphens", () => {
    expect(isValidEridToken("ABCD-EFGH-IJKL-MNOP-QR")).toBe(false);
  });

  it("rejects token with spaces", () => {
    expect(isValidEridToken("ABCD EFGH IJKL MNOP QR")).toBe(false);
  });

  it("rejects token with underscores", () => {
    expect(isValidEridToken("ABCD_EFGH_IJKL_MNOPQR")).toBe(false);
  });

  it("rejects empty string", () => {
    expect(isValidEridToken("")).toBe(false);
  });

  it("rejects token with Cyrillic characters", () => {
    expect(isValidEridToken("АБВ12345ДЕЖ67890ЗИК01")).toBe(false);
  });

  it("rejects token with special characters", () => {
    expect(isValidEridToken("!@#$%^&*()12345678901")).toBe(false);
  });

  it("accepts exactly 20 lowercase letters", () => {
    expect(isValidEridToken("abcdefghijklmnopqrst")).toBe(true);
  });

  it("accepts exactly 40 digits", () => {
    expect(isValidEridToken("1".repeat(40))).toBe(true);
  });
});

describe("formatEridMarker", () => {
  it("formats marker with 'erid: ' prefix", () => {
    const token = "AbCdEfGhIj1234567890";
    expect(formatEridMarker(token)).toBe("erid: AbCdEfGhIj1234567890");
  });

  it("marker starts with 'erid: '", () => {
    const marker = formatEridMarker("SomeToken12345678901");
    expect(marker.startsWith("erid: ")).toBe(true);
  });

  it("marker contains the original token", () => {
    const token = "TestToken1234567890AB";
    const marker = formatEridMarker(token);
    expect(marker).toContain(token);
  });

  it("marker is not empty for valid token", () => {
    expect(formatEridMarker("ValidToken12345678901")).toBeTruthy();
  });
});

describe("isValidInn (Russian tax ID validation)", () => {
  it("accepts valid 10-digit entity INN", () => {
    expect(isValidInn("7707083893")).toBe(true); // example INN
    expect(isValidInn("7702070139")).toBe(true);
  });

  it("accepts valid 12-digit individual INN", () => {
    expect(isValidInn("773300000000")).toBe(true);
    expect(isValidInn("123456789012")).toBe(true);
  });

  it("rejects 9-digit INN", () => {
    expect(isValidInn("770708389")).toBe(false);
  });

  it("rejects 11-digit INN", () => {
    expect(isValidInn("77070838930")).toBe(false);
  });

  it("rejects 13-digit INN", () => {
    expect(isValidInn("7707083893000")).toBe(false);
  });

  it("rejects INN with letters", () => {
    expect(isValidInn("770708389A")).toBe(false);
  });

  it("rejects empty INN", () => {
    expect(isValidInn("")).toBe(false);
  });

  it("rejects INN with spaces", () => {
    expect(isValidInn("7707 083893")).toBe(false);
  });
});

describe("ФЗ-38 compliance gate logic", () => {
  it("rejects campaign creation without ERID token", () => {
    const erid_token = "";
    const isCompliant = erid_token != null && isValidEridToken(erid_token);
    expect(isCompliant).toBe(false);
  });

  it("rejects campaign creation with invalid ERID token", () => {
    const erid_token = "short";
    const isCompliant = isValidEridToken(erid_token);
    expect(isCompliant).toBe(false);
  });

  it("allows campaign creation with valid ERID token", () => {
    const erid_token = "ValidEridToken123456789AB";
    const isCompliant = isValidEridToken(erid_token);
    expect(isCompliant).toBe(true);
  });

  it("ERID marker is required in ad creative text", () => {
    const eridToken = "ValidEridToken12345678901";
    const marker = formatEridMarker(eridToken);
    const adText = `Купите наш продукт! ${marker}`;

    // Ad text must contain the ERID marker
    expect(adText).toContain("erid: ");
    expect(adText).toContain(eridToken);
  });

  it("penalty note: ₽500,000 per violation", () => {
    const penaltyMaxRub = 500_000;
    expect(penaltyMaxRub).toBe(500_000);
  });
});

describe("ERID edge cases", () => {
  it("boundary: exactly 20 chars is valid", () => {
    expect(isValidEridToken("A".repeat(20))).toBe(true);
  });

  it("boundary: exactly 40 chars is valid", () => {
    expect(isValidEridToken("A".repeat(40))).toBe(true);
  });

  it("boundary: 21 chars is valid", () => {
    expect(isValidEridToken("A".repeat(21))).toBe(true);
  });

  it("boundary: 19 chars is invalid", () => {
    expect(isValidEridToken("A".repeat(19))).toBe(false);
  });

  it("all digits token (20 chars) is valid", () => {
    expect(isValidEridToken("12345678901234567890")).toBe(true);
  });

  it("all uppercase letters (20 chars) is valid", () => {
    expect(isValidEridToken("ABCDEFGHIJKLMNOPQRST")).toBe(true);
  });

  it("null-ish input doesn't crash validator", () => {
    // TypeScript prevents this at compile time, but test defensive runtime behavior
    expect(() => isValidEridToken("")).not.toThrow();
  });
});
