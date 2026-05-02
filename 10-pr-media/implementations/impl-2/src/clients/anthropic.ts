/**
 * Claude Sonnet 4.6 wrapper for PR tasks:
 *  - pitch personalization (journalist + beat context)
 *  - press release drafting (bilingual RU/EN)
 *  - sentiment classification (when lexicon confidence < threshold)
 *  - weekly digest summarization
 */

import Anthropic from "@anthropic-ai/sdk";
import { getLogger } from "../lib/logger.js";

const MODEL = "claude-sonnet-4-6";

export class AnthropicClient {
  private readonly client: Anthropic;
  private readonly log = getLogger().child({ module: "anthropic" });

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  // ─── Pitch personalization ──────────────────────────────────────────────────

  async personalizeJournalistPitch(params: {
    journalistName: string;
    outletName: string;
    beat: string[];
    recentArticles: { title: string; url: string }[];
    companyName: string;
    announcementSummary: string;
    language?: "en" | "ru" | "bilingual";
  }): Promise<{ subject: string; body: string }> {
    const lang = params.language ?? "en";
    const recentArticlesList = params.recentArticles
      .slice(0, 3)
      .map((a, i) => `${i + 1}. "${a.title}" (${a.url})`)
      .join("\n");

    const systemPrompt = `You are a B2B PR professional. Write personalized, concise journalist pitches that reference the journalist's actual beat and recent work. Always be specific — generic pitches are ignored. ${lang === "ru" ? "Write in Russian." : lang === "bilingual" ? "Write in English first, then add a Russian translation." : "Write in English."}`;

    const userPrompt = `Write a personalized email pitch to a journalist with the following details:

Journalist: ${params.journalistName}
Outlet: ${params.outletName}
Beat/Topics: ${params.beat.join(", ")}
Their recent articles:
${recentArticlesList}

Company making the announcement: ${params.companyName}
Announcement summary: ${params.announcementSummary}

Requirements:
- Subject line: concise, hooks on their specific beat
- Body: 3 paragraphs max
- Reference at least one of their recent articles naturally
- Include a clear news hook (why now, why relevant to their readers)
- End with a clear call to action

Return JSON: { "subject": "...", "body": "..." }`;

    const message = await this.client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: userPrompt }],
      system: systemPrompt,
    });

    const text = message.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      this.log.warn({ raw: text }, "anthropic pitch: no JSON found, using raw");
      return { subject: "PR Pitch", body: text };
    }

    const parsed = JSON.parse(jsonMatch[0]) as { subject: string; body: string };
    this.log.info(
      { journalist: params.journalistName, subject: parsed.subject },
      "pitch personalized via Claude Sonnet 4.6"
    );
    return parsed;
  }

  // ─── Press release drafting ─────────────────────────────────────────────────

  async draftPressRelease(params: {
    companyName: string;
    announcementTitle: string;
    keyFacts: string[];
    quotes?: { person: string; title: string; text: string }[];
    boilerplate: string;
    language?: "en" | "ru" | "bilingual";
  }): Promise<{ headline: string; body: string }> {
    const lang = params.language ?? "en";
    const factsText = params.keyFacts.map((f, i) => `${i + 1}. ${f}`).join("\n");
    const quotesText = params.quotes
      ? params.quotes.map((q) => `- ${q.person} (${q.title}): "${q.text}"`).join("\n")
      : "None provided";

    const systemPrompt = `You are a PR professional writing press releases for B2B tech companies. ${lang === "ru" ? "Write in Russian, AP/ТАСС style." : lang === "bilingual" ? "Write in English first, then provide a full Russian translation clearly separated by ---RU---." : "Write in English, AP style."}`;

    const userPrompt = `Draft a professional press release:

Company: ${params.companyName}
Announcement: ${params.announcementTitle}

Key facts:
${factsText}

Quotes:
${quotesText}

Boilerplate: ${params.boilerplate}

Format:
1. Headline (one strong sentence)
2. Dateline + lead paragraph (5 Ws)
3. Body (2–3 paragraphs)
4. Quote block
5. Boilerplate
6. Contact placeholder

Return JSON: { "headline": "...", "body": "..." }`;

    const message = await this.client.messages.create({
      model: MODEL,
      max_tokens: 2048,
      messages: [{ role: "user", content: userPrompt }],
      system: systemPrompt,
    });

    const text = message.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { headline: params.announcementTitle, body: text };
    }
    const parsed = JSON.parse(jsonMatch[0]) as { headline: string; body: string };
    this.log.info(
      { company: params.companyName, headline: parsed.headline },
      "press release drafted via Claude Sonnet 4.6"
    );
    return parsed;
  }

  // ─── Sentiment classification (deep) ────────────────────────────────────────

  async classifySentiment(text: string, context?: string): Promise<{
    sentiment: "positive" | "neutral" | "negative";
    urgency: "low" | "medium" | "high" | "crisis";
    topics: string[];
    summary: string;
  }> {
    const prompt = `Classify the following media mention for a B2B analytics company.${context ? ` Context: ${context}` : ""}

Text: "${text}"

Return JSON: {
  "sentiment": "positive"|"neutral"|"negative",
  "urgency": "low"|"medium"|"high"|"crisis",
  "topics": ["topic1", "topic2"],
  "summary": "one sentence summary"
}`;

    const message = await this.client.messages.create({
      model: MODEL,
      max_tokens: 256,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = message.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { sentiment: "neutral", urgency: "low", topics: [], summary: text.slice(0, 80) };
    }
    return JSON.parse(jsonMatch[0]) as {
      sentiment: "positive" | "neutral" | "negative";
      urgency: "low" | "medium" | "high" | "crisis";
      topics: string[];
      summary: string;
    };
  }

  // ─── Weekly digest ───────────────────────────────────────────────────────────

  async generateWeeklyDigest(params: {
    weekOf: string;
    mentionsTotal: number;
    sentimentBreakdown: { positive: number; neutral: number; negative: number };
    topMentions: { text: string; url: string; reach: number }[];
    pitchesSent: number;
    pitchesOpened: number;
    eridRegistrations: number;
    shareOfVoice?: number;
    language?: "en" | "ru" | "bilingual";
  }): Promise<string> {
    const lang = params.language ?? "bilingual";
    const topMentionsList = params.topMentions
      .slice(0, 5)
      .map((m, i) => `${i + 1}. [reach: ${m.reach}] ${m.text.slice(0, 100)} — ${m.url}`)
      .join("\n");

    const prompt = `Write an executive PR digest for the week of ${params.weekOf}.

Stats:
- Total mentions: ${params.mentionsTotal}
- Positive: ${params.sentimentBreakdown.positive}, Neutral: ${params.sentimentBreakdown.neutral}, Negative: ${params.sentimentBreakdown.negative}
- Pitches sent: ${params.pitchesSent}, opened: ${params.pitchesOpened} (${params.pitchesSent > 0 ? Math.round((params.pitchesOpened / params.pitchesSent) * 100) : 0}% open rate)
- ERID registrations this week: ${params.eridRegistrations}
${params.shareOfVoice !== undefined ? `- Share of Voice: ${params.shareOfVoice}%` : ""}

Top mentions:
${topMentionsList}

${lang === "ru" ? "Write in Russian." : lang === "bilingual" ? "Write in English, then add Russian translation after ---RU---." : "Write in English."}

Format: executive summary (3–4 bullets), key actions for next week (2–3 bullets).`;

    const message = await this.client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    return message.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");
  }
}
