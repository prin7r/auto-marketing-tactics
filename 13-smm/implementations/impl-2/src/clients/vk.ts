/**
 * VK API v5.199
 * Docs: https://dev.vk.com/ru/reference/wall
 */
import axios from "axios";
import pLimit from "p-limit";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const BASE_URL = "https://api.vk.com/method";
const API_VERSION = "5.199";

// Respect VK rate limit (default 3 req/s)
const limiter = pLimit(config.VK_RATE_LIMIT_RPS);

async function vkCall<T>(
  method: string,
  params: Record<string, unknown>
): Promise<T> {
  return limiter(async () => {
    const { data } = await axios.post(
      `${BASE_URL}/${method}`,
      {
        ...params,
        access_token: config.VK_ACCESS_TOKEN,
        v: API_VERSION,
      },
      { timeout: 15_000 }
    );

    if (data.error) {
      throw new Error(
        `VK API error ${data.error.error_code}: ${data.error.error_msg}`
      );
    }

    return data.response as T;
  });
}

export async function wallPost(
  message: string,
  attachments?: string[],
  publishDate?: number
): Promise<number> {
  logger.debug({}, "[VK_CLIENT] Creating wall post");

  const result = await vkCall<{ post_id: number }>("wall.post", {
    owner_id: `-${config.VK_GROUP_ID}`,
    from_group: 1,
    message,
    ...(attachments?.length ? { attachments: attachments.join(",") } : {}),
    ...(publishDate ? { publish_date: publishDate } : {}),
  });

  logger.info({ postId: result.post_id }, "[VK_CLIENT] Wall post created");
  return result.post_id;
}

export interface VkPhotoUploadServer {
  uploadUrl: string;
  albumId: number;
  groupId: number;
}

export async function getWallUploadServer(): Promise<VkPhotoUploadServer> {
  const result = await vkCall<VkPhotoUploadServer>(
    "photos.getWallUploadServer",
    { group_id: config.VK_GROUP_ID }
  );
  return result;
}

export async function saveWallPhoto(
  server: number,
  photo: string,
  hash: string
): Promise<string> {
  const result = await vkCall<{ id: number; owner_id: number }[]>(
    "photos.saveWallPhoto",
    {
      group_id: config.VK_GROUP_ID,
      server,
      photo,
      hash,
    }
  );

  return `photo${result[0].owner_id}_${result[0].id}`;
}

export async function getStoryUploadServer(
  type: "photo" | "video"
): Promise<{ uploadUrl: string }> {
  const result = await vkCall<{ upload_url: string }>(
    type === "photo"
      ? "stories.getPhotoUploadServer"
      : "stories.getVideoUploadServer",
    {
      group_id: config.VK_GROUP_ID,
      add_to_news: 1,
    }
  );
  return { uploadUrl: result.upload_url };
}

export async function uploadStoryFromUrl(
  mediaUrl: string,
  type: "photo" | "video"
): Promise<void> {
  const { uploadUrl } = await getStoryUploadServer(type);

  const mediaResponse = await axios.get(mediaUrl, { responseType: "arraybuffer" });
  const mediaBuffer = Buffer.from(mediaResponse.data as ArrayBuffer);

  const FormData = (await import("form-data")).default;
  const form = new FormData();
  form.append("file", mediaBuffer, {
    filename: type === "photo" ? "story.jpg" : "story.mp4",
    contentType: type === "photo" ? "image/jpeg" : "video/mp4",
  });

  const { data } = await axios.post(uploadUrl, form, {
    headers: form.getHeaders(),
    timeout: 60_000,
  });

  if (data.error) {
    throw new Error(`VK story upload failed: ${JSON.stringify(data.error)}`);
  }

  logger.info({}, "[VK_CLIENT] Story uploaded");
}

export async function getWallComments(
  postId: number
): Promise<{ id: number; text: string; from_id: number }[]> {
  const result = await vkCall<{
    items: { id: number; text: string; from_id: number }[];
  }>("wall.getComments", {
    owner_id: `-${config.VK_GROUP_ID}`,
    post_id: postId,
    need_likes: 0,
  });
  return result.items;
}

export async function replyToComment(
  postId: number,
  commentId: number,
  message: string
): Promise<number> {
  const result = await vkCall<{ comment_id: number }>("wall.createComment", {
    owner_id: `-${config.VK_GROUP_ID}`,
    post_id: postId,
    reply_to_comment: commentId,
    message,
    from_group: 1,
  });
  return result.comment_id;
}
