import axios from "axios";
import { env } from "../config.js";

const BASE = "https://api.linkedin.com/v2";

function headers() {
  return {
    Authorization: `Bearer ${env.LINKEDIN_ACCESS_TOKEN}`,
    "Content-Type": "application/json",
    "X-Restli-Protocol-Version": "2.0.0",
  };
}

export interface LinkedInShareResult {
  id: string;
  url: string;
}

/**
 * Post a text share (UGC post) on LinkedIn.
 * For personal profiles: author = LINKEDIN_PERSON_URN
 * For company pages: author = LINKEDIN_ORG_URN
 */
export async function sharePost(
  text: string,
  authorUrn?: string
): Promise<LinkedInShareResult> {
  const author = authorUrn ?? env.LINKEDIN_PERSON_URN;
  const body = {
    author,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": {
        shareCommentary: { text },
        shareMediaCategory: "NONE",
      },
    },
    visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
  };

  const res = await axios.post(`${BASE}/ugcPosts`, body, { headers: headers() });
  const id: string = res.data.id ?? res.headers["x-restli-id"] ?? "";
  return {
    id,
    url: `https://www.linkedin.com/feed/update/${encodeURIComponent(id)}/`,
  };
}

/**
 * Post an article (long-form) on LinkedIn.
 * Requires w_member_social scope.
 */
export async function postArticle(
  title: string,
  body: string,
  authorUrn?: string
): Promise<LinkedInShareResult> {
  const author = authorUrn ?? env.LINKEDIN_PERSON_URN;
  const ugcBody = {
    author,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": {
        shareCommentary: { text: `${title}\n\n${body.slice(0, 700)}` },
        shareMediaCategory: "NONE",
      },
    },
    visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
  };

  const res = await axios.post(`${BASE}/ugcPosts`, ugcBody, { headers: headers() });
  const id: string = res.data.id ?? res.headers["x-restli-id"] ?? "";
  return {
    id,
    url: `https://www.linkedin.com/feed/update/${encodeURIComponent(id)}/`,
  };
}

export interface LinkedInEngagement {
  impressions: number;
  clicks: number;
  likes: number;
  comments: number;
  shares: number;
}

/**
 * Fetch engagement statistics for a UGC post.
 * Requires r_organization_social or r_member_social scope.
 */
export async function getPostEngagement(postId: string): Promise<LinkedInEngagement> {
  const encodedId = encodeURIComponent(postId);
  const res = await axios.get(
    `${BASE}/socialActions/${encodedId}?fields=likesSummary,commentsSummary`,
    { headers: headers() }
  );
  const likes = res.data.likesSummary?.totalLikes ?? 0;
  const comments = res.data.commentsSummary?.totalFirstLevelComments ?? 0;

  // Share statistics require Organization Analytics API
  return { impressions: 0, clicks: 0, likes, comments, shares: 0 };
}
