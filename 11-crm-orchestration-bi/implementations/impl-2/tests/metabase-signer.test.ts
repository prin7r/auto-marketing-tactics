import { describe, it, expect, vi } from "vitest";
import jwt from "jsonwebtoken";

const EMBED_SECRET = "super-secret-embed-key-for-testing";
const METABASE_URL = "http://metabase.example.com";

vi.mock("../src/config.js", () => ({
  config: {
    METABASE_URL,
    METABASE_EMBED_SECRET: EMBED_SECRET,
    METABASE_SESSION: "session-token",
    NODE_ENV: "test",
    LOG_LEVEL: "error",
    PORT: 3000,
    DATABASE_URL: "postgres://localhost/test",
    REDIS_URL: "redis://localhost:6379",
    HUBSPOT_ACCESS_TOKEN: "tok",
    AMOCRM_SUBDOMAIN: "t",
    AMOCRM_CLIENT_ID: "c",
    AMOCRM_CLIENT_SECRET: "s",
    AMOCRM_REFRESH_TOKEN: "r",
    BITRIX24_WEBHOOK: "https://test.bitrix24.ru/rest/1/x/",
    SNOWFLAKE_ACCOUNT: "acct",
    SNOWFLAKE_USER: "u",
    SNOWFLAKE_PASSWORD: "p",
    SNOWFLAKE_WAREHOUSE: "WH",
    SNOWFLAKE_DATABASE: "DB",
    SNOWFLAKE_SCHEMA: "RAW",
    HIGHTOUCH_API_KEY: "h",
    DBT_CLOUD_TOKEN: "d",
    DBT_CLOUD_ACCOUNT_ID: "1",
    DBT_CLOUD_JOB_ID: "2",
    ENCRYPTION_KEY: "c".repeat(64),
  },
}));

vi.mock("../src/lib/logger.js", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

const { signEmbedUrl } = await import("../src/clients/metabase.js");

describe("signEmbedUrl", () => {
  it("returns a URL starting with Metabase base URL and /embed/dashboard/", () => {
    const url = signEmbedUrl({ dashboardId: 42 });

    expect(url).toContain(METABASE_URL);
    expect(url).toContain("/embed/dashboard/");
  });

  it("produces a URL whose path contains a valid HS256 JWT token", () => {
    const url = signEmbedUrl({ dashboardId: 7 });

    // Extract JWT from path segment after /embed/dashboard/
    const match = url.match(/\/embed\/dashboard\/([A-Za-z0-9\-_.]+)/);
    expect(match).not.toBeNull();

    const token = match![1];
    const decoded = jwt.verify(token, EMBED_SECRET) as Record<string, unknown>;

    expect(decoded).toHaveProperty("resource");
    expect((decoded.resource as Record<string, number>).dashboard).toBe(7);
    expect(decoded).toHaveProperty("params");
    expect(decoded).toHaveProperty("exp");
  });

  it("sets the correct dashboard ID in the JWT payload", () => {
    const url = signEmbedUrl({ dashboardId: 99 });
    const match = url.match(/\/embed\/dashboard\/([A-Za-z0-9\-_.]+)/);
    const token = match![1];
    const decoded = jwt.verify(token, EMBED_SECRET) as {
      resource: { dashboard: number };
    };

    expect(decoded.resource.dashboard).toBe(99);
  });

  it("respects custom expiresIn duration", () => {
    const before = Math.floor(Date.now() / 1000);
    const url = signEmbedUrl({ dashboardId: 1, expiresIn: 120 });
    const after = Math.floor(Date.now() / 1000);

    const match = url.match(/\/embed\/dashboard\/([A-Za-z0-9\-_.]+)/);
    const token = match![1];
    const decoded = jwt.verify(token, EMBED_SECRET) as { exp: number };

    expect(decoded.exp).toBeGreaterThanOrEqual(before + 120);
    expect(decoded.exp).toBeLessThanOrEqual(after + 120 + 2);
  });

  it("includes params in the JWT payload when provided", () => {
    const url = signEmbedUrl({
      dashboardId: 5,
      params: { department: "sales", region: "EU" },
    });

    const match = url.match(/\/embed\/dashboard\/([A-Za-z0-9\-_.]+)/);
    const token = match![1];
    const decoded = jwt.verify(token, EMBED_SECRET) as {
      params: Record<string, string>;
    };

    expect(decoded.params.department).toBe("sales");
    expect(decoded.params.region).toBe("EU");
  });

  it("appends hash with bordered and titled flags", () => {
    const url = signEmbedUrl({ dashboardId: 3, bordered: true, titled: false });

    expect(url).toContain("#");
    expect(url).toContain("bordered=true");
    expect(url).toContain("titled=false");
  });
});
