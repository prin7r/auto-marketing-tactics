/**
 * Instagram Graph API — container-based publish flow
 * Docs: https://developers.facebook.com/docs/instagram-api/guides/content-publishing
 */
import axios from "axios";
import { config, isMetaAllowed } from "../config.js";
import { logger } from "../lib/logger.js";

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

function assertMetaAllowed(): void {
  if (!isMetaAllowed()) {
    throw new Error(
      "Meta (Instagram) API calls are blocked when MARKET_MODE=ru. " +
        "RF law designates Meta as extremist — do not attempt."
    );
  }
}

function authParams(): Record<string, string> {
  return { access_token: config.IG_ACCESS_TOKEN };
}

export interface IGMediaContainerParams {
  imageUrl?: string;
  videoUrl?: string;
  caption: string;
  mediaType?: "IMAGE" | "VIDEO" | "REELS" | "STORIES";
  shareToFeed?: boolean;
}

async function createMediaContainer(
  params: IGMediaContainerParams
): Promise<string> {
  assertMetaAllowed();

  const body: Record<string, unknown> = {
    caption: params.caption,
    media_type: params.mediaType ?? "IMAGE",
    ...authParams(),
  };

  if (params.imageUrl) body.image_url = params.imageUrl;
  if (params.videoUrl) body.video_url = params.videoUrl;
  if (params.shareToFeed !== undefined) body.share_to_feed = params.shareToFeed;

  logger.debug(
    { mediaType: body.media_type },
    "[INSTAGRAM_CLIENT] Creating media container"
  );

  const { data } = await axios.post(
    `${GRAPH_BASE}/${config.IG_ACCOUNT_ID}/media`,
    body
  );

  return data.id as string;
}

async function publishContainer(containerId: string): Promise<string> {
  assertMetaAllowed();

  const { data } = await axios.post(
    `${GRAPH_BASE}/${config.IG_ACCOUNT_ID}/media_publish`,
    { creation_id: containerId, ...authParams() }
  );

  logger.info(
    { mediaId: data.id },
    "[INSTAGRAM_CLIENT] Container published"
  );
  return data.id as string;
}

export async function postImage(
  imageUrl: string,
  caption: string
): Promise<string> {
  const containerId = await createMediaContainer({
    imageUrl,
    caption,
    mediaType: "IMAGE",
  });
  return publishContainer(containerId);
}

export async function postReel(
  videoUrl: string,
  caption: string
): Promise<string> {
  const containerId = await createMediaContainer({
    videoUrl,
    caption,
    mediaType: "REELS",
    shareToFeed: true,
  });
  // Reels need processing time — poll status
  await waitForContainerReady(containerId);
  return publishContainer(containerId);
}

export async function postStory(
  mediaUrl: string,
  isVideo: boolean
): Promise<string> {
  const containerId = await createMediaContainer({
    ...(isVideo ? { videoUrl: mediaUrl } : { imageUrl: mediaUrl }),
    caption: "",
    mediaType: "STORIES",
  });
  if (isVideo) await waitForContainerReady(containerId);
  return publishContainer(containerId);
}

async function waitForContainerReady(
  containerId: string,
  maxRetries = 20,
  intervalMs = 5000
): Promise<void> {
  for (let i = 0; i < maxRetries; i++) {
    const { data } = await axios.get(`${GRAPH_BASE}/${containerId}`, {
      params: { fields: "status_code", ...authParams() },
    });

    if (data.status_code === "FINISHED") return;
    if (data.status_code === "ERROR") {
      throw new Error(`IG container failed: ${JSON.stringify(data)}`);
    }

    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`IG container ${containerId} timed out after ${maxRetries} retries`);
}
