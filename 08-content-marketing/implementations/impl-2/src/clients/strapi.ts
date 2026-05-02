import axios, { type AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger("strapi");

export interface StrapiArticle {
  title: string;
  content: string;
  seo?: { metaTitle?: string; metaDescription?: string };
  publishedAt?: string | null; // null = draft, ISO string = published
}

/**
 * Strapi v5 REST client — thin wrapper over the Content API.
 */
export class StrapiClient {
  private readonly http: AxiosInstance;

  constructor() {
    const cfg = getConfig();
    if (!cfg.STRAPI_URL || !cfg.STRAPI_TOKEN) {
      throw new Error("STRAPI_URL and STRAPI_TOKEN are required");
    }
    this.http = axios.create({
      baseURL: `${cfg.STRAPI_URL.replace(/\/$/, "")}/api`,
      headers: {
        Authorization: `Bearer ${cfg.STRAPI_TOKEN}`,
        "Content-Type": "application/json",
      },
    });
  }

  /** Create article entry; publishedAt=null keeps it as draft */
  async createArticle(article: StrapiArticle): Promise<{ id: number; documentId: string }> {
    const res = await this.http.post("/articles", {
      data: {
        ...article,
        publishedAt: article.publishedAt ?? null,
      },
    });
    const { id, documentId } = res.data.data;
    log.info({ id, documentId }, "strapi article created");
    return { id: id as number, documentId: documentId as string };
  }

  /** Publish a draft by setting publishedAt to now */
  async publishArticle(documentId: string): Promise<void> {
    await this.http.put(`/articles/${documentId}`, {
      data: { publishedAt: new Date().toISOString() },
    });
    log.info({ documentId }, "strapi article published");
  }

  async getArticle(documentId: string): Promise<StrapiArticle & { id: number }> {
    const res = await this.http.get(`/articles/${documentId}`);
    return res.data.data as StrapiArticle & { id: number };
  }
}

let _strapi: StrapiClient | null = null;
export function getStrapiClient(): StrapiClient {
  if (!_strapi) _strapi = new StrapiClient();
  return _strapi;
}
