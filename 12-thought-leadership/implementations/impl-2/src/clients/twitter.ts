import { TwitterApi } from "twitter-api-v2";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * X (Twitter) API v2 client.
 *
 * COST WARNING: Basic tier = $200/mo minimum (April 2026).
 * Free tier = 500 writes/month only — not viable for automation.
 * Set ENABLE_TWITTER=false in .env to disable without errors.
 */

let _client: TwitterApi | null = null;

function getClient(): TwitterApi {
  if (!_client) {
    if (
      !env.X_API_KEY ||
      !env.X_API_SECRET ||
      !env.X_ACCESS_TOKEN ||
      !env.X_ACCESS_SECRET
    ) {
      throw new Error("Twitter API credentials not configured. Set X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET.");
    }
    _client = new TwitterApi({
      appKey: env.X_API_KEY,
      appSecret: env.X_API_SECRET,
      accessToken: env.X_ACCESS_TOKEN,
      accessSecret: env.X_ACCESS_SECRET,
    });
  }
  return _client;
}

export interface TweetResult {
  id: string;
  url: string;
}

export interface ThreadResult {
  tweets: TweetResult[];
  firstTweetUrl: string;
}

/**
 * Post a single tweet.
 */
export async function tweet(text: string): Promise<TweetResult> {
  if (!env.ENABLE_TWITTER) {
    logger.warn("[TWITTER] ENABLE_TWITTER=false — skipping tweet");
    return { id: "disabled", url: "" };
  }
  const client = getClient().readWrite;
  const res = await client.v2.tweet(text);
  const id = res.data.id;
  return { id, url: `https://x.com/i/web/status/${id}` };
}

/**
 * Split raw thread text (tweets separated by blank lines) and post as a thread.
 * Each chunk must be ≤ 280 chars. Automatically truncates oversized tweets.
 */
export async function postThread(rawThread: string): Promise<ThreadResult> {
  if (!env.ENABLE_TWITTER) {
    logger.warn("[TWITTER] ENABLE_TWITTER=false — skipping thread");
    return { tweets: [], firstTweetUrl: "" };
  }

  const chunks = splitIntoTweets(rawThread);
  const client = getClient().readWrite;

  let replyToId: string | undefined;
  const results: TweetResult[] = [];

  for (const chunk of chunks) {
    const payload = replyToId
      ? { text: chunk, reply: { in_reply_to_tweet_id: replyToId } }
      : { text: chunk };

    const res = await client.v2.tweet(payload);
    const id = res.data.id;
    replyToId = id;
    results.push({ id, url: `https://x.com/i/web/status/${id}` });
  }

  return {
    tweets: results,
    firstTweetUrl: results[0]?.url ?? "",
  };
}

/**
 * Split text into tweets ≤ 280 chars, splitting on blank lines.
 */
export function splitIntoTweets(raw: string): string[] {
  const paragraphs = raw.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const tweets: string[] = [];

  for (const para of paragraphs) {
    if (para.length <= 280) {
      tweets.push(para);
    } else {
      // Hard split at 277 chars + "…"
      let remaining = para;
      while (remaining.length > 280) {
        const cut = remaining.slice(0, 277);
        const lastSpace = cut.lastIndexOf(" ");
        const breakAt = lastSpace > 200 ? lastSpace : 277;
        tweets.push(remaining.slice(0, breakAt) + "…");
        remaining = remaining.slice(breakAt).trimStart();
      }
      if (remaining) tweets.push(remaining);
    }
  }
  return tweets;
}
