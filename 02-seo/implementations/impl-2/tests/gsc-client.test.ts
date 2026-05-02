import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the entire googleapis module
vi.mock("googleapis", () => {
  const mockQuery = vi.fn();
  const mockSitemapsList = vi.fn();

  return {
    google: {
      auth: {
        GoogleAuth: vi.fn().mockImplementation(() => ({ getClient: vi.fn() })),
      },
      webmasters: vi.fn().mockReturnValue({
        searchanalytics: { query: mockQuery },
        sitemaps: { list: mockSitemapsList },
      }),
    },
    _mockQuery: mockQuery,
    _mockSitemapsList: mockSitemapsList,
  };
});

// Mock config
vi.mock("../src/config.js", () => ({
  config: {
    GSC_SERVICE_ACCOUNT_JSON: Buffer.from(
      JSON.stringify({ type: "service_account", client_email: "test@test.iam.gserviceaccount.com" })
    ).toString("base64"),
    GSC_SITE_URL: "https://example.com/",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
  },
}));

vi.mock("../src/lib/logger.js", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

describe("GSC Client — searchAnalytics", () => {
  it("maps GSC response rows to GscRow objects", async () => {
    const { google, _mockQuery } = await import("googleapis") as any;

    (_mockQuery as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        rows: [
          {
            keys: ["seo audit tool", "https://example.com/blog", "usa", "web"],
            clicks: 42,
            impressions: 1200,
            ctr: 0.035,
            position: 8.3,
          },
          {
            keys: ["keyword research", "https://example.com/features", "gbr", "mobile"],
            clicks: 15,
            impressions: 890,
            ctr: 0.0168,
            position: 14.7,
          },
        ],
      },
    });

    const { searchAnalytics } = await import("../src/clients/gsc.js");
    const rows = await searchAnalytics("2026-04-01", "2026-04-01", 100);

    expect(rows).toHaveLength(2);

    const first = rows[0]!;
    expect(first.query).toBe("seo audit tool");
    expect(first.page).toBe("https://example.com/blog");
    expect(first.country).toBe("usa");
    expect(first.device).toBe("web");
    expect(first.clicks).toBe(42);
    expect(first.impressions).toBe(1200);
    expect(first.ctr).toBeCloseTo(0.035);
    expect(first.position).toBeCloseTo(8.3);
    expect(first.date).toBe("2026-04-01");
  });

  it("returns empty array when GSC returns no rows", async () => {
    const { _mockQuery } = await import("googleapis") as any;
    (_mockQuery as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: { rows: undefined } });

    const { searchAnalytics } = await import("../src/clients/gsc.js");
    const rows = await searchAnalytics("2026-04-01", "2026-04-01", 100);
    expect(rows).toHaveLength(0);
    expect(Array.isArray(rows)).toBe(true);
  });

  it("handles rows with missing optional fields (null clicks/impressions)", async () => {
    const { _mockQuery } = await import("googleapis") as any;
    (_mockQuery as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        rows: [
          {
            keys: ["sparse keyword", "https://example.com/", "usa", "web"],
            clicks: null,
            impressions: null,
            ctr: null,
            position: 25,
          },
        ],
      },
    });

    const { searchAnalytics } = await import("../src/clients/gsc.js");
    const rows = await searchAnalytics("2026-04-01", "2026-04-01", 10);
    expect(rows[0]?.clicks).toBe(0);
    expect(rows[0]?.impressions).toBe(0);
    expect(rows[0]?.ctr).toBe(0);
  });
});

describe("GSC Client — listSitemaps", () => {
  it("returns list of sitemap paths", async () => {
    const { _mockSitemapsList } = await import("googleapis") as any;
    (_mockSitemapsList as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        sitemap: [
          { path: "https://example.com/sitemap.xml" },
          { path: "https://example.com/sitemap-blog.xml" },
        ],
      },
    });

    const { listSitemaps } = await import("../src/clients/gsc.js");
    const sitemaps = await listSitemaps();
    expect(sitemaps).toEqual([
      "https://example.com/sitemap.xml",
      "https://example.com/sitemap-blog.xml",
    ]);
  });

  it("returns empty array if no sitemaps registered", async () => {
    const { _mockSitemapsList } = await import("googleapis") as any;
    (_mockSitemapsList as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: {} });

    const { listSitemaps } = await import("../src/clients/gsc.js");
    const sitemaps = await listSitemaps();
    expect(sitemaps).toEqual([]);
  });
});
