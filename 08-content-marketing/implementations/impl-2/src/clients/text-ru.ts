import axios from "axios";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger("text-ru");

export interface UniquenessResult {
  unique: number;        // 0-100 — uniqueness score
  result_json?: {
    urls?: Array<{ url: string; plagiat: string }>;
    spell_check?: unknown[];
    seo_check?: unknown;
  };
  error?: string;
}

/**
 * Text.ru uniqueness check — async flow:
 * 1. POST /post — submit text, get uid
 * 2. Poll POST /post with uid until result is ready
 *
 * 990₽/mo plan (2026). Complies with ФЗ-149 for content uniqueness validation.
 */
export class TextRuClient {
  private readonly key: string;
  private readonly base = "https://api.text.ru/post";

  constructor() {
    const cfg = getConfig();
    if (!cfg.TEXTRU_KEY) throw new Error("TEXTRU_KEY is required");
    this.key = cfg.TEXTRU_KEY;
  }

  /** Submit text and return uid */
  async submit(text: string): Promise<string> {
    const res = await axios.post(
      this.base,
      new URLSearchParams({
        text,
        userkey: this.key,
        jsonvisible: "detail",
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
    );
    const uid = (res.data as { text_uid?: string; error?: string }).text_uid;
    if (!uid) {
      const err = (res.data as { error?: string }).error ?? "unknown";
      throw new Error(`text.ru submit error: ${err}`);
    }
    log.info({ uid }, "text.ru check submitted");
    return uid;
  }

  /** Poll for result; retries up to maxAttempts × intervalMs */
  async poll(
    uid: string,
    maxAttempts = 20,
    intervalMs = 5000,
  ): Promise<UniquenessResult> {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, intervalMs));
      const res = await axios.post(
        this.base,
        new URLSearchParams({ uid, userkey: this.key, jsonvisible: "detail" }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
      );
      const data = res.data as { unique?: string; error?: string; result_json?: unknown };
      if (data.error === "222") {
        log.debug({ uid, attempt: i + 1 }, "text.ru not ready yet");
        continue;
      }
      if (data.unique !== undefined) {
        const unique = Number(data.unique);
        log.info({ uid, unique }, "text.ru result ready");
        return { unique, result_json: data.result_json as UniquenessResult["result_json"] };
      }
      throw new Error(`text.ru unexpected response: ${JSON.stringify(data)}`);
    }
    throw new Error(`text.ru poll timed out for uid ${uid}`);
  }

  /** Submit + poll in one call */
  async check(text: string): Promise<UniquenessResult> {
    const uid = await this.submit(text);
    return this.poll(uid);
  }
}

let _textru: TextRuClient | null = null;
export function getTextRuClient(): TextRuClient {
  if (!_textru) _textru = new TextRuClient();
  return _textru;
}
