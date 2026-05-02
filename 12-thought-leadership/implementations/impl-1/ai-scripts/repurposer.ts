/**
 * repurposer.ts — Claude Opus 4.7 Repurpose Engine
 *
 * Converts a published blog post or podcast transcript into channel-native
 * content for: Twitter/X thread, LinkedIn long-form, Instagram carousel,
 * Telegram digest, and VC.ru / Habr draft (RU).
 *
 * Models:
 *   - Claude Opus 4.7: LinkedIn long-form, VC.ru/Habr draft (highest-stakes)
 *   - Claude Sonnet 4.6: Twitter thread, Instagram carousel, Telegram digest
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/repurposer.ts \
 *     --url https://yourblog.ghost.io/post-slug \
 *     --market both \
 *     --formats thread,linkedin,carousel,telegram,habr
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.30.0";

// ─── Types ───────────────────────────────────────────────────────────────────

type Market = "ru" | "global" | "both";
type Format = "thread" | "linkedin" | "carousel" | "telegram" | "habr" | "vcru";

interface RepurposeInput {
  title: string;
  url: string;
  content: string;
  excerpt?: string;
  market: Market;
  formats: Format[];
}

interface Tweet {
  n: number;
  text: string;
  is_hook: boolean;
  is_last: boolean;
}

interface LinkedInPost {
  text: string;
  char_count: number;
  hashtags: string[];
  hook_preview: string;
}

interface CarouselSlide {
  n: number;
  type: "cover" | "content" | "cta";
  headline?: string;
  subline?: string;
  title?: string;
  bullets?: string[];
  emoji?: string;
  caption?: string;
  bg?: string;
}

interface TelegramDigest {
  text: string;
  hashtags: string[];
  char_count: number;
}

interface HabrDraft {
  title: string;
  markdown: string;
  hubs: string[];
  tags: string[];
  difficulty: "easy" | "normal" | "hard";
}

interface VcruDraft {
  title: string;
  html: string;
  category: string;
  tags: string[];
}

interface RepurposeResult {
  thread?: Tweet[];
  linkedin?: LinkedInPost;
  carousel?: CarouselSlide[];
  telegram?: TelegramDigest;
  habr?: HabrDraft;
  vcru?: VcruDraft;
  errors: Record<string, string>;
  tokensUsed: number;
}

// ─── Client ──────────────────────────────────────────────────────────────────

function getClient(): Anthropic {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("[TL_REPURPOSE] ANTHROPIC_API_KEY not set");
  return new Anthropic({ apiKey: key });
}

// ─── Format generators ───────────────────────────────────────────────────────

async function generateTwitterThread(
  client: Anthropic,
  input: RepurposeInput,
): Promise<Tweet[]> {
  const isRu = input.market === "ru";
  const langNote = isRu
    ? "Write in Russian. Professional direct tone for RU Twitter/X and Telegram."
    : "Write in English. Punchy, hook-driven, thought-leader style.";

  const prompt = `Convert this blog post into a 10-tweet thread.

${langNote}

Title: ${input.title}
URL: ${input.url}

Content:
${input.content.slice(0, 4000)}

Rules for a great thread:
- Tweet 1 (HOOK): Opens with bold claim, surprising stat, or provocative question.
  Max 240 chars. Zero hashtags on hook. No "🧵 Thread:" openers.
  Good hooks: "X people believe Y. They're wrong." / "I made [mistake]. Here's what I learned:" / "The honest truth about [topic]:"
- Tweets 2-9: One insight each. Concrete > abstract. Numbers > vague claims. Max 240 chars each.
  Use line breaks. Start each with a transition: "But...", "Here's the catch:", "Most people miss:", "The fix:"
- Tweet 10 (CLOSE): 1-2 line summary + URL + max 2 relevant hashtags.
- Number each tweet: "1/", "2/" etc.
- Every tweet must stand alone as useful on its own.

Return ONLY a JSON array:
[{"n": 1, "text": "...", "is_hook": true, "is_last": false}, ...]`;

  const msg = await client.messages.create({
    model: "claude-sonnet-4-6",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\[[\s\S]+\]/);
  if (!match) {
    throw new Error(
      `[TL_REPURPOSE] Thread JSON not found in response. raw[:200]=${raw.slice(0, 200)}`,
    );
  }
  return JSON.parse(match[0]) as Tweet[];
}

async function generateLinkedInPost(
  client: Anthropic,
  input: RepurposeInput,
): Promise<LinkedInPost> {
  const isRu = input.market === "ru";
  const langNote = isRu
    ? "Write in Russian. Professional warm tone for LinkedIn RU/CIS B2B audience."
    : "Write in English. Authoritative thought-leader voice. B2B executive style.";

  // LinkedIn gets Opus 4.7 — it's the primary lead-gen channel
  const prompt = `Write a LinkedIn post for this blog article.

${langNote}

Title: ${input.title}
URL: ${input.url}

Content:
${input.content.slice(0, 3000)}

LinkedIn post anatomy:
- FIRST LINE (hook): Bold claim, surprising stat, or strong opinion — must compel "See more" click.
  NEVER start with "I". Start with the insight.
  Examples: "Most founders are wrong about X." / "3 years ago I thought Y. I was completely wrong." / "The #1 reason B2B sales fail isn't price — it's this:"
- Lines 2-3: Expand the hook (2-3 short paragraphs max 2 sentences each)
- Body: 3-5 key insights as short paragraphs. One idea per paragraph. Generous whitespace.
- Close: 1-2 sentence wrap-up with clear, non-pushy CTA
- Final line: URL + 3-5 relevant hashtags

Length: 1,200–1,600 characters total (LinkedIn native reach sweet spot 2026)
Use line breaks after every 1-2 sentences.

Return JSON:
{"text": "<full post>", "char_count": <n>, "hashtags": ["#tag", ...], "hook_preview": "<first line only>"}`;

  const msg = await client.messages.create({
    model: "claude-opus-4-7",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\{[\s\S]+\}/);
  if (!match) {
    return {
      text: raw,
      char_count: raw.length,
      hashtags: [],
      hook_preview: raw.split("\n")[0],
    };
  }
  return JSON.parse(match[0]) as LinkedInPost;
}

async function generateInstagramCarousel(
  client: Anthropic,
  input: RepurposeInput,
): Promise<CarouselSlide[]> {
  const isRu = input.market === "ru";
  const langNote = isRu ? "Write all text in Russian." : "Write in English.";

  const prompt = `Create a 10-slide Instagram carousel for this article.

${langNote}

Title: ${input.title}

Content:
${input.content.slice(0, 3000)}

Slide format:
- Slide 1 (cover): hook headline (max 8 words) + subline (max 12 words) + emoji. Must grab attention in feed. Include full post caption here.
- Slides 2-9 (content): Each = 1 insight. Title (max 8 words) + 2-3 bullet points (max 12 words each) + emoji
- Slide 10 (cta): "Follow for more" or "Read full article" + handle @yourname

Caption (for slide 1): compelling first line (hook) + 2-3 sentence value description + clear CTA + 7-10 relevant hashtags

Color suggestions: brand-consistent. Alternate between light and dark backgrounds.

Return ONLY a JSON array:
[{"n":1,"type":"cover","headline":"...","subline":"...","emoji":"...","bg":"#hexcolor","caption":"...full caption..."},
{"n":2,"type":"content","title":"...","bullets":["...","...","..."],"emoji":"...","bg":"#hexcolor"},
...,
{"n":10,"type":"cta","headline":"...","subline":"...","emoji":"...","bg":"#hexcolor"}]`;

  const msg = await client.messages.create({
    model: "claude-sonnet-4-6",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\[[\s\S]+\]/);
  if (!match) {
    throw new Error(
      `[TL_REPURPOSE] Carousel JSON not found. raw[:200]=${raw.slice(0, 200)}`,
    );
  }
  return JSON.parse(match[0]) as CarouselSlide[];
}

async function generateTelegramDigest(
  client: Anthropic,
  input: RepurposeInput,
): Promise<TelegramDigest> {
  const isRu = input.market === "ru" || input.market === "both";
  const langNote = isRu
    ? "Write in Russian. Conversational but professional tone for Telegram business channels."
    : "Write in English. Direct, no-fluff Telegram channel style.";

  const prompt = `Write a Telegram channel post for this article.

${langNote}

Title: ${input.title}
URL: ${input.url}

Content summary:
${input.content.slice(0, 2000)}

Requirements:
- Length: 300–500 chars (Telegram preview-friendly)
- Open with a hook (bold claim or key insight) — no "Dear readers" intros
- 2-3 bullet points with the main takeaways
- End with URL + 3-5 hashtags
- Use Telegram HTML formatting: <b>bold</b>, <i>italic</i>
- Emojis are OK, 1-3 total

Return JSON: {"text": "<full post with HTML>", "hashtags": ["#tag", ...], "char_count": <n>}`;

  const msg = await client.messages.create({
    model: "claude-sonnet-4-6",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\{[\s\S]+\}/);
  if (!match) {
    return { text: raw, hashtags: [], char_count: raw.length };
  }
  return JSON.parse(match[0]) as TelegramDigest;
}

async function generateHabrDraft(
  client: Anthropic,
  input: RepurposeInput,
): Promise<HabrDraft> {
  // Habr requires high-quality technical Russian — Opus 4.7 for credibility
  const prompt = `Перепиши эту статью в формате публикации для Habr.com.

Заголовок оригинала: ${input.title}
URL оригинала: ${input.url}

Содержимое:
${input.content.slice(0, 5000)}

Требования к Habr-статье:
- Язык: профессиональный русский, технический/бизнес стиль
- Структура: введение (почему тема важна) → основной текст с H2/H3 заголовками → выводы
- Добавь 2-3 конкретных примера или кейса
- Длина: 1,500–2,500 слов
- Хабы (2-3 релевантных): например "Карьера в IT-индустрии", "Управление проектами", "Стартапы"
- Теги: 5-7 ключевых слов
- Сложность: нормальная (normal)
- В конце добавь: "Оригинал статьи: [URL]"

Верни JSON:
{"title": "...", "markdown": "<полный Markdown текст>", "hubs": ["...", "..."], "tags": ["...", "..."], "difficulty": "normal"}`;

  const msg = await client.messages.create({
    model: "claude-opus-4-7",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\{[\s\S]+\}/);
  if (!match) {
    return {
      title: input.title,
      markdown: raw,
      hubs: [],
      tags: [],
      difficulty: "normal",
    };
  }
  return JSON.parse(match[0]) as HabrDraft;
}

async function generateVcruDraft(
  client: Anthropic,
  input: RepurposeInput,
): Promise<VcruDraft> {
  // VC.ru requires engaging narrative for business/startup audience — Opus 4.7
  const prompt = `Напиши статью для публикации на VC.ru.

Заголовок оригинала: ${input.title}
URL оригинала: ${input.url}

Содержимое:
${input.content.slice(0, 5000)}

Требования к VC.ru статье:
- Язык: живой деловой русский, не академический
- Аудитория: предприниматели, стартаперы, менеджеры — люди, читающие VC.ru
- Структура: сильный первый абзац (зацепить читателя) → история/кейс → выводы → CTA
- Используй нарративный стиль: покажи, а не расскажи
- Заголовок должен работать как кликбейт без обмана (честный интерес)
- Длина: 1,200–2,000 слов
- Добавь 1-2 конкретных числа/результата из своего опыта
- Категория: "Маркетинг", "Менеджмент", "Карьера" или другая подходящая
- Теги: 3-5 ключевых слов
- В конце: "Читать оригинал: [URL]"

Верни JSON:
{"title": "...", "html": "<полный HTML текст>", "category": "...", "tags": ["...", "..."]}`;

  const msg = await client.messages.create({
    model: "claude-opus-4-7",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\{[\s\S]+\}/);
  if (!match) {
    return { title: input.title, html: `<p>${raw}</p>`, category: "Маркетинг", tags: [] };
  }
  return JSON.parse(match[0]) as VcruDraft;
}

// ─── Main repurpose function ──────────────────────────────────────────────────

export async function repurpose(input: RepurposeInput): Promise<RepurposeResult> {
  const client = getClient();
  const result: RepurposeResult = { errors: {}, tokensUsed: 0 };

  const tasks: Array<[Format, () => Promise<void>]> = [];

  if (input.formats.includes("thread")) {
    tasks.push(["thread", async () => {
      result.thread = await generateTwitterThread(client, input);
    }]);
  }

  if (input.formats.includes("linkedin")) {
    tasks.push(["linkedin", async () => {
      result.linkedin = await generateLinkedInPost(client, input);
    }]);
  }

  if (input.formats.includes("carousel")) {
    tasks.push(["carousel", async () => {
      result.carousel = await generateInstagramCarousel(client, input);
    }]);
  }

  if (input.formats.includes("telegram")) {
    tasks.push(["telegram", async () => {
      result.telegram = await generateTelegramDigest(client, input);
    }]);
  }

  if (input.formats.includes("habr") && input.market !== "global") {
    tasks.push(["habr", async () => {
      result.habr = await generateHabrDraft(client, input);
    }]);
  }

  if (input.formats.includes("vcru") && input.market !== "global") {
    tasks.push(["vcru", async () => {
      result.vcru = await generateVcruDraft(client, input);
    }]);
  }

  // Run all format generators in parallel
  const settled = await Promise.allSettled(tasks.map(([, fn]) => fn()));
  settled.forEach((res, i) => {
    if (res.status === "rejected") {
      const fmt = tasks[i][0];
      result.errors[fmt] = (res.reason as Error).message;
      console.error(`[TL_REPURPOSE] Format ${fmt} failed: ${result.errors[fmt]}`);
    }
  });

  return result;
}

// ─── CLI entry ────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const args = Object.fromEntries(
    Deno.args.flatMap((a) => a.startsWith("--") ? [a.slice(2).split("=")] : []),
  );

  const url = args.url;
  const market = (args.market as Market) || "both";
  const formats = ((args.formats as string) || "thread,linkedin,carousel,telegram")
    .split(",")
    .map((f) => f.trim()) as Format[];

  if (!url) {
    console.error("[TL_REPURPOSE] --url is required");
    Deno.exit(1);
  }

  // Fetch content from URL (Ghost API or plain HTTP)
  let content = "";
  let title = "";
  let excerpt = "";

  try {
    const resp = await fetch(url);
    const html = await resp.text();
    // Minimal HTML stripping for CLI use
    title = (html.match(/<title>([^<]+)<\/title>/i)?.[1] || url).trim();
    content = html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 8000);
  } catch (e) {
    console.error(`[TL_REPURPOSE] Failed to fetch URL: ${(e as Error).message}`);
    Deno.exit(1);
  }

  const result = await repurpose({ title, url, content, excerpt, market, formats });

  console.log(JSON.stringify(result, null, 2));

  if (Object.keys(result.errors).length > 0) {
    console.error("[TL_REPURPOSE] Some formats failed:", result.errors);
    Deno.exit(1);
  }
}
