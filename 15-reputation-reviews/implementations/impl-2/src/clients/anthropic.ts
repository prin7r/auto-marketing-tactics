import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const client = new Anthropic({ apiKey: config.ANTHROPIC_API_KEY });

export const MODEL = "claude-sonnet-4-6" as const;

export interface ReplyDraftInput {
  reviewText: string;
  rating: number;
  platform: string;
  locationName: string;
  brandVoice: string;
  language: "ru" | "en" | "mixed";
  previousReplies?: string[];
}

export interface CaseStudyInput {
  reviewText: string;
  reviewerDisplayName: string;
  rating: number;
  productOrService: string;
  companyName: string;
  industry?: string;
}

/**
 * Generate a context-aware reply draft for a review.
 * Uses Claude Sonnet 4.6 with system prompt for brand voice adherence.
 */
export async function draftReply(input: ReplyDraftInput): Promise<string> {
  const systemPrompt = `You are a reputation manager for ${input.locationName}.
Brand voice: ${input.brandVoice}
Platform: ${input.platform}
Language: ${input.language === "ru" ? "Russian" : input.language === "en" ? "English" : "match the reviewer's language"}

Rules:
- Be genuine, empathetic, and professional
- Do not be overly promotional or sycophantic
- For negative reviews (1-2 stars): acknowledge the issue, apologize sincerely, offer resolution, invite offline contact
- For neutral reviews (3 stars): thank, acknowledge feedback, explain improvements
- For positive reviews (4-5 stars): thank warmly, reinforce brand value, invite return
- Keep reply under 150 words
- Never fabricate specific promises you cannot keep
- Respect ФЗ-152: do not include the reviewer's personal data in the response`;

  const userPrompt = `Review (${input.rating}/5 stars):\n"${input.reviewText}"
${input.previousReplies?.length ? `\nPrevious replies for reference:\n${input.previousReplies.join("\n---\n")}` : ""}

Write a reply to this review:`;

  logger.debug({ platform: input.platform, rating: input.rating }, "Drafting reply via Claude");

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 512,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const text = response.content.find(b => b.type === "text");
  if (!text || text.type !== "text") throw new Error("Unexpected Claude response format");
  return text.text.trim();
}

/**
 * Draft an AI case study from a high-NPS review testimonial.
 */
export async function draftCaseStudy(input: CaseStudyInput): Promise<{
  headline: string;
  problem: string;
  solution: string;
  result: string;
  quote: string;
}> {
  const systemPrompt = `You are a B2B content writer specializing in case studies for ${input.companyName}.
Write structured case study sections based on a customer review. Be factual, avoid hyperbole.
Output valid JSON only.`;

  const userPrompt = `Customer review (${input.rating}/5 stars):
"${input.reviewText}"
Product/service: ${input.productOrService}
Industry: ${input.industry ?? "not specified"}

Output JSON with keys: headline, problem, solution, result, quote.
- headline: short, impact-focused title (max 80 chars)
- problem: what challenge the customer faced (1-2 sentences)
- solution: how the product/service helped (2-3 sentences)
- result: measurable or qualitative outcome (1-2 sentences)
- quote: best verbatim excerpt from the review (max 60 words)`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 800,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const text = response.content.find(b => b.type === "text");
  if (!text || text.type !== "text") throw new Error("Unexpected Claude response format");

  const raw = text.text.trim().replace(/^```json\s*/i, "").replace(/```$/i, "");
  return JSON.parse(raw) as {
    headline: string;
    problem: string;
    solution: string;
    result: string;
    quote: string;
  };
}
