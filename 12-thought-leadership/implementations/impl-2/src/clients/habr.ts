import axios from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Habr client — unofficial session-based API.
 * WARNING: No public write API as of April 2026. Uses cookie auth.
 * Falls back to Telegram draft alert when token missing or API fails.
 */

const BASE = "https://habr.com";

function headers() {
  return {
    Cookie: `connect.sid=${env.HABR_TOKEN ?? ""}`,
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
    "User-Agent": "Mozilla/5.0 (compatible; thought-leadership-bot/1.0)",
    Referer: "https://habr.com",
  };
}

export interface HabrPostPayload {
  title: string;
  content: string; // Markdown
  hubs?: string[]; // e.g. ["programming", "startup"]
  lang?: "ru" | "en";
}

export interface HabrPostResult {
  id: number | null;
  url: string;
  draft: boolean;
}

/**
 * Attempt to save a draft on Habr.
 * If HABR_TOKEN is missing or the request fails, returns draft=true
 * so the caller can send a Telegram notification with the formatted text.
 */
export async function saveDraft(payload: HabrPostPayload): Promise<HabrPostResult> {
  if (!env.HABR_TOKEN) {
    logger.warn("[HABR] No HABR_TOKEN set — returning draft-only mode");
    return { id: null, url: "https://habr.com/ru/articles/draft/new/", draft: true };
  }

  try {
    const res = await axios.post(
      `${BASE}/kek/v1/articles/`,
      {
        title_en: payload.lang === "en" ? payload.title : "",
        title_ru: payload.lang !== "en" ? payload.title : "",
        text_source: payload.content,
        language: payload.lang ?? "ru",
        status: "draft",
        hubs: (payload.hubs ?? ["startup"]).map((h) => ({ alias: h })),
        tags: [],
        is_published: false,
      },
      { headers: headers(), timeout: 15_000 }
    );

    const id: number | null = res.data?.id ?? null;
    return {
      id,
      url: id ? `https://habr.com/ru/articles/${id}/edit/` : "https://habr.com/ru/articles/draft/new/",
      draft: true,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn({ err: msg }, "[HABR] API call failed — falling back to manual draft alert");
    return { id: null, url: "https://habr.com/ru/articles/draft/new/", draft: true };
  }
}
