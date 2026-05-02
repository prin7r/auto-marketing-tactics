import { google, youtube_v3 } from "googleapis";
import { OAuth2Client } from "google-auth-library";
import fs from "fs";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * YouTube Data API v3 client.
 * Requires OAuth2 credentials (user must authorize once via browser flow).
 * Stores refresh token in YOUTUBE_TOKEN_JSON.
 */

let _auth: OAuth2Client | null = null;

function loadOAuthCredentials(): { client_id: string; client_secret: string; redirect_uris: string[] } {
  const raw = fs.readFileSync(env.YOUTUBE_OAUTH_JSON, "utf-8");
  const parsed = JSON.parse(raw);
  const creds = parsed.installed ?? parsed.web;
  if (!creds) throw new Error(`Invalid OAuth JSON at ${env.YOUTUBE_OAUTH_JSON}`);
  return creds;
}

function getAuth(): OAuth2Client {
  if (_auth) return _auth;

  const creds = loadOAuthCredentials();
  const oauth2Client = new google.auth.OAuth2(
    creds.client_id,
    creds.client_secret,
    creds.redirect_uris[0]
  );

  if (fs.existsSync(env.YOUTUBE_TOKEN_JSON)) {
    const token = JSON.parse(fs.readFileSync(env.YOUTUBE_TOKEN_JSON, "utf-8"));
    oauth2Client.setCredentials(token);
    oauth2Client.on("tokens", (tokens) => {
      if (tokens.refresh_token) {
        const existing = JSON.parse(fs.readFileSync(env.YOUTUBE_TOKEN_JSON, "utf-8"));
        fs.writeFileSync(env.YOUTUBE_TOKEN_JSON, JSON.stringify({ ...existing, ...tokens }, null, 2));
      }
    });
  }

  _auth = oauth2Client;
  return _auth;
}

export interface YoutubeUploadOptions {
  filePath: string;
  title: string;
  description: string;
  tags?: string[];
  categoryId?: string; // 22 = People & Blogs
  privacyStatus?: "public" | "private" | "unlisted";
}

export interface YoutubeUploadResult {
  videoId: string;
  url: string;
}

/**
 * Upload a video file to YouTube.
 * Requires valid OAuth2 tokens (user must have previously authorized).
 */
export async function uploadVideo(opts: YoutubeUploadOptions): Promise<YoutubeUploadResult> {
  const auth = getAuth();
  const yt = google.youtube({ version: "v3", auth });

  logger.info({ title: opts.title }, "[YOUTUBE] Starting upload");

  const res = await yt.videos.insert({
    part: ["snippet", "status"],
    requestBody: {
      snippet: {
        title: opts.title,
        description: opts.description,
        tags: opts.tags ?? [],
        categoryId: opts.categoryId ?? "22",
      },
      status: {
        privacyStatus: opts.privacyStatus ?? "public",
      },
    },
    media: {
      body: fs.createReadStream(opts.filePath),
    },
  });

  const videoId = res.data.id ?? "";
  logger.info({ videoId }, "[YOUTUBE] Upload complete");
  return { videoId, url: `https://www.youtube.com/watch?v=${videoId}` };
}

/**
 * Get basic video statistics (views, likes, comments).
 */
export async function getVideoStats(videoId: string): Promise<youtube_v3.Schema$VideoStatistics> {
  const auth = getAuth();
  const yt = google.youtube({ version: "v3", auth });
  const res = await yt.videos.list({ part: ["statistics"], id: [videoId] });
  return res.data.items?.[0]?.statistics ?? {};
}
