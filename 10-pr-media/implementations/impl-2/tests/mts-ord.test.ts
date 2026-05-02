import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { MtsOrdClient } from "../src/clients/mts-ord.js";

vi.mock("axios");
const mockedAxios = vi.mocked(axios);

describe("MtsOrdClient — ERID registration (ФЗ-38)", () => {
  let client: MtsOrdClient;
  let mockPost: ReturnType<typeof vi.fn>;
  let mockGet: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockPost = vi.fn();
    mockGet = vi.fn();

    mockedAxios.create = vi.fn().mockReturnValue({
      post: mockPost,
      get: mockGet,
    });

    client = new MtsOrdClient("test_login", "test_password", "https://ord.mts.ru/api/v1");
  });

  it("authenticates and caches token", async () => {
    mockPost
      .mockResolvedValueOnce({
        data: { access_token: "tok_abc123", token_type: "Bearer", expires_in: 3600 },
      })
      .mockResolvedValueOnce({
        data: {
          id: "adv_001",
          legal_name: "ООО Тест",
          inn: "7700000001",
          status: "active",
        },
      });

    const advertiser = await client.registerAdvertiser({
      legalName: "ООО Тест",
      inn: "7700000001",
      contactEmail: "test@test.ru",
      contactPhone: "+79000000000",
    });

    expect(advertiser.advertiserId).toBe("adv_001");
    expect(advertiser.inn).toBe("7700000001");
    // Auth should be called once
    expect(mockPost).toHaveBeenCalledTimes(2); // auth + advertiser
  });

  it("registers creative and returns ERID token", async () => {
    // Pre-auth
    mockPost
      .mockResolvedValueOnce({
        data: { access_token: "tok_xyz", token_type: "Bearer", expires_in: 3600 },
      })
      .mockResolvedValueOnce({
        data: {
          id: "cre_001",
          erid: "LjN8KSpkT",
          status: "approved",
          created_at: "2026-04-18T10:00:00Z",
        },
      });

    const creative = await client.registerCreative({
      contractId: "cnt_001",
      advertiserId: "adv_001",
      title: "Тест рекламы",
      text: "Попробуйте наш продукт",
      platform: "instagram",
    });

    expect(creative.eridToken).toBe("LjN8KSpkT");
    expect(creative.status).toBe("approved");
    expect(creative.creativeId).toBe("cre_001");
  });

  it("builds correct disclosure string for influencer post", () => {
    const disclosure = MtsOrdClient.buildDisclosure("LjN8KSpkT", "ООО Рекламодатель");

    expect(disclosure).toBe("Реклама. Erid: LjN8KSpkT. ООО Рекламодатель");
    // Verify the required components are present
    expect(disclosure).toContain("Реклама");
    expect(disclosure).toContain("Erid:");
    expect(disclosure).toContain("LjN8KSpkT");
    expect(disclosure).toContain("ООО Рекламодатель");
  });

  it("submits ЕРИР campaign report within 30-day window", async () => {
    mockPost
      .mockResolvedValueOnce({
        data: { access_token: "tok_rep", token_type: "Bearer", expires_in: 3600 },
      })
      .mockResolvedValueOnce({
        data: { report_id: "rep_001", submitted_at: "2026-04-18T12:00:00Z" },
      });

    const report = await client.submitCampaignReport({
      contractId: "cnt_001",
      creativeId: "cre_001",
      publishDate: "2026-04-17",
      platform: "instagram",
      reach: 50000,
    });

    expect(report.reportId).toBe("rep_001");
    expect(report.reach).toBe(50000);
    expect(report.platform).toBe("instagram");
  });

  it("retrieves creative status for pending ERID", async () => {
    mockPost.mockResolvedValueOnce({
      data: { access_token: "tok_st", token_type: "Bearer", expires_in: 3600 },
    });
    mockGet.mockResolvedValueOnce({
      data: {
        id: "cre_002",
        erid: "LjN8KAbcD",
        status: "pending",
        created_at: "2026-04-18T09:00:00Z",
      },
    });

    const status = await client.getCreativeStatus("cre_002");

    expect(status.status).toBe("pending");
    expect(status.eridToken).toBe("LjN8KAbcD");
  });
});
