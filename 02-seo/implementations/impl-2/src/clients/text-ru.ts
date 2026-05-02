/**
 * Text.ru API — uniqueness check
 * Pattern: POST to add text → poll GET until result is ready
 * Docs: https://text.ru/api-check
 * Free tier: 10k chars/day; Paid: 990 RUB/mo
 * Rate limit: 1 req/sec recommended
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.text.ru/post";
const POLL_INTERVAL_MS = 5_000;
const MAX_POLL_ATTEMPTS = 60; // 5 min max

export interface TextRuResult {
  text_uid: string;
  unique: number;       // 0–100 uniqueness percentage
  date_check: string;
  spell_check: string;
  seo_check: string;
  water_percent: string;
  mixed_percent: string;
  result_json: string;
}

function buildFormData(params: Record<string, string>): URLSearchParams {
  const fd = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    fd.append(k, v);
  }
  return fd;
}

/**
 * Submit text for uniqueness check. Returns text_uid.
 */
export async function submitText(text: string): Promise<string> {
  logger.debug({ chars: text.length }, "[TEXTRU] Submitting text for uniqueness check");
  const resp = await axios.post<{ text_uid?: string; error_code?: string; error_desc?: string }>(
    BASE_URL,
    buildFormData({
      text,
      userkey: config.TEXTRU_USERKEY,
    }),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" }, timeout: 15_000 }
  );

  if (resp.data.error_code) {
    throw new Error(`[TEXTRU] Submit error ${resp.data.error_code}: ${resp.data.error_desc}`);
  }
  if (!resp.data.text_uid) {
    throw new Error("[TEXTRU] No text_uid in response");
  }
  return resp.data.text_uid;
}

/**
 * Poll for result. Returns null if not ready yet.
 */
export async function pollResult(textUid: string): Promise<TextRuResult | null> {
  const resp = await axios.post<TextRuResult & { error_code?: string }>(
    BASE_URL,
    buildFormData({
      uid: textUid,
      userkey: config.TEXTRU_USERKEY,
    }),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" }, timeout: 15_000 }
  );

  if (resp.data.error_code === "181") {
    // Not yet processed
    return null;
  }
  if (resp.data.error_code) {
    throw new Error(`[TEXTRU] Poll error ${resp.data.error_code}`);
  }
  return resp.data;
}

/**
 * Submit text and wait for result (polls up to 5 minutes).
 */
export async function checkUniqueness(text: string): Promise<TextRuResult> {
  const textUid = await submitText(text);
  logger.debug({ textUid }, "[TEXTRU] Polling for result");

  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    const result = await pollResult(textUid);
    if (result !== null) {
      logger.debug({ textUid, unique: result.unique }, "[TEXTRU] Result ready");
      return result;
    }
  }
  throw new Error(`[TEXTRU] Timeout waiting for uid=${textUid} after ${MAX_POLL_ATTEMPTS} attempts`);
}
