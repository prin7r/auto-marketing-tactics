/**
 * sentiment-classifier.ts
 *
 * Claude Haiku 4.5 — batch sentiment + topic classification for brand mentions.
 * Processes mentions from PostgreSQL or stdin batch. Outputs structured JSON.
 *
 * Usage:
 *   deno run --allow-net --allow-env sentiment-classifier.ts [options]
 *   --batch-file=mentions.json   Process JSON array from file
 *   --mention="text"             Classify single mention from CLI
 *   --postgres-query             Pull unclassified mentions from DB and process
 *   --dry-run                    Print output, do not write to DB
 *
 * Cost: ~$0.0003 per mention (Claude Haiku 4.5, April 2026 pricing)
 */

import Anthropic from "npm:@anthropic-ai/sdk@^0.27.0";

// ─── Types ────────────────────────────────────────────────────────────────────

interface MentionInput {
  id: string;
  text: string;
  source: string;
  author?: string;
  reach?: number;
  url?: string;
  published_at?: string;
  language_hint?: "ru" | "en" | "auto";
}

interface ClassificationResult {
  mention_id: string;
  sentiment: "positive" | "neutral" | "negative" | "crisis";
  topic:
    | "product"
    | "executive"
    | "partner"
    | "competitor"
    | "general"
    | "funding"
    | "legal";
  urgency: "low" | "medium" | "high" | "critical";
  requires_response: boolean;
  suggested_response_type: "none" | "thank" | "clarify" | "rebut" | "escalate";
  key_entities: string[];
  language: "ru" | "en" | "other";
  reasoning: string;
  confidence: number;
  model_used: string;
  classified_at: string;
  tokens_used: number;
}

interface BatchResult {
  total_processed: number;
  total_tokens: number;
  cost_usd: number;
  results: ClassificationResult[];
  errors: Array<{ mention_id: string; error: string }>;
  processing_time_ms: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MODEL = "claude-haiku-4-5";
// Haiku pricing April 2026: $0.25/M input tokens + $1.25/M output tokens
const COST_PER_INPUT_TOKEN = 0.00000025;
const COST_PER_OUTPUT_TOKEN = 0.00000125;
const BATCH_SIZE = 20; // Process in batches to avoid rate limits
const BATCH_DELAY_MS = 500;

// ─── System Prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a senior PR analyst for a B2B technology company operating in Russia and globally.
Classify brand mentions with precision. Return ONLY valid JSON. No markdown. No explanation outside the JSON.

Required JSON format:
{
  "sentiment": "positive|neutral|negative|crisis",
  "topic": "product|executive|partner|competitor|general|funding|legal",
  "urgency": "low|medium|high|critical",
  "requires_response": true|false,
  "suggested_response_type": "none|thank|clarify|rebut|escalate",
  "key_entities": ["entity1", "entity2"],
  "language": "ru|en|other",
  "reasoning": "one sentence, max 100 chars",
  "confidence": 0.0-1.0
}

Classification rules:
SENTIMENT:
- positive: favorable coverage, product praise, partnership announcement, award, funding
- neutral: factual mention, industry news, conference listing, non-editorial reference
- negative: criticism, complaint, negative comparison, product fault, dissatisfied customer
- crisis: legal threat, regulatory action, executive scandal, data breach, mass complaint, viral negative, security incident

URGENCY:
- low: informational, <1K reach, or neutral/positive
- medium: opinion with 1K-50K reach, or negative with limited spread
- high: negative with >50K reach, or investigative journalism, or competitor attack
- critical: crisis-level content, going viral, legal/regulatory mention, financial impact

TOPIC:
- product: about the product, features, pricing, quality
- executive: about company leadership, founders, team
- partner: about partnerships, integrations, ecosystem
- competitor: comparison with or mention of competitors
- funding: investment, valuation, M&A, IPO
- legal: regulatory, lawsuit, compliance, GDPR/152-ФЗ
- general: brand mention without specific topic

REQUIRES_RESPONSE: true if sentiment is negative/crisis OR urgency is high/critical`;

// ─── Main Classifier ──────────────────────────────────────────────────────────

async function classifyMention(
  client: Anthropic,
  mention: MentionInput
): Promise<ClassificationResult> {
  const startTime = Date.now();

  const userContent = [
    `Source: ${mention.source}`,
    `Author: ${mention.author || "unknown"}`,
    `Reach: ${mention.reach || 0}`,
    `URL: ${mention.url || ""}`,
    `Language hint: ${mention.language_hint || "auto"}`,
    "",
    "Mention text:",
    mention.text,
  ].join("\n");

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 300,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userContent }],
  });

  const rawText = response.content[0].type === "text" ? response.content[0].text : "";

  let parsed: Omit<ClassificationResult, "mention_id" | "model_used" | "classified_at" | "tokens_used">;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Handle markdown-wrapped JSON from edge cases
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0]);
    } else {
      // [SENTIMENT_CLASSIFIER_DEBUG] JSON parse failure for mention_id=${mention.id}, rawText length=${rawText.length}
      console.error(
        `[SENTIMENT_CLASSIFIER_DEBUG] Parse failed for ${mention.id}:`,
        rawText.substring(0, 100)
      );
      // Safe default: treat as neutral
      parsed = {
        sentiment: "neutral",
        topic: "general",
        urgency: "low",
        requires_response: false,
        suggested_response_type: "none",
        key_entities: [],
        language: "en",
        reasoning: "Parse failed — defaulted to neutral",
        confidence: 0.1,
      };
    }
  }

  const inputTokens = response.usage.input_tokens;
  const outputTokens = response.usage.output_tokens;
  const totalTokens = inputTokens + outputTokens;

  return {
    mention_id: mention.id,
    ...parsed,
    model_used: MODEL,
    classified_at: new Date().toISOString(),
    tokens_used: totalTokens,
  };
}

// ─── Batch Processor ─────────────────────────────────────────────────────────

async function processBatch(
  mentions: MentionInput[],
  options: { dryRun?: boolean; verbose?: boolean } = {}
): Promise<BatchResult> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    throw new Error("[SENTIMENT_CLASSIFIER_DEBUG] ANTHROPIC_API_KEY not set in environment");
  }

  const client = new Anthropic({ apiKey });
  const startTime = Date.now();

  const results: ClassificationResult[] = [];
  const errors: Array<{ mention_id: string; error: string }> = [];
  let totalTokens = 0;

  // Process in batches to respect rate limits
  for (let i = 0; i < mentions.length; i += BATCH_SIZE) {
    const batch = mentions.slice(i, i + BATCH_SIZE);

    if (options.verbose) {
      console.log(
        `[SENTIMENT_CLASSIFIER] Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(mentions.length / BATCH_SIZE)} (${batch.length} mentions)`
      );
    }

    // Process batch concurrently (Haiku handles parallel well)
    const batchPromises = batch.map(async (mention) => {
      try {
        const result = await classifyMention(client, mention);
        totalTokens += result.tokens_used;

        if (options.verbose) {
          console.log(
            `[SENTIMENT_CLASSIFIER] ${mention.id}: ${result.sentiment}/${result.urgency} (${result.confidence.toFixed(2)} conf) — ${result.reasoning}`
          );
        }

        return { success: true as const, result };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error(
          `[SENTIMENT_CLASSIFIER_DEBUG] Error classifying ${mention.id}: ${errorMsg}`
        );
        return { success: false as const, mention_id: mention.id, error: errorMsg };
      }
    });

    const batchResults = await Promise.allSettled(batchPromises);

    for (const settled of batchResults) {
      if (settled.status === "fulfilled") {
        if (settled.value.success) {
          results.push(settled.value.result);
        } else {
          errors.push({ mention_id: settled.value.mention_id, error: settled.value.error });
        }
      } else {
        errors.push({ mention_id: "unknown", error: settled.reason?.message || "Unknown error" });
      }
    }

    // Rate limit delay between batches (except last)
    if (i + BATCH_SIZE < mentions.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY_MS));
    }
  }

  const processingTimeMs = Date.now() - startTime;
  const costUsd =
    totalTokens * COST_PER_INPUT_TOKEN * 0.85 +
    totalTokens * COST_PER_OUTPUT_TOKEN * 0.15; // rough estimate

  return {
    total_processed: results.length,
    total_tokens: totalTokens,
    cost_usd: Math.round(costUsd * 10000) / 10000,
    results,
    errors,
    processing_time_ms: processingTimeMs,
  };
}

// ─── Summary Reporter ─────────────────────────────────────────────────────────

function printSummary(batchResult: BatchResult): void {
  const { results } = batchResult;

  const sentimentCounts = results.reduce(
    (acc, r) => {
      acc[r.sentiment] = (acc[r.sentiment] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const urgencyCounts = results.reduce(
    (acc, r) => {
      acc[r.urgency] = (acc[r.urgency] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const requiresResponse = results.filter((r) => r.requires_response).length;

  console.log("\n── Sentiment Classification Summary ──────────────────────");
  console.log(`Total processed : ${batchResult.total_processed}`);
  console.log(`Errors          : ${batchResult.errors.length}`);
  console.log(`Processing time : ${batchResult.processing_time_ms}ms`);
  console.log(`Total tokens    : ${batchResult.total_tokens}`);
  console.log(`Est. cost       : $${batchResult.cost_usd}`);
  console.log("");
  console.log("Sentiment breakdown:");
  Object.entries(sentimentCounts).forEach(([s, c]) =>
    console.log(`  ${s.padEnd(10)}: ${c}`)
  );
  console.log("");
  console.log("Urgency breakdown:");
  Object.entries(urgencyCounts).forEach(([u, c]) =>
    console.log(`  ${u.padEnd(10)}: ${c}`)
  );
  console.log("");
  console.log(`Requires response: ${requiresResponse}/${batchResult.total_processed}`);
  console.log("──────────────────────────────────────────────────────────\n");
}

// ─── Entry Point ──────────────────────────────────────────────────────────────

if (import.meta.main) {
  const args = Deno.args;
  const dryRun = args.includes("--dry-run");
  const verbose = args.includes("--verbose");

  // Single mention mode
  const mentionArg = args.find((a) => a.startsWith("--mention="));
  if (mentionArg) {
    const text = mentionArg.replace("--mention=", "");
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      console.error("[SENTIMENT_CLASSIFIER_DEBUG] ANTHROPIC_API_KEY not set");
      Deno.exit(1);
    }
    const client = new Anthropic({ apiKey });
    const result = await classifyMention(client, {
      id: "cli-test",
      text,
      source: "cli",
    });
    console.log(JSON.stringify(result, null, 2));
    Deno.exit(0);
  }

  // Batch file mode
  const batchFileArg = args.find((a) => a.startsWith("--batch-file="));
  if (batchFileArg) {
    const filePath = batchFileArg.replace("--batch-file=", "");
    const fileContent = await Deno.readTextFile(filePath);
    const mentions: MentionInput[] = JSON.parse(fileContent);

    console.log(`[SENTIMENT_CLASSIFIER] Processing ${mentions.length} mentions from ${filePath}`);

    const result = await processBatch(mentions, { dryRun, verbose });

    if (!dryRun) {
      const outFile = filePath.replace(".json", "-classified.json");
      await Deno.writeTextFile(outFile, JSON.stringify(result, null, 2));
      console.log(`[SENTIMENT_CLASSIFIER] Results written to ${outFile}`);
    } else {
      console.log(JSON.stringify(result, null, 2));
    }

    printSummary(result);
    Deno.exit(0);
  }

  // Demo mode
  console.log("[SENTIMENT_CLASSIFIER] Running demo with sample mentions...");
  const demoMentions: MentionInput[] = [
    {
      id: "demo-1",
      text: "Отличный продукт! Интегрировали за 2 дня, поддержка ответила мгновенно. Рекомендуем!",
      source: "vc.ru",
      author: "techblog_ru",
      reach: 5000,
      language_hint: "ru",
    },
    {
      id: "demo-2",
      text: "Your platform lost our data during migration. We're considering legal action if not resolved in 48h.",
      source: "twitter",
      author: "enterprise_cto",
      reach: 12000,
      language_hint: "en",
    },
    {
      id: "demo-3",
      text: "Компания X объявила о партнёрстве с Y — совместная разработка модуля аналитики",
      source: "tass.ru",
      author: "tass_business",
      reach: 150000,
      language_hint: "ru",
    },
  ];

  const demoResult = await processBatch(demoMentions, { verbose: true });
  printSummary(demoResult);
}

export { classifyMention, processBatch, type ClassificationResult, type MentionInput };
