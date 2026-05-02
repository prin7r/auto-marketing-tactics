import axios, { AxiosInstance } from "axios";
import { getLogger } from "../lib/logger.js";

export interface Brand24Mention {
  id: string;
  text: string;
  url: string;
  publishedAt: string;
  authorName: string;
  authorUrl?: string;
  source: "brand24";
  projectId: string;
  sentiment: "positive" | "neutral" | "negative" | "unknown";
  reach: number;
  interactions: number;
  language: string;
}

interface Brand24MentionRaw {
  mention_id: string;
  content: string;
  url: string;
  published: string;
  author: string;
  author_url?: string;
  sentiment: number; // -1, 0, 1
  reach: number;
  interactions_count: number;
  language: string;
}

interface Brand24MentionsResponse {
  mentions: Brand24MentionRaw[];
  total_count: number;
}

export class Brand24Client {
  private readonly http: AxiosInstance;
  private readonly log = getLogger().child({ module: "brand24" });

  constructor(token: string) {
    this.http = axios.create({
      baseURL: "https://app.brand24.com/api/v3",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      timeout: 15_000,
    });
  }

  async getMentions(
    projectId: string,
    since?: Date,
    limit = 100
  ): Promise<Brand24Mention[]> {
    const params: Record<string, unknown> = { limit };
    if (since) {
      params["published_since"] = since.toISOString();
    }

    const response = await this.http.get<Brand24MentionsResponse>(
      `/project/${projectId}/mentions/`,
      { params }
    );

    this.log.debug(
      { projectId, count: response.data.mentions.length },
      "brand24 mentions fetched"
    );

    return response.data.mentions.map((m): Brand24Mention => ({
      id: `b24_${m.mention_id}`,
      text: m.content,
      url: m.url,
      publishedAt: m.published,
      authorName: m.author,
      authorUrl: m.author_url,
      source: "brand24",
      projectId,
      sentiment:
        m.sentiment === 1
          ? "positive"
          : m.sentiment === -1
            ? "negative"
            : "neutral",
      reach: m.reach,
      interactions: m.interactions_count,
      language: m.language,
    }));
  }

  async getStats(projectId: string): Promise<{ total: number; positive: number; negative: number; neutral: number }> {
    const response = await this.http.get<{ total: number; positive: number; negative: number; neutral: number }>(
      `/project/${projectId}/statistics/`
    );
    return response.data;
  }
}
