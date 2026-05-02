/**
 * HMAC-SHA256 signed unsubscribe tokens — no DB lookup on click.
 * Token format: base64url(subscriberId + ":" + channel) + "." + base64url(hmac)
 */
import { createHmac, timingSafeEqual } from "crypto";
import { env } from "../config.js";

const SEP = ".";

export type UnsubscribePayload = {
  subscriberId: string;
  channel: "email" | "sms" | "push" | "telegram" | "whatsapp" | "all";
};

function b64url(buf: Buffer): string {
  return buf.toString("base64url");
}

function hmac(data: string): Buffer {
  return createHmac("sha256", env.UNSUB_TOKEN_SECRET).update(data).digest();
}

export function signUnsubscribeToken(payload: UnsubscribePayload): string {
  const data = `${payload.subscriberId}:${payload.channel}`;
  const encoded = b64url(Buffer.from(data));
  const sig = b64url(hmac(encoded));
  return `${encoded}${SEP}${sig}`;
}

export function verifyUnsubscribeToken(
  token: string
): UnsubscribePayload | null {
  const parts = token.split(SEP);
  if (parts.length !== 2) return null;
  const [encoded, sigPart] = parts;

  const expectedSig = hmac(encoded);
  const actualSig = Buffer.from(sigPart, "base64url");

  if (
    expectedSig.length !== actualSig.length ||
    !timingSafeEqual(expectedSig, actualSig)
  ) {
    return null;
  }

  const raw = Buffer.from(encoded, "base64url").toString();
  const colonIdx = raw.indexOf(":");
  if (colonIdx === -1) return null;

  const subscriberId = raw.substring(0, colonIdx);
  const channel = raw.substring(colonIdx + 1) as UnsubscribePayload["channel"];
  return { subscriberId, channel };
}
