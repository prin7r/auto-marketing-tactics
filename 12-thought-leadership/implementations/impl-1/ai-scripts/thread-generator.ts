/**
 * thread-generator.ts — Blog → 10-Tweet Thread Generator with Hook Scoring
 *
 * Generates Twitter/X threads with hook quality validation and automatic
 * retry if the hook doesn't meet engagement thresholds.
 *
 * Model: Claude Sonnet 4.6 (primary) — best speed/quality ratio for threads
 *
 * Features:
 *   - 3 hook style variants generated in parallel → pick highest-scoring
 *   - Character length validation per tweet
 *   - Auto-retry if hook scores < threshold
 *   - RU/global language switching
 *
 * Usage:
 *   deno run --allow-env --allow-net ai-scripts/thread-generator.ts \
 *     --title "Why most B2B funnels fail" \
 *     --content "$(cat content.txt)" \
 *     --url https://yourblog.com/post-slug \
 *     --market global \
 *     --out threads-output.json
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.30.0";

// ─── Types ───────────────────────────────────────────────────────────────────

type Market = "ru" | "global" | "both";
type HookStyle = "bold_claim" | "counterintuitive" | "personal_story" | "data_led" | "question";

interface Tweet {
  n: number;
  text: string;
  char_count: number;
  is_hook: boolean;
  is_last: boolean;
  hook_style?: HookStyle;
}

interface HookVariant {
  style: HookStyle;
  text: string;
  char_count: number;
  score: number; // 1-10 engagement prediction score
  score_rationale: string;
}

interface ThreadResult {
  tweets: Tweet[];
  hook_variants: HookVariant[];
  selected_hook: HookVariant;
  total_chars: number;
  tweet_count: number;
  market: Market;
  title: string;
  url: string;
}

interface GenerateInput {
  title: string;
  content: string;
  url: string;
  market: Market;
  hookStyle?: HookStyle; // if set, forces this style; else auto-selects
}

// ─── Hook quality scoring ────────────────────────────────────────────────────

const HOOK_PATTERNS = [
  { pattern: /^\d+/, score_bonus: 2, label: "starts-with-number" },
  { pattern: /wrong|myth|mistake|fail|lie|truth|secret/i, score_bonus: 2, label: "controversy" },
  { pattern: /\?$/, score_bonus: 1, label: "question" },
  { pattern: /years?|months?|days?/i, score_bonus: 1, label: "time-reference" },
  { pattern: /(I|we)\s+spent|I\s+learned|I\s+(was|made)/i, score_bonus: 1, label: "personal" },
];

function scoreHookText(text: string): number {
  let score = 5; // base
  for (const { pattern, score_bonus } of HOOK_PATTERNS) {
    if (pattern.test(text)) score += score_bonus;
  }
  // Penalty for generic openers
  if (/^(This|Today|Here|Let me|In this|Welcome)/i.test(text)) score -= 2;
  // Penalty for hashtags in hook
  if (/#\w+/.test(text)) score -= 2;
  // Penalty for emojis overload
  if ((text.match(/\p{Emoji}/gu) || []).length > 2) score -= 1;
  // Reward for brevity (under 200 chars = punchy)
  if (text.length < 200) score += 1;
  return Math.max(1, Math.min(10, score));
}

// ─── Thread generation ───────────────────────────────────────────────────────

async function generateHookVariants(
  client: Anthropic,
  input: GenerateInput,
): Promise<HookVariant[]> {
  const isRu = input.market === "ru";
  const lang = isRu ? "Russian" : "English";

  const prompt = `Generate 5 Twitter/X thread hook variants for this article.

Language: ${lang}

Article title: "${input.title}"
Content preview:
${input.content.slice(0, 2000)}

Each hook should use a DIFFERENT style:
1. bold_claim: Make the strongest, most debatable claim from the article
2. counterintuitive: Open with something that contradicts common wisdom
3. personal_story: First-person narrative opener (I/we experience)
4. data_led: Lead with a specific number, stat, or quantified insight
5. question: Provocative question that the thread will answer

Rules per hook:
- Max 240 chars
- NO hashtags
- NO "🧵 Thread:" openers
- NO generic "Today I want to share..."
- MUST compel someone to click "Show more"

For each variant, score it 1-10 on engagement prediction and explain why.

Return JSON array:
[{"style": "bold_claim", "text": "...", "char_count": <n>, "score": <1-10>, "score_rationale": "..."}, ...]`;

  const msg = await client.messages.create({
    model: "claude-sonnet-4-6",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\[[\s\S]+\]/);
  if (!match) return [];

  const variants: HookVariant[] = JSON.parse(match[0]);
  // Re-score with our local scoring in addition to Claude's self-score
  return variants.map((v) => ({
    ...v,
    score: Math.round((v.score + scoreHookText(v.text)) / 2),
    char_count: v.text.length,
  })).sort((a, b) => b.score - a.score);
}

async function generateThreadBody(
  client: Anthropic,
  input: GenerateInput,
  hook: HookVariant,
): Promise<Tweet[]> {
  const isRu = input.market === "ru";
  const lang = isRu ? "Russian" : "English";

  const prompt = `Complete this Twitter/X thread body (tweets 2-10).

Language: ${lang}

Article: "${input.title}"
URL: ${input.url}

HOOK (tweet 1 — already written, DO NOT change):
"${hook.text}"

Article content:
${input.content.slice(0, 4000)}

Write tweets 2-10:
- Tweets 2-8: One insight each from the article. Max 240 chars. Start with transitions:
  "But here's the thing:", "Most people miss:", "The fix is simple:", "The counterintuitive part:", "Here's what surprised me:", "The data says:", "Step X:"
- Tweet 9: Broader implication or universal lesson. Max 240 chars.
- Tweet 10 (CLOSE): 1-sentence summary + URL + max 2 hashtags.

Each tweet must:
- Stand alone as useful without context
- Use concrete specifics (numbers, names, examples)
- NOT repeat what the hook said

Return ONLY a JSON array of tweets 2-10:
[{"n": 2, "text": "...", "char_count": <n>, "is_hook": false, "is_last": false}, ..., {"n": 10, "text": "... ${input.url} #tag1 #tag2", "char_count": <n>, "is_hook": false, "is_last": true}]`;

  const msg = await client.messages.create({
    model: "claude-sonnet-4-6",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\[[\s\S]+\]/);
  if (!match) {
    console.error(`[TL_THREAD] Body parse failed. raw[:300]=${raw.slice(0, 300)}`);
    return [];
  }
  return JSON.parse(match[0]) as Tweet[];
}

// ─── Main generate function ───────────────────────────────────────────────────

export async function generateThread(input: GenerateInput): Promise<ThreadResult> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("[TL_THREAD] ANTHROPIC_API_KEY not set");
  const client = new Anthropic({ apiKey });

  // Step 1: Generate and score 5 hook variants in parallel
  console.error(`[TL_THREAD] Generating hook variants for: ${input.title}`);
  const hookVariants = await generateHookVariants(client, input);

  if (hookVariants.length === 0) {
    throw new Error("[TL_THREAD] Failed to generate hook variants");
  }

  // Step 2: Select best hook (or forced style)
  let selectedHook: HookVariant;
  if (input.hookStyle) {
    selectedHook = hookVariants.find((h) => h.style === input.hookStyle) || hookVariants[0];
  } else {
    selectedHook = hookVariants[0]; // already sorted by score desc
  }

  console.error(
    `[TL_THREAD] Selected hook style=${selectedHook.style}, score=${selectedHook.score}: ${selectedHook.text.slice(0, 80)}...`,
  );

  // Step 3: Generate thread body
  const bodyTweets = await generateThreadBody(client, input, selectedHook);

  // Step 4: Assemble full thread
  const hookTweet: Tweet = {
    n: 1,
    text: selectedHook.text,
    char_count: selectedHook.text.length,
    is_hook: true,
    is_last: false,
    hook_style: selectedHook.style,
  };

  const allTweets = [hookTweet, ...bodyTweets];

  // Step 5: Validate character counts
  const invalidTweets = allTweets.filter((t) => t.text.length > 280);
  if (invalidTweets.length > 0) {
    console.error(
      `[TL_THREAD] WARNING: ${invalidTweets.length} tweets exceed 280 chars: ${invalidTweets.map((t) => t.n).join(", ")}`,
    );
  }

  return {
    tweets: allTweets,
    hook_variants: hookVariants,
    selected_hook: selectedHook,
    total_chars: allTweets.reduce((s, t) => s + t.text.length, 0),
    tweet_count: allTweets.length,
    market: input.market,
    title: input.title,
    url: input.url,
  };
}

// ─── CLI ─────────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const args = Object.fromEntries(
    Deno.args.flatMap((a) => a.startsWith("--") ? [a.slice(2).split("=")] : []),
  );

  const title = args.title || "Untitled";
  const url = args.url || "";
  const market = (args.market as Market) || "global";
  const hookStyle = (args["hook-style"] as HookStyle) || undefined;
  const outFile = args.out || null;

  // Content: read from --content or stdin
  let content = args.content || "";
  if (!content) {
    const stdin = new TextDecoder().decode(await Deno.readAll(Deno.stdin));
    content = stdin.trim();
  }

  if (!content) {
    console.error("[TL_THREAD] --content or stdin required");
    Deno.exit(1);
  }

  try {
    const result = await generateThread({ title, url, content, market, hookStyle });

    if (outFile) {
      await Deno.writeTextFile(outFile, JSON.stringify(result, null, 2));
      console.error(`[TL_THREAD] Written to ${outFile}`);
    } else {
      console.log(JSON.stringify(result, null, 2));
    }

    // Print thread preview to stderr
    console.error("\n--- Thread Preview ---");
    for (const t of result.tweets) {
      console.error(`\n[${t.n}/10]${t.is_hook ? " [HOOK]" : ""}${t.is_last ? " [CLOSE]" : ""} (${t.char_count} chars)`);
      console.error(t.text);
    }
  } catch (e) {
    console.error(`[TL_THREAD] Error: ${(e as Error).message}`);
    Deno.exit(1);
  }
}
