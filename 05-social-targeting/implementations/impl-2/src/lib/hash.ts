import { createHash } from "node:crypto";

/**
 * Normalize and SHA-256 hash a string value.
 * Returns hex digest.
 */
function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Meta CAPI requirement:
 * - email: lowercase trim
 * - phone: digits only, strip leading '+', keep country code
 *
 * https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/customer-information-parameters
 */
export function hashEmail(email: string): string {
  return sha256(email.toLowerCase().trim());
}

/**
 * Normalize phone for Meta CAPI:
 * digits only, no '+', no spaces, no dashes.
 * RU phones: +7xxxxxxxxxx → 7xxxxxxxxxx
 * If number starts with '8' and is 11 digits long (RU local format), convert to +7.
 */
export function normalizePhone(raw: string): string {
  // Strip all non-digit characters
  let digits = raw.replace(/\D/g, "");
  // RU local 10-digit starting with 9: prepend 7
  if (digits.length === 10 && digits.startsWith("9")) {
    digits = "7" + digits;
  }
  // RU local 11-digit starting with 8: replace leading 8 with 7
  if (digits.length === 11 && digits.startsWith("8")) {
    digits = "7" + digits.slice(1);
  }
  return digits;
}

export function hashPhone(raw: string): string {
  return sha256(normalizePhone(raw));
}

/**
 * LinkedIn Marketing API: SHA-256 of lowercase-trimmed email.
 * https://learn.microsoft.com/en-us/linkedin/marketing/integrations/matched-audiences
 */
export function hashEmailLinkedIn(email: string): string {
  return sha256(email.toLowerCase().trim());
}

/**
 * TikTok Business API: SHA-256 of lowercase-trimmed email.
 * Phone: digits only (E.164 without +).
 * https://business-api.tiktok.com/portal/docs
 */
export function hashEmailTikTok(email: string): string {
  return sha256(email.toLowerCase().trim());
}

export function hashPhoneTikTok(raw: string): string {
  return sha256(normalizePhone(raw));
}

/**
 * VK Ads: hashed contact data uses MD5 for legacy email matching
 * but SHA-256 for newer audience APIs. We use SHA-256 here.
 */
export function hashEmailVK(email: string): string {
  return sha256(email.toLowerCase().trim());
}

export function hashPhoneVK(raw: string): string {
  return sha256(normalizePhone(raw));
}

/**
 * Hash a batch of emails/phones for Meta (returns array of hashed values).
 */
export function batchHashEmails(
  emails: string[],
  platform: "meta" | "linkedin" | "tiktok" | "vk" = "meta"
): string[] {
  const fn =
    platform === "linkedin"
      ? hashEmailLinkedIn
      : platform === "tiktok"
        ? hashEmailTikTok
        : platform === "vk"
          ? hashEmailVK
          : hashEmail;
  return emails.map(fn);
}

export function batchHashPhones(
  phones: string[],
  platform: "meta" | "tiktok" | "vk" = "meta"
): string[] {
  const fn =
    platform === "tiktok"
      ? hashPhoneTikTok
      : platform === "vk"
        ? hashPhoneVK
        : hashPhone;
  return phones.map(fn);
}
