import axios, { type AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger("surferseo");

export interface KeywordCluster {
  keyword: string;
  volume: number;
  difficulty: number;
  relatedKeywords: string[];
}

export interface ContentEditorBrief {
  keyword: string;
  recommendations: {
    wordCount: { min: number; max: number; suggested: number };
    headings: string[];
    questions: string[];
    terms: Array<{ term: string; count: number }>;
  };
  competitorUrls: string[];
  contentScore?: number;
}

/**
 * SurferSEO Content Editor API — keyword clusters + brief generation.
 * $89/mo Essential plan (2026).
 */
export class SurferSeoClient {
  private readonly http: AxiosInstance;

  constructor() {
    const cfg = getConfig();
    if (!cfg.SURFERSEO_KEY) throw new Error("SURFERSEO_KEY is required");
    this.http = axios.create({
      baseURL: "https://api.surferseo.com/v1",
      headers: {
        "X-API-Key": cfg.SURFERSEO_KEY,
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Fetch keyword cluster data for a seed keyword.
   */
  async getKeywordClusters(
    keyword: string,
    locale: string = "en-US",
  ): Promise<KeywordCluster[]> {
    const res = await this.http.post("/keywords/cluster", { keyword, locale });
    const clusters = (res.data as { clusters: KeywordCluster[] }).clusters;
    log.info({ keyword, count: clusters.length }, "surferseo clusters fetched");
    return clusters;
  }

  /**
   * Create a Content Editor document and fetch the brief.
   */
  async getContentBrief(
    keyword: string,
    locale: string = "en-US",
  ): Promise<ContentEditorBrief> {
    // Step 1 — create document
    const create = await this.http.post("/content-editor/documents", {
      keywords: [keyword],
      locale,
    });
    const docId = (create.data as { id: string }).id;

    // Step 2 — poll until ready (up to 30s)
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const poll = await this.http.get(`/content-editor/documents/${docId}`);
      const doc = poll.data as { status: string; brief?: ContentEditorBrief };
      if (doc.status === "ready" && doc.brief) {
        log.info({ keyword, docId }, "surferseo brief ready");
        return doc.brief;
      }
    }
    throw new Error(`SurferSEO brief timed out for keyword: ${keyword}`);
  }
}

let _surfer: SurferSeoClient | null = null;
export function getSurferSeoClient(): SurferSeoClient {
  if (!_surfer) _surfer = new SurferSeoClient();
  return _surfer;
}
