/**
 * content-brief.ts — AI Content Brief Generator
 * Uses Claude Sonnet 4.6 to produce structured content briefs for the 6-stage content factory.
 * Integrates SurferSEO keyword clusters and supports RU/global dual-market output.
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/content-brief.ts \
 *     --topic "SaaS onboarding checklist" \
 *     --persona "B2B SaaS PM" \
 *     --intent tofu \
 *     --market both
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.30.0";

// ─── Types ───────────────────────────────────────────────────────────────────

interface BriefRequest {
  topic: string;
  persona: string;
  intent: "tofu" | "mofu" | "bofu";
  market: "ru" | "global" | "both";
  targetWordCount?: number;
  additionalContext?: string;
}

interface KeywordData {
  keyword: string;
  volume: number;
  difficulty: number;
  intent: string;
}

interface H2Section {
  heading: string;
  subpoints: string[];
}

interface ContentBrief {
  title: string;
  meta_description: string;
  slug: string;
  target_word_count: number;
  reading_time_min: number;
  primary_keyword: string;
  secondary_keywords: string[];
  semantic_keywords: string[];
  persona_description: string;
  pain_point: string;
  unique_angle: string;
  h1: string;
  h2_structure: H2Section[];
  intro_hook: string;
  data_points_needed: string[];
  cta_recommendation: string;
  internal_link_topics: string[];
  ru_adaptation_notes: string | null;
  estimated_surfer_score_target: number;
}

interface BriefResult {
  requestId: string;
  topic: string;
  market: string;
  keywords: KeywordData[];
  brief: ContentBrief;
  generatedAt: string;
  tokensUsed: number;
}

// ─── SurferSEO keyword fetch ──────────────────────────────────────────────────

async function fetchKeywords(
  topic: string,
  market: string,
  surferKey: string
): Promise<KeywordData[]> {
  const locale = market === "ru" ? "ru-RU" : "en-US";
  console.log(
    `[CONTENT_BRIEF_DEBUG] Fetching SurferSEO keywords for: "${topic}" (locale: ${locale})`
  );

  const url = new URL("https://api.surferseo.com/v1/keywords");
  url.searchParams.set("query", topic);
  url.searchParams.set("locale", locale);
  url.searchParams.set("limit", "20");

  const resp = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${surferKey}`,
      "Content-Type": "application/json",
    },
  });

  if (!resp.ok) {
    console.warn(
      `[CONTENT_BRIEF_DEBUG] SurferSEO ${resp.status} — continuing without keyword data`
    );
    return [];
  }

  const data = await resp.json();
  return ((data.data as Record<string, unknown>[]) || [])
    .map((k) => ({
      keyword: String(k.keyword || k.phrase || ""),
      volume: Number(k.search_volume || k.volume || 0),
      difficulty: Number(k.keyword_difficulty || k.difficulty || 0),
      intent: String(k.search_intent || "informational"),
    }))
    .filter((k) => k.keyword.length > 0)
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 15);
}

// ─── Brief generation ────────────────────────────────────────────────────────

const INTENT_GUIDE: Record<string, string> = {
  tofu:
    "educational, awareness-stage, no sales pitch, focus on problem definition and industry context",
  mofu:
    "solution-aware reader, compare approaches, include case study references, mild CTA toward free trial",
  bofu:
    "decision-ready reader, include pricing context, ROI framing, strong CTA, testimonials",
};

function buildSystemPrompt(): string {
  return `You are a senior content strategist at a SaaS/DTC growth company with 10+ years of SEO experience.
You produce rigorous, data-backed content briefs that writers and AI systems use to create E-E-A-T compliant articles.
Your briefs are structured, specific, and opinionated — never generic.
You understand both global (EN) and Russian (RU) content ecosystems deeply.`;
}

function buildUserPrompt(
  req: BriefRequest,
  keywords: KeywordData[]
): string {
  const primary = keywords.slice(0, 5).map((k) => k.keyword).join(", ");
  const secondary = keywords.slice(5, 15).map((k) => k.keyword).join(", ");
  const topVolume = keywords.length > 0 ? keywords[0].volume : "unknown";

  const marketNote =
    req.market === "ru"
      ? "Write for Russian-speaking audience. Reference RU market context, Yandex/VK/Telegram ecosystem, RU regulations where relevant."
      : req.market === "both"
      ? "Create brief for BOTH markets: (A) global English version and (B) Russian adaptation. Include ru_adaptation_notes with Russian-specific angle."
      : "Write for global English-speaking SaaS/DTC audience. LinkedIn/Twitter/Medium ecosystem.";

  const wordCountHint = req.targetWordCount
    ? `Target word count: ${req.targetWordCount} words.`
    : "Target word count: 1,800–3,000 words depending on topic complexity.";

  const additionalCtx = req.additionalContext
    ? `\nAdditional context: ${req.additionalContext}`
    : "";

  return `Create a detailed content brief for:

TOPIC: ${req.topic}
PERSONA: ${req.persona}
INTENT: ${req.intent} — ${INTENT_GUIDE[req.intent] || "informational"}
MARKET: ${marketNote}
PRIMARY KEYWORDS: ${primary || "derive from topic"}
SECONDARY KEYWORDS: ${secondary || "derive from topic"}
TOP KEYWORD VOLUME: ${topVolume}
${wordCountHint}${additionalCtx}

Return a JSON object with EXACTLY this schema:
{
  "title": "<SEO title, 50-60 chars>",
  "meta_description": "<155-160 chars, includes primary keyword>",
  "slug": "<url-safe-slug, lowercase, hyphens>",
  "target_word_count": <number 1500-4000>,
  "reading_time_min": <number>,
  "primary_keyword": "<string>",
  "secondary_keywords": ["<string>", ...],
  "semantic_keywords": ["<LSI terms>", ...],
  "persona_description": "<2 sentences: who they are + what they want>",
  "pain_point": "<specific problem this article solves>",
  "unique_angle": "<what makes this piece different from top 10 Google results>",
  "h1": "<article headline — compelling, keyword-rich, max 70 chars>",
  "h2_structure": [
    { "heading": "<H2 text>", "subpoints": ["<bullet>", "<bullet>"] },
    ...
  ],
  "intro_hook": "<first paragraph, 2-3 sentences, engaging, no filler phrases>",
  "data_points_needed": ["<specific stat or research to source>", ...],
  "cta_recommendation": "<what CTA to include, where in article, and what copy>",
  "internal_link_topics": ["<related topic to link to internally>", ...],
  "ru_adaptation_notes": "<Russian market specifics if applicable, else null>",
  "estimated_surfer_score_target": <number 70-85>
}

Return ONLY the JSON object. No markdown fences. No extra text.`;
}

async function generateBrief(
  req: BriefRequest,
  keywords: KeywordData[],
  client: Anthropic
): Promise<{ brief: ContentBrief; tokensUsed: number }> {
  console.log(
    `[CONTENT_BRIEF_DEBUG] Calling Claude Sonnet 4.6 for brief: "${req.topic}"`
  );

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    system: buildSystemPrompt(),
    messages: [
      {
        role: "user",
        content: buildUserPrompt(req, keywords),
      },
    ],
  });

  const rawText =
    message.content[0].type === "text" ? message.content[0].text : "{}";
  const tokensUsed =
    (message.usage?.input_tokens ?? 0) + (message.usage?.output_tokens ?? 0);

  console.log(
    `[CONTENT_BRIEF_DEBUG] Tokens used: ${tokensUsed} (in: ${message.usage?.input_tokens}, out: ${message.usage?.output_tokens})`
  );

  let brief: ContentBrief;
  try {
    brief = JSON.parse(rawText) as ContentBrief;
  } catch {
    // Try to extract JSON from text
    const match = rawText.match(/\{[\s\S]+\}/);
    if (!match) {
      throw new Error(
        `[CONTENT_BRIEF_DEBUG] Failed to parse Claude response as JSON. Raw:\n${rawText.slice(0, 500)}`
      );
    }
    brief = JSON.parse(match[0]) as ContentBrief;
  }

  return { brief, tokensUsed };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  // Parse CLI args
  const args = Deno.args;
  const getArg = (name: string, defaultVal = ""): string => {
    const idx = args.indexOf(`--${name}`);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : defaultVal;
  };

  const topic = getArg("topic");
  if (!topic) {
    console.error("Error: --topic is required");
    Deno.exit(1);
  }

  const req: BriefRequest = {
    topic,
    persona: getArg("persona", "B2B SaaS decision maker"),
    intent: (getArg("intent", "tofu") as BriefRequest["intent"]),
    market: (getArg("market", "global") as BriefRequest["market"]),
    targetWordCount: parseInt(getArg("words", "0")) || undefined,
    additionalContext: getArg("context") || undefined,
  };

  // Load API keys
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!anthropicKey) {
    console.error(
      "Error: ANTHROPIC_API_KEY environment variable not set"
    );
    Deno.exit(1);
  }

  const surferKey = Deno.env.get("SURFER_SEO_API_KEY") || "";

  const client = new Anthropic({ apiKey: anthropicKey });

  console.log(
    `\n[CONTENT_BRIEF_DEBUG] Starting brief generation for: "${topic}" | market: ${req.market} | intent: ${req.intent}`
  );

  // Fetch keywords
  let keywords: KeywordData[] = [];
  if (surferKey) {
    keywords = await fetchKeywords(req.topic, req.market, surferKey);
    console.log(
      `[CONTENT_BRIEF_DEBUG] SurferSEO returned ${keywords.length} keywords`
    );
  } else {
    console.warn(
      "[CONTENT_BRIEF_DEBUG] SURFER_SEO_API_KEY not set — skipping keyword fetch"
    );
  }

  // Generate brief
  const { brief, tokensUsed } = await generateBrief(req, keywords, client);

  const result: BriefResult = {
    requestId: `brief_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    topic: req.topic,
    market: req.market,
    keywords,
    brief,
    generatedAt: new Date().toISOString(),
    tokensUsed,
  };

  // Output
  const outputPath = getArg("output");
  if (outputPath) {
    await Deno.writeTextFile(outputPath, JSON.stringify(result, null, 2));
    console.log(`\n[CONTENT_BRIEF_DEBUG] Brief saved to: ${outputPath}`);
  } else {
    console.log("\n" + "─".repeat(60));
    console.log("CONTENT BRIEF OUTPUT");
    console.log("─".repeat(60));
    console.log(JSON.stringify(result, null, 2));
  }

  console.log(`\nBrief generated successfully.`);
  console.log(`  Title: ${brief.h1}`);
  console.log(`  Target words: ${brief.target_word_count}`);
  console.log(`  Primary keyword: ${brief.primary_keyword}`);
  console.log(`  H2 sections: ${brief.h2_structure?.length || 0}`);
  console.log(`  Tokens used: ${tokensUsed}`);
}

main().catch((err) => {
  console.error(`[CONTENT_BRIEF_DEBUG] Fatal error: ${err.message}`);
  Deno.exit(1);
});
