/**
 * Bombora Client Tests — mocked surge API responses
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach } from "vitest";
import nock from "nock";

beforeAll(() => {
  process.env["COGNISM_TOKEN"] = "tok_test_cognism_1234567890";
  process.env["APOLLO_API_KEY"] = "apl_test_1234567890abcdef";
  process.env["BOMBORA_API_KEY"] = "bom_test_1234567890abcdef";
  process.env["BOMBORA_TOPIC_IDS"] = "T001,T002";
  process.env["SIXSENSE_API_KEY"] = "6s_test_1234567890abcdef";
  process.env["CLEARBIT_KEY"] = "sk_test_clearbit_1234567890ab";
  process.env["LINKEDIN_SN_TOKEN"] = "AQV_test_linkedin_1234567890";
  process.env["DATABASE_URL"] = "postgresql://test:test@localhost:5432/test";
  process.env["REDIS_URL"] = "redis://localhost:6379";
});

beforeEach(() => {
  nock.cleanAll();
});

afterEach(() => {
  nock.cleanAll();
  nock.enableNetConnect();
});

const { BomboraClient } = await import("../src/clients/bombora.js");

const BOMBORA_BASE = "https://api.bombora.com/rest/v1";

describe("BomboraClient.getSurgingCompanies", () => {
  it("returns empty array when topic IDs are empty", async () => {
    const client = new BomboraClient();
    const result = await client.getSurgingCompanies({ topicIds: [] });
    expect(result).toEqual([]);
  });

  it("fetches surging companies for given topic IDs", async () => {
    nock(BOMBORA_BASE)
      .post("/company-surge")
      .reply(200, {
        companies: [
          {
            domain: "acme.com",
            company_name: "Acme Corp",
            country: "US",
            surge_date: Date.now(),
            topics: [
              { topic_id: "T001", topic_name: "CRM Software", surge_score: 78, score_delta: 12, active_days: 8 },
              { topic_id: "T002", topic_name: "Sales Automation", surge_score: 65, score_delta: 5, active_days: 5 },
            ],
          },
          {
            domain: "beta-corp.io",
            company_name: "Beta Corp",
            country: "UK",
            surge_date: Date.now(),
            topics: [
              { topic_id: "T001", topic_name: "CRM Software", surge_score: 52, score_delta: 3, active_days: 3 },
            ],
          },
        ],
        total: 2,
        page: 1,
        page_size: 100,
        generated_at: new Date().toISOString(),
      });

    const client = new BomboraClient();
    const result = await client.getSurgingCompanies({ topicIds: ["T001", "T002"], minSurgeScore: 40 });

    expect(result).toHaveLength(2);
    expect(result[0]?.domain).toBe("acme.com");
    expect(result[0]?.topics).toHaveLength(2);
    expect(result[1]?.domain).toBe("beta-corp.io");
  });

  it("paginates until all results collected", async () => {
    // First page
    nock(BOMBORA_BASE)
      .post("/company-surge", (body: { page: number }) => body.page === 1)
      .reply(200, {
        companies: Array.from({ length: 100 }, (_, i) => ({
          domain: `company-${i}.com`,
          company_name: `Company ${i}`,
          country: "US",
          surge_date: Date.now(),
          topics: [{ topic_id: "T001", topic_name: "CRM", surge_score: 55 + i % 30, score_delta: 1, active_days: 2 }],
        })),
        total: 150,
        page: 1,
        page_size: 100,
        generated_at: new Date().toISOString(),
      });

    // Second page (partial)
    nock(BOMBORA_BASE)
      .post("/company-surge", (body: { page: number }) => body.page === 2)
      .reply(200, {
        companies: Array.from({ length: 50 }, (_, i) => ({
          domain: `company-${100 + i}.com`,
          company_name: `Company ${100 + i}`,
          country: "US",
          surge_date: Date.now(),
          topics: [{ topic_id: "T001", topic_name: "CRM", surge_score: 50, score_delta: 0, active_days: 1 }],
        })),
        total: 150,
        page: 2,
        page_size: 100,
        generated_at: new Date().toISOString(),
      });

    const client = new BomboraClient();
    const result = await client.getSurgingCompanies({ topicIds: ["T001"], maxResults: 200 });

    expect(result).toHaveLength(150);
  });

  it("respects maxResults cap", async () => {
    nock(BOMBORA_BASE)
      .post("/company-surge")
      .reply(200, {
        companies: Array.from({ length: 100 }, (_, i) => ({
          domain: `co-${i}.com`,
          company_name: `Co ${i}`,
          country: "US",
          surge_date: Date.now(),
          topics: [],
        })),
        total: 1000,
        page: 1,
        page_size: 100,
        generated_at: new Date().toISOString(),
      });

    const client = new BomboraClient();
    const result = await client.getSurgingCompanies({ topicIds: ["T001"], maxResults: 50 });

    expect(result.length).toBeLessThanOrEqual(50);
  });

  it("retries on 5xx error then succeeds", async () => {
    nock(BOMBORA_BASE).post("/company-surge").reply(503, "Service Unavailable");
    nock(BOMBORA_BASE)
      .post("/company-surge")
      .reply(200, {
        companies: [{ domain: "test.com", company_name: "Test", country: "US", surge_date: Date.now(), topics: [] }],
        total: 1,
        page: 1,
        page_size: 100,
        generated_at: new Date().toISOString(),
      });

    const client = new BomboraClient();
    const result = await client.getSurgingCompanies({ topicIds: ["T001"] });

    expect(result).toHaveLength(1);
    expect(result[0]?.domain).toBe("test.com");
  });
});

describe("BomboraClient.getTopicVelocity", () => {
  it("returns empty array for empty topic IDs", async () => {
    const client = new BomboraClient();
    const result = await client.getTopicVelocity([]);
    expect(result).toEqual([]);
  });

  it("returns velocity metrics for topics", async () => {
    nock(BOMBORA_BASE)
      .post("/topics/velocity")
      .reply(200, {
        topics: [
          {
            topic_id: "T001",
            topic_name: "CRM Software",
            velocity_7d: 72.5,
            velocity_30d: 65.0,
            trend: "rising",
            account_count: 248,
          },
        ],
      });

    const client = new BomboraClient();
    const result = await client.getTopicVelocity(["T001"]);

    expect(result).toHaveLength(1);
    expect(result[0]?.trend).toBe("rising");
    expect(result[0]?.velocity_7d).toBe(72.5);
  });
});

describe("BomboraClient.getDomainSurge", () => {
  it("returns null for unknown domain", async () => {
    nock(BOMBORA_BASE)
      .get("/company-surge/domain")
      .query(true)
      .reply(404, { error: "Domain not found" });

    const client = new BomboraClient();
    const result = await client.getDomainSurge("unknown-domain.xyz", ["T001"]);
    expect(result).toBeNull();
  });

  it("returns surge record for known domain", async () => {
    nock(BOMBORA_BASE)
      .get("/company-surge/domain")
      .query({ domain: "salesforce.com", topic_ids: "T001" })
      .reply(200, {
        company: {
          domain: "salesforce.com",
          company_name: "Salesforce",
          country: "US",
          surge_date: Date.now(),
          topics: [{ topic_id: "T001", topic_name: "CRM Software", surge_score: 92, score_delta: 8, active_days: 12 }],
        },
      });

    const client = new BomboraClient();
    const result = await client.getDomainSurge("salesforce.com", ["T001"]);

    expect(result).not.toBeNull();
    expect(result?.domain).toBe("salesforce.com");
    expect(result?.topics[0]?.surge_score).toBe(92);
  });
});
