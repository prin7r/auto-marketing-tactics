/**
 * Brand24 API v3
 * Docs: https://developers.brand24.com/
 * Pricing 2026: $149+/mo (Individual)
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.brand24.com/v3";

const http = axios.create({
  baseURL: BASE_URL,
  headers: { Authorization: `Bearer ${config.BRAND24_TOKEN}` },
  timeout: 15_000,
});

export type Brand24Sentiment = "positive" | "neutral" | "negative" | "unknown";

export interface Brand24Mention {
  id: string;
  text: string;
  url: string;
  author: string;
  publishedAt: string;
  sentiment: Brand24Sentiment;
  platform: string;
  reach?: number;
  interactions?: number;
  projectId: string;
}

interface Brand24ApiMention {
  id: number;
  post_text: string;
  permalink: string;
  author_name: string;
  date: string;
  sentiment: string;
  source_name: string;
  follow_reach?: number;
  interactions?: number;
  project_id: number;
}

function normalizeSentiment(raw: string): Brand24Sentiment {
  const s = raw?.toLowerCase();
  if (s === "positive" || s === "1") return "positive";
  if (s === "negative" || s === "-1") return "negative";
  if (s === "neutral" || s === "0") return "neutral";
  return "unknown";
}

export async function getMentions(
  projectId: string,
  since?: Date,
  limit = 100
): Promise<Brand24Mention[]> {
  logger.debug(
    { projectId, since },
    "[BRAND24_CLIENT] Fetching mentions"
  );

  const params: Record<string, unknown> = { limit };
  if (since) params.date_from = since.toISOString().split("T")[0];

  const { data } = await http.get(`/mentions`, {
    params: { ...params, project_id: projectId },
  });

  const mentions: Brand24ApiMention[] = data.mentions ?? [];

  return mentions.map((m) => ({
    id: String(m.id),
    text: m.post_text,
    url: m.permalink,
    author: m.author_name,
    publishedAt: m.date,
    sentiment: normalizeSentiment(m.sentiment),
    platform: m.source_name,
    reach: m.follow_reach,
    interactions: m.interactions,
    projectId: String(m.project_id),
  }));
}

export async function getAllProjectMentions(
  since?: Date,
  limit = 100
): Promise<Brand24Mention[]> {
  const projectIds = config.BRAND24_PROJECT_IDS.split(",").map((s) => s.trim());

  const results = await Promise.all(
    projectIds.map((id) => getMentions(id, since, limit))
  );

  return results.flat().sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}
