import { describe, it, expect, vi } from "vitest";

vi.mock("../src/config.js", () => ({
  config: {
    SNOWFLAKE_ACCOUNT: "test.snowflakecomputing.com",
    SNOWFLAKE_USER: "user",
    SNOWFLAKE_PASSWORD: "pass",
    SNOWFLAKE_WAREHOUSE: "WH",
    SNOWFLAKE_DATABASE: "DB",
    SNOWFLAKE_SCHEMA: "RAW",
    NODE_ENV: "test",
    LOG_LEVEL: "error",
    DATABASE_URL: "postgres://localhost/test",
    REDIS_URL: "redis://localhost:6379",
    HUBSPOT_ACCESS_TOKEN: "tok",
    AMOCRM_SUBDOMAIN: "t",
    AMOCRM_CLIENT_ID: "c",
    AMOCRM_CLIENT_SECRET: "s",
    AMOCRM_REFRESH_TOKEN: "r",
    BITRIX24_WEBHOOK: "https://test.bitrix24.ru/rest/1/x/",
    HIGHTOUCH_API_KEY: "h",
    METABASE_URL: "http://localhost:3001",
    METABASE_SESSION: "sess",
    METABASE_EMBED_SECRET: "emb",
    DBT_CLOUD_TOKEN: "d",
    DBT_CLOUD_ACCOUNT_ID: "1",
    DBT_CLOUD_JOB_ID: "2",
    ENCRYPTION_KEY: "b".repeat(64),
  },
}));

vi.mock("../src/lib/logger.js", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

// Import the pure function we want to test
const { buildCopyIntoBatch } = await import("../src/workers/snowflake-loader.worker.js");

describe("buildCopyIntoBatch", () => {
  it("generates a valid INSERT…SELECT SQL with LEFT JOIN dedup", () => {
    const sql = buildCopyIntoBatch("RAW.CONTACTS_STAGE", "RAW.HUBSPOT_CONTACTS");

    expect(sql).toContain("INSERT INTO RAW.HUBSPOT_CONTACTS");
    expect(sql).toContain("FROM RAW.CONTACTS_STAGE s");
    expect(sql).toContain("LEFT JOIN RAW.HUBSPOT_CONTACTS t");
    expect(sql).toContain("WHERE t.INGESTED_AT IS NULL");
  });

  it("uses the correct stage and target table names", () => {
    const sql = buildCopyIntoBatch("RAW.DEALS_STAGE", "RAW.HUBSPOT_DEALS");

    expect(sql).toContain("RAW.DEALS_STAGE");
    expect(sql).toContain("RAW.HUBSPOT_DEALS");
    expect(sql).not.toContain("CONTACTS_STAGE");
  });

  it("does not generate TRUNCATE or DELETE statements", () => {
    const sql = buildCopyIntoBatch("RAW.CONTACTS_STAGE", "RAW.HUBSPOT_CONTACTS");

    expect(sql.toUpperCase()).not.toContain("DELETE");
    expect(sql.toUpperCase()).not.toContain("TRUNCATE");
    expect(sql.toUpperCase()).not.toContain("DROP");
  });

  it("uses alias s for stage and t for target", () => {
    const sql = buildCopyIntoBatch("RAW.CONTACTS_STAGE", "RAW.HUBSPOT_CONTACTS");

    // Aliases should be consistently used
    expect(sql).toMatch(/CONTACTS_STAGE\s+s/);
    expect(sql).toMatch(/HUBSPOT_CONTACTS\s+t/);
    expect(sql).toContain("s.*");
  });
});

// Also test buildStageInsert
import { buildStageInsert } from "../src/clients/snowflake.js";

vi.mock("snowflake-sdk", () => ({
  default: {
    configure: vi.fn(),
    createConnection: vi.fn().mockReturnValue({
      connect: vi.fn(),
      execute: vi.fn(),
      destroy: vi.fn(),
    }),
  },
}));

describe("buildStageInsert", () => {
  it("generates correct INSERT SQL with positional ? placeholders", () => {
    const [sql, binds] = buildStageInsert("RAW.CONTACTS_STAGE", {
      INGESTED_AT: "2026-04-18T00:00:00Z",
      EMAIL: "test@example.com",
      FIRSTNAME: "John",
    });

    expect(sql).toContain("INSERT INTO RAW.CONTACTS_STAGE");
    expect(sql).toContain("INGESTED_AT");
    expect(sql).toContain("EMAIL");
    expect(sql).toContain("FIRSTNAME");
    expect(sql).toMatch(/VALUES \(\?, \?, \?\)/);
    expect(binds).toHaveLength(3);
    expect(binds[1]).toBe("test@example.com");
  });

  it("uppercases column names", () => {
    const [sql] = buildStageInsert("RAW.TEST", { my_column: "value" });

    expect(sql).toContain("MY_COLUMN");
    expect(sql).not.toContain("my_column");
  });

  it("preserves null values in binds", () => {
    const [sql, binds] = buildStageInsert("RAW.TEST", {
      COL_A: "value",
      COL_B: null,
    });

    expect(binds[1]).toBeNull();
    expect(sql).toContain("?, ?");
  });
});
