/**
 * SMM Caption Generator — Claude Sonnet 4.6
 * Generates platform-native captions + hashtag sets for D2C dual-market brands.
 * Platforms: Instagram, TikTok, VK, Telegram, LinkedIn, Pinterest
 * Markets: RU (primary), Global (secondary)
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/caption-generator.ts
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.39.0";

// ── Types ────────────────────────────────────────────────────────────────────

export type Platform =
  | "instagram"
  | "tiktok"
  | "vk"
  | "telegram"
  | "linkedin"
  | "pinterest";

export type Market = "ru" | "global" | "dual";

export interface PostBrief {
  title: string;
  body: string;
  imageAlt?: string;
  market: Market;
  platforms: Platform[];
  brandName: string;
  brandWebsite: string;
  productPrice?: string;
  productCategory?: string;
  tone?: "professional" | "playful" | "urgent" | "educational";
}

export interface PlatformCaption {
  caption: string;
  hashtags: string[];
  characterCount: number;
  charLimit: number;
  withinLimit: boolean;
}

export type CaptionSet = Record<Platform, PlatformCaption>;

export interface CaptionResult {
  captions: Partial<CaptionSet>;
  tokensUsed: number;
  model: string;
  generatedAt: string;
  rfComplianceNote?: string;
}

// ── Platform constraints ─────────────────────────────────────────────────────

const PLATFORM_LIMITS: Record<Platform, number> = {
  instagram: 2200,
  tiktok: 2200,
  vk: 16000,
  telegram: 4096,
  linkedin: 3000,
  pinterest: 500,
};

const PLATFORM_HASHTAG_LIMITS: Record<Platform, number> = {
  instagram: 30,
  tiktok: 20,
  vk: 10,
  telegram: 5,
  linkedin: 5,
  pinterest: 20,
};

// ── System prompt ────────────────────────────────────────────────────────────

function buildSystemPrompt(market: Market): string {
  const rfNote =
    market === "ru" || market === "dual"
      ? `
IMPORTANT RF COMPLIANCE:
- Instagram and Facebook are designated "extremist organizations" in Russia (RF court ruling 2022).
- NEVER include Instagram @handles, Facebook links, or Meta brand references in VK or Telegram captions.
- For VK/Telegram captions: use Russian language, warm community tone, mention VK group or Telegram channel handle only.
- All paid VK/Telegram promotional content must include ERID token placeholder: [ERID:TOKEN] at the start of paid posts.
- TikTok for Business is unavailable for RF-registered merchants; do not reference TikTok Shop in RU-market captions.`
      : "";

  return `You are an expert social media copywriter for D2C brands with audiences in Russia and globally.
Your task: generate platform-native captions and hashtag arrays for each requested platform.

Platform character limits and native tones:
- Instagram: max 2200 chars; visual-forward; storytelling; 10-20 hashtags; English or bilingual
- TikTok: max 2200 chars; energetic, Gen-Z friendly; trending sounds references ok; 5-10 hashtags
- VK: max 16000 chars; conversational Russian; community warmth; 5-10 hashtags; emoji freely
- Telegram: max 4096 chars; direct, personal Russian; no hashtag spam (max 3-5); HTML formatting ok (<b>, <i>)
- LinkedIn: max 3000 chars; professional, value-driven; English; industry insight angle; 3-5 hashtags
- Pinterest: max 500 chars; descriptive, searchable; product-benefit focused; 10-20 hashtags

Rules:
1. Each caption must be written AS IF it is the ONLY platform copy — no copy-paste
2. Hashtags returned as array of strings WITHOUT the # prefix
3. Never exceed character limits for caption + hashtag string combined
4. Return ONLY valid JSON matching the schema — no markdown fences, no commentary
${rfNote}

Output schema (return ALL requested platforms):
{
  "instagram": {"caption": string, "hashtags": string[]},
  "tiktok": {"caption": string, "hashtags": string[]},
  "vk": {"caption": string, "hashtags": string[]},
  "telegram": {"caption": string, "hashtags": string[]},
  "linkedin": {"caption": string, "hashtags": string[]},
  "pinterest": {"caption": string, "hashtags": string[]}
}`;
}

// ── Main generator ────────────────────────────────────────────────────────────

export async function generateCaptions(
  brief: PostBrief,
  apiKey?: string
): Promise<CaptionResult> {
  const key = apiKey ?? Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");

  const client = new Anthropic({ apiKey: key });

  // RF compliance gate: skip Meta platforms if market=ru
  const effectivePlatforms =
    brief.market === "ru"
      ? brief.platforms.filter((p) => p !== "instagram" && p !== "tiktok")
      : brief.platforms;

  const rfNote =
    brief.market === "ru"
      ? "RF market mode: Instagram and TikTok excluded (Meta RF ban + TikTok Shop restriction)."
      : undefined;

  const userPrompt = `Generate captions for these platforms: ${effectivePlatforms.join(", ")}

Post brief:
Title: ${brief.title}
Body: ${brief.body}
Image alt: ${brief.imageAlt ?? "product lifestyle image"}
Market: ${brief.market}
Brand: ${brief.brandName}
Website: ${brief.brandWebsite}
${brief.productPrice ? `Price: ${brief.productPrice}` : ""}
${brief.productCategory ? `Category: ${brief.productCategory}` : ""}
Tone: ${brief.tone ?? "professional"}

Return JSON for all ${effectivePlatforms.length} platforms listed above.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6-20251101",
    max_tokens: 4096,
    system: buildSystemPrompt(brief.market),
    messages: [{ role: "user", content: userPrompt }],
  });

  const rawText =
    response.content[0].type === "text" ? response.content[0].text : "";

  let parsed: Record<string, { caption: string; hashtags: string[] }>;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const stripped = rawText.replace(/```json\n?|```/g, "").trim();
    parsed = JSON.parse(stripped);
  }

  const captions: Partial<CaptionSet> = {};
  for (const platform of effectivePlatforms) {
    const data = parsed[platform];
    if (!data) continue;

    const hashtagStr = data.hashtags.map((h) => `#${h}`).join(" ");
    const fullText = `${data.caption}\n\n${hashtagStr}`;
    const charLimit = PLATFORM_LIMITS[platform];

    captions[platform] = {
      caption: data.caption,
      hashtags: data.hashtags.slice(0, PLATFORM_HASHTAG_LIMITS[platform]),
      characterCount: fullText.length,
      charLimit,
      withinLimit: fullText.length <= charLimit,
    };
  }

  return {
    captions,
    tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
    model: response.model,
    generatedAt: new Date().toISOString(),
    rfComplianceNote: rfNote,
  };
}

// ── Batch generator ───────────────────────────────────────────────────────────

export async function generateCaptionsBatch(
  briefs: PostBrief[],
  concurrency = 3
): Promise<CaptionResult[]> {
  const results: CaptionResult[] = [];
  for (let i = 0; i < briefs.length; i += concurrency) {
    const batch = briefs.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(generateCaptions));
    results.push(...batchResults);
  }
  return results;
}

// ── Hashtag deduplication utility ─────────────────────────────────────────────

export function deduplicateHashtags(hashtags: string[]): string[] {
  const seen = new Set<string>();
  return hashtags.filter((tag) => {
    const normalized = tag.toLowerCase().replace(/^#/, "");
    if (seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

// ── CLI demo ─────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const brief: PostBrief = {
    title: "New Arrival: Organic Cotton Tote Bag",
    body:
      "Our new tote bag is made from 100% organic cotton. Eco-friendly, durable, and stylish for everyday use. Perfect gift for eco-conscious shoppers. Now available in 6 colors.",
    imageAlt: "Woman holding beige organic cotton tote bag at farmers market",
    market: "dual",
    platforms: [
      "instagram",
      "tiktok",
      "vk",
      "telegram",
      "linkedin",
      "pinterest",
    ],
    brandName: Deno.env.get("BRAND_NAME") ?? "EcoBrand",
    brandWebsite: Deno.env.get("BRAND_WEBSITE") ?? "https://example.com",
    productPrice: "1 490 ₽",
    productCategory: "Accessories",
    tone: "playful",
  };

  console.log("[CAPTION_GEN] Generating captions for dual-market brief...");
  const result = await generateCaptions(brief);

  console.log(
    `[CAPTION_GEN] Model: ${result.model} | Tokens: ${result.tokensUsed}`
  );
  if (result.rfComplianceNote) {
    console.log(`[CAPTION_GEN] RF note: ${result.rfComplianceNote}`);
  }

  for (const [platform, data] of Object.entries(result.captions)) {
    const d = data as PlatformCaption;
    console.log(`\n── ${platform.toUpperCase()} ──`);
    console.log(d.caption);
    console.log("Hashtags:", d.hashtags.map((h) => `#${h}`).join(" "));
    console.log(
      `Chars: ${d.characterCount}/${d.charLimit} ${d.withinLimit ? "✓" : "⚠ OVER LIMIT"}`
    );
  }
}
