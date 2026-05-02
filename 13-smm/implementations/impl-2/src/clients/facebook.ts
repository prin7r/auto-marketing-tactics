/**
 * Facebook Graph API — page posts
 * Docs: https://developers.facebook.com/docs/pages-api/posts
 */
import axios from "axios";
import { config, isMetaAllowed } from "../config.js";
import { logger } from "../lib/logger.js";

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

function assertMetaAllowed(): void {
  if (!isMetaAllowed()) {
    throw new Error(
      "Meta (Facebook) API calls are blocked when MARKET_MODE=ru. " +
        "RF law designates Meta as extremist — do not attempt."
    );
  }
}

function authParams(): Record<string, string> {
  return { access_token: config.FB_PAGE_TOKEN };
}

export async function postPhotoToPage(
  imageUrl: string,
  caption: string,
  scheduledPublishTime?: number
): Promise<string> {
  assertMetaAllowed();

  const body: Record<string, unknown> = {
    url: imageUrl,
    caption,
    ...authParams(),
  };

  if (scheduledPublishTime) {
    body.scheduled_publish_time = scheduledPublishTime;
    body.published = false;
  }

  logger.debug({}, "[FACEBOOK_CLIENT] Posting photo to page");

  const { data } = await axios.post(
    `${GRAPH_BASE}/${config.FB_PAGE_ID}/photos`,
    body
  );

  logger.info({ postId: data.post_id }, "[FACEBOOK_CLIENT] Photo posted");
  return data.post_id as string;
}

export async function postTextToPage(
  message: string,
  linkUrl?: string,
  scheduledPublishTime?: number
): Promise<string> {
  assertMetaAllowed();

  const body: Record<string, unknown> = {
    message,
    ...authParams(),
  };

  if (linkUrl) body.link = linkUrl;
  if (scheduledPublishTime) {
    body.scheduled_publish_time = scheduledPublishTime;
    body.published = false;
  }

  const { data } = await axios.post(
    `${GRAPH_BASE}/${config.FB_PAGE_ID}/feed`,
    body
  );

  logger.info({ postId: data.id }, "[FACEBOOK_CLIENT] Text post created");
  return data.id as string;
}

export async function getPageComments(postId: string): Promise<
  { id: string; message: string; from: { name: string; id: string } }[]
> {
  assertMetaAllowed();

  const { data } = await axios.get(
    `${GRAPH_BASE}/${postId}/comments`,
    { params: { fields: "id,message,from", ...authParams() } }
  );

  return data.data;
}

export async function replyToComment(
  commentId: string,
  message: string
): Promise<string> {
  assertMetaAllowed();

  const { data } = await axios.post(
    `${GRAPH_BASE}/${commentId}/comments`,
    { message, ...authParams() }
  );

  return data.id as string;
}
