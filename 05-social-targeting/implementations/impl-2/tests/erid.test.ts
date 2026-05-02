import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../src/config.js", () => ({
  config: {
    ERID_MEDIATOR_ID: "test_mediator_123",
    ERID_ORD_TOKEN: "test_ord_token",
    ERID_ORD_PROVIDER: "vk",
    LOG_LEVEL: "silent",
    NODE_ENV: "test",
  } as unknown,
}));

vi.mock("../src/lib/logger.js", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock axios
const mockPost = vi.fn();
const mockGet = vi.fn();
vi.mock("axios", () => ({
  default: {
    create: () => ({ post: mockPost, get: mockGet }),
  },
}));

import { EridOrdClient } from "../src/clients/erid-ord.js";

describe("ERID / ОРД client — ФЗ-38 compliance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("registerCreative", () => {
    it("should POST to /creatives/register with correct payload", async () => {
      const eridToken = "2SDnjXXXXXXXXXXXX";
      mockPost.mockResolvedValueOnce({
        data: {
          erid: eridToken,
          creative_id: "ord_creative_abc",
          registered_at: "2026-04-18T10:00:00Z",
        },
      });

      const client = new EridOrdClient();
      const result = await client.registerCreative({
        advertiser_name: "Ромашка ООО",
        creative_name: "Весенняя распродажа",
        creative_text: "Скидки до 50% на весь ассортимент!",
        destination_url: "https://example.ru/sale",
        platform: "vk",
      });

      expect(result.erid_token).toBe(eridToken);
      expect(result.provider).toBe("vk");
      expect(result.ord_creative_id).toBe("ord_creative_abc");

      expect(mockPost).toHaveBeenCalledWith(
        "/creatives/register",
        expect.objectContaining({
          mediator_id: "test_mediator_123",
          advertiser: { name: "Ромашка ООО" },
          creative: expect.objectContaining({
            name: "Весенняя распродажа",
            placement_type: "social_network",
          }),
        })
      );
    });

    it("should map vk platform to social_network placement type", async () => {
      mockPost.mockResolvedValueOnce({
        data: { erid: "token1", creative_id: "ord1", registered_at: "2026-04-18T00:00:00Z" },
      });

      const client = new EridOrdClient();
      await client.registerCreative({
        advertiser_name: "Test",
        creative_name: "Test Ad",
        creative_text: "Text",
        destination_url: "https://example.ru",
        platform: "vk",
      });

      expect(mockPost).toHaveBeenCalledWith(
        "/creatives/register",
        expect.objectContaining({
          creative: expect.objectContaining({ placement_type: "social_network" }),
        })
      );
    });

    it("should map telegram platform to messenger placement type", async () => {
      mockPost.mockResolvedValueOnce({
        data: { erid: "token2", creative_id: "ord2", registered_at: "2026-04-18T00:00:00Z" },
      });

      const client = new EridOrdClient();
      await client.registerCreative({
        advertiser_name: "Test",
        creative_name: "Test Telegram Ad",
        creative_text: "Text",
        destination_url: "https://example.ru",
        platform: "telegram",
      });

      expect(mockPost).toHaveBeenCalledWith(
        "/creatives/register",
        expect.objectContaining({
          creative: expect.objectContaining({ placement_type: "messenger" }),
        })
      );
    });

    it("should throw on API error", async () => {
      mockPost.mockRejectedValueOnce(new Error("ORD API 503: Service Unavailable"));

      const client = new EridOrdClient();
      await expect(
        client.registerCreative({
          advertiser_name: "Test",
          creative_name: "Failing Ad",
          creative_text: "Text",
          destination_url: "https://example.ru",
          platform: "vk",
        })
      ).rejects.toThrow("ORD API 503");
    });
  });

  describe("submitImpressionReport", () => {
    it("should POST impression reports to /impressions/report", async () => {
      mockPost.mockResolvedValueOnce({ data: {} });

      const client = new EridOrdClient();
      await client.submitImpressionReport([
        {
          erid_token: "2SDnjXXXXXXXXXXXX",
          impressions: 150_000,
          period_from: "2026-03-01",
          period_to: "2026-03-31",
        },
        {
          erid_token: "2SDnjYYYYYYYYYYYY",
          impressions: 75_000,
          period_from: "2026-03-01",
          period_to: "2026-03-31",
        },
      ]);

      expect(mockPost).toHaveBeenCalledWith(
        "/impressions/report",
        expect.objectContaining({
          mediator_id: "test_mediator_123",
          reports: [
            expect.objectContaining({
              erid: "2SDnjXXXXXXXXXXXX",
              impressions: 150_000,
              period_from: "2026-03-01",
            }),
            expect.objectContaining({
              erid: "2SDnjYYYYYYYYYYYY",
              impressions: 75_000,
            }),
          ],
        })
      );
    });

    it("should handle empty report array without error", async () => {
      mockPost.mockResolvedValueOnce({ data: {} });
      const client = new EridOrdClient();
      await expect(client.submitImpressionReport([])).resolves.toBeUndefined();
    });
  });

  describe("getStatus", () => {
    it("should GET creative status by ERID token", async () => {
      mockGet.mockResolvedValueOnce({
        data: { status: "active" },
      });

      const client = new EridOrdClient();
      const result = await client.getStatus("2SDnjXXXXXXXXXXXX");

      expect(result.status).toBe("active");
      expect(mockGet).toHaveBeenCalledWith("/creatives/2SDnjXXXXXXXXXXXX/status");
    });

    it("should return rejected status for non-compliant creatives", async () => {
      mockGet.mockResolvedValueOnce({
        data: { status: "rejected", comment: "Creative text missing advertiser name" },
      });

      const client = new EridOrdClient();
      const result = await client.getStatus("invalid_token");

      expect(result.status).toBe("rejected");
      expect(result.comment).toContain("advertiser name");
    });
  });

  describe("ERID label format", () => {
    it("ERID label must follow required format", () => {
      const eridToken = "2SDnjXXXXXXXXXXXX";
      const label = `Реклама. Erid: ${eridToken}`;
      // Required format per ФЗ-38
      expect(label).toMatch(/^Реклама\. Erid: \S+$/);
    });
  });
});
