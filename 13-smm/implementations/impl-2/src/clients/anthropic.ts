import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { buildSystemPrompt, optimizeCaption, type Platform } from "../lib/caption-optimizer.js";
import { logger } from "../lib/logger.js";

const client = new Anthropic({ apiKey: config.ANTHROPIC_API_KEY });

const MODEL = "claude-sonnet-4-6";

export interface GenerateCaptionParams {
  brief: string;
  platform: Platform;
  productContext?: string;
  tone?: string;
}

export async function generateCaption(
  params: GenerateCaptionParams
): Promise<string> {
  const systemPrompt = buildSystemPrompt(params.platform);
  const userMessage = [
    `Brief: ${params.brief}`,
    params.productContext ? `Product context: ${params.productContext}` : null,
    params.tone ? `Desired tone: ${params.tone}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  logger.debug(
    { platform: params.platform },
    "[ANTHROPIC_CLIENT] Generating caption"
  );

  const message = await client.messages.create({
    model: MODEL,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
    max_tokens: 1024,
  });

  const raw =
    message.content[0].type === "text" ? message.content[0].text : "";

  const optimized = optimizeCaption(raw, params.platform);
  logger.debug(
    { platform: params.platform, chars: optimized.length },
    "[ANTHROPIC_CLIENT] Caption generated"
  );

  return optimized;
}

export interface GenerateCaptionsForAllParams {
  brief: string;
  platforms: Platform[];
  productContext?: string;
  tone?: string;
}

export async function generateCaptionsForAll(
  params: GenerateCaptionsForAllParams
): Promise<Record<Platform, string>> {
  const results = await Promise.all(
    params.platforms.map(async (platform) => {
      const caption = await generateCaption({ ...params, platform });
      return [platform, caption] as [Platform, string];
    })
  );
  return Object.fromEntries(results) as Record<Platform, string>;
}
