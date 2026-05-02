/**
 * Tests for Яндекс.Метрика Logs API client.
 * Verifies: polling loop state machine, PII scrubbing, part download parsing.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Bootstrap env ──────────────────────────────────────────────────────────────
process.env.GA4_PROPERTY_ID = "properties/123456789";
process.env.GA4_SERVICE_ACCOUNT_JSON = "/nonexistent/sa.json";
process.env.YANDEX_COUNTER_ID = "99887766";
process.env.YANDEX_OAUTH_TOKEN = "y0_AgAAAA_test_token";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.PII_HASH_SALT = "very_secret_test_salt_for_hmac_hashing_purposes";

// ── Mock axios ─────────────────────────────────────────────────────────────────
const mockPost = vi.fn();
const mockGet = vi.fn();
const mockDelete = vi.fn();

vi.mock("axios", () => ({
  default: {
    create: vi.fn(() => ({
      post: mockPost,
      get: mockGet,
      delete: mockDelete,
    })),
  },
}));

import {
  createLogRequest,
  pollLogRequest,
  downloadPart,
  hashClientId,
  deleteLogRequest,
  fetchLogsForDate,
} from "../src/clients/metrica.js";

const COUNTER_ID = "99887766";

describe("Metrica Logs Client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("hashClientId", () => {
    it("produces consistent hex output for the same input", () => {
      const hash1 = hashClientId("1234567890.9876543210");
      const hash2 = hashClientId("1234567890.9876543210");
      expect(hash1).toBe(hash2);
      expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    });

    it("produces different hashes for different client IDs", () => {
      const hash1 = hashClientId("user_a");
      const hash2 = hashClientId("user_b");
      expect(hash1).not.toBe(hash2);
    });

    it("never returns the raw client ID in output", () => {
      const rawId = "1234567890.9876543210";
      const hash = hashClientId(rawId);
      expect(hash).not.toContain(rawId);
    });
  });

  describe("createLogRequest", () => {
    it("returns request_id on success", async () => {
      mockPost.mockResolvedValueOnce({
        data: { log_request: { request_id: 42 } },
      });

      const requestId = await createLogRequest("2026-04-17", "2026-04-17");

      expect(requestId).toBe(42);
      expect(mockPost).toHaveBeenCalledWith(
        `/management/v1/counter/${COUNTER_ID}/logrequests`,
        null,
        expect.objectContaining({
          params: expect.objectContaining({
            date1: "2026-04-17",
            date2: "2026-04-17",
            source: "visits",
          }),
        })
      );
    });

    it("throws when response has no request_id", async () => {
      mockPost.mockResolvedValueOnce({
        data: { log_request: {} },
      });

      await expect(createLogRequest("2026-04-17", "2026-04-17")).rejects.toThrow(
        "No request_id"
      );
    });
  });

  describe("pollLogRequest", () => {
    it("returns immediately when status is already processed", async () => {
      mockGet.mockResolvedValueOnce({
        data: {
          log_request: {
            request_id: 42,
            status: "processed",
            partsCount: 1,
          },
        },
      });

      const logReq = await pollLogRequest(42);

      expect(logReq.status).toBe("processed");
      expect(logReq.partsCount).toBe(1);
      expect(mockGet).toHaveBeenCalledTimes(1);
    });

    it("polls multiple times before processed status", async () => {
      // First two calls return 'processing', third returns 'processed'
      mockGet
        .mockResolvedValueOnce({
          data: { log_request: { request_id: 42, status: "processing" } },
        })
        .mockResolvedValueOnce({
          data: { log_request: { request_id: 42, status: "awaiting_retry" } },
        })
        .mockResolvedValueOnce({
          data: {
            log_request: { request_id: 42, status: "processed", partsCount: 2 },
          },
        });

      // Speed up polling interval for tests
      vi.useFakeTimers();
      const pollPromise = pollLogRequest(42);
      // Advance through 2 poll intervals
      await vi.runAllTimersAsync();
      const logReq = await pollPromise;
      vi.useRealTimers();

      expect(logReq.status).toBe("processed");
      expect(logReq.partsCount).toBe(2);
      expect(mockGet).toHaveBeenCalledTimes(3);
    });

    it("throws on canceled status (terminal failure)", async () => {
      mockGet.mockResolvedValueOnce({
        data: { log_request: { request_id: 42, status: "canceled" } },
      });

      await expect(pollLogRequest(42)).rejects.toThrow("terminal failure");
    });
  });

  describe("downloadPart", () => {
    it("parses TSV response and scrubs PII", async () => {
      const tsvData = [
        "ym:s:clientID\tym:s:dateTime\tym:s:URL\tym:s:pageTitle\tym:s:referer\tym:s:UTMSource\tym:s:UTMMedium\tym:s:UTMCampaign\tym:s:UTMContent\tym:s:UTMTerm\tym:s:deviceCategory\tym:s:browser\tym:s:operatingSystem\tym:s:regionID\tym:s:trafficSource\tym:s:visits",
        "123456789.987654321\t2026-04-17 10:30:00\thttps://example.ru/product\tProduct Page\thttps://yandex.ru\tya_direct\tcpc\tspring_sale\t\t\tdesktop\tChrome\tWindows\t1\tadvert\t1",
        "987654321.123456789\t2026-04-17 11:00:00\thttps://example.ru/\tHome\t\torganic\torganic\t\t\t\tmobile\tSafari\tiOS\t2\tsearch\t2",
      ].join("\n");

      mockGet.mockResolvedValueOnce({ data: tsvData });

      const rows = await downloadPart(42, 0);

      expect(rows).toHaveLength(2);

      // PII scrubbing: raw client IDs must not appear in output
      expect(rows[0].clientIdHash).not.toContain("123456789.987654321");
      expect(rows[1].clientIdHash).not.toContain("987654321.123456789");

      // Hashes are 64-char hex strings
      expect(rows[0].clientIdHash).toMatch(/^[a-f0-9]{64}$/);

      // UTM fields are mapped correctly
      expect(rows[0].utmSource).toBe("ya_direct");
      expect(rows[0].utmMedium).toBe("cpc");
      expect(rows[0].utmCampaign).toBe("spring_sale");
      expect(rows[0].deviceCategory).toBe("desktop");
      expect(rows[0].regionId).toBe(1);
      expect(rows[0].sessions).toBe(1);

      expect(rows[1].sessions).toBe(2);
      expect(rows[1].regionId).toBe(2);
    });

    it("returns empty array for empty TSV response", async () => {
      mockGet.mockResolvedValueOnce({ data: "" });
      const rows = await downloadPart(42, 0);
      expect(rows).toEqual([]);
    });

    it("returns empty array for header-only TSV (no data rows)", async () => {
      const tsvData =
        "ym:s:clientID\tym:s:dateTime\tym:s:URL\tym:s:visits";
      mockGet.mockResolvedValueOnce({ data: tsvData });
      const rows = await downloadPart(42, 0);
      expect(rows).toEqual([]);
    });
  });

  describe("deleteLogRequest", () => {
    it("calls DELETE on the log request endpoint", async () => {
      mockDelete.mockResolvedValueOnce({ status: 200 });

      await deleteLogRequest(42);

      expect(mockDelete).toHaveBeenCalledWith(
        `/management/v1/counter/${COUNTER_ID}/logrequests/42`
      );
    });

    it("does not throw when DELETE fails (non-fatal cleanup)", async () => {
      mockDelete.mockRejectedValueOnce(new Error("Network error"));

      // Should not throw
      await expect(deleteLogRequest(42)).resolves.toBeUndefined();
    });
  });

  describe("fetchLogsForDate (full pipeline)", () => {
    it("orchestrates create → poll → download → delete", async () => {
      // Create
      mockPost.mockResolvedValueOnce({
        data: { log_request: { request_id: 100 } },
      });

      // Poll (processed on first check)
      mockGet
        .mockResolvedValueOnce({
          data: {
            log_request: { request_id: 100, status: "processed", partsCount: 1 },
          },
        })
        // Download part 0
        .mockResolvedValueOnce({
          data: [
            "ym:s:clientID\tym:s:dateTime\tym:s:URL\tym:s:pageTitle\tym:s:referer\tym:s:UTMSource\tym:s:UTMMedium\tym:s:UTMCampaign\tym:s:UTMContent\tym:s:UTMTerm\tym:s:deviceCategory\tym:s:browser\tym:s:operatingSystem\tym:s:regionID\tym:s:trafficSource\tym:s:visits",
            "aaa.bbb\t2026-04-17 09:00:00\thttps://example.ru/\tHome\t\tdirect\t(none)\t\t\t\tdesktop\tFirefox\tLinux\t77\tdirect\t1",
          ].join("\n"),
        });

      // Delete
      mockDelete.mockResolvedValueOnce({ status: 200 });

      const rows = await fetchLogsForDate("2026-04-17", "2026-04-17");

      expect(rows).toHaveLength(1);
      expect(rows[0].utmSource).toBe("direct");
      expect(rows[0].regionId).toBe(77);
      // PII scrubbed
      expect(rows[0].clientIdHash).not.toContain("aaa.bbb");
      expect(rows[0].clientIdHash).toMatch(/^[a-f0-9]{64}$/);

      // All API calls made in correct order
      expect(mockPost).toHaveBeenCalledTimes(1);
      expect(mockGet).toHaveBeenCalledTimes(2); // 1 poll + 1 download
      expect(mockDelete).toHaveBeenCalledTimes(1);
    });
  });
});
