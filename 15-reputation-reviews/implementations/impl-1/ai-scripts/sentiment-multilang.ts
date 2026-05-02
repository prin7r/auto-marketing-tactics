/**
 * sentiment-multilang.ts
 * Hybrid multilingual sentiment analysis:
 *   - Fast path: Dostoevsky (RU OSS, local, zero cost) for Russian text
 *   - Full path: Claude Haiku 4.5 (multilingual, structured JSON)
 * Used by n8n Code nodes and standalone CLI.
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.24.0";

// ── Types ────────────────────────────────────────────────────────────────────

export interface SentimentResult {
  sentiment: "positive" | "negative" | "neutral" | "mixed";
  score: number; // -1.0 to 1.0
  topics: string[]; // max 3 extracted topics
  language: string; // ISO 639-1
  requires_response: boolean;
  urgency: "critical" | "high" | "normal" | "low";
  summary_en: string;
  provider: "dostoevsky" | "claude-haiku-4-5" | "rule-based";
  processing_ms: number;
}

export interface ReviewInput {
  text: string;
  rating?: number; // 1-5 stars (optional, improves accuracy)
  source?: string; // platform name
  language_hint?: string; // ISO 639-1 hint if known
}

// ── Dostoevsky fast-path (RU OSS) ────────────────────────────────────────────
// Dostoevsky is a Russian-language sentiment library trained on social media.
// It runs locally with zero API cost — ideal as a pre-filter.
// npm package: dostoevsky (requires Node, or use via Deno compat)
// GitHub: https://github.com/itwillwork/dostoevsky

type DostoevskyResult = {
  positive?: number;
  negative?: number;
  neutral?: number;
  speech?: number;
  skip?: number;
};

async function dostoevskyAnalyze(
  text: string
): Promise<DostoevskyResult | null> {
  try {
    // Dynamic import — fails gracefully if not installed
    const { FastTextSocialNetworkModel } = await import(
      "npm:dostoevsky@^1.0.0"
    );
    const model = new FastTextSocialNetworkModel();
    await model.load();
    const results = model.predict([text], 5);
    return results[0] ?? null;
  } catch {
    // Dostoevsky not available — fall back to Claude
    return null;
  }
}

function dostoevskyToResult(
  d: DostoevskyResult,
  text: string,
  processingMs: number
): SentimentResult {
  const pos = d.positive ?? 0;
  const neg = d.negative ?? 0;
  const neu = d.neutral ?? 0;

  let sentiment: SentimentResult["sentiment"] = "neutral";
  let score = 0;

  if (pos > 0.6) {
    sentiment = "positive";
    score = pos;
  } else if (neg > 0.6) {
    sentiment = "negative";
    score = -neg;
  } else if (pos > 0.3 && neg > 0.3) {
    sentiment = "mixed";
    score = pos - neg;
  } else {
    sentiment = "neutral";
    score = (pos - neg) * 0.5;
  }

  return {
    sentiment,
    score: parseFloat(score.toFixed(3)),
    topics: extractTopicsRulesBased(text),
    language: "ru",
    requires_response: sentiment === "negative" || sentiment === "mixed",
    urgency: neg > 0.8 ? "critical" : neg > 0.6 ? "high" : "normal",
    summary_en: `[Dostoevsky] pos=${pos.toFixed(2)} neg=${neg.toFixed(2)}`,
    provider: "dostoevsky",
    processing_ms: processingMs,
  };
}

// ── Rule-based topic extraction ───────────────────────────────────────────────

const TOPIC_PATTERNS: Record<string, RegExp[]> = {
  delivery: [
    /доставк/i,
    /delivery/i,
    /shipping/i,
    /shipped/i,
    /привез/i,
    /курьер/i,
  ],
  product_quality: [
    /качеств/i,
    /quality/i,
    /бракован/i,
    /defect/i,
    /сломан/i,
    /broke/i,
  ],
  customer_service: [
    /поддержк/i,
    /support/i,
    /сервис/i,
    /service/i,
    /помог/i,
    /helped/i,
    /оператор/i,
  ],
  pricing: [/цен/i, /price/i, /дорого/i, /expensive/i, /стоимост/i, /cost/i],
  usability: [/удобн/i, /easy/i, /сложн/i, /difficult/i, /интерфейс/i, /UI/i],
  refund: [/возврат/i, /refund/i, /деньги назад/i, /money back/i],
  speed: [/быстр/i, /fast/i, /медленн/i, /slow/i, /скорост/i, /speed/i],
};

function extractTopicsRulesBased(text: string): string[] {
  const found: string[] = [];
  for (const [topic, patterns] of Object.entries(TOPIC_PATTERNS)) {
    if (patterns.some((p) => p.test(text))) {
      found.push(topic);
    }
    if (found.length >= 3) break;
  }
  return found.length > 0 ? found : ["general"];
}

// ── Claude Haiku 4.5 full-path ────────────────────────────────────────────────

const HAIKU_PROMPT = (input: ReviewInput): string => `Analyze this customer review and return a JSON object with these exact fields:
- sentiment: "positive" | "negative" | "neutral" | "mixed"
- score: number from -1.0 (very negative) to 1.0 (very positive), step 0.1
- topics: string[] (max 3, snake_case, e.g. ["delivery", "product_quality", "customer_service"])
- language: ISO 639-1 code (e.g. "ru", "en", "de")
- requires_response: boolean (true if negative, mixed, contains a question, or requests action)
- urgency: "critical" | "high" | "normal" | "low"
  critical = legal threat, serious safety concern, or viral risk
  high = strong negative emotion, public brand damage potential
  normal = standard negative feedback
  low = minor complaint or neutral
- summary_en: one sentence summary in English (max 20 words)

Return ONLY valid JSON. No markdown, no explanations.

Review (source: ${input.source || "unknown"}, rating: ${input.rating ?? "unknown"}/5):
${input.text}`;

async function claudeHaikuAnalyze(
  client: Anthropic,
  input: ReviewInput
): Promise<SentimentResult> {
  const start = Date.now();
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 256,
    messages: [{ role: "user", content: HAIKU_PROMPT(input) }],
  });

  const processingMs = Date.now() - start;
  const rawText =
    response.content[0].type === "text" ? response.content[0].text : "{}";

  let parsed: Partial<SentimentResult>;
  try {
    parsed = JSON.parse(rawText.replace(/```json|```/g, "").trim());
  } catch {
    // Fallback if Claude returns malformed JSON
    parsed = {
      sentiment: "neutral",
      score: 0,
      topics: extractTopicsRulesBased(input.text),
      language: input.language_hint || "auto",
      requires_response: false,
      urgency: "normal",
      summary_en: "Parse error — manual review needed",
    };
  }

  return {
    sentiment: parsed.sentiment ?? "neutral",
    score: parsed.score ?? 0,
    topics: parsed.topics ?? extractTopicsRulesBased(input.text),
    language: parsed.language ?? input.language_hint ?? "auto",
    requires_response: parsed.requires_response ?? false,
    urgency: parsed.urgency ?? "normal",
    summary_en: parsed.summary_en ?? "",
    provider: "claude-haiku-4-5",
    processing_ms: processingMs,
  };
}

// ── Language detection ────────────────────────────────────────────────────────

function isLikelyRussian(text: string): boolean {
  const cyrillicCount = (text.match(/[\u0400-\u04FF]/g) || []).length;
  return cyrillicCount / text.length > 0.3;
}

// ── Main export ───────────────────────────────────────────────────────────────

export class SentimentAnalyzer {
  private client: Anthropic;
  private useDostoevsky: boolean;

  constructor(
    anthropicApiKey: string,
    options: { useDostoevsky?: boolean } = {}
  ) {
    this.client = new Anthropic({ apiKey: anthropicApiKey });
    this.useDostoevsky = options.useDostoevsky ?? true;
  }

  /**
   * Analyze a single review.
   * Strategy:
   *   1. If text is Russian AND Dostoevsky is available → fast local path
   *   2. Otherwise → Claude Haiku 4.5 API call
   *   3. If both fail → rule-based fallback
   */
  async analyze(input: ReviewInput): Promise<SentimentResult> {
    const start = Date.now();

    // Fast path: Dostoevsky for RU text
    if (
      this.useDostoevsky &&
      (input.language_hint === "ru" || isLikelyRussian(input.text))
    ) {
      const d = await dostoevskyAnalyze(input.text);
      if (d !== null) {
        return dostoevskyToResult(d, input.text, Date.now() - start);
      }
    }

    // Full path: Claude Haiku 4.5
    try {
      return await claudeHaikuAnalyze(this.client, input);
    } catch (err) {
      // Fallback: rule-based
      console.error("[SENTIMENT_MULTILANG] Claude Haiku error:", err);
      return {
        sentiment: "neutral",
        score: 0,
        topics: extractTopicsRulesBased(input.text),
        language: input.language_hint || "auto",
        requires_response: false,
        urgency: "normal",
        summary_en: "Sentiment unavailable — fallback used",
        provider: "rule-based",
        processing_ms: Date.now() - start,
      };
    }
  }

  /**
   * Batch analyze multiple reviews.
   * Processes sequentially to respect API rate limits.
   * For high volume, use a queue (Bull/Redis) in the n8n worker instead.
   */
  async analyzeBatch(
    inputs: ReviewInput[],
    options: { delayMs?: number } = {}
  ): Promise<SentimentResult[]> {
    const results: SentimentResult[] = [];
    for (const input of inputs) {
      results.push(await this.analyze(input));
      if (options.delayMs) {
        await new Promise((r) => setTimeout(r, options.delayMs));
      }
    }
    return results;
  }
}

// ── Convenience factory ───────────────────────────────────────────────────────

export function createAnalyzer(
  apiKey?: string,
  options?: { useDostoevsky?: boolean }
): SentimentAnalyzer {
  const key = apiKey || Deno.env.get("ANTHROPIC_API_KEY") || "";
  if (!key) throw new Error("ANTHROPIC_API_KEY is required");
  return new SentimentAnalyzer(key, options);
}

// ── CLI entrypoint ────────────────────────────────────────────────────────────

if (import.meta.main) {
  const text = Deno.args.join(" ") || "Отличный сервис, очень доволен!";
  const analyzer = createAnalyzer();
  const result = await analyzer.analyze({ text });
  console.log(JSON.stringify(result, null, 2));
}
