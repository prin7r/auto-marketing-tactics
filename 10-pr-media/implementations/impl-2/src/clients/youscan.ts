import axios, { AxiosInstance } from "axios";
import { getLogger } from "../lib/logger.js";

export interface YouScanMention {
  id: string;
  text: string;
  url: string;
  publishedAt: string;
  authorName: string;
  source: "youscan";
  topicId: string;
  sentiment: "positive" | "neutral" | "negative" | "unknown";
  reach: number;
  engagementRate: number;
  platform: string;
  language: string;
}

interface YouScanMentionRaw {
  id: string;
  text: string;
  url: string;
  date: string;
  author: { name: string };
  tonality: "POSITIVE" | "NEUTRAL" | "NEGATIVE" | null;
  reach: number;
  er: number;
  source: string;
  lang: string;
}

interface YouScanResponse {
  data: {
    items: YouScanMentionRaw[];
    total: number;
  };
}

export class YouScanClient {
  private readonly http: AxiosInstance;
  private readonly log = getLogger().child({ module: "youscan" });

  constructor(token: string) {
    this.http = axios.create({
      baseURL: "https://youscan.io/api/v1",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      timeout: 20_000,
    });
  }

  async getMentions(
    topicId: string,
    since?: Date,
    limit = 100
  ): Promise<YouScanMention[]> {
    const params: Record<string, unknown> = {
      topicId,
      pageSize: limit,
    };
    if (since) {
      params["dateFrom"] = since.toISOString().split("T")[0];
    }

    const response = await this.http.get<YouScanResponse>("/mentions", {
      params,
    });

    this.log.debug(
      { topicId, count: response.data.data.items.length },
      "youscan mentions fetched"
    );

    return response.data.data.items.map((m): YouScanMention => ({
      id: `ys_${m.id}`,
      text: m.text,
      url: m.url,
      publishedAt: m.date,
      authorName: m.author.name,
      source: "youscan",
      topicId,
      sentiment:
        m.tonality === "POSITIVE"
          ? "positive"
          : m.tonality === "NEGATIVE"
            ? "negative"
            : m.tonality === "NEUTRAL"
              ? "neutral"
              : "unknown",
      reach: m.reach,
      engagementRate: m.er,
      platform: m.source,
      language: m.lang,
    }));
  }
}
