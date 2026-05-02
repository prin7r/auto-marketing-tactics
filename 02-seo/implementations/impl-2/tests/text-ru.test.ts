import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import nock from "nock";

vi.mock("../src/config.js", () => ({
  config: {
    TEXTRU_USERKEY: "test-userkey-12345",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
  },
}));

vi.mock("../src/lib/logger.js", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

const TEXTRU_URL = "https://api.text.ru";

describe("Text.ru Client — submitText", () => {
  beforeEach(() => nock.cleanAll());
  afterEach(() => nock.cleanAll());

  it("submits text and returns text_uid", async () => {
    nock(TEXTRU_URL)
      .post("/post", (body) => body.includes("userkey=test-userkey-12345"))
      .reply(200, JSON.stringify({ text_uid: "abc-123-uid" }), {
        "content-type": "application/json",
      });

    const { submitText } = await import("../src/clients/text-ru.js");
    const uid = await submitText("This is test content to check for uniqueness.");
    expect(uid).toBe("abc-123-uid");
  });

  it("throws on API error response", async () => {
    nock(TEXTRU_URL)
      .post("/post")
      .reply(200, JSON.stringify({ error_code: "126", error_desc: "Key not found" }), {
        "content-type": "application/json",
      });

    const { submitText } = await import("../src/clients/text-ru.js");
    await expect(submitText("Some text")).rejects.toThrow("126");
  });

  it("throws when no text_uid returned", async () => {
    nock(TEXTRU_URL)
      .post("/post")
      .reply(200, JSON.stringify({}), { "content-type": "application/json" });

    const { submitText } = await import("../src/clients/text-ru.js");
    await expect(submitText("Some text")).rejects.toThrow("No text_uid");
  });
});

describe("Text.ru Client — pollResult", () => {
  beforeEach(() => nock.cleanAll());
  afterEach(() => nock.cleanAll());

  it("returns null when text is still being processed (error_code 181)", async () => {
    nock(TEXTRU_URL)
      .post("/post")
      .reply(200, JSON.stringify({ error_code: "181" }), { "content-type": "application/json" });

    const { pollResult } = await import("../src/clients/text-ru.js");
    const result = await pollResult("some-uid");
    expect(result).toBeNull();
  });

  it("returns result when processing is complete", async () => {
    const mockResult = {
      text_uid: "abc-123-uid",
      unique: 87,
      date_check: "2026-04-18",
      spell_check: "0",
      seo_check: "5.23",
      water_percent: "12.5",
      mixed_percent: "2.1",
      result_json: "{}",
    };

    nock(TEXTRU_URL)
      .post("/post")
      .reply(200, JSON.stringify(mockResult), { "content-type": "application/json" });

    const { pollResult } = await import("../src/clients/text-ru.js");
    const result = await pollResult("abc-123-uid");
    expect(result).not.toBeNull();
    expect(result!.unique).toBe(87);
    expect(result!.text_uid).toBe("abc-123-uid");
  });
});

describe("Text.ru Client — checkUniqueness (polling flow)", () => {
  beforeEach(() => nock.cleanAll());
  afterEach(() => nock.cleanAll());

  it("polls twice (not-ready then ready) and returns result", async () => {
    // Submit
    nock(TEXTRU_URL)
      .post("/post", (body) => !body.includes("uid="))
      .reply(200, JSON.stringify({ text_uid: "poll-flow-uid" }), {
        "content-type": "application/json",
      });

    // First poll — not ready
    nock(TEXTRU_URL)
      .post("/post", (body) => body.includes("uid=poll-flow-uid"))
      .reply(200, JSON.stringify({ error_code: "181" }), { "content-type": "application/json" });

    // Second poll — ready
    nock(TEXTRU_URL)
      .post("/post", (body) => body.includes("uid=poll-flow-uid"))
      .reply(
        200,
        JSON.stringify({
          text_uid: "poll-flow-uid",
          unique: 95,
          date_check: "2026-04-18",
          spell_check: "0",
          seo_check: "3.1",
          water_percent: "8.0",
          mixed_percent: "1.0",
          result_json: "{}",
        }),
        { "content-type": "application/json" }
      );

    // Override poll interval to 1ms for test speed
    vi.stubGlobal("setTimeout", (fn: () => void, _ms: number) => {
      fn();
      return 0 as unknown as NodeJS.Timeout;
    });

    const { checkUniqueness } = await import("../src/clients/text-ru.js");
    const result = await checkUniqueness("Test content for uniqueness verification.");

    expect(result.unique).toBe(95);
    expect(result.text_uid).toBe("poll-flow-uid");

    vi.unstubAllGlobals();
  });
});
