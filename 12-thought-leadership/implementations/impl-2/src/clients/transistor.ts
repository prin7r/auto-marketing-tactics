import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import path from "path";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE = "https://api.transistor.fm/v1";

function headers() {
  return { "x-api-key": env.TRANSISTOR_API_KEY ?? "" };
}

export interface TransistorUploadResult {
  episodeId: string;
  audioUrl: string;
  shareUrl: string;
}

/**
 * Upload an audio file as a new podcast episode on Transistor.fm.
 * Steps: 1) request upload URL, 2) PUT audio to S3, 3) create episode record.
 */
export async function uploadEpisode(opts: {
  audioFilePath: string;
  title: string;
  description: string;
  number?: number;
}): Promise<TransistorUploadResult> {
  if (!env.TRANSISTOR_API_KEY || !env.TRANSISTOR_SHOW_ID) {
    throw new Error("TRANSISTOR_API_KEY and TRANSISTOR_SHOW_ID must be set.");
  }

  const filename = path.basename(opts.audioFilePath);

  // Step 1: Request a signed S3 upload URL
  logger.info({ title: opts.title }, "[TRANSISTOR] Requesting upload URL");
  const authorizeRes = await axios.get(`${BASE}/episodes/authorize_upload`, {
    headers: headers(),
    params: { filename },
  });
  const { upload_url: uploadUrl, content_type: contentType, audio_url: audioUrl } =
    authorizeRes.data.data.attributes;

  // Step 2: PUT the audio file to S3
  logger.info("[TRANSISTOR] Uploading audio to S3");
  const fileStream = fs.createReadStream(opts.audioFilePath);
  await axios.put(uploadUrl, fileStream, {
    headers: { "Content-Type": contentType },
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  });

  // Step 3: Create the episode record
  logger.info("[TRANSISTOR] Creating episode record");
  const createRes = await axios.post(
    `${BASE}/episodes`,
    {
      episode: {
        show_id: env.TRANSISTOR_SHOW_ID,
        title: opts.title,
        description: opts.description,
        audio_url: audioUrl,
        number: opts.number,
        status: "draft",
      },
    },
    { headers: { ...headers(), "Content-Type": "application/json" } }
  );

  const ep = createRes.data.data;
  const episodeId: string = ep.id;
  const shareUrl: string = ep.attributes?.share_url ?? "";

  logger.info({ episodeId, shareUrl }, "[TRANSISTOR] Episode created");
  return { episodeId, audioUrl, shareUrl };
}

export interface TransistorEpisodeStats {
  downloads: number;
}

export async function getEpisodeStats(episodeId: string): Promise<TransistorEpisodeStats> {
  const res = await axios.get(`${BASE}/analytics/episodes/${episodeId}`, {
    headers: headers(),
  });
  const downloads: number = res.data.data?.attributes?.downloads ?? 0;
  return { downloads };
}
