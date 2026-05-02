/**
 * response-templates.ts
 * Template bank for review responses + Claude Haiku 4.5 personalization.
 * Templates are bilingual (RU + EN). Claude personalizes based on review content.
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.24.0";

// ── Types ────────────────────────────────────────────────────────────────────

export type ResponseTone =
  | "empathetic_negative"
  | "grateful_positive"
  | "neutral_professional"
  | "escalation_required";

export interface ReviewContext {
  author: string;
  rating: number; // 1-5
  text: string;
  language: "ru" | "en" | string;
  sentiment: "positive" | "negative" | "neutral" | "mixed";
  topics: string[];
  source: string; // gbp | trustpilot | yandex | 2gis | flamp
  company_name?: string;
  support_email?: string;
  support_phone?: string;
}

export interface ResponseDraft {
  text: string;
  tone: ResponseTone;
  language: string;
  provider: "template" | "claude-haiku-4-5";
  word_count: number;
  requires_human_approval: boolean;
  personalization_applied: boolean;
}

// ── Template Bank ─────────────────────────────────────────────────────────────

const TEMPLATES: Record<ResponseTone, Record<"ru" | "en", string[]>> = {
  empathetic_negative: {
    ru: [
      `Уважаемый(ая) {{author}}, благодарим за ваш отзыв. Нам очень жаль, что ваш опыт не оправдал ожиданий. Мы внимательно изучим ситуацию. Пожалуйста, свяжитесь с нами напрямую по {{support_email}} — мы сделаем всё возможное для решения вопроса.`,
      `{{author}}, спасибо, что поделились своим мнением. Мы расстроены, что всё пошло не так. Ваш опыт важен для нас. Напишите нам на {{support_email}}, и мы разберёмся с ситуацией лично.`,
      `Дорогой(ая) {{author}}, мы ценим вашу честность. Приносим свои извинения за неудобства. Пожалуйста, обратитесь к нам по {{support_email}} — мы хотим исправить положение.`,
    ],
    en: [
      `Dear {{author}}, thank you for your feedback. We're truly sorry your experience didn't meet expectations. Please reach out to us at {{support_email}} — we'd love the chance to make things right.`,
      `Hi {{author}}, we appreciate you sharing your experience. We're disappointed things didn't go smoothly and would like to address this directly. Please contact {{support_email}} at your convenience.`,
      `{{author}}, thank you for taking the time to share this. We sincerely apologize for falling short. Your feedback helps us improve. Please contact {{support_email}} so we can resolve this for you.`,
    ],
  },

  grateful_positive: {
    ru: [
      `Спасибо большое, {{author}}! Ваши слова очень вдохновляют нашу команду. Рады, что смогли оправдать ваши ожидания. Будем рады видеть вас снова!`,
      `{{author}}, огромное спасибо за тёплый отзыв! Мы стараемся каждый день, и такие слова — лучшая награда. Ждём вас ещё!`,
      `Благодарим вас, {{author}}! Это именно то, ради чего мы работаем. Очень рады, что у вас остались приятные впечатления.`,
    ],
    en: [
      `Thank you so much, {{author}}! Your kind words mean a lot to our team. We're thrilled we could deliver a great experience and look forward to serving you again!`,
      `{{author}}, what a wonderful review — thank you! Our team works hard every day, and feedback like yours makes it all worthwhile. We hope to see you again soon!`,
      `We really appreciate you taking the time to share this, {{author}}. It's exactly this kind of feedback that motivates us. Thank you for choosing us!`,
    ],
  },

  neutral_professional: {
    ru: [
      `{{author}}, спасибо за ваш отзыв. Мы принимаем к сведению ваши комментарии и продолжим работу над улучшением сервиса. Если у вас есть дополнительные пожелания, пишите на {{support_email}}.`,
      `Благодарим вас, {{author}}! Ваши наблюдения помогают нам становиться лучше. Мы всегда рады вашим предложениям на {{support_email}}.`,
    ],
    en: [
      `Thank you for your feedback, {{author}}. We take your comments seriously and are always working to improve. Feel free to reach out at {{support_email}} with any additional thoughts.`,
      `We appreciate you sharing your experience, {{author}}. Your observations help us grow and improve. Please don't hesitate to contact {{support_email}} with further suggestions.`,
    ],
  },

  escalation_required: {
    ru: [
      `{{author}}, благодарим за обращение. Ваш вопрос требует детального рассмотрения. Я передал(а) информацию специалисту, который свяжется с вами в ближайшее время. Приносим извинения за доставленные неудобства.`,
    ],
    en: [
      `{{author}}, thank you for bringing this to our attention. This situation requires a detailed review. I've escalated your case to a specialist who will contact you shortly. We sincerely apologize for the inconvenience.`,
    ],
  },
};

// ── Template interpolation ────────────────────────────────────────────────────

function interpolate(template: string, ctx: ReviewContext): string {
  return template
    .replace(/\{\{author\}\}/g, ctx.author || "Customer")
    .replace(
      /\{\{support_email\}\}/g,
      ctx.support_email || "support@company.com"
    )
    .replace(/\{\{support_phone\}\}/g, ctx.support_phone || "")
    .replace(/\{\{company_name\}\}/g, ctx.company_name || "our team");
}

function pickTemplate(ctx: ReviewContext): {
  text: string;
  tone: ResponseTone;
} {
  let tone: ResponseTone;
  if (ctx.sentiment === "positive" || ctx.rating >= 4) {
    tone = "grateful_positive";
  } else if (ctx.sentiment === "negative" || ctx.rating <= 2) {
    tone =
      ctx.topics.includes("legal") || ctx.topics.includes("safety")
        ? "escalation_required"
        : "empathetic_negative";
  } else {
    tone = "neutral_professional";
  }

  const lang = ctx.language === "ru" ? "ru" : "en";
  const bank = TEMPLATES[tone][lang];
  const template = bank[Math.floor(Math.random() * bank.length)];
  return { text: interpolate(template, ctx), tone };
}

// ── Claude Haiku 4.5 personalization ─────────────────────────────────────────

const PERSONALIZE_PROMPT = (
  ctx: ReviewContext,
  baseText: string
): string => `You are a reputation manager. Personalize this draft response to the customer review.

RULES:
1. Keep it under 120 words
2. Reference 1-2 specific details from their review (but don't repeat their whole review back)
3. Maintain a ${ctx.sentiment === "negative" ? "sincere, empathetic" : "warm, grateful"} tone
4. Do NOT invent specifics you don't know (discount amounts, timelines, names of staff)
5. Do NOT remove the contact email/phone if present
6. Respond in: ${ctx.language === "ru" ? "Russian" : "English"}
7. Return ONLY the final response text — no JSON, no quotes, no preamble

Base draft:
${baseText}

Customer review (${ctx.rating}★):
${ctx.text}

Return ONLY the personalized response:`;

async function personalizeWithClaude(
  client: Anthropic,
  ctx: ReviewContext,
  baseText: string
): Promise<string> {
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 200,
    messages: [{ role: "user", content: PERSONALIZE_PROMPT(ctx, baseText) }],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text.trim() : "";
  return text || baseText;
}

// ── Main export ───────────────────────────────────────────────────────────────

export class ResponseGenerator {
  private client: Anthropic | null = null;

  constructor(private options: { anthropicApiKey?: string } = {}) {
    if (options.anthropicApiKey) {
      this.client = new Anthropic({ apiKey: options.anthropicApiKey });
    }
  }

  /**
   * Generate a response draft.
   * - Always picks a template first (instant, no API cost)
   * - If Claude client available: personalizes with Haiku 4.5
   * - requiresHumanApproval: always true for negative reviews
   */
  async generate(
    ctx: ReviewContext,
    options: { personalize?: boolean } = {}
  ): Promise<ResponseDraft> {
    const { text: baseText, tone } = pickTemplate(ctx);
    const shouldPersonalize =
      (options.personalize ?? true) && this.client !== null;
    const lang = ctx.language === "ru" ? "ru" : "en";

    let finalText = baseText;
    let personalizationApplied = false;

    if (shouldPersonalize && this.client) {
      try {
        finalText = await personalizeWithClaude(
          this.client,
          ctx,
          baseText
        );
        personalizationApplied = true;
      } catch (err) {
        console.error("[RESPONSE_TEMPLATES] Personalization error:", err);
        finalText = baseText;
      }
    }

    const wordCount = finalText.split(/\s+/).length;

    return {
      text: finalText,
      tone,
      language: lang,
      provider: personalizationApplied ? "claude-haiku-4-5" : "template",
      word_count: wordCount,
      requires_human_approval:
        ctx.sentiment === "negative" ||
        ctx.rating <= 2 ||
        tone === "escalation_required",
      personalization_applied: personalizationApplied,
    };
  }

  /**
   * Generate responses for multiple reviews.
   */
  async generateBatch(
    reviews: ReviewContext[],
    options: { personalize?: boolean; delayMs?: number } = {}
  ): Promise<ResponseDraft[]> {
    const results: ResponseDraft[] = [];
    for (const review of reviews) {
      results.push(await this.generate(review, options));
      if (options.delayMs) {
        await new Promise((r) => setTimeout(r, options.delayMs));
      }
    }
    return results;
  }
}

// ── Convenience factory ───────────────────────────────────────────────────────

export function createGenerator(apiKey?: string): ResponseGenerator {
  const key =
    apiKey ||
    (typeof Deno !== "undefined" ? Deno.env.get("ANTHROPIC_API_KEY") : "") ||
    "";
  return new ResponseGenerator({ anthropicApiKey: key });
}

// ── CLI demo ──────────────────────────────────────────────────────────────────

if (import.meta.main) {
  const generator = createGenerator();
  const demo: ReviewContext = {
    author: "Алексей К.",
    rating: 2,
    text: "Заказал доставку, ждал 2 недели вместо 3 дней. Поддержка не отвечала. Разочарован.",
    language: "ru",
    sentiment: "negative",
    topics: ["delivery", "customer_service"],
    source: "yandex",
    support_email: "help@example.ru",
    company_name: "Example",
  };
  const draft = await generator.generate(demo, { personalize: false });
  console.log("Draft:", JSON.stringify(draft, null, 2));
}
