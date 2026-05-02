import Snoowrap from "snoowrap";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

/**
 * Reddit client via snoowrap.
 * Commercial API: $0.24/1K calls.
 * Rate limit: 60 requests/min per OAuth token.
 *
 * WARNING: Automated self-promotional posting risks account/subreddit ban.
 * Use only for value-first posts in relevant subreddits.
 */

let _client: Snoowrap | null = null;

function getClient(): Snoowrap {
  if (!_client) {
    if (!env.REDDIT_CLIENT_ID || !env.REDDIT_CLIENT_SECRET || !env.REDDIT_USERNAME || !env.REDDIT_PASSWORD) {
      throw new Error("Reddit credentials not configured.");
    }
    _client = new Snoowrap({
      userAgent: env.REDDIT_USER_AGENT!,
      clientId: env.REDDIT_CLIENT_ID,
      clientSecret: env.REDDIT_CLIENT_SECRET,
      username: env.REDDIT_USERNAME,
      password: env.REDDIT_PASSWORD,
    });
    _client.config({ requestDelay: 1100, continueAfterRatelimitError: true });
  }
  return _client;
}

export interface RedditPostResult {
  id: string;
  url: string;
  subreddit: string;
}

/**
 * Submit a self (text) post to a subreddit.
 */
export async function submitPost(
  subreddit: string,
  title: string,
  text: string
): Promise<RedditPostResult> {
  const client = getClient();
  try {
    const sub = client.getSubreddit(subreddit);
    const submission = await sub.submitSelfpost({ title, text });
    const id: string = (submission as { id?: string }).id ?? "";
    return {
      id,
      url: id ? `https://www.reddit.com/r/${subreddit}/comments/${id}/` : "",
      subreddit,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ err: msg, subreddit }, "[REDDIT] Post submission failed");
    throw err;
  }
}
