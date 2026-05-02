/**
 * Brand-Safety Classifier — Claude Haiku 4.5
 *
 * Classifies page/site content for brand suitability before bidding.
 * Returns GARM-tier risk level and IAB content categories.
 *
 * Called from n8n (HTTP Request to this service) or directly as a library.
 * In production: cache classifications in Redis (TTL 24h) to avoid re-classifying
 * known domains on every bid request.
 *
 * GARM Brand Safety Floor Tiers (2023+):
 *   - T1: Adult content, obscenity, profanity
 *   - T2: Arms/ammunition, illegal drugs, hate speech
 *   - T3: Violence, online piracy
 *   - T4: Spam/harmful sites, malware, cybersecurity threats
 *   - Suitability: brand_suitable | brand_unsafe | contextually_safe
 *
 * Model: claude-haiku-4-5 (cost-efficient; <$0.001 per classification)
 */

import Anthropic from "@anthropic-ai/sdk";
import { createClient, type RedisClientType } from "redis";

// ─── Types ───────────────────────────────────────────────────────────────────

export type GARMTier = "T1" | "T2" | "T3" | "T4" | "clean";

export type BrandSuitability = "brand_suitable" | "contextually_safe" | "brand_unsafe";

export interface ClassificationInput {
  /** URL being evaluated */
  url: string;
  /** Page title (from bid request or crawler) */
  title?: string;
  /** Page meta description or first 500 chars of body text */
  contentSnippet?: string;
  /** IAB category from publisher bid request (e.g. "IAB1-1") */
  publisherCategory?: string;
}

export interface ClassificationResult {
  url: string;
  suitability: BrandSuitability;
  garmTier: GARMTier;
  /** Detected IAB content categories (up to 3) */
  iabCategories: string[];
  /** GARM risk flags found */
  riskFlags: string[];
  /** Confidence 0–1 */
  confidence: number;
  /** True if served from Redis cache */
  cached: boolean;
  /** Classification model used */
  model: string;
  /** Reasoning summary (1–2 sentences) */
  reasoning: string;
}

export interface ClassifierConfig {
  anthropicApiKey: string;
  redisUrl?: string;
  cacheTtlSeconds?: number;
  /** Reject below this confidence (0–1). Default 0.7 */
  confidenceThreshold?: number;
}

// ─── Cache Helpers ────────────────────────────────────────────────────────────

const CACHE_KEY = (url: string): string =>
  `brand_safety:${Buffer.from(url).toString("base64").slice(0, 64)}`;

async function getCached(
  redis: RedisClientType | null,
  url: string,
): Promise<ClassificationResult | null> {
  if (!redis) return null;
  const raw = await redis.get(CACHE_KEY(url));
  if (!raw) return null;
  const parsed = JSON.parse(raw) as ClassificationResult;
  return { ...parsed, cached: true };
}

async function setCached(
  redis: RedisClientType | null,
  result: ClassificationResult,
  ttl: number,
): Promise<void> {
  if (!redis) return;
  await redis.setEx(CACHE_KEY(result.url), ttl, JSON.stringify(result));
}

// ─── Claude Haiku 4.5 Classification ─────────────────────────────────────────

const CLASSIFICATION_PROMPT = `You are a brand safety classifier for digital advertising. Evaluate the provided web page information and classify it according to GARM (Global Alliance for Responsible Media) brand safety standards.

Input: URL, title, content snippet, and publisher-declared IAB category.

Respond in strict JSON with this exact schema:
{
  "suitability": "brand_suitable" | "contextually_safe" | "brand_unsafe",
  "garm_tier": "clean" | "T1" | "T2" | "T3" | "T4",
  "iab_categories": ["IAB1-1", "IAB2-3"],
  "risk_flags": [],
  "confidence": 0.85,
  "reasoning": "Brief 1-2 sentence explanation."
}

GARM tiers:
- clean: No safety concerns. Appropriate for all brand advertising.
- T1: Adult content, obscenity, profanity. Must block for all brands.
- T2: Arms/ammunition, illegal drugs/tobacco to minors, hate speech. Block for most brands.
- T3: Violence/graphic content, online piracy. Block unless explicit brand exception.
- T4: Spam/malware/phishing. Always block.

suitability:
- brand_suitable: clean content, fully appropriate
- contextually_safe: neutral but potentially adjacent to sensitive topics
- brand_unsafe: any GARM tier T1-T4 flag present

Output ONLY the JSON object. No prose, no markdown fences.`;

export async function classifyContent(
  input: ClassificationInput,
  config: ClassifierConfig,
  redis: RedisClientType | null = null,
): Promise<ClassificationResult> {
  const cacheTtl = config.cacheTtlSeconds ?? 86_400; // 24h default
  const confidenceThreshold = config.confidenceThreshold ?? 0.7;

  // 1. Cache hit check
  const cached = await getCached(redis, input.url);
  if (cached) {
    console.log(`[BRAND_SAFETY] Cache hit for ${input.url} → ${cached.suitability}`);
    return cached;
  }

  // 2. Build user message
  const userContent = [
    `URL: ${input.url}`,
    input.title ? `Title: ${input.title}` : "",
    input.publisherCategory ? `Publisher IAB Category: ${input.publisherCategory}` : "",
    input.contentSnippet
      ? `Content snippet (first 500 chars): ${input.contentSnippet.slice(0, 500)}`
      : "Content snippet: not available",
  ]
    .filter(Boolean)
    .join("\n");

  // 3. Call Claude Haiku 4.5
  const client = new Anthropic({ apiKey: config.anthropicApiKey });

  let rawResponse: string;
  try {
    const message = await client.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: `${CLASSIFICATION_PROMPT}\n\n---\nClassify this page:\n${userContent}`,
        },
      ],
    });

    rawResponse =
      message.content[0].type === "text" ? message.content[0].text : "";
  } catch (err) {
    console.error(`[BRAND_SAFETY] Claude API error for ${input.url}:`, err);
    // Fail open: return contextually_safe to avoid blocking all impressions on API failure
    return {
      url: input.url,
      suitability: "contextually_safe",
      garmTier: "clean",
      iabCategories: input.publisherCategory ? [input.publisherCategory] : [],
      riskFlags: [],
      confidence: 0,
      cached: false,
      model: "claude-haiku-4-5",
      reasoning: "Classification failed (API error) — defaulting to contextually_safe.",
    };
  }

  // 4. Parse JSON response
  let parsed: {
    suitability: BrandSuitability;
    garm_tier: GARMTier;
    iab_categories: string[];
    risk_flags: string[];
    confidence: number;
    reasoning: string;
  };

  try {
    // Strip any accidental markdown fences
    const clean = rawResponse.replace(/```json|```/g, "").trim();
    parsed = JSON.parse(clean);
  } catch {
    console.error(`[BRAND_SAFETY] JSON parse error for ${input.url}: ${rawResponse}`);
    return {
      url: input.url,
      suitability: "contextually_safe",
      garmTier: "clean",
      iabCategories: [],
      riskFlags: [],
      confidence: 0,
      cached: false,
      model: "claude-haiku-4-5",
      reasoning: "Parse error — defaulting to contextually_safe.",
    };
  }

  // 5. Apply confidence threshold
  const effectiveSuitability =
    parsed.confidence < confidenceThreshold ? "contextually_safe" : parsed.suitability;

  const result: ClassificationResult = {
    url: input.url,
    suitability: effectiveSuitability,
    garmTier: parsed.garm_tier ?? "clean",
    iabCategories: parsed.iab_categories ?? [],
    riskFlags: parsed.risk_flags ?? [],
    confidence: parsed.confidence ?? 0,
    cached: false,
    model: "claude-haiku-4-5",
    reasoning: parsed.reasoning ?? "",
  };

  console.log(
    `[BRAND_SAFETY] ${input.url} → ${result.suitability} (GARM ${result.garmTier}, conf=${result.confidence.toFixed(2)})`,
  );

  // 6. Cache result
  await setCached(redis, result, cacheTtl);

  return result;
}

// ─── Batch Classification ─────────────────────────────────────────────────────

export async function classifyBatch(
  inputs: ClassificationInput[],
  config: ClassifierConfig,
  redis: RedisClientType | null = null,
  concurrency = 5,
): Promise<ClassificationResult[]> {
  const results: ClassificationResult[] = [];

  // Process in chunks to respect rate limits
  for (let i = 0; i < inputs.length; i += concurrency) {
    const chunk = inputs.slice(i, i + concurrency);
    const chunkResults = await Promise.all(
      chunk.map((input) => classifyContent(input, config, redis)),
    );
    results.push(...chunkResults);
  }

  const safe = results.filter((r) => r.suitability === "brand_suitable").length;
  const contextual = results.filter((r) => r.suitability === "contextually_safe").length;
  const unsafe = results.filter((r) => r.suitability === "brand_unsafe").length;
  console.log(
    `[BRAND_SAFETY_BATCH] ${inputs.length} classified: ${safe} suitable, ${contextual} contextual, ${unsafe} unsafe`,
  );

  return results;
}

// ─── CLI Entry ────────────────────────────────────────────────────────────────

if (require.main === module) {
  (async () => {
    const apiKey = process.env.ANTHROPIC_API_KEY || "";
    if (!apiKey) throw new Error("[BRAND_SAFETY] ANTHROPIC_API_KEY not set");

    const config: ClassifierConfig = { anthropicApiKey: apiKey };

    const testInputs: ClassificationInput[] = [
      { url: "https://forbes.com/business/marketing", title: "Marketing Analytics Trends 2026" },
      { url: "https://hbr.org/2026/b2b-strategy", title: "B2B Go-to-Market Strategy" },
      {
        url: "https://example-spam-site.xyz/casino",
        title: "Win Money Fast",
        contentSnippet: "Free casino games, betting, win real money",
      },
    ];

    const results = await classifyBatch(testInputs, config);
    results.forEach((r) => {
      console.log(`${r.url}: ${r.suitability} (GARM:${r.garmTier}) — ${r.reasoning}`);
    });
  })().catch(console.error);
}
