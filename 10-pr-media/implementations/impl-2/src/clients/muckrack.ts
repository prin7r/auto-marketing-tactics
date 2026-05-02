import axios, { AxiosInstance } from "axios";
import { getLogger } from "../lib/logger.js";

export interface Journalist {
  id: string;
  name: string;
  email?: string;
  outlet: string;
  beat: string[];
  twitterHandle?: string;
  linkedinUrl?: string;
  recentArticles: { title: string; url: string; publishedAt: string }[];
  audienceSize?: number;
  location?: string;
}

interface MuckRackJournalistRaw {
  id: string;
  full_name: string;
  email: string | null;
  outlet_name: string;
  beats: string[];
  twitter_username: string | null;
  linkedin_url: string | null;
  recent_articles: {
    title: string;
    url: string;
    published_at: string;
  }[];
  audience_size: number | null;
  location: string | null;
}

interface MuckRackSearchResponse {
  results: MuckRackJournalistRaw[];
  count: number;
  next: string | null;
}

export interface JournalistSearchParams {
  query?: string;
  beat?: string;
  outlet?: string;
  location?: string;
  limit?: number;
}

export class MuckRackClient {
  private readonly http: AxiosInstance;
  private readonly log = getLogger().child({ module: "muckrack" });

  constructor(apiKey: string) {
    this.http = axios.create({
      baseURL: "https://api.muckrack.com/v1",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      timeout: 20_000,
    });
  }

  async searchJournalists(params: JournalistSearchParams): Promise<Journalist[]> {
    const query: Record<string, unknown> = {
      page_size: params.limit ?? 20,
    };
    if (params.query) query["q"] = params.query;
    if (params.beat) query["beat"] = params.beat;
    if (params.outlet) query["outlet"] = params.outlet;
    if (params.location) query["location"] = params.location;

    const response = await this.http.get<MuckRackSearchResponse>(
      "/journalists/search/",
      { params: query }
    );

    this.log.debug(
      { count: response.data.results.length },
      "muckrack journalists fetched"
    );

    return response.data.results.map((j): Journalist => ({
      id: j.id,
      name: j.full_name,
      email: j.email ?? undefined,
      outlet: j.outlet_name,
      beat: j.beats,
      twitterHandle: j.twitter_username ?? undefined,
      linkedinUrl: j.linkedin_url ?? undefined,
      recentArticles: j.recent_articles.map((a) => ({
        title: a.title,
        url: a.url,
        publishedAt: a.published_at,
      })),
      audienceSize: j.audience_size ?? undefined,
      location: j.location ?? undefined,
    }));
  }

  async revealContact(journalistId: string): Promise<{ email: string | null; phone: string | null }> {
    const response = await this.http.post<{ email: string | null; phone: string | null }>(
      `/journalists/${journalistId}/contact/reveal/`
    );
    this.log.info({ journalistId }, "muckrack contact revealed");
    return response.data;
  }

  async getJournalist(journalistId: string): Promise<Journalist | null> {
    const response = await this.http.get<MuckRackJournalistRaw>(
      `/journalists/${journalistId}/`
    );
    const j = response.data;
    return {
      id: j.id,
      name: j.full_name,
      email: j.email ?? undefined,
      outlet: j.outlet_name,
      beat: j.beats,
      twitterHandle: j.twitter_username ?? undefined,
      linkedinUrl: j.linkedin_url ?? undefined,
      recentArticles: j.recent_articles.map((a) => ({
        title: a.title,
        url: a.url,
        publishedAt: a.published_at,
      })),
      audienceSize: j.audience_size ?? undefined,
      location: j.location ?? undefined,
    };
  }
}
