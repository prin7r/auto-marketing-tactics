import axios from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * VC.ru client — uses unofficial reverse-engineered API endpoint.
 * WARNING: No public write API exists as of April 2026. This uses a session-cookie
 * approach. May break without notice. System falls back to Telegram draft alert.
 */

const BASE = "https://vc.ru/api/v2.8";

function headers() {
  return {
    Cookie: `user_session=${env.VCRU_TOKEN ?? ""}`,
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
    "User-Agent": "Mozilla/5.0 (compatible; thought-leadership-bot/1.0)",
  };
}

export interface VcruPostPayload {
  title: string;
  content: string; // HTML
  subsite_id?: number; // 214 = Блоги
}

export interface VcruPostResult {
  id: number;
  url: string;
  draft: boolean;
}

/**
 * Attempt to create a draft entry on VC.ru.
 * Returns draft=true with a draft URL if unofficial API fails — caller should
 * send a Telegram alert to the admin for manual paste.
 */
export async function createDraft(payload: VcruPostPayload): Promise<VcruPostResult> {
  if (!env.VCRU_TOKEN) {
    logger.warn("[VCRU] No VCRU_TOKEN set — returning draft-only mode");
    return { id: 0, url: "https://vc.ru/new", draft: true };
  }

  try {
    const res = await axios.post(
      `${BASE}/entry/create`,
      {
        title: payload.title,
        text: payload.content,
        subsite_id: payload.subsite_id ?? 214,
        is_published: false, // save as draft first
      },
      { headers: headers(), timeout: 15_000 }
    );

    const entry = res.data?.result ?? res.data;
    const id: number = entry?.id ?? 0;
    return {
      id,
      url: id ? `https://vc.ru/-/edit/${id}` : "https://vc.ru/new",
      draft: true,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn({ err: msg }, "[VCRU] API call failed — falling back to manual draft alert");
    return { id: 0, url: "https://vc.ru/new", draft: true };
  }
}
