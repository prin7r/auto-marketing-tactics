import { describe, it, expect } from "vitest";
import { hashPII, hashUserData } from "../src/lib/hash.js";

describe("Meta CAPI PII hashing", () => {
  // Meta spec: lowercase, trim, SHA-256
  it("hashes email lowercase and trimmed", () => {
    const hash1 = hashPII("  Test@Example.COM  ", "email");
    const hash2 = hashPII("test@example.com", "email");
    expect(hash1).toBe(hash2);
  });

  it("produces correct SHA-256 for known email", () => {
    // echo -n "test@example.com" | sha256sum
    const expected = "973dfe0d4a642c722ce2e27e97d83cac81fc2b85b57e69dab4f4e2a73f433c98";
    expect(hashPII("test@example.com", "email")).toBe(expected);
  });

  it("hashes phone stripping non-digits", () => {
    const hash1 = hashPII("+7 (999) 123-45-67", "phone");
    const hash2 = hashPII("79991234567", "phone");
    expect(hash1).toBe(hash2);
  });

  it("hashes text fields lowercase trimmed", () => {
    expect(hashPII("  Moscow  ")).toBe(hashPII("moscow"));
  });

  it("hashUserData returns em for email", () => {
    const result = hashUserData({ email: "test@example.com" });
    expect(result).toHaveProperty("em");
    expect(result["em"]).toBe(hashPII("test@example.com", "email"));
  });

  it("hashUserData returns ph for phone", () => {
    const result = hashUserData({ phone: "+79991234567" });
    expect(result).toHaveProperty("ph");
  });

  it("hashUserData returns fn, ln, ct, zp, country for full profile", () => {
    const result = hashUserData({
      firstName: "Ivan",
      lastName: "Petrov",
      city: "Moscow",
      zip: "101000",
      country: "RU",
    });
    expect(result).toHaveProperty("fn");
    expect(result).toHaveProperty("ln");
    expect(result).toHaveProperty("ct");
    expect(result).toHaveProperty("zp");
    expect(result).toHaveProperty("country");
  });

  it("hashUserData omits keys when fields are undefined", () => {
    const result = hashUserData({ email: "a@b.com" });
    expect(result).not.toHaveProperty("ph");
    expect(result).not.toHaveProperty("fn");
  });

  it("hash is deterministic", () => {
    const h1 = hashPII("consistent@test.com", "email");
    const h2 = hashPII("consistent@test.com", "email");
    expect(h1).toBe(h2);
  });

  it("hash is 64 hex characters (SHA-256)", () => {
    const h = hashPII("any@email.com", "email");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
  });
});
