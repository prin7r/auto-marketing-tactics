/**
 * YouTube Data API v3 — upload video with #Shorts
 * Docs: https://developers.google.com/youtube/v3/guides/uploading_a_video
 */
import { google, youtube_v3 } from "googleapis";
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

function buildAuth() {
  const creds = JSON.parse(config.YT_OAUTH_JSON) as {
    client_id: string;
    client_secret: string;
    refresh_token: string;
    type?: string;
  };

  const oauth2 = new google.auth.OAuth2(creds.client_id, creds.client_secret);
  oauth2.setCredentials({ refresh_token: creds.refresh_token });
  return oauth2;
}

export interface YTUploadParams {
  videoUrl: string;
  title: string;
  description: string;
  privacyStatus?: "public" | "unlisted" | "private";
}

export async function uploadShort(params: YTUploadParams): Promise<string> {
  const auth = buildAuth();
  const youtube = google.youtube({ version: "v3", auth });

  // Ensure #Shorts is in title and description for YT Shorts classification
  const title = params.title.includes("#Shorts")
    ? params.title
    : `${params.title} #Shorts`;
  const description = params.description.includes("#Shorts")
    ? params.description
    : `${params.description}\n\n#Shorts`;

  logger.debug({ title }, "[YOUTUBE_CLIENT] Downloading video for upload");

  const videoResponse = await axios.get(params.videoUrl, {
    responseType: "stream",
    timeout: 120_000,
  });

  const requestBody: youtube_v3.Schema$Video = {
    snippet: {
      title,
      description,
      categoryId: "22", // People & Blogs
    },
    status: {
      privacyStatus: params.privacyStatus ?? "public",
      selfDeclaredMadeForKids: false,
    },
  };

  logger.debug({}, "[YOUTUBE_CLIENT] Uploading short to YouTube");

  const response = await youtube.videos.insert({
    part: ["snippet", "status"],
    requestBody,
    media: {
      mimeType: "video/mp4",
      body: videoResponse.data,
    },
  });

  const videoId = response.data.id ?? "";
  logger.info(
    { videoId, url: `https://youtube.com/shorts/${videoId}` },
    "[YOUTUBE_CLIENT] Short uploaded"
  );

  return videoId;
}
