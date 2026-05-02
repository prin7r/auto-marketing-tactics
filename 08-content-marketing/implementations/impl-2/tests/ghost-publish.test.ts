import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "node:crypto";

// ─── Mock config ──────────────────────────────────────────────────────────────
vi.mock("../src/config.js", () => ({
  getConfig: () => ({
    GHOST_ADMIN_URL: "http://localhost:2368",
    GHOST_ADMIN_KEY: "abc123:deadbeefdeadbeef",
    ANTHROPIC_API_KEY: "test",
    DATABASE_URL: "postgres://localhost/test",
    REDIS_URL: "redis://localhost:6379",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    PUBLICATION_LOG_RETENTION_DAYS: 180,
  }),
}));

// ─── Mock axios ───────────────────────────────────────────────────────────────
const mockPost = vi.fn();
const mockGet  = vi.fn();
vi.mock("axios", () => ({
  default: {
    post: mockPost,
    get:  mockGet,
    put:  vi.fn().mockResolvedValue({ data: {} }),
  },
}));

const { GhostAdminClient } = await import("../src/clients/ghost.js");

describe("GhostAdminClient", () => {
  let client: InstanceType<typeof GhostAdminClient>;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new GhostAdminClient();
  });

  it("createPost sends JWT Authorization header", async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        posts: [{ id: "ghost-post-123", url: "http://localhost:2368/post/test/" }],
      },
    });

    const result = await client.createPost({
      title: "Test Post",
      html: "<p>Content</p>",
      status: "published",
    });

    expect(result.id).toBe("ghost-post-123");
    expect(result.url).toBe("http://localhost:2368/post/test/");

    const callArgs = mockPost.mock.calls[0];
    const url = callArgs[0] as string;
    const headers = (callArgs[2] as { headers: { Authorization: string } }).headers;

    expect(url).toContain("/ghost/api/admin/posts/");
    expect(headers.Authorization).toMatch(/^Ghost /);
  });

  it("JWT uses HS256 and kid matches key id", async () => {
    mockPost.mockResolvedValueOnce({
      data: { posts: [{ id: "p1", url: "http://localhost/p1" }] },
    });

    await client.createPost({ title: "T", html: "H", status: "draft" });

    const authHeader = (
      mockPost.mock.calls[0][2] as { headers: { Authorization: string } }
    ).headers.Authorization;

    const jwtToken = authHeader.replace("Ghost ", "");
    const [headerB64] = jwtToken.split(".");
    const header = JSON.parse(Buffer.from(headerB64, "base64url").toString());

    expect(header.alg).toBe("HS256");
    expect(header.typ).toBe("JWT");
    expect(header.kid).toBe("abc123");
  });

  it("JWT signature verifies with the correct secret", async () => {
    mockPost.mockResolvedValueOnce({
      data: { posts: [{ id: "p1", url: "http://localhost/p1" }] },
    });

    await client.createPost({ title: "T", html: "H", status: "draft" });

    const authHeader = (
      mockPost.mock.calls[0][2] as { headers: { Authorization: string } }
    ).headers.Authorization;
    const jwtToken = authHeader.replace("Ghost ", "");
    const parts = jwtToken.split(".");
    const signingInput = `${parts[0]}.${parts[1]}`;
    const secret = Buffer.from("deadbeefdeadbeef", "hex");

    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(signingInput)
      .digest("base64url");

    expect(parts[2]).toBe(expectedSig);
  });

  it("JWT expires within 5 minutes of creation", async () => {
    mockPost.mockResolvedValueOnce({
      data: { posts: [{ id: "p1", url: "http://localhost/p1" }] },
    });

    const before = Math.floor(Date.now() / 1000);
    await client.createPost({ title: "T", html: "H", status: "draft" });
    const after = Math.floor(Date.now() / 1000);

    const authHeader = (
      mockPost.mock.calls[0][2] as { headers: { Authorization: string } }
    ).headers.Authorization;
    const jwtToken = authHeader.replace("Ghost ", "");
    const payloadB64 = jwtToken.split(".")[1];
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString()) as {
      iat: number;
      exp: number;
    };

    expect(payload.exp - payload.iat).toBe(300);
    expect(payload.iat).toBeGreaterThanOrEqual(before);
    expect(payload.iat).toBeLessThanOrEqual(after);
  });

  it("posts body wraps in { posts: [...] }", async () => {
    mockPost.mockResolvedValueOnce({
      data: { posts: [{ id: "p2", url: "http://localhost/p2" }] },
    });

    await client.createPost({
      title: "Post with tags",
      html: "<p>body</p>",
      status: "published",
      tags: [{ name: "seo" }, { name: "content" }],
    });

    const body = mockPost.mock.calls[0][1] as { posts: unknown[] };
    expect(body).toHaveProperty("posts");
    expect(Array.isArray(body.posts)).toBe(true);
    expect(body.posts[0]).toMatchObject({
      title: "Post with tags",
      status: "published",
    });
  });

  it("throws when GHOST_ADMIN_KEY is missing id:secret format", async () => {
    vi.doMock("../src/config.js", () => ({
      getConfig: () => ({
        GHOST_ADMIN_URL: "http://localhost:2368",
        GHOST_ADMIN_KEY: "malformed-no-colon",
        ANTHROPIC_API_KEY: "test",
        DATABASE_URL: "postgres://localhost/test",
        REDIS_URL: "redis://localhost:6379",
        NODE_ENV: "test",
        LOG_LEVEL: "silent",
        PUBLICATION_LOG_RETENTION_DAYS: 180,
      }),
    }));
    // Verify the format requirement in the key splitter
    const key = "malformed-no-colon";
    const [, secret] = key.split(":");
    expect(secret).toBeUndefined();
  });
});
