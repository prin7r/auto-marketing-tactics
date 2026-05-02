import axios, { type AxiosInstance } from "axios";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger("contentful");

export interface ContentfulEntry {
  contentTypeId: string;
  fields: Record<string, { "en-US": unknown }>;
}

/**
 * Contentful Management API v3 — entry CRUD + publish.
 */
export class ContentfulClient {
  private readonly http: AxiosInstance;
  private readonly spaceId: string;
  private readonly env: string;

  constructor() {
    const cfg = getConfig();
    if (!cfg.CONTENTFUL_SPACE_ID || !cfg.CONTENTFUL_MANAGEMENT_TOKEN) {
      throw new Error("CONTENTFUL_SPACE_ID and CONTENTFUL_MANAGEMENT_TOKEN are required");
    }
    this.spaceId = cfg.CONTENTFUL_SPACE_ID;
    this.env = cfg.CONTENTFUL_ENVIRONMENT;
    this.http = axios.create({
      baseURL: `https://api.contentful.com/spaces/${this.spaceId}/environments/${this.env}`,
      headers: {
        Authorization: `Bearer ${cfg.CONTENTFUL_MANAGEMENT_TOKEN}`,
        "Content-Type": "application/vnd.contentful.management.v1+json",
      },
    });
  }

  async createEntry(entry: ContentfulEntry): Promise<{ id: string; version: number }> {
    const res = await this.http.post(`/entries`, entry.fields, {
      headers: {
        "X-Contentful-Content-Type": entry.contentTypeId,
        "Content-Type": "application/vnd.contentful.management.v1+json",
      },
    });
    const { sys } = res.data as { sys: { id: string; version: number } };
    log.info({ entryId: sys.id }, "contentful entry created");
    return { id: sys.id, version: sys.version };
  }

  async publishEntry(entryId: string, version: number): Promise<void> {
    await this.http.put(`/entries/${entryId}/published`, null, {
      headers: { "X-Contentful-Version": String(version) },
    });
    log.info({ entryId }, "contentful entry published");
  }

  async getEntry(entryId: string): Promise<{ fields: Record<string, unknown>; version: number }> {
    const res = await this.http.get(`/entries/${entryId}`);
    const data = res.data as { fields: Record<string, unknown>; sys: { version: number } };
    return { fields: data.fields, version: data.sys.version };
  }
}

let _contentful: ContentfulClient | null = null;
export function getContentfulClient(): ContentfulClient {
  if (!_contentful) _contentful = new ContentfulClient();
  return _contentful;
}
