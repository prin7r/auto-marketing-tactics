import crypto from "node:crypto";
import axios from "axios";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger("ghost");

export interface GhostPost {
  title: string;
  lexical?: string;
  html?: string;
  status: "draft" | "published" | "scheduled";
  tags?: Array<{ name: string }>;
  feature_image?: string;
  meta_description?: string;
  custom_excerpt?: string;
}

/**
 * Generate a JWT for Ghost Admin API.
 * Ghost key format: "{id}:{secret}" (hex string pairs).
 */
function buildJwt(key: string): string {
  const [id, secret] = key.split(":");
  if (!id || !secret) throw new Error("GHOST_ADMIN_KEY must be in format id:secret");

  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT", kid: id })).toString(
    "base64url",
  );
  const payload = Buffer.from(
    JSON.stringify({ iat: now, exp: now + 300, aud: "/admin/" }),
  ).toString("base64url");

  const signingInput = `${header}.${payload}`;
  const secretBytes = Buffer.from(secret, "hex");
  const sig = crypto
    .createHmac("sha256", secretBytes)
    .update(signingInput)
    .digest("base64url");

  return `${signingInput}.${sig}`;
}

export class GhostAdminClient {
  private readonly baseUrl: string;
  private readonly key: string;

  constructor() {
    const cfg = getConfig();
    if (!cfg.GHOST_ADMIN_KEY) throw new Error("GHOST_ADMIN_KEY is required");
    this.baseUrl = cfg.GHOST_ADMIN_URL.replace(/\/$/, "");
    this.key = cfg.GHOST_ADMIN_KEY;
  }

  private authHeader(): string {
    return `Ghost ${buildJwt(this.key)}`;
  }

  async createPost(post: GhostPost): Promise<{ id: string; url: string }> {
    const res = await axios.post(
      `${this.baseUrl}/ghost/api/admin/posts/`,
      { posts: [post] },
      { headers: { Authorization: this.authHeader() } },
    );
    const created = res.data.posts[0];
    log.info({ ghostId: created.id, url: created.url }, "ghost post created");
    return { id: created.id as string, url: created.url as string };
  }

  async updatePost(
    ghostId: string,
    patch: Partial<GhostPost> & { updated_at: string },
  ): Promise<void> {
    await axios.put(
      `${this.baseUrl}/ghost/api/admin/posts/${ghostId}/`,
      { posts: [patch] },
      { headers: { Authorization: this.authHeader() } },
    );
    log.info({ ghostId }, "ghost post updated");
  }

  async getPost(ghostId: string): Promise<{ updated_at: string; url: string }> {
    const res = await axios.get(
      `${this.baseUrl}/ghost/api/admin/posts/${ghostId}/`,
      { headers: { Authorization: this.authHeader() } },
    );
    return res.data.posts[0] as { updated_at: string; url: string };
  }
}

let _ghost: GhostAdminClient | null = null;
export function getGhostClient(): GhostAdminClient {
  if (!_ghost) _ghost = new GhostAdminClient();
  return _ghost;
}
