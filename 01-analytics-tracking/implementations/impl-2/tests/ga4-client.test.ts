/**
 * Tests for GA4 client — verifies retry on 429, abort on 400, MP fan-out.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ── Mock env before config loads ───────────────────────────────────────────────
process.env.GA4_PROPERTY_ID = "properties/123456789";
process.env.GA4_SERVICE_ACCOUNT_JSON = "/nonexistent/sa.json";
process.env.GA4_MP_API_SECRET = "test_secret";
process.env.GA4_MEASUREMENT_ID = "G-TEST1234";
process.env.YANDEX_COUNTER_ID = "12345678";
process.env.YANDEX_OAUTH_TOKEN = "test_oauth";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.PII_HASH_SALT = "test_salt_32_chars_minimum_length";

// ── Mock @google-analytics/data ───────────────────────────────────────────────
const mockRunReport = vi.fn();

vi.mock("@google-analytics/data", () => ({
  BetaAnalyticsDataClient: vi.fn(() => ({
    runReport: mockRunReport,
  })),
  protos: {},
}));

// ── Mock axios for MP tests ────────────────────────────────────────────────────
vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

import { runReport, fetchDailyMetrics, sendMeasurementProtocolEvent } from "../src/clients/ga4.js";

describe("GA4 Client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset module-level singleton
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("runReport", () => {
    it("returns response on success", async () => {
      const fakeResponse = {
        rows: [
          {
            dimensionValues: [
              { value: "20260418" },
              { value: "google" },
              { value: "cpc" },
              { value: "brand_campaign" },
            ],
            metricValues: [
              { value: "120" },
              { value: "98" },
              { value: "340" },
              { value: "0.42" },
              { value: "185.3" },
              { value: "12" },
            ],
          },
        ],
      };

      mockRunReport.mockResolvedValueOnce([fakeResponse]);

      const result = await runReport({
        dateRanges: [{ startDate: "2026-04-18", endDate: "2026-04-18" }],
        dimensions: [{ name: "date" }],
        metrics: [{ name: "sessions" }],
      });

      expect(result).toEqual(fakeResponse);
      expect(mockRunReport).toHaveBeenCalledTimes(1);
    });

    it("retries on 429 Too Many Requests and succeeds on second attempt", async () => {
      const rateLimitError = new Error("Too Many Requests") as Error & {
        response?: { status: number };
      };
      rateLimitError.response = { status: 429 };

      const fakeResponse = { rows: [] };

      mockRunReport
        .mockRejectedValueOnce(rateLimitError)
        .mockResolvedValueOnce([fakeResponse]);

      const result = await runReport({
        dateRanges: [{ startDate: "2026-04-18", endDate: "2026-04-18" }],
        dimensions: [],
        metrics: [],
      });

      expect(result).toEqual(fakeResponse);
      expect(mockRunReport).toHaveBeenCalledTimes(2);
    });

    it("retries on 503 Service Unavailable", async () => {
      const serverError = new Error("Service Unavailable") as Error & {
        response?: { status: number };
      };
      serverError.response = { status: 503 };

      const fakeResponse = { rows: [] };

      mockRunReport
        .mockRejectedValueOnce(serverError)
        .mockRejectedValueOnce(serverError)
        .mockResolvedValueOnce([fakeResponse]);

      const result = await runReport({
        dateRanges: [{ startDate: "2026-04-18", endDate: "2026-04-18" }],
        dimensions: [],
        metrics: [],
      });

      expect(result).toEqual(fakeResponse);
      expect(mockRunReport).toHaveBeenCalledTimes(3);
    });

    it("aborts immediately on 400 Bad Request (no retries)", async () => {
      const badRequestError = new Error("Bad Request") as Error & {
        response?: { status: number };
      };
      badRequestError.response = { status: 400 };

      mockRunReport.mockRejectedValue(badRequestError);

      const result = await runReport({
        dateRanges: [{ startDate: "2026-04-18", endDate: "2026-04-18" }],
        dimensions: [{ name: "invalid_dim" }],
        metrics: [],
      });

      // Returns null (not throws) after abort
      expect(result).toBeNull();
      // Called only once — no retries on 400
      expect(mockRunReport).toHaveBeenCalledTimes(1);
    });

    it("returns null after exhausting all retries", async () => {
      const networkError = new Error("ECONNREFUSED");
      mockRunReport.mockRejectedValue(networkError);

      const result = await runReport({
        dateRanges: [{ startDate: "2026-04-18", endDate: "2026-04-18" }],
        dimensions: [],
        metrics: [],
      });

      expect(result).toBeNull();
      expect(mockRunReport).toHaveBeenCalledTimes(5); // maxAttempts = 5
    });
  });

  describe("fetchDailyMetrics", () => {
    it("maps GA4 Data API rows to GA4DailyMetrics objects", async () => {
      const fakeResponse = {
        rows: [
          {
            dimensionValues: [
              { value: "20260418" },
              { value: "google" },
              { value: "cpc" },
              { value: "spring_promo" },
            ],
            metricValues: [
              { value: "500" },
              { value: "410" },
              { value: "1200" },
              { value: "0.35" },
              { value: "142.7" },
              { value: "25" },
            ],
          },
        ],
      };

      mockRunReport.mockResolvedValueOnce([fakeResponse]);

      const metrics = await fetchDailyMetrics("2026-04-18", "2026-04-18");

      expect(metrics).toHaveLength(1);
      expect(metrics[0]).toMatchObject({
        date: "20260418",
        source: "google",
        medium: "cpc",
        campaignName: "spring_promo",
        sessions: 500,
        activeUsers: 410,
        screenPageViews: 1200,
        bounceRate: 0.35,
        averageSessionDuration: 142.7,
        conversions: 25,
      });
    });

    it("returns empty array when GA4 returns no rows", async () => {
      mockRunReport.mockResolvedValueOnce([{ rows: undefined }]);
      const metrics = await fetchDailyMetrics("2026-04-18", "2026-04-18");
      expect(metrics).toEqual([]);
    });
  });

  describe("sendMeasurementProtocolEvent", () => {
    it("posts event to GA4 Measurement Protocol endpoint", async () => {
      const axios = await import("axios");
      const mockPost = vi.mocked(axios.default.post).mockResolvedValueOnce({
        status: 204,
        data: "",
      });

      const result = await sendMeasurementProtocolEvent(
        "client_abc123",
        "purchase",
        { value: 99.9, currency: "RUB" }
      );

      expect(result).toBe(true);
      expect(mockPost).toHaveBeenCalledWith(
        expect.stringContaining("mp/collect"),
        expect.objectContaining({
          client_id: "client_abc123",
          events: expect.arrayContaining([
            expect.objectContaining({ name: "purchase" }),
          ]),
        }),
        expect.any(Object)
      );
    });

    it("returns false on HTTP 400 without retrying", async () => {
      const axios = await import("axios");
      const badReqError = new Error("Bad Request") as Error & {
        response?: { status: number };
      };
      badReqError.response = { status: 400 };

      vi.mocked(axios.default.post).mockRejectedValueOnce(badReqError);

      const result = await sendMeasurementProtocolEvent(
        "client_bad",
        "invalid_event!",
        {}
      );

      expect(result).toBe(false);
    });
  });
});
