/**
 * repurposer.ts — Blog-to-Threads/Carousel/LinkedIn/Podcast Generator
 * Uses Claude Sonnet 4.6 to repurpose published blog content into
 * 4 channel-native formats: Twitter thread, LinkedIn post, Instagram carousel,
 * and 60-second podcast teaser script.
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/repurposer.ts \
 *     --url https://yourblog.com/post-slug \
 *     --market both \
 *     --formats thread,linkedin,carousel,podcast
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.30.0";

// ─── Types ───────────────────────────────────────────────────────────────────

type Market = "ru" | "global" | "both";
type Format = "thread" | "linkedin" | "carousel" | "podcast";

interface RepurposeRequest {
  title: string;
  url: string;
  content: string;
  excerpt?: string;
  market: Market;
  formats: Format[];
}

interface Tweet {
  tweet_num: number;
  text: string;
  is_last: boolean;
}

interface LinkedInPost {
  text: string;
  char_count: number;
  hashtags: string[];
}

interface CarouselSlide {
  slide_num: number;
  type: "cover" | "content" | "cta";
  headline?: string;
  subline?: string;
  title?: string;
  bullets?: string[];
  emoji?: string;
  caption?: string;
  bg_color_suggestion?: string;
}

interface PodcastTeaser {
  script: string;
  word_count: number;
  duration_estimate_sec: number;
}

interface RepurposeResult {
  postTitle: string;
  postUrl: string;
  market: Market;
  generatedAt: string;
  twitterThread?: Tweet[];
  linkedinPost?: LinkedInPost;
  instagramCarousel?: CarouselSlide[];
  podcastTeaser?: PodcastTeaser;
  tokensUsed: number;
}

// ─── HTML to text ────────────────────────────────────────────────────────────

function htmlToText(html: string): string {
  return html
    .replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, "\n\n## $1\n")
    .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, "*$1*")
    .replace(/<em[^>]*>(.*?)<\/em>/gi, "_$1_")
    .replace(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, "$2 [$1]")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#[0-9]+;/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ─── Fetch blog content ───────────────────────────────────────────────────────

async function fetchBlogContent(url: string): Promise<{ title: string; content: string; excerpt: string }> {
  console.log(`[CONTENT_REPURPOSE_DEBUG] Fetching blog content from: ${url}`);

  const resp = await fetch(url, {
    headers: { "User-Agent": "ContentRepurposer/1.0" },
  });

  if (!resp.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${resp.status}`);
  }

  const html = await resp.text();

  // Extract title
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
  const ogTitleMatch = html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i);
  const title = (ogTitleMatch?.[1] || titleMatch?.[1] || "Untitled").replace(/ ?[|–-] .*$/, "").trim();

  // Extract description
  const descMatch = html.match(/<meta[^>]*name="description"[^>]*content="([^"]+)"/i);
  const ogDescMatch = html.match(/<meta[^>]*property="og:description"[^>]*content="([^"]+)"/i);
  const excerpt = (ogDescMatch?.[1] || descMatch?.[1] || "").trim();

  // Extract main content (try article, main, then body)
  const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const rawContent = articleMatch?.[1] || mainMatch?.[1] || html;
  const content = htmlToText(rawContent);

  return { title, content, excerpt };
}

// ─── Twitter thread generator ─────────────────────────────────────────────────

async function generateTwitterThread(
  req: RepurposeRequest,
  client: Anthropic
): Promise<{ tweets: Tweet[]; tokens: number }> {
  const isRu = req.market === "ru";
  const langNote = isRu
    ? "Write the thread in Russian. Informal but professional tone for RU Twitter/X and Telegram."
    : "Write in English. Direct, punchy tone for Twitter/X.";

  const prompt = `Convert this blog post into a Twitter/X thread.

${langNote}

Blog title: ${req.title}
Blog URL: ${req.url}

Blog content:
${req.content.slice(0, 4000)}

Instructions:
- Tweet 1 (hook): 1 compelling sentence that creates curiosity. Start with a number, bold claim, or surprising fact. Max 250 chars.
- Tweets 2-10: each = ONE specific, actionable insight from the blog. Max 250 chars each. Line breaks help readability.
- Final tweet: summary + link to full post + 2 relevant hashtags maximum.
- Number each tweet: "1/", "2/" etc.
- Each tweet must be standalone — valuable without the others.
- No corporate speak. No "In this thread..." openers.

Return JSON array ONLY:
[{"tweet_num": 1, "text": "...", "is_last": false}, ...]
Last tweet must have "is_last": true and include URL ${req.url}`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text : "[]";
  const tokens = (message.usage?.input_tokens ?? 0) + (message.usage?.output_tokens ?? 0);

  let tweets: Tweet[] = [];
  try {
    const match = raw.match(/\[[\s\S]+\]/);
    tweets = match ? JSON.parse(match[0]) as Tweet[] : [];
  } catch (e) {
    console.warn(`[CONTENT_REPURPOSE_DEBUG] Twitter thread parse failed: ${(e as Error).message}`);
  }

  console.log(`[CONTENT_REPURPOSE_DEBUG] Generated ${tweets.length} tweets (${tokens} tokens)`);
  return { tweets, tokens };
}

// ─── LinkedIn post generator ──────────────────────────────────────────────────

async function generateLinkedInPost(
  req: RepurposeRequest,
  client: Anthropic
): Promise<{ post: LinkedInPost; tokens: number }> {
  const isRu = req.market === "ru";
  const langNote = isRu
    ? "Write in Russian. Thoughtful, professional tone for LinkedIn RU audience."
    : "Write in English. Thoughtful, professional tone for LinkedIn.";

  const prompt = `Write a LinkedIn post based on this blog article.

${langNote}

Title: ${req.title}
URL: ${req.url}

Content summary:
${req.content.slice(0, 3000)}

Instructions:
- Length: 800-1200 characters total (LinkedIn sweet spot)
- Structure: hook (2 compelling lines) → 3-4 key insights (short paragraphs, generous line breaks) → conclusion → link
- First 2 lines MUST be a powerful hook — question, stat, or bold claim (they appear before "see more")
- LinkedIn rewards white space — short paragraphs (2-3 lines max)
- End with a question to drive comments
- 3-5 hashtags at the very end
- Include the URL: ${req.url}

Return JSON: { "text": "<full post>", "char_count": <number>, "hashtags": ["#tag1", ...] }`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text : "{}";
  const tokens = (message.usage?.input_tokens ?? 0) + (message.usage?.output_tokens ?? 0);

  let post: LinkedInPost = { text: "", char_count: 0, hashtags: [] };
  try {
    const match = raw.match(/\{[\s\S]+\}/);
    if (match) post = JSON.parse(match[0]) as LinkedInPost;
  } catch (e) {
    console.warn(`[CONTENT_REPURPOSE_DEBUG] LinkedIn parse failed: ${(e as Error).message}`);
    post = { text: raw, char_count: raw.length, hashtags: [] };
  }

  console.log(`[CONTENT_REPURPOSE_DEBUG] LinkedIn post: ${post.char_count} chars (${tokens} tokens)`);
  return { post, tokens };
}

// ─── Instagram carousel generator ────────────────────────────────────────────

async function generateInstagramCarousel(
  req: RepurposeRequest,
  client: Anthropic
): Promise<{ carousel: CarouselSlide[]; tokens: number }> {
  const isRu = req.market === "ru";

  const prompt = `Create an 8-slide Instagram carousel based on this article.
${isRu ? "Write in Russian." : "Write in English."}

Title: ${req.title}

Content:
${req.content.slice(0, 3000)}

Slide specs:
- Slide 1 (cover): Big hook headline (max 8 words) + 1-line subline. Must stop scroll.
- Slides 2-7 (content): Each = 1 insight. Title (max 8 words) + 2-3 bullets (max 12 words each).
- Slide 8 (cta): "Read full guide → [link]" or "Save this" CTA.

Return JSON array:
[{
  "slide_num": 1, "type": "cover",
  "headline": "<text>", "subline": "<text>",
  "emoji": "🚀",
  "bg_color_suggestion": "#1A1A2E",
  "caption": "<Instagram caption for post: hook + CTA + 5-8 hashtags>"
}, {
  "slide_num": 2, "type": "content",
  "title": "<text>", "bullets": ["<text>", "<text>", "<text>"], "emoji": "📊"
}, ...]

Return ONLY the JSON array.`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text : "[]";
  const tokens = (message.usage?.input_tokens ?? 0) + (message.usage?.output_tokens ?? 0);

  let carousel: CarouselSlide[] = [];
  try {
    const match = raw.match(/\[[\s\S]+\]/);
    carousel = match ? JSON.parse(match[0]) as CarouselSlide[] : [];
  } catch (e) {
    console.warn(`[CONTENT_REPURPOSE_DEBUG] Carousel parse failed: ${(e as Error).message}`);
  }

  console.log(`[CONTENT_REPURPOSE_DEBUG] Carousel: ${carousel.length} slides (${tokens} tokens)`);
  return { carousel, tokens };
}

// ─── Podcast teaser generator ─────────────────────────────────────────────────

async function generatePodcastTeaser(
  req: RepurposeRequest,
  client: Anthropic
): Promise<{ teaser: PodcastTeaser; tokens: number }> {
  const isRu = req.market === "ru";

  const prompt = `Write a 60-second podcast teaser script.
${isRu ? "Script in Russian. Energetic, conversational podcast host voice." : "Script in English. Warm, conversational voice."}

Article: "${req.title}"
URL: ${req.url}

Key content:
${req.content.slice(0, 1500)}

Script structure:
- Opening (8 sec): 1 compelling hook — question or surprising claim
- 3 key takeaways (40 sec): conversational, no jargon, one per "beat"
- CTA (12 sec): "Read the full article — link in bio / at ${req.url}"
- Total: ~150-165 words (natural speaking pace: ~2.5 words/sec)

Return JSON: { "script": "<full script text>", "word_count": <number>, "duration_estimate_sec": <number> }`;

  // Use Haiku 4.5 for podcast teaser — cheaper, sufficient quality for short scripts
  const message = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 512,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text : "{}";
  const tokens = (message.usage?.input_tokens ?? 0) + (message.usage?.output_tokens ?? 0);

  let teaser: PodcastTeaser = { script: "", word_count: 0, duration_estimate_sec: 60 };
  try {
    const match = raw.match(/\{[\s\S]+\}/);
    if (match) teaser = JSON.parse(match[0]) as PodcastTeaser;
  } catch (e) {
    console.warn(`[CONTENT_REPURPOSE_DEBUG] Podcast teaser parse failed: ${(e as Error).message}`);
    teaser = { script: raw, word_count: raw.split(/\s+/).length, duration_estimate_sec: 60 };
  }

  console.log(`[CONTENT_REPURPOSE_DEBUG] Podcast teaser: ${teaser.word_count} words ~${teaser.duration_estimate_sec}s (${tokens} tokens)`);
  return { teaser, tokens };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = Deno.args;
  const getArg = (name: string, defaultVal = ""): string => {
    const idx = args.indexOf(`--${name}`);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : defaultVal;
  };

  const url = getArg("url");
  const title = getArg("title");
  const contentFile = getArg("content-file");

  if (!url && !contentFile) {
    console.error("Error: --url or --content-file is required");
    Deno.exit(1);
  }

  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!anthropicKey) {
    console.error("Error: ANTHROPIC_API_KEY not set");
    Deno.exit(1);
  }

  const market = (getArg("market", "global")) as Market;
  const formats = (getArg("formats", "thread,linkedin,carousel,podcast"))
    .split(",")
    .map((f) => f.trim()) as Format[];

  const client = new Anthropic({ apiKey: anthropicKey });

  // Fetch content
  let req: RepurposeRequest;
  if (url) {
    const fetched = await fetchBlogContent(url);
    req = {
      title: title || fetched.title,
      url,
      content: fetched.content,
      excerpt: fetched.excerpt,
      market,
      formats,
    };
  } else {
    const rawContent = await Deno.readTextFile(contentFile!);
    req = {
      title: title || "Article",
      url: getArg("canonical-url", "https://example.com"),
      content: rawContent,
      market,
      formats,
    };
  }

  console.log(
    `\n[CONTENT_REPURPOSE_DEBUG] Repurposing: "${req.title}" → formats: ${formats.join(", ")}, market: ${market}`
  );

  const result: RepurposeResult = {
    postTitle: req.title,
    postUrl: req.url,
    market,
    generatedAt: new Date().toISOString(),
    tokensUsed: 0,
  };

  let totalTokens = 0;

  if (formats.includes("thread")) {
    const { tweets, tokens } = await generateTwitterThread(req, client);
    result.twitterThread = tweets;
    totalTokens += tokens;
  }

  if (formats.includes("linkedin")) {
    const { post, tokens } = await generateLinkedInPost(req, client);
    result.linkedinPost = post;
    totalTokens += tokens;
  }

  if (formats.includes("carousel")) {
    const { carousel, tokens } = await generateInstagramCarousel(req, client);
    result.instagramCarousel = carousel;
    totalTokens += tokens;
  }

  if (formats.includes("podcast")) {
    const { teaser, tokens } = await generatePodcastTeaser(req, client);
    result.podcastTeaser = teaser;
    totalTokens += tokens;
  }

  result.tokensUsed = totalTokens;

  const outputPath = getArg("output");
  if (outputPath) {
    await Deno.writeTextFile(outputPath, JSON.stringify(result, null, 2));
    console.log(`\n[CONTENT_REPURPOSE_DEBUG] Output saved to: ${outputPath}`);
  } else {
    console.log("\n" + JSON.stringify(result, null, 2));
  }

  console.log(`\nRepurposing complete.`);
  console.log(`  Twitter thread: ${result.twitterThread?.length ?? 0} tweets`);
  console.log(`  LinkedIn: ${result.linkedinPost?.char_count ?? 0} chars`);
  console.log(`  Carousel: ${result.instagramCarousel?.length ?? 0} slides`);
  console.log(`  Podcast script: ${result.podcastTeaser?.word_count ?? 0} words`);
  console.log(`  Total tokens: ${totalTokens}`);
}

main().catch((err) => {
  console.error(`[CONTENT_REPURPOSE_DEBUG] Fatal: ${err.message}`);
  Deno.exit(1);
});
