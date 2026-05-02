import Anthropic from "@anthropic-ai/sdk";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";

// Models allowed per CLAUDE.md policy
export const MODELS = {
  SONNET: "claude-sonnet-4-6",
  HAIKU: "claude-haiku-4-5-20251001",
  OPUS: "claude-opus-4-7",
} as const;

export type AllowedModel = (typeof MODELS)[keyof typeof MODELS];

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    _client = new Anthropic({ apiKey: getConfig().ANTHROPIC_API_KEY });
  }
  return _client;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Single-turn completion with automatic 429 retry (up to 3 attempts).
 * Does NOT pass max_tokens or temperature — per project policy.
 */
export async function complete(
  model: AllowedModel,
  system: string,
  messages: ChatMessage[],
): Promise<string> {
  const log = getLogger("anthropic");
  const client = getClient();
  const MAX_RETRIES = 3;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await client.messages.create({
        model,
        system,
        messages,
      });

      const text = response.content
        .filter((b) => b.type === "text")
        .map((b) => (b as { type: "text"; text: string }).text)
        .join("");

      log.debug(
        {
          model,
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        },
        "anthropic complete",
      );

      return text;
    } catch (err: unknown) {
      const isRateLimit =
        err instanceof Anthropic.RateLimitError ||
        (err instanceof Anthropic.APIError && err.status === 429);

      if (isRateLimit && attempt < MAX_RETRIES) {
        const delay = Math.pow(2, attempt) * 1000;
        log.warn({ attempt, delay }, "rate limited, retrying");
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }

  throw new Error("exhausted retries for anthropic completion");
}

/**
 * Parse JSON from LLM response, stripping any accidental markdown fences.
 */
export function parseJsonResponse<T>(raw: string): T {
  const stripped = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(stripped) as T;
}
