/**
 * webinar-slide-gen.ts — Topic + Transcript → Structured Slide Outline
 *
 * Generates a complete webinar slide deck outline (25–35 slides) from:
 *   - A topic/title + key points (pre-webinar planning)
 *   - OR a post-webinar transcript (auto-document what was presented)
 *
 * Model: Claude Opus 4.7 — highest credibility for B2B presentation structure
 *
 * Output: JSON slide outline → ready to import into Google Slides / Keynote / PPTX
 *
 * Usage (planning mode):
 *   deno run --allow-env --allow-net ai-scripts/webinar-slide-gen.ts \
 *     --mode plan \
 *     --title "3 Growth Levers Nobody Talks About" \
 *     --audience "B2B SaaS founders, $500K–$5M ARR" \
 *     --duration 60 \
 *     --cta "Book a strategy call" \
 *     --market global
 *
 * Usage (transcript mode):
 *   deno run --allow-env --allow-net ai-scripts/webinar-slide-gen.ts \
 *     --mode transcript \
 *     --title "Webinar: Q1 Growth Review" \
 *     --transcript "$(cat transcript.txt)" \
 *     --market ru
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.30.0";

// ─── Types ───────────────────────────────────────────────────────────────────

type Market = "ru" | "global" | "both";
type GenerateMode = "plan" | "transcript";
type SlideType =
  | "title"
  | "agenda"
  | "problem"
  | "insight"
  | "framework"
  | "case_study"
  | "data"
  | "checklist"
  | "quote"
  | "transition"
  | "cta"
  | "qa"
  | "contact";

interface SlideContent {
  type: SlideType;
  n: number;
  title: string;
  subtitle?: string;
  bullets?: string[];
  note?: string; // speaker note
  visual_suggestion?: string; // e.g. "bar chart: growth over 12 months" or "photo: frustrated founder at laptop"
  data_point?: string; // single number/stat for data slides
  quote_text?: string;
  quote_author?: string;
}

interface SlideDeck {
  deck_title: string;
  audience: string;
  duration_min: number;
  cta: string;
  market: Market;
  slide_count: number;
  slides: SlideContent[];
  flow_summary: string; // one-paragraph description of the narrative arc
  facilitator_notes: string; // tips for the presenter
}

interface GenerateInput {
  mode: GenerateMode;
  title: string;
  audience?: string;
  durationMin?: number;
  cta?: string;
  keyPoints?: string;
  transcript?: string;
  market: Market;
}

// ─── Slide generation ────────────────────────────────────────────────────────

async function generateSlideDeck(input: GenerateInput): Promise<SlideDeck> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("[TL_SLIDES] ANTHROPIC_API_KEY not set");
  const client = new Anthropic({ apiKey });

  const isRu = input.market === "ru";
  const lang = isRu ? "Russian" : "English";
  const duration = input.durationMin || 60;
  const audience = input.audience || "B2B founders and executives";
  const cta = input.cta || "Book a free strategy call";

  const slideCount = duration <= 30 ? 18 : duration <= 45 ? 25 : duration <= 60 ? 32 : 40;

  let contextBlock: string;
  if (input.mode === "transcript" && input.transcript) {
    contextBlock = `MODE: Post-webinar documentation from transcript.\n\nTranscript (first 8,000 chars):\n${input.transcript.slice(0, 8000)}`;
  } else {
    contextBlock = `MODE: Pre-webinar planning.\n\nKey points to cover:\n${input.keyPoints || "(none provided — infer from title and audience)"}`;
  }

  const prompt = `You are a professional B2B presentation designer and messaging strategist.

Create a complete ${slideCount}-slide webinar outline.

Language: ${lang}
Title: "${input.title}"
Audience: ${audience}
Duration: ${duration} minutes
Primary CTA: ${cta}
Market: ${input.market}

${contextBlock}

Slide deck structure for a ${duration}-minute webinar:
- Slide 1: Title slide (title + presenter name/company + date)
- Slide 2: Agenda (3-5 bullet overview)
- Slides 3-5: Problem definition (pain + cost of inaction + why now)
- Slides 6-${Math.round(slideCount * 0.5)}: Core content (insights, frameworks, case studies, data)
  Mix of: insight slides, framework slides, data slides (charts), case study stories, checklist slides
- Slide ${Math.round(slideCount * 0.5) + 1}-${slideCount - 4}: Application + examples
- Slides ${slideCount - 3}-${slideCount - 1}: Key takeaways + Q&A setup
- Slide ${slideCount}: CTA (single clear action + contact info)

For EACH slide provide:
- type: one of [title, agenda, problem, insight, framework, case_study, data, checklist, quote, transition, cta, qa, contact]
- title: slide headline (bold claim, not just "Introduction")
- subtitle: optional supporting line
- bullets: 3-5 bullet points (concrete, not vague)
- note: speaker talking point (what to say, not what's on slide)
- visual_suggestion: describe the ideal visual (photo, chart type, icon, etc.)
- data_point: for data slides — the single most important number
- quote_text + quote_author: for quote slides

Narrative arc: The deck must tell a coherent story. Each slide should create a question in the audience's mind that the next slide answers.

Return ONLY a JSON object:
{
  "deck_title": "...",
  "audience": "...",
  "duration_min": ${duration},
  "cta": "${cta}",
  "market": "${input.market}",
  "slide_count": ${slideCount},
  "flow_summary": "<1 paragraph describing the narrative arc>",
  "facilitator_notes": "<tips for the presenter: pacing, energy management, Q&A handling>",
  "slides": [
    {"type": "title", "n": 1, "title": "...", "subtitle": "...", "note": "...", "visual_suggestion": "..."},
    ...
  ]
}`;

  console.error(
    `[TL_SLIDES] Generating ${slideCount}-slide deck: "${input.title}" (${lang}, ${duration}min, mode=${input.mode})`,
  );

  const msg = await client.messages.create({
    model: "claude-opus-4-7",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = (msg.content[0] as { text: string }).text;
  const match = raw.match(/\{[\s\S]+\}/);

  if (!match) {
    throw new Error(
      `[TL_SLIDES] Could not parse JSON from Claude response. raw[:300]=${raw.slice(0, 300)}`,
    );
  }

  const deck = JSON.parse(match[0]) as SlideDeck;
  console.error(
    `[TL_SLIDES] Generated ${deck.slides?.length || 0} slides for "${deck.deck_title}"`,
  );

  return deck;
}

// ─── Formatters ───────────────────────────────────────────────────────────────

function formatAsMarkdown(deck: SlideDeck): string {
  const lines: string[] = [
    `# ${deck.deck_title}`,
    `**Audience:** ${deck.audience}`,
    `**Duration:** ${deck.duration_min} min | **CTA:** ${deck.cta}`,
    `**Market:** ${deck.market}`,
    "",
    `## Narrative Arc`,
    deck.flow_summary,
    "",
    `## Facilitator Notes`,
    deck.facilitator_notes,
    "",
    "---",
    "",
  ];

  for (const slide of deck.slides) {
    lines.push(`## Slide ${slide.n}: [${slide.type.toUpperCase()}] ${slide.title}`);
    if (slide.subtitle) lines.push(`*${slide.subtitle}*`);
    if (slide.bullets?.length) {
      for (const b of slide.bullets) lines.push(`- ${b}`);
    }
    if (slide.data_point) lines.push(`\n**Key data:** ${slide.data_point}`);
    if (slide.quote_text) {
      lines.push(`\n> "${slide.quote_text}"`);
      if (slide.quote_author) lines.push(`> — ${slide.quote_author}`);
    }
    if (slide.visual_suggestion) lines.push(`\n*Visual:* ${slide.visual_suggestion}`);
    if (slide.note) lines.push(`\n**Speaker note:** ${slide.note}`);
    lines.push("\n---\n");
  }

  return lines.join("\n");
}

// ─── CLI ─────────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const rawArgs = Deno.args;
  const args: Record<string, string> = {};
  for (let i = 0; i < rawArgs.length; i++) {
    if (rawArgs[i].startsWith("--")) {
      const [key, ...rest] = rawArgs[i].slice(2).split("=");
      if (rest.length > 0) {
        args[key] = rest.join("=");
      } else if (i + 1 < rawArgs.length && !rawArgs[i + 1].startsWith("--")) {
        args[key] = rawArgs[++i];
      } else {
        args[key] = "true";
      }
    }
  }

  const mode = (args.mode as GenerateMode) || "plan";
  const title = args.title || "Webinar";
  const market = (args.market as Market) || "global";
  const durationMin = parseInt(args.duration || "60");
  const audience = args.audience || "";
  const cta = args.cta || "";
  const keyPoints = args["key-points"] || args.keypoints || "";
  const outFormat = args.format || "json"; // json | markdown
  const outFile = args.out || null;

  let transcript = args.transcript || "";
  if (mode === "transcript" && !transcript) {
    transcript = new TextDecoder().decode(await Deno.readAll(Deno.stdin));
  }

  try {
    const deck = await generateSlideDeck({
      mode,
      title,
      audience,
      durationMin,
      cta,
      keyPoints,
      transcript,
      market,
    });

    let output: string;
    if (outFormat === "markdown") {
      output = formatAsMarkdown(deck);
    } else {
      output = JSON.stringify(deck, null, 2);
    }

    if (outFile) {
      await Deno.writeTextFile(outFile, output);
      console.error(`[TL_SLIDES] Written to ${outFile}`);
    } else {
      console.log(output);
    }

    console.error(`\n[TL_SLIDES] Done: ${deck.slide_count} slides, "${deck.deck_title}"`);
  } catch (e) {
    console.error(`[TL_SLIDES] Error: ${(e as Error).message}`);
    Deno.exit(1);
  }
}
