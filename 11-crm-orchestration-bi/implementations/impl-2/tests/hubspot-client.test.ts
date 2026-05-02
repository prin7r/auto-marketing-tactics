import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Mock the HubSpot SDK before importing our client ─────────────────────────
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockGetById = vi.fn();

vi.mock("@hubspot/api-client", () => {
  return {
    Client: vi.fn().mockImplementation(() => ({
      crm: {
        contacts: {
          basicApi: {
            create: mockCreate,
            update: mockUpdate,
            getById: mockGetById,
          },
        },
        deals: {
          basicApi: {
            create: mockCreate,
            getById: mockGetById,
          },
        },
      },
      events: {
        send: {
          sendEventRequest: vi.fn().mockResolvedValue(undefined),
        },
      },
    })),
  };
});

vi.mock("../src/config.js", () => ({
  config: {
    HUBSPOT_ACCESS_TOKEN: "mock-token",
    NODE_ENV: "test",
    LOG_LEVEL: "error",
    DATABASE_URL: "postgres://localhost/test",
    REDIS_URL: "redis://localhost:6379",
    AMOCRM_SUBDOMAIN: "test",
    AMOCRM_CLIENT_ID: "cid",
    AMOCRM_CLIENT_SECRET: "csec",
    AMOCRM_REFRESH_TOKEN: "rtoken",
    BITRIX24_WEBHOOK: "https://test.bitrix24.ru/rest/1/token/",
    SNOWFLAKE_ACCOUNT: "test.snowflakecomputing.com",
    SNOWFLAKE_USER: "user",
    SNOWFLAKE_PASSWORD: "pass",
    SNOWFLAKE_WAREHOUSE: "WH",
    SNOWFLAKE_DATABASE: "DB",
    SNOWFLAKE_SCHEMA: "RAW",
    HIGHTOUCH_API_KEY: "ht-key",
    METABASE_URL: "http://localhost:3001",
    METABASE_SESSION: "session",
    METABASE_EMBED_SECRET: "secret",
    DBT_CLOUD_TOKEN: "dbt-token",
    DBT_CLOUD_ACCOUNT_ID: "123",
    DBT_CLOUD_JOB_ID: "456",
    ENCRYPTION_KEY: "a".repeat(64),
  },
}));

vi.mock("../src/lib/logger.js", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

// ── Import after mocks ────────────────────────────────────────────────────────
const { upsertContact, createDeal, getDeal } = await import("../src/clients/hubspot.js");

describe("HubSpot client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("upsertContact", () => {
    it("creates a new contact when not found", async () => {
      mockGetById.mockRejectedValueOnce(new Error("Not found"));
      mockCreate.mockResolvedValueOnce({ id: "hs-123" });

      const id = await upsertContact({ email: "test@example.com", firstname: "Test" });

      expect(id).toBe("hs-123");
      expect(mockCreate).toHaveBeenCalledOnce();
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          properties: expect.objectContaining({ email: "test@example.com" }),
        })
      );
    });

    it("updates an existing contact when found", async () => {
      mockGetById.mockResolvedValueOnce({ id: "existing-456" });
      mockUpdate.mockResolvedValueOnce({});

      const id = await upsertContact({ email: "existing@example.com" });

      expect(id).toBe("existing-456");
      expect(mockUpdate).toHaveBeenCalledOnce();
      expect(mockUpdate).toHaveBeenCalledWith(
        "existing-456",
        expect.objectContaining({
          properties: expect.objectContaining({ email: "existing@example.com" }),
        })
      );
      expect(mockCreate).not.toHaveBeenCalled();
    });
  });

  describe("createDeal", () => {
    it("creates a deal and returns HubSpot deal ID", async () => {
      mockCreate.mockResolvedValueOnce({ id: "deal-789" });

      const id = await createDeal({ dealname: "Enterprise Deal", amount: "50000" });

      expect(id).toBe("deal-789");
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          properties: expect.objectContaining({ dealname: "Enterprise Deal" }),
        })
      );
    });
  });

  describe("getDeal", () => {
    it("returns deal properties when found", async () => {
      mockGetById.mockResolvedValueOnce({
        id: "deal-100",
        properties: { dealname: "My Deal", amount: "1000", dealstage: "closedwon" },
      });

      const deal = await getDeal("deal-100");

      expect(deal).not.toBeNull();
      expect(deal!.dealname).toBe("My Deal");
      expect(deal!.id).toBe("deal-100");
    });

    it("returns null when deal not found", async () => {
      mockGetById.mockRejectedValueOnce(new Error("404 Not Found"));

      const deal = await getDeal("nonexistent");

      expect(deal).toBeNull();
    });
  });
});
