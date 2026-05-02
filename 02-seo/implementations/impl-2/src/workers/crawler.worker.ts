/**
 * Crawler Worker — technical SEO crawl
 * - Respects robots.txt per host
 * - Rate-limits to CRAWLER_RPS_PER_HOST (default 5) using p-limit + delay
 * - Detects: 4xx, 5xx, redirects, missing title/meta, large page size
 * - Writes audit_issues to DB, updates crawl_jobs status
 */
import { Worker, type Job } from "bullmq";
import axios from "axios";
import * as cheerio from "cheerio";
import pLimit from "p-limit";
import { getRedis } from "../lib/redis.js";
import { query } from "../lib/db.js";
import { isAllowed, getCrawlDelay } from "../lib/robots.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

interface CrawlPayload {
  url: string;
  max_pages: number;
  notify_webhook?: string;
}

interface AuditIssue {
  url: string;
  issue_type: string;
  severity: "critical" | "warning" | "info";
  details: Record<string, unknown>;
}

const USER_AGENT = `SEO-Crawler/1.0 (compatible; contact: ${config.CRAWLER_CONTACT_EMAIL})`;

async function crawlPage(pageUrl: string): Promise<AuditIssue[]> {
  const issues: AuditIssue[] = [];

  let resp;
  try {
    resp = await axios.get(pageUrl, {
      headers: { "User-Agent": USER_AGENT },
      maxRedirects: 0, // detect redirects manually
      validateStatus: () => true,
      timeout: 15_000,
      maxContentLength: 5 * 1024 * 1024, // 5MB cap
    });
  } catch (err) {
    issues.push({
      url: pageUrl,
      issue_type: "request_error",
      severity: "critical",
      details: { error: String(err) },
    });
    return issues;
  }

  const status = resp.status;
  const contentLength = parseInt(String(resp.headers["content-length"] ?? "0"), 10);

  // HTTP status issues
  if (status >= 500) {
    issues.push({ url: pageUrl, issue_type: "5xx_error", severity: "critical", details: { status } });
  } else if (status >= 400) {
    issues.push({ url: pageUrl, issue_type: "4xx_error", severity: "critical", details: { status } });
  } else if (status >= 300) {
    issues.push({
      url: pageUrl,
      issue_type: "redirect",
      severity: "warning",
      details: { status, location: resp.headers["location"] },
    });
    return issues; // don't parse redirect bodies
  }

  // Page size check (> 1MB HTML is problematic)
  if (contentLength > 1_000_000) {
    issues.push({ url: pageUrl, issue_type: "large_page", severity: "warning", details: { contentLength } });
  }

  // Parse HTML
  const ct = String(resp.headers["content-type"] ?? "");
  if (!ct.includes("text/html")) return issues;

  const $ = cheerio.load(resp.data as string);

  // Title checks
  const title = $("title").first().text().trim();
  if (!title) {
    issues.push({ url: pageUrl, issue_type: "missing_title", severity: "critical", details: {} });
  } else if (title.length < 10) {
    issues.push({ url: pageUrl, issue_type: "short_title", severity: "warning", details: { title } });
  } else if (title.length > 70) {
    issues.push({ url: pageUrl, issue_type: "long_title", severity: "info", details: { title, length: title.length } });
  }

  // Meta description
  const metaDesc = $('meta[name="description"]').attr("content")?.trim() ?? "";
  if (!metaDesc) {
    issues.push({ url: pageUrl, issue_type: "missing_meta_description", severity: "warning", details: {} });
  } else if (metaDesc.length < 50) {
    issues.push({ url: pageUrl, issue_type: "short_meta_description", severity: "info", details: { metaDesc } });
  }

  // H1 check
  const h1Count = $("h1").length;
  if (h1Count === 0) {
    issues.push({ url: pageUrl, issue_type: "missing_h1", severity: "warning", details: {} });
  } else if (h1Count > 1) {
    issues.push({ url: pageUrl, issue_type: "multiple_h1", severity: "info", details: { count: h1Count } });
  }

  // Canonical
  const canonical = $('link[rel="canonical"]').attr("href");
  if (!canonical) {
    issues.push({ url: pageUrl, issue_type: "missing_canonical", severity: "info", details: {} });
  }

  // Noindex check
  const robots = $('meta[name="robots"]').attr("content") ?? "";
  if (robots.includes("noindex")) {
    issues.push({ url: pageUrl, issue_type: "noindex", severity: "info", details: { robots } });
  }

  return issues;
}

function extractLinks(html: string, baseUrl: string): string[] {
  const $ = cheerio.load(html);
  const links: string[] = [];
  const base = new URL(baseUrl);

  $("a[href]").each((_, el) => {
    try {
      const href = $(el).attr("href") ?? "";
      const resolved = new URL(href, base);
      // Only follow same-origin links
      if (resolved.origin === base.origin) {
        resolved.hash = "";
        links.push(resolved.toString());
      }
    } catch {
      // ignore malformed hrefs
    }
  });

  return [...new Set(links)];
}

async function runCrawl(job: Job<CrawlPayload>): Promise<void> {
  const { url, max_pages } = job.data;
  const jobId = job.id ?? `crawl-${Date.now()}`;

  logger.info({ jobId, url, max_pages }, "[CRAWLER] Starting crawl");

  await query(
    `UPDATE crawl_jobs SET status = 'running', started_at = NOW() WHERE job_id = $1`,
    [jobId]
  );

  const origin = new URL(url).origin;
  const crawlDelay = (await getCrawlDelay(origin, USER_AGENT)) ?? 0;
  const minDelay = Math.max(crawlDelay * 1000, 1000 / config.CRAWLER_RPS_PER_HOST);

  const visited = new Set<string>();
  const queue: string[] = [url];
  let pagesCrawled = 0;

  const limit = pLimit(config.CRAWLER_RPS_PER_HOST);

  while (queue.length > 0 && pagesCrawled < max_pages) {
    const batch = queue.splice(0, config.CRAWLER_RPS_PER_HOST);
    const tasks = batch.map((pageUrl) =>
      limit(async () => {
        if (visited.has(pageUrl)) return;
        visited.add(pageUrl);

        const allowed = await isAllowed(pageUrl, USER_AGENT);
        if (!allowed) {
          logger.debug({ pageUrl }, "[CRAWLER] Blocked by robots.txt");
          return;
        }

        const issues = await crawlPage(pageUrl);
        pagesCrawled++;

        await job.updateProgress(Math.floor((pagesCrawled / max_pages) * 100));

        // Save issues
        for (const issue of issues) {
          await query(
            `INSERT INTO audit_issues (job_id, url, issue_type, severity, details, found_at)
             VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
             ON CONFLICT DO NOTHING`,
            [jobId, issue.url, issue.issue_type, issue.severity, JSON.stringify(issue.details)]
          );
        }

        // Extract links from successful HTML pages
        let respHtml = "";
        try {
          const resp = await axios.get<string>(pageUrl, {
            headers: { "User-Agent": USER_AGENT },
            timeout: 15_000,
            maxRedirects: 5,
            validateStatus: (s) => s < 400,
          });
          respHtml = resp.data;
        } catch {
          // already captured as issue
        }

        if (respHtml) {
          const newLinks = extractLinks(respHtml, pageUrl).filter(
            (l) => !visited.has(l) && !queue.includes(l)
          );
          queue.push(...newLinks);
        }

        // Respect rate limit delay
        await new Promise((resolve) => setTimeout(resolve, minDelay));
      })
    );

    await Promise.all(tasks);

    // Update pages_crawled in DB
    await query(
      `UPDATE crawl_jobs SET pages_crawled = $1 WHERE job_id = $2`,
      [pagesCrawled, jobId]
    );
  }

  await query(
    `UPDATE crawl_jobs SET status = 'completed', completed_at = NOW(), pages_crawled = $1 WHERE job_id = $2`,
    [pagesCrawled, jobId]
  );

  logger.info({ jobId, pagesCrawled }, "[CRAWLER] Crawl completed");
}

const worker = new Worker<CrawlPayload>("crawl", runCrawl, {
  connection: getRedis(),
  concurrency: 1, // one crawl at a time per worker
});

worker.on("failed", async (job, err) => {
  logger.error({ jobId: job?.id, err }, "[CRAWLER] Job failed");
  if (job?.id) {
    await query(
      `UPDATE crawl_jobs SET status = 'failed', error_message = $1 WHERE job_id = $2`,
      [String(err), job.id]
    );
  }
});

worker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "[CRAWLER] Worker job completed");
});

logger.info("[CRAWLER] Worker started");
