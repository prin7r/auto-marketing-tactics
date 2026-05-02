/**
 * Apple APNS HTTP/2 client with JWT auth
 * Docs: https://developer.apple.com/documentation/usernotifications/sending-push-notifications-using-command-line-tools
 * Uses native Node.js http2 module (no extra library needed)
 */
import http2 from "http2";
import { createSign } from "crypto";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const APNS_HOST_PROD = "api.push.apple.com";
const APNS_HOST_DEV = "api.sandbox.push.apple.com";

let _jwtToken: string | null = null;
let _jwtIssuedAt = 0;
const JWT_RENEW_INTERVAL_S = 50 * 60; // renew before 60-min expiry

function getJwt(): string {
  const now = Math.floor(Date.now() / 1000);
  if (_jwtToken && now - _jwtIssuedAt < JWT_RENEW_INTERVAL_S) {
    return _jwtToken;
  }

  const header = Buffer.from(
    JSON.stringify({ alg: "ES256", kid: env.APNS_KEY_ID })
  ).toString("base64url");

  const payload = Buffer.from(
    JSON.stringify({ iss: env.APNS_TEAM_ID, iat: now })
  ).toString("base64url");

  const sigData = `${header}.${payload}`;
  const privateKey = Buffer.from(env.APNS_PRIVATE_KEY_BASE64, "base64").toString(
    "utf-8"
  );

  const sign = createSign("SHA256");
  sign.update(sigData);
  const sig = sign.sign({ key: privateKey, dsaEncoding: "ieee-p1363" }, "base64url");

  _jwtToken = `${sigData}.${sig}`;
  _jwtIssuedAt = now;
  return _jwtToken;
}

export type ApnsPayload = {
  aps: {
    alert: { title: string; body: string };
    badge?: number;
    sound?: string;
    category?: string;
  };
  [key: string]: unknown;
};

export type ApnsSendResult = {
  apnsId?: string;
  ok: boolean;
  error?: string;
};

export async function sendApns(
  deviceToken: string,
  payload: ApnsPayload,
  collapseId?: string
): Promise<ApnsSendResult> {
  const host = env.APNS_ENV === "production" ? APNS_HOST_PROD : APNS_HOST_DEV;
  const jwt = getJwt();
  const body = JSON.stringify(payload);

  return new Promise((resolve, reject) => {
    const client = http2.connect(`https://${host}`);

    client.on("error", (err) => {
      reject(err);
    });

    const headers: http2.OutgoingHttpHeaders = {
      ":method": "POST",
      ":path": `/3/device/${deviceToken}`,
      ":scheme": "https",
      ":authority": host,
      authorization: `Bearer ${jwt}`,
      "apns-topic": env.APNS_BUNDLE_ID,
      "apns-push-type": "alert",
      "content-type": "application/json",
      "content-length": Buffer.byteLength(body),
    };

    if (collapseId) headers["apns-collapse-id"] = collapseId;

    const req = client.request(headers);
    let responseBody = "";
    let responseHeaders: http2.IncomingHttpHeaders = {};

    req.on("response", (hdrs) => {
      responseHeaders = hdrs;
    });

    req.on("data", (chunk: Buffer) => {
      responseBody += chunk.toString();
    });

    req.on("end", () => {
      client.close();
      const status = Number(responseHeaders[":status"]);
      if (status === 200) {
        const apnsId = responseHeaders["apns-id"] as string | undefined;
        logger.debug({ deviceToken: deviceToken.slice(-10), apnsId }, "apns:sent");
        resolve({ ok: true, apnsId });
      } else {
        const errBody = responseBody ? JSON.parse(responseBody) : {};
        logger.error({ status, reason: errBody.reason }, "apns:error");
        resolve({ ok: false, error: errBody.reason ?? `HTTP ${status}` });
      }
    });

    req.write(body);
    req.end();
  });
}
