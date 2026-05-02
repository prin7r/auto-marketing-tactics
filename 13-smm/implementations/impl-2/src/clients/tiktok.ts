/**
 * TikTok Content Posting API (v2)
 * Protocol: init upload → chunked PUT → publish
 * Docs: https://developers.tiktok.com/doc/content-posting-api-get-started
 */
import axios from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://open.tiktokapis.com/v2";
const CHUNK_SIZE = 10 * 1024 * 1024; // 10 MB

const http = axios.create({
  baseURL: BASE_URL,
  timeout: 60_000,
});

function authHeader(): Record<string, string> {
  return { Authorization: `Bearer ${config.TIKTOK_ACCESS_TOKEN}` };
}

export interface TikTokVideoInitParams {
  videoSizeBytes: number;
  videoTitle: string;
  privacyLevel?: "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS" | "SELF_ONLY";
  disableDuet?: boolean;
  disableStitch?: boolean;
  disableComment?: boolean;
}

export interface TikTokVideoInitResult {
  publishId: string;
  uploadUrl: string;
  uploadToken: string;
}

export async function initVideoUpload(
  params: TikTokVideoInitParams
): Promise<TikTokVideoInitResult> {
  logger.debug(
    { bytes: params.videoSizeBytes },
    "[TIKTOK_CLIENT] Initializing video upload"
  );

  const { data } = await http.post(
    "/post/publish/video/init/",
    {
      post_info: {
        title: params.videoTitle,
        privacy_level: params.privacyLevel ?? "PUBLIC_TO_EVERYONE",
        disable_duet: params.disableDuet ?? false,
        disable_stitch: params.disableStitch ?? false,
        disable_comment: params.disableComment ?? false,
      },
      source_info: {
        source: "FILE_UPLOAD",
        video_size: params.videoSizeBytes,
        chunk_size: CHUNK_SIZE,
        total_chunk_count: Math.ceil(params.videoSizeBytes / CHUNK_SIZE),
      },
    },
    { headers: authHeader() }
  );

  const result: TikTokVideoInitResult = {
    publishId: data.data.publish_id,
    uploadUrl: data.data.upload_url,
    uploadToken: data.data.upload_token ?? "",
  };

  logger.info(
    { publishId: result.publishId },
    "[TIKTOK_CLIENT] Upload initialized"
  );
  return result;
}

export async function uploadVideoChunk(
  uploadUrl: string,
  chunk: Buffer,
  chunkIndex: number,
  totalChunks: number,
  totalBytes: number
): Promise<void> {
  const start = chunkIndex * CHUNK_SIZE;
  const end = Math.min(start + chunk.length - 1, totalBytes - 1);

  logger.debug(
    { chunkIndex, totalChunks, start, end },
    "[TIKTOK_CLIENT] Uploading chunk"
  );

  await axios.put(uploadUrl, chunk, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Range": `bytes ${start}-${end}/${totalBytes}`,
      "Content-Length": String(chunk.length),
    },
    timeout: 120_000,
  });
}

export async function checkUploadStatus(
  publishId: string
): Promise<{ status: string; errorCode?: number }> {
  const { data } = await http.post(
    "/post/publish/status/fetch/",
    { publish_id: publishId },
    { headers: authHeader() }
  );

  return {
    status: data.data.status,
    errorCode: data.data.fail_reason,
  };
}

export async function uploadVideoFromBuffer(
  videoBuffer: Buffer,
  title: string,
  options?: Partial<TikTokVideoInitParams>
): Promise<string> {
  const init = await initVideoUpload({
    videoSizeBytes: videoBuffer.length,
    videoTitle: title,
    ...options,
  });

  const totalChunks = Math.ceil(videoBuffer.length / CHUNK_SIZE);
  for (let i = 0; i < totalChunks; i++) {
    const chunk = videoBuffer.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    await uploadVideoChunk(
      init.uploadUrl,
      chunk,
      i,
      totalChunks,
      videoBuffer.length
    );
  }

  logger.info(
    { publishId: init.publishId },
    "[TIKTOK_CLIENT] All chunks uploaded"
  );
  return init.publishId;
}
