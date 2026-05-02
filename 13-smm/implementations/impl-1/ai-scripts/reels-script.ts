/**
 * Reels Script Generator — Claude Sonnet 4.6
 * Generates hook-driven 30-second short-form video scripts for Reels / TikTok / Shorts.
 * Structure: Hook (0-3s) → Problem (3-8s) → Solution reveal (8-20s) → CTA (20-30s)
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/reels-script.ts
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.39.0";

// ── Types ────────────────────────────────────────────────────────────────────

export type VideoFormat = "reels" | "tiktok" | "shorts";
export type ScriptTone =
  | "storytelling"
  | "educational"
  | "before_after"
  | "challenge"
  | "trending_audio";

export interface ReelsBrief {
  productName: string;
  productDescription: string;
  targetAudience: string;
  painPoint: string;
  keyBenefit: string;
  cta: string;
  brandName: string;
  format: VideoFormat;
  tone: ScriptTone;
  language: "ru" | "en" | "bilingual";
  durationSeconds: 15 | 30 | 60;
  includeTextOverlays?: boolean;
  trendingHook?: string;
}

export interface ScriptSegment {
  timestamp: string;
  durationSeconds: number;
  action: string;
  dialogue: string;
  textOverlay: string | null;
  voiceoverNote: string;
  cameraAngle: string;
}

export interface ReelsScript {
  title: string;
  format: VideoFormat;
  totalDuration: number;
  hookType: string;
  hookText: string;
  segments: ScriptSegment[];
  captionSuggestion: string;
  hashtagSuggestions: string[];
  trendingAudioNote: string;
  productionTips: string[];
  tokensUsed: number;
  model: string;
  generatedAt: string;
}

// ── System prompt ─────────────────────────────────────────────────────────────

function buildReelsSystemPrompt(language: string): string {
  const langNote =
    language === "ru"
      ? "Write the script ENTIRELY in Russian. Dialogue, text overlays, and all copy in Russian."
      : language === "bilingual"
      ? "Write dialogue in Russian, text overlays in English (for global reach), voiceover notes in English."
      : "Write the script in English.";

  return `You are an expert short-form video script writer specializing in Reels, TikTok, and YouTube Shorts for D2C brands.
You understand the hook-driven structure that drives retention in the first 3 seconds.

${langNote}

Script structure for 30-second video:
- Hook (0-3s): Pattern interrupt — stop the scroll. Use one of: question, bold claim, visual shock, trending audio sync
- Problem agitation (3-8s): Identify the pain point the viewer recognizes
- Solution reveal (8-20s): Show/tell the product benefit, ideally with transformation or proof
- CTA (20-30s): Single clear action — link in bio, swipe up, comment keyword, etc.

Proven hook frameworks:
1. "POV: You [relatable situation]" — empathy hook
2. "Stop doing X — do this instead" — authority hook
3. "This [product] changed my [outcome] in [timeframe]" — transformation hook
4. "[Number] things I wish I knew about [topic]" — curiosity hook
5. "Wait for it..." — suspense hook

Return ONLY valid JSON matching this schema (no markdown fences):
{
  "title": string,
  "hookType": string,
  "hookText": string,
  "segments": [
    {
      "timestamp": "0:00-0:03",
      "durationSeconds": 3,
      "action": string,
      "dialogue": string,
      "textOverlay": string|null,
      "voiceoverNote": string,
      "cameraAngle": string
    }
  ],
  "captionSuggestion": string,
  "hashtagSuggestions": string[],
  "trendingAudioNote": string,
  "productionTips": string[]
}`;
}

// ── Generator ─────────────────────────────────────────────────────────────────

export async function generateReelsScript(
  brief: ReelsBrief,
  apiKey?: string
): Promise<ReelsScript> {
  const key = apiKey ?? Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");

  const client = new Anthropic({ apiKey: key });

  const userPrompt = `Create a ${brief.durationSeconds}-second ${brief.format} script for:

Product: ${brief.productName}
Description: ${brief.productDescription}
Target audience: ${brief.targetAudience}
Pain point to address: ${brief.painPoint}
Key benefit to highlight: ${brief.keyBenefit}
CTA: ${brief.cta}
Brand: ${brief.brandName}
Tone: ${brief.tone}
Language: ${brief.language}
Include text overlays: ${brief.includeTextOverlays ?? true}
${brief.trendingHook ? `Trending hook/audio to reference: ${brief.trendingHook}` : ""}

Generate a compelling hook-first script with clear timestamp breakdown.
Each segment should tell the director exactly what to film and what copy to show.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6-20251101",
    max_tokens: 2048,
    system: buildReelsSystemPrompt(brief.language),
    messages: [{ role: "user", content: userPrompt }],
  });

  const rawText =
    response.content[0].type === "text" ? response.content[0].text : "";

  let parsed: Omit<
    ReelsScript,
    "format" | "totalDuration" | "tokensUsed" | "model" | "generatedAt"
  >;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const stripped = rawText.replace(/```json\n?|```/g, "").trim();
    parsed = JSON.parse(stripped);
  }

  return {
    ...parsed,
    format: brief.format,
    totalDuration: brief.durationSeconds,
    tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
    model: response.model,
    generatedAt: new Date().toISOString(),
  };
}

// ── Batch generation for A/B testing ─────────────────────────────────────────

export async function generateReelsVariants(
  brief: ReelsBrief,
  variants: Partial<ReelsBrief>[],
  apiKey?: string
): Promise<ReelsScript[]> {
  const briefs = variants.map((v) => ({ ...brief, ...v }));
  return Promise.all(briefs.map((b) => generateReelsScript(b, apiKey)));
}

// ── Script formatter (for production teams) ───────────────────────────────────

export function formatScriptForProduction(script: ReelsScript): string {
  const lines: string[] = [
    `═══════════════════════════════════════`,
    `  REELS SCRIPT: ${script.title}`,
    `  Format: ${script.format.toUpperCase()} | Duration: ${script.totalDuration}s`,
    `═══════════════════════════════════════`,
    ``,
    `HOOK TYPE: ${script.hookType}`,
    `OPENING LINE: "${script.hookText}"`,
    ``,
    `── SEGMENTS ───────────────────────────`,
  ];

  for (const seg of script.segments) {
    lines.push(``);
    lines.push(`[${seg.timestamp}] — ${seg.durationSeconds}s`);
    lines.push(`Camera: ${seg.cameraAngle}`);
    lines.push(`Action: ${seg.action}`);
    lines.push(`Dialogue: "${seg.dialogue}"`);
    if (seg.textOverlay) lines.push(`TEXT OVERLAY: "${seg.textOverlay}"`);
    lines.push(`VO Note: ${seg.voiceoverNote}`);
  }

  lines.push(``);
  lines.push(`── CAPTION ────────────────────────────`);
  lines.push(script.captionSuggestion);
  lines.push(``);
  lines.push(`── HASHTAGS ───────────────────────────`);
  lines.push(script.hashtagSuggestions.map((h) => `#${h}`).join(" "));
  lines.push(``);
  lines.push(`── TRENDING AUDIO ─────────────────────`);
  lines.push(script.trendingAudioNote);
  lines.push(``);
  lines.push(`── PRODUCTION TIPS ────────────────────`);
  script.productionTips.forEach((tip, i) => lines.push(`${i + 1}. ${tip}`));

  return lines.join("\n");
}

// ── CLI demo ─────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const brief: ReelsBrief = {
    productName: "Organic Cotton Tote Bag",
    productDescription:
      "100% organic cotton, GOTS certified, 6 colors, 15L capacity, reinforced handles",
    targetAudience:
      "Women 22-35, eco-conscious, urban, interested in sustainable fashion",
    painPoint:
      "Plastic bags are embarrassing at farmers markets — eco shoppers feel guilty using them",
    keyBenefit:
      "Stylish + sustainable: one bag replaces 1,000 plastic bags over its lifetime",
    cta: "Link in bio → get yours for 1,490 ₽",
    brandName: Deno.env.get("BRAND_NAME") ?? "EcoBrand",
    format: "reels",
    tone: "storytelling",
    language: "ru",
    durationSeconds: 30,
    includeTextOverlays: true,
    trendingHook: "POV format",
  };

  console.log("[REELS_SCRIPT] Generating 30s Reels script...");
  const script = await generateReelsScript(brief);
  console.log(
    `[REELS_SCRIPT] Model: ${script.model} | Tokens: ${script.tokensUsed}`
  );
  console.log("\n" + formatScriptForProduction(script));
}
