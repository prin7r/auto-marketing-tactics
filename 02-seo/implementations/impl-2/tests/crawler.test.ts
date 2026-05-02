import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import nock from "nock";

// We test the crawlPage logic and robots integration directly
// by mocking the HTTP layer with nock

// Minimal inline re-implementations for unit-testing without full config/DB deps
const USER_AGENT_TEST = "SEO-Crawler/1.0 (compatible; contact: test@example.com)";

async function crawlPageMinimal(
  pageUrl: string,
  axiosInstance: typeof import("axios").default
): Promise<Array<{ issue_type: string; severity: string }>> {
  const issues: Array<{ issue_type: string; severity: string }> = [];

  let resp;
  try {
    resp = await axiosInstance.get(pageUrl, {
      headers: { "User-Agent": USER_AGENT_TEST },
      maxRedirects: 0,
      validateStatus: () => true,
      timeout: 5_000,
    });
  } catch (err) {
    return [{ issue_type: "request_error", severity: "critical" }];
  }

  const { default: cheerio } = await import("cheerio");
  const status = resp.status;

  if (status >= 500) issues.push({ issue_type: "5xx_error", severity: "critical" });
  else if (status >= 400) issues.push({ issue_type: "4xx_error", severity: "critical" });
  else if (status >= 300) {
    issues.push({ issue_type: "redirect", severity: "warning" });
    return issues;
  }

  const ct = String(resp.headers["content-type"] ?? "");
  if (!ct.includes("text/html")) return issues;

  const $ = cheerio.load(resp.data as string);
  const title = $("title").first().text().trim();
  if (!title) issues.push({ issue_type: "missing_title", severity: "critical" });

  const metaDesc = $('meta[name="description"]').attr("content")?.trim() ?? "";
  if (!metaDesc) issues.push({ issue_type: "missing_meta_description", severity: "warning" });

  if ($("h1").length === 0) issues.push({ issue_type: "missing_h1", severity: "warning" });

  return issues;
}

describe("Crawler — page analysis", () => {
  let axiosInstance: typeof import("axios").default;

  beforeEach(async () => {
    axiosInstance = (await import("axios")).default;
    nock.cleanAll();
  });

  afterEach(() => {
    nock.cleanAll();
  });

  it("detects 404 issue", async () => {
    nock("http://example.com").get("/missing").reply(404, "Not Found");
    const issues = await crawlPageMinimal("http://example.com/missing", axiosInstance);
    expect(issues.some((i) => i.issue_type === "4xx_error")).toBe(true);
    expect(issues[0]?.severity).toBe("critical");
  });

  it("detects 500 issue", async () => {
    nock("http://example.com").get("/server-error").reply(500, "Internal Server Error");
    const issues = await crawlPageMinimal("http://example.com/server-error", axiosInstance);
    expect(issues.some((i) => i.issue_type === "5xx_error")).toBe(true);
  });

  it("detects redirect", async () => {
    nock("http://example.com")
      .get("/old")
      .reply(301, "", { Location: "http://example.com/new" });
    const issues = await crawlPageMinimal("http://example.com/old", axiosInstance);
    expect(issues.some((i) => i.issue_type === "redirect")).toBe(true);
  });

  it("detects missing title", async () => {
    nock("http://example.com")
      .get("/notitle")
      .reply(200, "<html><head></head><body><h1>Hello</h1></body></html>", {
        "content-type": "text/html",
      });
    const issues = await crawlPageMinimal("http://example.com/notitle", axiosInstance);
    expect(issues.some((i) => i.issue_type === "missing_title")).toBe(true);
  });

  it("detects missing meta description", async () => {
    nock("http://example.com")
      .get("/no-meta")
      .reply(
        200,
        `<html><head><title>Page Title</title></head><body><h1>Hello</h1></body></html>`,
        { "content-type": "text/html" }
      );
    const issues = await crawlPageMinimal("http://example.com/no-meta", axiosInstance);
    expect(issues.some((i) => i.issue_type === "missing_meta_description")).toBe(true);
  });

  it("returns no critical issues for a well-formed page", async () => {
    nock("http://example.com")
      .get("/good")
      .reply(
        200,
        `<html>
          <head>
            <title>Good Page Title Here</title>
            <meta name="description" content="A well-formed meta description that is long enough to pass validation checks.">
            <link rel="canonical" href="http://example.com/good">
          </head>
          <body><h1>Main Heading</h1></body>
        </html>`,
        { "content-type": "text/html" }
      );
    const issues = await crawlPageMinimal("http://example.com/good", axiosInstance);
    const critical = issues.filter((i) => i.severity === "critical");
    expect(critical.length).toBe(0);
  });
});

describe("Crawler — robots.txt respect", () => {
  it("getRobots caches and parses allow/disallow", async () => {
    nock("http://testbot.example.com")
      .get("/robots.txt")
      .reply(200, "User-agent: *\nDisallow: /private/\nAllow: /public/\n");

    const { getRobots } = await import("../src/lib/robots.js");
    const robots = await getRobots("http://testbot.example.com");

    expect(robots.isAllowed("http://testbot.example.com/public/page", "SEO-Crawler")).toBe(true);
    expect(robots.isAllowed("http://testbot.example.com/private/secret", "SEO-Crawler")).toBe(false);
  });

  it("allows everything when robots.txt is unreachable", async () => {
    nock("http://no-robots.example.com").get("/robots.txt").replyWithError("ECONNREFUSED");

    const { isAllowed } = await import("../src/lib/robots.js");
    const allowed = await isAllowed("http://no-robots.example.com/some-page", "SEO-Crawler");
    expect(allowed).toBe(true);
  });

  it("respects Crawl-delay directive", async () => {
    nock("http://slow.example.com")
      .get("/robots.txt")
      .reply(200, "User-agent: *\nCrawl-delay: 2\n");

    const { getCrawlDelay } = await import("../src/lib/robots.js");
    const delay = await getCrawlDelay("http://slow.example.com", "*");
    expect(delay).toBe(2);
  });
});
