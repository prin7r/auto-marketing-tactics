import { describe, it, expect } from "vitest";
import {
  hashEmail,
  hashPhone,
  hashEmailLinkedIn,
  hashEmailTikTok,
  hashPhoneTikTok,
  hashEmailVK,
  normalizePhone,
  batchHashEmails,
  batchHashPhones,
} from "../src/lib/hash.js";
import { createHash } from "node:crypto";

function sha256hex(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

describe("PII normalization and hashing", () => {
  describe("Email hashing — Meta spec", () => {
    it("should lowercase and trim before hashing", () => {
      expect(hashEmail("  User@Example.COM  ")).toBe(sha256hex("user@example.com"));
    });

    it("should produce same hash for equivalent email forms", () => {
      expect(hashEmail("test@example.com")).toBe(hashEmail("TEST@EXAMPLE.COM"));
      expect(hashEmail("test@example.com")).toBe(hashEmail("  test@example.com  "));
    });

    it("should produce different hashes for different emails", () => {
      expect(hashEmail("alice@example.com")).not.toBe(hashEmail("bob@example.com"));
    });

    it("should produce 64-char hex SHA-256 output", () => {
      expect(hashEmail("test@example.com")).toHaveLength(64);
      expect(hashEmail("test@example.com")).toMatch(/^[0-9a-f]{64}$/);
    });
  });

  describe("Phone normalization", () => {
    it("should strip non-digit characters", () => {
      expect(normalizePhone("+7 (495) 123-45-67")).toBe("74951234567");
    });

    it("should convert RU local 8XXXXXXXXXX to 7XXXXXXXXXX", () => {
      expect(normalizePhone("89161234567")).toBe("79161234567");
    });

    it("should convert RU 10-digit number starting with 9 to 7XXXXXXXXXX", () => {
      expect(normalizePhone("9161234567")).toBe("79161234567");
    });

    it("should preserve international format without leading +", () => {
      expect(normalizePhone("+12125551234")).toBe("12125551234");
    });

    it("should handle already normalized number", () => {
      expect(normalizePhone("74951234567")).toBe("74951234567");
    });
  });

  describe("Phone hashing", () => {
    it("should hash phone after normalization", () => {
      const normalized = normalizePhone("+7 495 123-45-67");
      expect(hashPhone("+7 495 123-45-67")).toBe(sha256hex(normalized));
    });

    it("should produce same hash for different formats of same RU number", () => {
      expect(hashPhone("89161234567")).toBe(hashPhone("+79161234567"));
      expect(hashPhone("89161234567")).toBe(hashPhone("79161234567"));
    });
  });

  describe("LinkedIn email hashing", () => {
    it("should match Meta hash (both lowercase trim SHA-256)", () => {
      expect(hashEmailLinkedIn("Test@Example.com")).toBe(hashEmail("Test@Example.com"));
    });
  });

  describe("TikTok hashing spec", () => {
    it("email: lowercase trim SHA-256", () => {
      expect(hashEmailTikTok("USER@DOMAIN.COM")).toBe(sha256hex("user@domain.com"));
    });

    it("phone: normalize then SHA-256", () => {
      expect(hashPhoneTikTok("8-916-123-45-67")).toBe(sha256hex("79161234567"));
    });
  });

  describe("VK email hashing", () => {
    it("should produce SHA-256 of lowercase trimmed email", () => {
      expect(hashEmailVK("  Admin@VK.COM  ")).toBe(sha256hex("admin@vk.com"));
    });
  });

  describe("Batch hashing", () => {
    const emails = ["alice@test.com", "Bob@TEST.COM", "CHARLIE@example.org"];
    const phones = ["+79161234567", "89031112233", "9998887766"];

    it("batchHashEmails returns correct count", () => {
      expect(batchHashEmails(emails, "meta")).toHaveLength(3);
    });

    it("batchHashEmails normalizes each email independently", () => {
      const hashes = batchHashEmails(emails, "meta");
      expect(hashes[0]).toBe(sha256hex("alice@test.com"));
      expect(hashes[1]).toBe(sha256hex("bob@test.com"));
      expect(hashes[2]).toBe(sha256hex("charlie@example.org"));
    });

    it("batchHashPhones normalizes each phone independently", () => {
      const hashes = batchHashPhones(phones, "meta");
      expect(hashes[0]).toBe(sha256hex("79161234567"));
      expect(hashes[1]).toBe(sha256hex("79031112233"));
      expect(hashes[2]).toBe(sha256hex("79998887766"));
    });

    it("all platforms produce same email hash (all use lowercase trim SHA-256)", () => {
      const email = "Test@Example.Com";
      const platforms = ["meta", "linkedin", "tiktok", "vk"] as const;
      const hashes = platforms.map((p) => batchHashEmails([email], p)[0]);
      // All 4 platforms use lowercase trim SHA-256 — should be identical
      expect(new Set(hashes).size).toBe(1);
    });

    it("batchHashPhones for tiktok vs meta produce same result (both normalize+sha256)", () => {
      const phone = "+79161234567";
      const metaHash = batchHashPhones([phone], "meta")[0];
      const ttHash = batchHashPhones([phone], "tiktok")[0];
      expect(metaHash).toBe(ttHash);
    });
  });
});
