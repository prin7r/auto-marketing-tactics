import { createHmac, timingSafeEqual } from "crypto";
import { nanoid } from "nanoid";
import { getConfig } from "../config.js";

/**
 * Generate a nanoid-based short code and sign it with HMAC-SHA256 to prevent
 * enumeration attacks. The code is URL-safe (alphabet: A-Za-z0-9_-).
 *
 * Signed format: `<code>.<sig6>` where sig6 is the first 6 chars of the
 * base64url-encoded HMAC. This is a cheapness trade-off: not a full-length sig,
 * but it raises the brute-force bar from 62^10 to 62^16 while keeping URLs short.
 *
 * Full HMAC is stored in the DB; only the prefix appears in the URL.
 */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";

export function generateCode(): string {
  return nanoid(10);
}

/** Returns { code, signature } where signature is the full base64url HMAC. */
export function signCode(code: string): { code: string; signature: string } {
  const config = getConfig();
  const sig = createHmac("sha256", config.SHORT_LINK_HMAC_SECRET)
    .update(code)
    .digest("base64url");
  return { code, signature: sig };
}

/**
 * Builds the full short URL:  `<domain>/l/<code>.<sig6>`
 */
export function buildShortUrl(code: string, signature: string): string {
  const config = getConfig();
  const sig6 = signature.slice(0, 6);
  // The redirect handler is at /api/v1/l/:code (under the Fastify prefix).
  // Configure SHORT_LINK_DOMAIN as the server root (e.g. https://aff.example.com)
  // and add a reverse-proxy rewrite: /l/* → /api/v1/l/* for bare-domain short-links.
  return `${config.SHORT_LINK_DOMAIN}/api/v1/l/${code}.${sig6}`;
}

/**
 * Verify: given the code and the stored full signature, confirm the sig6
 * fragment in the incoming URL matches.
 */
export function verifyShortCode(code: string, storedSignature: string, incomingSig6: string): boolean {
  const expected = Buffer.from(storedSignature.slice(0, 6));
  const incoming = Buffer.from(incomingSig6.slice(0, 6));
  if (expected.length !== incoming.length) return false;
  try {
    return timingSafeEqual(expected, incoming);
  } catch {
    return false;
  }
}

/** Parse `<code>.<sig6>` from the :code route parameter. */
export function parseCodeParam(param: string): { code: string; sig6: string } | null {
  const dotIdx = param.lastIndexOf(".");
  if (dotIdx === -1) return null;
  const code = param.slice(0, dotIdx);
  const sig6 = param.slice(dotIdx + 1);
  if (code.length < 3 || sig6.length !== 6) return null;
  // validate alphabet
  const validRe = /^[A-Za-z0-9_-]+$/;
  if (!validRe.test(code) || !validRe.test(sig6)) return null;
  return { code, sig6 };
}

// suppress unused import warning
void ALPHABET;
