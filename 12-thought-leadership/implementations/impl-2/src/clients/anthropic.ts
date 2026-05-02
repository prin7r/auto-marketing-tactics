import Anthropic from "@anthropic-ai/sdk";
import { env } from "../config.js";

// Claude Sonnet 4.6 ONLY — per project constraints
const MODEL = "claude-sonnet-4-6";

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    _client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  }
  return _client;
}

export interface GenerateOptions {
  system: string;
  userMessage: string;
}

export async function generateText(opts: GenerateOptions): Promise<string> {
  const client = getClient();
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: opts.system,
    messages: [{ role: "user", content: opts.userMessage }],
  });

  const block = response.content[0];
  if (block.type !== "text") {
    throw new Error(`Unexpected Anthropic response type: ${block.type}`);
  }
  return block.text;
}

export { MODEL as CLAUDE_MODEL };
