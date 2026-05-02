import axios from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Zoom Server-to-Server OAuth client.
 * Does NOT require user interaction — uses account-level credentials.
 * Scope: webinar:write:admin, webinar:read:admin
 */

const BASE = "https://api.zoom.us/v2";
let _token: { access_token: string; expires_at: number } | null = null;

async function getToken(): Promise<string> {
  const now = Date.now();
  if (_token && _token.expires_at > now + 30_000) {
    return _token.access_token;
  }

  if (!env.ZOOM_ACCOUNT_ID || !env.ZOOM_CLIENT_ID || !env.ZOOM_CLIENT_SECRET) {
    throw new Error("Zoom credentials not configured.");
  }

  const creds = Buffer.from(`${env.ZOOM_CLIENT_ID}:${env.ZOOM_CLIENT_SECRET}`).toString("base64");
  const res = await axios.post(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${env.ZOOM_ACCOUNT_ID}`,
    null,
    { headers: { Authorization: `Basic ${creds}`, "Content-Type": "application/x-www-form-urlencoded" } }
  );

  _token = {
    access_token: res.data.access_token,
    expires_at: now + res.data.expires_in * 1000,
  };
  return _token.access_token;
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

export interface ZoomWebinarOptions {
  topic: string;
  startTime: string; // ISO 8601 UTC
  durationMinutes: number;
  agenda?: string;
  password?: string;
  hostEmail: string; // must be a Zoom user in the account
}

export interface ZoomWebinarResult {
  webinarId: number;
  joinUrl: string;
  registrationUrl: string;
  startTime: string;
}

export async function createWebinar(opts: ZoomWebinarOptions): Promise<ZoomWebinarResult> {
  const token = await getToken();
  logger.info({ topic: opts.topic }, "[ZOOM] Creating webinar");

  const res = await axios.post(
    `${BASE}/users/${opts.hostEmail}/webinars`,
    {
      topic: opts.topic,
      type: 5, // Webinar (recurring with fixed time)
      start_time: opts.startTime,
      duration: opts.durationMinutes,
      agenda: opts.agenda ?? "",
      password: opts.password ?? "",
      settings: {
        host_video: true,
        panelists_video: false,
        practice_session: false,
        hd_video: false,
        registration_type: 1, // required to register
        approval_type: 0, // auto approve
        audio: "voip",
        auto_recording: "cloud",
      },
    },
    { headers: authHeaders(token) }
  );

  return {
    webinarId: res.data.id,
    joinUrl: res.data.join_url,
    registrationUrl: res.data.registration_url ?? "",
    startTime: res.data.start_time,
  };
}

export interface ZoomWebinarStats {
  registrantsCount: number;
  attendeesCount: number;
}

export async function getWebinarStats(webinarId: number): Promise<ZoomWebinarStats> {
  const token = await getToken();
  const res = await axios.get(`${BASE}/webinars/${webinarId}/registrants`, {
    headers: authHeaders(token),
    params: { page_size: 1 },
  });
  const registrantsCount: number = res.data.total_records ?? 0;

  const repRes = await axios.get(`${BASE}/report/webinars/${webinarId}/participants`, {
    headers: authHeaders(token),
  }).catch(() => ({ data: { total_records: 0 } }));

  return {
    registrantsCount,
    attendeesCount: repRes.data.total_records ?? 0,
  };
}
