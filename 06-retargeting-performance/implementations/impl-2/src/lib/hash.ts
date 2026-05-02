import { createHash } from "node:crypto";

/**
 * SHA-256 hash for PII fields per Meta CAPI spec.
 * Normalise: lowercase, trim whitespace. For phone: strip non-digits.
 * Used for email, phone, first_name, last_name, city, zip, country.
 */
export function hashPII(value: string, type: "email" | "phone" | "text" = "text"): string {
  let normalised = value.trim().toLowerCase();
  if (type === "phone") {
    normalised = normalised.replace(/\D/g, "");
  }
  return createHash("sha256").update(normalised).digest("hex");
}

/** Hash object of PII fields; removes raw values, returns hashed object. */
export function hashUserData(raw: {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  city?: string;
  zip?: string;
  country?: string;
}): Record<string, string> {
  const result: Record<string, string> = {};
  if (raw.email) result["em"] = hashPII(raw.email, "email");
  if (raw.phone) result["ph"] = hashPII(raw.phone, "phone");
  if (raw.firstName) result["fn"] = hashPII(raw.firstName);
  if (raw.lastName) result["ln"] = hashPII(raw.lastName);
  if (raw.city) result["ct"] = hashPII(raw.city);
  if (raw.zip) result["zp"] = hashPII(raw.zip);
  if (raw.country) result["country"] = hashPII(raw.country);
  return result;
}
