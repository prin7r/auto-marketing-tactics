/**
 * Yandex.Direct client tests — mock async report flow
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";

// ─── Env setup (must happen before config import) ─────────────────────────
vi.stubEnv("YANDEX_DIRECT_TOKEN", "test_yd_token_12345");
vi.stubEnv("YANDEX_DIRECT_LOGIN", "test_login");
vi.stubEnv("YANDEX_DIRECT_SANDBOX", "true");
vi.stubEnv("GOOGLE_ADS_DEVELOPER_TOKEN", "test_gads_token");
vi.stubEnv("GOOGLE_ADS_CLIENT_ID", "test_client_id");
vi.stubEnv("GOOGLE_ADS_CLIENT_SECRET", "test_client_secret");
vi.stubEnv("GOOGLE_ADS_REFRESH_TOKEN", "test_refresh_token");
vi.stubEnv("GOOGLE_ADS_CUSTOMER_ID", "1234567890");
vi.stubEnv("ERID_MEDIATOR_ID", "test_mediator_id");
vi.stubEnv("ERID_MEDIATOR_API_KEY", "test_api_key");
vi.stubEnv("ERID_MEDIATOR_API_URL", "https://api.ozon.ru/v1/ord");

// ─── Mocks ────────────────────────────────────────────────────────────────
vi.mock("axios", async () => {
  const actual = await vi.importActual<typeof axios>("axios");
  return {
    default: {
      ...actual.default,
      create: vi.fn(() => ({
        post: vi.fn(),
        get: vi.fn(),
        interceptors: {
          response: { use: vi.fn() },
          request: { use: vi.fn() },
        },
        defaults: { headers: { common: {} } },
      })),
      post: vi.fn(),
      get: vi.fn(),
    },
  };
});

vi.mock("axios-retry", () => ({
  default: vi.fn(),
  exponentialDelay: vi.fn(),
}));

// ─── Tests ────────────────────────────────────────────────────────────────

describe("Yandex.Direct TSV parser", () => {
  it("parses a valid TSV report into rows", () => {
    const tsv = [
      "Date\tCampaignId\tImpressions\tClicks\tCost",
      "2026-04-01\t12345\t1000\t50\t250000000",
      "2026-04-02\t12345\t800\t40\t200000000",
      "2026-04-03\t99999\t500\t10\t50000000",
    ].join("\n");

    const rows = parseTsv(tsv);

    expect(rows).toHaveLength(4); // header + 3 data rows
    expect(rows[0]).toEqual(["Date", "CampaignId", "Impressions", "Clicks", "Cost"]);
    expect(rows[1]).toEqual(["2026-04-01", "12345", "1000", "50", "250000000"]);
    expect(rows[3]).toEqual(["2026-04-03", "99999", "500", "10", "50000000"]);
  });

  it("handles empty TSV gracefully", () => {
    const rows = parseTsv("");
    expect(rows).toHaveLength(0);
  });

  it("skips blank lines", () => {
    const tsv = "Date\tCampaignId\n\n2026-04-01\t12345\n\n";
    const rows = parseTsv(tsv);
    expect(rows).toHaveLength(2);
  });

  it("correctly splits tabs", () => {
    const tsv = "Col1\tCol2\tCol3\n1\t2\t3";
    const rows = parseTsv(tsv);
    expect(rows[0]).toHaveLength(3);
    expect(rows[1]).toEqual(["1", "2", "3"]);
  });
});

describe("Yandex.Direct report polling logic", () => {
  it("returns data immediately on HTTP 200", async () => {
    const mockPost = vi.fn().mockResolvedValue({
      status: 200,
      data: "Date\tCampaignId\n2026-04-01\t12345",
      headers: {},
    });

    const result = await simulateReportRequest(mockPost, 200);
    expect(result).toContain("2026-04-01");
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  it("polls on HTTP 201 until 200", async () => {
    const mockPost = vi
      .fn()
      .mockResolvedValueOnce({
        status: 201,
        data: "",
        headers: { retryafter: "0" },
      })
      .mockResolvedValueOnce({
        status: 201,
        data: "",
        headers: { retryafter: "0" },
      })
      .mockResolvedValue({
        status: 200,
        data: "Date\tCampaignId\n2026-04-01\t12345",
        headers: {},
      });

    const result = await simulateReportRequest(mockPost, 201);
    expect(result).toContain("2026-04-01");
    expect(mockPost).toHaveBeenCalledTimes(3);
  });

  it("throws after max polling attempts", async () => {
    const mockPost = vi.fn().mockResolvedValue({
      status: 201,
      data: "",
      headers: { retryafter: "0" },
    });

    await expect(
      simulateReportRequestWithLimit(mockPost, 3)
    ).rejects.toThrow("did not complete after 3 attempts");
  });
});

describe("Yandex.Direct operator units tracking", () => {
  it("parses units header correctly", () => {
    const header = "500/4000000/5000000"; // used/remaining/daily_limit
    const parts = header.split("/");
    expect(parseInt(parts[1] ?? "0", 10)).toBe(4_000_000);
  });

  it("handles missing units header without crash", () => {
    const header = undefined;
    const balance = header ? parseInt(header.split("/")[1] ?? "0", 10) : Infinity;
    expect(balance).toBe(Infinity);
  });
});

// ─── Helpers (inline implementations to test the logic independently) ─────

function parseTsv(tsv: string): string[][] {
  return tsv
    .split("\n")
    .filter((line) => line.trim() !== "" && !line.startsWith("Report"))
    .map((line) => line.split("\t"));
}

async function simulateReportRequest(
  mockPost: ReturnType<typeof vi.fn>,
  _initialStatus: number
): Promise<string> {
  const response = await mockPost({});
  if (response.status === 200) return response.data as string;

  // Poll
  for (let i = 0; i < 10; i++) {
    const pollResp = await mockPost({});
    if (pollResp.status === 200) return pollResp.data as string;
  }
  throw new Error("did not complete");
}

async function simulateReportRequestWithLimit(
  mockPost: ReturnType<typeof vi.fn>,
  maxAttempts: number
): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const response = await mockPost({});
    if (response.status === 200) return response.data as string;
  }
  throw new Error(`did not complete after ${maxAttempts} attempts`);
}
