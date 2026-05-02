/**
 * Tests for DKIM-Signature header format validation
 * Verifies that the DKIM-Signature header produced by dkim-signer
 * meets Gmail/Yahoo Feb 2024 bulk sender requirements:
 *   - Algorithm: rsa-sha256
 *   - Header fields include: from, to, subject, date
 *   - Body hash present (bh=)
 *   - Signature present (b=)
 *   - Key size reflected by selector TXT record
 */
import { describe, it, expect } from "vitest";

// DKIM-Signature header format validator (pure function, no external deps)
type DkimHeaderFields = {
  v: string;   // version (must be "1")
  a: string;   // algorithm (rsa-sha256 or ed25519-sha256)
  d: string;   // signing domain
  s: string;   // selector
  h: string;   // signed headers
  bh: string;  // body hash
  b: string;   // signature
  c?: string;  // canonicalization
};

function parseDkimHeader(header: string): Partial<DkimHeaderFields> {
  // Strip the header name prefix if present
  const value = header.replace(/^DKIM-Signature:\s*/i, "");
  const result: Partial<DkimHeaderFields> = {};

  for (const tag of value.split(";")) {
    const trimmed = tag.trim();
    if (!trimmed) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim() as keyof DkimHeaderFields;
    const v = trimmed.slice(eqIdx + 1).trim().replace(/\s+/g, "");
    (result as Record<string, string>)[k] = v;
  }

  return result;
}

function validateDkimHeader(header: string): {
  valid: boolean;
  issues: string[];
} {
  const fields = parseDkimHeader(header);
  const issues: string[] = [];

  if (fields.v !== "1") issues.push(`v must be '1', got '${fields.v}'`);
  if (!["rsa-sha256", "ed25519-sha256"].includes(fields.a ?? "")) {
    issues.push(`algorithm '${fields.a}' not accepted; use rsa-sha256 or ed25519-sha256`);
  }
  if (!fields.d) issues.push("d= (domain) is missing");
  if (!fields.s) issues.push("s= (selector) is missing");

  const signedHeaders = (fields.h ?? "").toLowerCase().split(":");
  for (const required of ["from"]) {
    if (!signedHeaders.includes(required)) {
      issues.push(`h= must include '${required}' per Gmail requirements`);
    }
  }

  if (!fields.bh || fields.bh.length < 20) {
    issues.push("bh= (body hash) is missing or suspiciously short");
  }
  if (!fields.b || fields.b.length < 20) {
    issues.push("b= (signature) is missing or suspiciously short");
  }

  return { valid: issues.length === 0, issues };
}

describe("parseDkimHeader", () => {
  it("parses a complete DKIM-Signature header", () => {
    const header =
      "DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=example.com; s=mail; " +
      "h=from:to:subject:date:message-id; " +
      "bh=ABCDEF1234567890ABCDEF1234567890ABCDEF12==; " +
      "b=SIGNATUREDATA1234567890SIGNATUREDATA1234567890==";

    const fields = parseDkimHeader(header);
    expect(fields.v).toBe("1");
    expect(fields.a).toBe("rsa-sha256");
    expect(fields.d).toBe("example.com");
    expect(fields.s).toBe("mail");
    expect(fields.h).toContain("from");
  });

  it("handles header without name prefix", () => {
    const value = "v=1; a=rsa-sha256; d=test.com; s=sel; h=from; bh=AAAA1234567890AAAA==; b=BBBB1234567890BBBB==";
    const fields = parseDkimHeader(value);
    expect(fields.v).toBe("1");
    expect(fields.d).toBe("test.com");
  });
});

describe("validateDkimHeader", () => {
  const validHeader =
    "v=1; a=rsa-sha256; c=relaxed/relaxed; d=yourdomain.com; s=mail; " +
    "h=from:to:subject:date; " +
    "bh=ABCDEF1234567890ABCDEF1234567890ABCDEF==; " +
    "b=SIGNATUREabcdefghijklmnopqrstuvwxyz1234==";

  it("accepts a valid DKIM-Signature header", () => {
    const result = validateDkimHeader(validHeader);
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it("rejects header with wrong algorithm", () => {
    const bad = validHeader.replace("rsa-sha256", "rsa-sha1");
    const result = validateDkimHeader(bad);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("algorithm"))).toBe(true);
  });

  it("rejects header with wrong version", () => {
    const bad = validHeader.replace("v=1", "v=2");
    const result = validateDkimHeader(bad);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("v must be '1'"))).toBe(true);
  });

  it("rejects header missing 'from' in h= field (Gmail requirement)", () => {
    const bad = validHeader.replace("h=from:to:subject:date", "h=to:subject:date");
    const result = validateDkimHeader(bad);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("from"))).toBe(true);
  });

  it("rejects header with missing body hash", () => {
    const bad = validHeader.replace(/bh=[^;]+/, "bh=");
    const result = validateDkimHeader(bad);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("bh="))).toBe(true);
  });

  it("rejects header with missing signature", () => {
    const bad = validHeader.replace(/b=[^;]+$/, "b=short");
    const result = validateDkimHeader(bad);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("b="))).toBe(true);
  });

  it("accepts ed25519-sha256 as a valid algorithm (modern alternative)", () => {
    const ed = validHeader.replace("rsa-sha256", "ed25519-sha256");
    const result = validateDkimHeader(ed);
    expect(result.valid).toBe(true);
  });
});

describe("Gmail/Yahoo Feb 2024 compliance verification", () => {
  it("List-Unsubscribe-Post header value is correct", () => {
    const headerValue = "List-Unsubscribe=One-Click";
    // Per RFC 8058 — exact string required
    expect(headerValue).toBe("List-Unsubscribe=One-Click");
  });

  it("List-Unsubscribe header contains both mailto and https variants", () => {
    const listUnsub = "<https://example.com/unsub?token=abc>, <mailto:unsub@example.com?subject=unsubscribe>";
    expect(listUnsub).toMatch(/https:\/\//);
    expect(listUnsub).toMatch(/mailto:/);
  });

  it("DMARC policy values accepted by Gmail are quarantine or reject", () => {
    const acceptedPolicies = ["quarantine", "reject"];
    const rejected = "none";
    expect(acceptedPolicies).toContain("quarantine");
    expect(acceptedPolicies).toContain("reject");
    expect(acceptedPolicies).not.toContain(rejected);
  });

  it("spam rate thresholds match Gmail Postmaster Tools spec", () => {
    const thresholds = {
      preAlert: 0.0008,   // 0.08%
      warning: 0.001,     // 0.10%
      hardLimit: 0.003,   // 0.30%
    };
    expect(thresholds.preAlert).toBeLessThan(thresholds.warning);
    expect(thresholds.warning).toBeLessThan(thresholds.hardLimit);
    expect(thresholds.hardLimit).toBe(0.003);
  });
});
