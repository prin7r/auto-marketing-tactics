import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://app.ayrshare.com/api";

const http = axios.create({
  baseURL: BASE_URL,
  headers: {
    Authorization: `Bearer ${config.AYRSHARE_API_KEY}`,
    "Content-Type": "application/json",
  },
  timeout: 30_000,
});

export type AyrshareNetwork =
  | "instagram"
  | "tiktok"
  | "facebook"
  | "linkedin"
  | "pinterest"
  | "twitter"
  | "youtube";

export interface AyrsharePostParams {
  post: string;
  platforms: AyrshareNetwork[];
  mediaUrls?: string[];
  scheduleDate?: string; // ISO-8601
  instagramOptions?: {
    reels?: boolean;
    stories?: boolean;
    coverUrl?: string;
  };
  youTubeOptions?: {
    title?: string;
    visibility?: "public" | "unlisted" | "private";
  };
  tiktokOptions?: {
    privacy?: "PUBLIC" | "FRIENDS" | "SELF";
    disableDuet?: boolean;
    disableStitch?: boolean;
    disableComment?: boolean;
    videoCoverTimestampMs?: number;
  };
}

export interface AyrsharePostResult {
  id: string;
  status: string;
  postIds?: Record<string, string>;
  errors?: { platform: string; message: string }[];
}

export async function ayrsharePost(
  params: AyrsharePostParams
): Promise<AyrsharePostResult> {
  logger.debug(
    { platforms: params.platforms },
    "[AYRSHARE_CLIENT] Posting via Ayrshare"
  );

  const body: Record<string, unknown> = {
    post: params.post,
    platforms: params.platforms,
    ...(params.mediaUrls ? { mediaUrls: params.mediaUrls } : {}),
    ...(params.scheduleDate ? { scheduleDate: params.scheduleDate } : {}),
    ...(params.instagramOptions
      ? { instagramOptions: params.instagramOptions }
      : {}),
    ...(params.youTubeOptions ? { youTubeOptions: params.youTubeOptions } : {}),
    ...(params.tiktokOptions ? { tiktokOptions: params.tiktokOptions } : {}),
  };

  const { data } = await http.post<AyrsharePostResult>("/post", body);
  logger.info(
    { id: data.id, status: data.status },
    "[AYRSHARE_CLIENT] Post created"
  );
  return data;
}

export interface AyrshareAnalyticsParams {
  id: string;
  platforms: AyrshareNetwork[];
}

export async function ayrshareGetAnalytics(
  params: AyrshareAnalyticsParams
): Promise<Record<string, unknown>> {
  const { data } = await http.get(`/analytics/post/${params.id}`, {
    params: { platforms: params.platforms.join(",") },
  });
  return data as Record<string, unknown>;
}

export async function ayrshareDeletePost(id: string): Promise<void> {
  await http.delete(`/delete`, { data: { id } });
  logger.info({ id }, "[AYRSHARE_CLIENT] Post deleted");
}
