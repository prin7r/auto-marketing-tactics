#!/usr/bin/env -S deno run --allow-env --allow-net

/**
 * content-brief.ts — Claude Sonnet 4.6 content brief generator
 * Input: keyword cluster (JSON array) + market config
 * Output: structured content brief per keyword, written to stdout as NDJSON
 *
 * Usage:
 *   export ANTHROPIC_API_KEY=sk-ant-...
 *   echo '[{"keyword":"seo automation","language":"en","market":"global"}]' | deno run --allow-env --allow-net ai-scripts/content-brief.ts
 *   # or pass a JSON file:
 *   deno run --allow-env --allow-net ai-scripts/content-brief.ts --input keywords.json
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.39.0";

interface KeywordInput {
  keyword: string;
  language: "en" | "ru";
  market: "global" | "ru" | "dual";
  search_volume?: number;
  cluster_id?: string;
  target_url?: string; // if refresh brief
}

interface ContentBrief {
  keyword: string;
  language: string;
  market: string;
  title: string;
  meta_description: string;
  search_intent: "informational" | "commercial" | "transactional" | "navigational";
  content_angle: string;
  word_count_target: number;
  primary_keyword: string;
  secondary_keywords: string[];
  outline: OutlineSection[];
  internal_link_targets: string[];
  schema_types: string[];
  competitors_to_beat: string[];
  ru_uniqueness_note?: string;
  geo_aeo_elements?: string[];
}

interface OutlineSection {
  level: "H2" | "H3";
  heading: string;
  notes: string[];
  word_count: number;
}

const SYSTEM_EN = `You are a senior SEO strategist specializing in Google + AI search (GEO/AEO) for B2B content companies.

Rules:
- Every article must have an answer-first intro (40-60 words that directly answer the query)
- Include FAQPage and Article schema types by default
- Outline each H2/H3 with 3-5 bullet notes for the writer
- secondary_keywords must be semantically related (not just variations)
- geo_aeo_elements: list 3-5 structural elements that improve ChatGPT/Perplexity citation probability
- E-E-A-T signals: mandate named author, external citations, first-person experience note
- competitors_to_beat: top 3 SERP titles to outrank (use your knowledge of typical SERP patterns)`;

const SYSTEM_RU = `Ты старший SEO-стратег, специализирующийся на Яндексе и контентном бизнесе для рунета.

Правила:
- Весь бриф пиши на русском языке
- Яндекс ранжирует по поведенческим факторам: цель — удержать читателя, структура важнее ключей
- Уникальность текста: ≥85% по text.ru (укажи это в ru_uniqueness_note)
- Антиплагиат: нельзя копировать конкурентов, нужна оригинальная точка зрения
- Каждый H2 должен отвечать на реальный вопрос пользователя (из Яндекс.Вордстат)
- schema_types: статья должна содержать Article + FAQPage как минимум
- Для E-E-A-T в Яндексе: указывай автора, его опыт, дату актуализации, источники`;

async function generateBrief(
  client: Anthropic,
  input: KeywordInput
): Promise<ContentBrief | null> {
  const isRu = input.language === "ru";
  const systemPrompt = isRu ? SYSTEM_RU : SYSTEM_EN;

  const userPrompt = isRu
    ? `Сгенерируй детальный SEO-бриф для ключевого слова: "${input.keyword}"
Рынок: ${input.market}
Язык: русский
${input.target_url ? `Обновление страницы: ${input.target_url}` : "Новая страница"}
Объём поиска: ${input.search_volume ?? "неизвестен"}

Верни JSON-объект строго по схеме ContentBrief без markdown-оберток.`
    : `Generate a detailed SEO content brief for keyword: "${input.keyword}"
Market: ${input.market}
Language: English
${input.target_url ? `Page refresh: ${input.target_url}` : "New page"}
Search volume: ${input.search_volume ?? "unknown"}

Return a JSON object strictly matching the ContentBrief schema. No markdown wrappers.`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const rawText = message.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { type: "text"; text: string }).text)
    .join("");

  const cleaned = rawText.replace(/^```json\n?|```$/gm, "").trim();

  try {
    const brief = JSON.parse(cleaned) as ContentBrief;
    return {
      ...brief,
      keyword: input.keyword,
      language: input.language,
      market: input.market,
    };
  } catch (e) {
    console.error(
      `[content-brief] JSON parse error for "${input.keyword}":`,
      (e as Error).message
    );
    console.error("[content-brief] Raw response:", cleaned.slice(0, 500));
    return null;
  }
}

async function main() {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    console.error("[content-brief] ANTHROPIC_API_KEY not set");
    Deno.exit(1);
  }

  const client = new Anthropic({ apiKey });

  // Parse --input flag or read from stdin
  let keywords: KeywordInput[] = [];
  const args = Deno.args;
  const inputFlagIdx = args.indexOf("--input");

  if (inputFlagIdx !== -1 && args[inputFlagIdx + 1]) {
    const filePath = args[inputFlagIdx + 1];
    const text = await Deno.readTextFile(filePath);
    keywords = JSON.parse(text);
  } else {
    const stdinText = new TextDecoder().decode(await Deno.stdin.readable.getReader().read().then(r => r.value ?? new Uint8Array()));
    if (stdinText.trim()) {
      keywords = JSON.parse(stdinText.trim());
    }
  }

  if (!Array.isArray(keywords) || keywords.length === 0) {
    console.error("[content-brief] No keywords provided. Pass JSON array via stdin or --input file.json");
    Deno.exit(1);
  }

  console.error(`[content-brief] Processing ${keywords.length} keywords...`);

  // Process sequentially to avoid rate limits; use --parallel flag for batch
  const parallel = args.includes("--parallel");
  const concurrency = parallel ? 3 : 1;

  const results: (ContentBrief | null)[] = [];

  for (let i = 0; i < keywords.length; i += concurrency) {
    const batch = keywords.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map((kw) => generateBrief(client, kw))
    );
    results.push(...batchResults);

    // Rate-limit guard: 1s between batches
    if (i + concurrency < keywords.length) {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  // Output NDJSON to stdout
  for (const brief of results) {
    if (brief) {
      console.log(JSON.stringify(brief));
    }
  }

  const failed = results.filter((r) => !r).length;
  console.error(
    `[content-brief] Done. Success: ${results.length - failed}, Failed: ${failed}`
  );
}

await main();
