// Prompt templates for the content pipeline.
// All LLM calls use claude-sonnet-4-6 (generation) or claude-haiku-4-5-20251001 (classification).
// Opus 4.7 reserved for deep strategic passes.

export interface BriefContext {
  keyword: string;
  secondaryKeywords: string[];
  intent: "TOFU" | "MOFU" | "BOFU";
  wordCountTarget: number;
  audience: string;
  surferData?: string;
}

export interface DraftContext {
  briefId: string;
  keyword: string;
  outline: string;
  targetWordCount: number;
  previousSection?: string;
}

export interface RepurposeContext {
  articleTitle: string;
  articleBody: string;
  targetPlatform: "twitter_thread" | "linkedin" | "telegram";
}

// ─── Brief generation ─────────────────────────────────────────────────────────

export function buildBriefSystemPrompt(): string {
  return `You are a senior SEO content strategist specialising in B2B SaaS content.
Your task is to produce structured content briefs in valid JSON.
You MUST return only a JSON object, no markdown fences, no explanation.`;
}

export function buildBriefUserPrompt(ctx: BriefContext): string {
  const keywords = ctx.secondaryKeywords.join(", ") || "none";
  const surfer = ctx.surferData
    ? `\nSurferSEO data:\n${ctx.surferData}`
    : "";
  return `Create a content brief for the keyword: "${ctx.keyword}"
Secondary keywords: ${keywords}
Search intent: ${ctx.intent}
Target word count: ${ctx.wordCountTarget}
Target audience: ${ctx.audience}${surfer}

Return JSON with this shape:
{
  "title": string,
  "metaDescription": string,
  "intent": "${ctx.intent}",
  "targetWordCount": number,
  "h2Structure": string[],
  "internalLinkTargets": string[],
  "ctaRecommendation": string,
  "eeatSignals": string[],
  "keywords": { "primary": string, "secondary": string[] }
}`;
}

// ─── Draft generation (prompt chain: outline → sections → final) ──────────────

export function buildOutlineSystemPrompt(): string {
  return `You are an expert long-form content writer.
Produce a detailed section-by-section outline in JSON only.
No markdown, no explanation outside JSON.`;
}

export function buildOutlineUserPrompt(ctx: DraftContext): string {
  return `Article keyword: "${ctx.keyword}"
Brief outline: ${ctx.outline}
Target word count: ${ctx.targetWordCount}

Return JSON:
{
  "sections": [
    { "h2": string, "h3s": string[], "keyPoints": string[], "wordCount": number }
  ]
}`;
}

export function buildSectionSystemPrompt(): string {
  return `You are an expert B2B content writer. Write the requested article section.
- Include E-E-A-T signals: data points, expert perspective, original insight.
- Output only the section text in markdown.`;
}

export function buildSectionUserPrompt(
  h2: string,
  keyPoints: string[],
  targetWords: number,
  previousSection?: string,
): string {
  const prev = previousSection
    ? `\nPrevious section (for continuity):\n${previousSection.slice(0, 400)}\n`
    : "";
  return `Write the section: "${h2}"
Key points to cover: ${keyPoints.join("; ")}
Target word count for this section: ${targetWords}${prev}

Return the section in markdown.`;
}

export function buildFinalAssemblySystemPrompt(): string {
  return `You are a senior editor. Assemble sections into a cohesive article.
Ensure smooth transitions, consistent voice, and no duplicate content.
Return the full article in markdown.`;
}

export function buildFinalAssemblyUserPrompt(
  title: string,
  sections: string[],
): string {
  return `Article title: "${title}"

Sections:
${sections.map((s, i) => `--- Section ${i + 1} ---\n${s}`).join("\n\n")}

Assemble into a complete, publication-ready article in markdown.
Add a compelling introduction and a conclusion with CTA.`;
}

// ─── Repurposing ──────────────────────────────────────────────────────────────

export function buildRepurposeSystemPrompt(
  platform: RepurposeContext["targetPlatform"],
): string {
  const rules: Record<RepurposeContext["targetPlatform"], string> = {
    twitter_thread: `You are a social media copywriter specialising in Twitter/X threads.
Rules:
- 8–12 tweets
- First tweet: hook (stat, bold claim, or question)
- Each tweet: one idea, max 280 chars
- Last tweet: CTA + article link placeholder [LINK]
- Number each tweet: "1/ ...", "2/ ..."
- Return JSON: { "tweets": string[] }`,

    linkedin: `You are a LinkedIn content strategist.
Rules:
- 150–300 words
- Opening hook (1–2 sentences, no "I'm excited to share")
- 3–5 key insights as short paragraphs or bullet points
- Closing question to drive comments
- 3–5 hashtags at the end
- Return JSON: { "post": string }`,

    telegram: `You are a Telegram channel copywriter.
Rules:
- 80–150 words
- No markdown headers (use bold *text* sparingly)
- Conversational, direct tone
- Include article link placeholder [LINK]
- Return JSON: { "message": string }`,
  };
  return rules[platform];
}

export function buildRepurposeUserPrompt(ctx: RepurposeContext): string {
  return `Article title: "${ctx.articleTitle}"

Article content:
${ctx.articleBody.slice(0, 3000)}

Generate the ${ctx.targetPlatform.replace("_", " ")} content.`;
}
