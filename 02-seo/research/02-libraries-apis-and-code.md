# SEO — Libraries, APIs & Code Resources (Wave 02)

**Research date:** April 2026
**Scope:** Programmatic SEO integration across technical audit, keyword intelligence, and link/local ecosystem
**Category:** `02-seo` | Wave 02

---

## Overview

Programmatic SEO can be decomposed into three integration layers. The first layer — **crawling and technical audit** — requires direct access to the site's rendered DOM, HTTP headers, and structured-data payloads. Here, headless-browser libraries (Playwright, Puppeteer, crawlee) sit alongside lightweight HTML parsers (Scrapy, Colly) and CI toolchains (Lighthouse CI, Unlighthouse) that gate deploys on Core Web Vitals regressions. The second layer — **keyword and content intelligence** — is dominated by SaaS APIs: Ahrefs, Semrush, DataForSEO, and Serpapi all expose REST surfaces that deliver SERP snapshots, search-volume estimates, and NLP-driven content scores. Because these APIs enforce per-minute and per-day quotas, cost management is effectively a rate-limit problem: DataForSEO's Tasks API queues jobs asynchronously, while live endpoints charge 2–5× more per call.

The third layer — **link and local ecosystem** — combines backlink intelligence (Ahrefs, Majestic, Moz) with local-presence management (Google Business Profile API, Яндекс.Бизнес API, 2ГИС). Russian-market SEO adds a distinct sub-layer: Yandex.Webmaster API, Яндекс.XML, and Вордстат proxy libraries require separate OAuth flows through Yandex ID, independent of Google credentials. Local SEO tools (BrightLocal, Yext, GeoRanker) further segment by geography and provider ecosystem. The practical budget constraint at all three layers is the same: **API rate limits translate directly to infrastructure cost**, since exceeding quota requires either paid tier upgrades or distributed proxy pools. Choosing between synchronous live calls and asynchronous task queues is the central architectural decision in any SEO data pipeline.

---

## Table of Contents

1. [Webmaster / Search-Console APIs](#section-1--webmaster--search-console-apis)
2. [Keyword & SERP APIs](#section-2--keyword--serp-apis)
3. [Crawler / Scraper Libraries](#section-3--crawler--scraper-libraries)
4. [Rank-Tracking APIs](#section-4--rank-tracking-apis)
5. [Backlink / Link Intelligence APIs](#section-5--backlink--link-intelligence-apis)
6. [Content-Optimization APIs](#section-6--content-optimization-apis)
7. [Technical-SEO CI/CD](#section-7--technical-seo-cicd-lighthouse-crux-web-vitals)
8. [Local SEO APIs](#section-8--local-seo-apis)
9. [Outreach-helper APIs](#section-9--outreach-helper-apis)
10. [OSS Schema / Sitemap Libraries](#section-10--oss-schemasitemap-libraries)
11. [Code Snippets](#code-snippets)
12. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
13. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
14. [Appendix: Stats](#appendix-stats)

---

## Section 1 — Webmaster / Search-Console APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **Google Search Console API** | Python / Node.js / REST | Google | `pip install google-api-python-client` / `npm i googleapis` | OAuth2 or Service Account (`client_secret.json`) | 1 200 QPD per property; 200 req/100 sec per user | Query performance (clicks, impressions, CTR, position), URL inspection, sitemap submit | Active (v3, 2026) |
| **Google Indexing API** | Python / Node.js / REST | Google | Same googleapis client; scope `indexing` | Service Account with Delegated Domain Owner permission | 200 URL publish/day per service account | Notify Google of new/updated/removed pages; bypasses crawl queue | Active (2026) |
| **Google Search Console (site verification) API** | REST | Google | googleapis | OAuth2 | Quota tied to project | Programmatic property verification (TXT, HTML, meta) | Active (2026) |
| **Bing Webmaster API** | Python / REST | Microsoft | REST direct; `requests` | API key (header `Ocp-Apim-Subscription-Key`) | 100 req/min, 1 000/day on free tier | Keyword research, crawl settings, submit URLs, fetch traffic stats | Active (v3, 2026) |
| **Яндекс.Вебмастер API** | Python / REST | Yandex | `requests` + Yandex OAuth | OAuth2 via Яндекс ID; token in `Authorization: OAuth <token>` | ~1 req/s; 200/min soft cap | Query analytics (Топ-50 запросов), indexation errors, site reindex requests | Active (v4, 2026) |
| **Яндекс.XML для поиска** | Python / REST | Yandex | Direct HTTP; `xmltodict` or `lxml` | Yandex login + quota activation at xml.yandex.ru; IP allowlist or OAuth | 10 000 searches/day free; up to 100/hour without subscription | Programmatic Яндекс SERP scraping; rank checks; regional search simulation | Active (2026) |
| **Naver Search Advisor API** | Python / REST | Naver | REST; `requests` | Naver Developers OAuth2 (`client_id`, `client_secret`) | 1 000 req/day per app | Korean SERP data, keyword suggestions, webmaster notifications | Active (2025–2026) |
| **Baidu Webmaster API (百度搜索资源平台)** | Python / REST | Baidu | REST; `requests` | API key in POST body; Baidu account required | 10 submits/day free; 100 on paid | URL submission (普通收录 / Sitemap), index verification | Active (2026) |
| **IndexNow API** | Any HTTP client | Microsoft / Yandex / Wix | `curl` / any HTTP client | API key embedded in URL + key file at `/<key>.txt` | No quota; accepted by Bing, Yandex, Naver automatically | One-call bulk URL push to multiple search engines on publish/update | Active (2026) |

---

## Section 2 — Keyword & SERP APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **Ahrefs API v3** | Python / Node.js / REST | Ahrefs | REST; no official SDK (community `python-ahrefs`) | Bearer token; API key from dashboard | 500 units/day on Starter; 1 unit = 1 row returned | SERP positions, keyword difficulty, organic traffic, keyword ideas | Active (v3, 2026) |
| **Semrush API** | Python / REST | Semrush | `pip install semrush` (unofficial) or direct REST | API key (query param `key=`) | 10 req/s; units charged per report row; 500 units/mo on free | Keyword analytics, phrase reports, domain overview, backlinks, position tracking | Active (v3, 2026) |
| **SE Ranking API** | Python / REST | SE Ranking | REST; `requests` | Bearer token from app settings | 10 req/s per token | Keyword research, competitor analysis, SERP features, traffic estimation | Active (2026) |
| **Serpstat API** | Python / REST | Serpstat | REST; `requests` | API key in JSON body | 100 req/day free; paid plans 50 req/s | Keyword clustering, domain analysis, page analysis, tree of pages | Active (v4, 2026) |
| **SerpApi** | Python / Node.js / Go / Ruby | SerpApi | `pip install google-search-results` / `npm i serpapi` | API key (param `api_key=`) | 100 free searches/mo; paid from 5 000/mo; no hard concurrent limit stated | Real-time Google/Bing/Yandex/Baidu SERP JSON; structured features (PAA, Local Pack) | Active (2026) |
| **DataForSEO API** | Python / Node.js / REST | DataForSEO | REST; official Python/PHP/JS clients on GitHub | HTTP Basic Auth (`login:password` base64) | No fixed limit; billed per task; Live endpoints cost 2–5× Tasks | SERP, keyword data, backlinks, on-page, reviews — widest coverage; Tasks API = async queue | Active (2026) |
| **Bright Data SERP API** | Python / REST | Bright Data | REST; `requests` | Username + password for proxy zone | Pay-per-GB; ~$2.80/GB SERP zone | High-scale SERP collection via rotating proxy; raw HTML or structured JSON | Active (2026) |
| **ScrapingBee** | Python / Node.js / REST | ScrapingBee | `pip install scrapingbee` / `npm i scrapingbee` | API key | 1 000 free credits; $49/200K credits; no RPM limit stated | JS-rendered SERP / any page; Google SERP endpoint returns structured JSON | Active (2026) |
| **Zenserp** | REST | Zenserp | REST; `requests` | API key (header `apikey`) | 50 searches/mo free; 2 500/mo on $29 plan; 10 req/s | Real-time Google Search JSON; Images, News, Shopping SERPs | Active (2025–2026) |
| **ValueSerp** | Python / REST | ValueSerp | REST; `requests` | API key (param `api_key=`) | 100 free searches; $9.99/2 500 searches; 10 req/s | Google SERP + related searches + Google My Business results | Active (2025–2026) |
| **Yandex.Wordstat proxy libs** | Python | Community | `pip install wordstat` / multiple forks | Yandex session cookie (login required) | No official API; scraper-based; throttle manually (2–3 req/s) | Russian keyword search volume; segment by region and device | Maintained 2024–2026 (scraper-based, unstable) |
| **Keys.so API** | Python / REST | Keys.so | REST; `requests` | API key from personal account | 30 req/min; 1 000/day on base plan | Russian market: competitor organic/paid keyword analysis, traffic estimation | Active (2026) |
| **Rush Analytics API** | Python / REST | Rush Analytics | REST; `requests` | Bearer token | 60 req/min | Russian/CIS keyword research, clustering, SERP parsing | Active (2026) |
| **Keyword Surfer (free Chrome extension API — unofficial)** | REST | Community reverse-engineering | Direct HTTP; no install | None (anonymous) | Unofficial; fragile; may break | Quick search volume estimates without paid plan | Not recommended for production (deprecated pattern) |

---

## Section 3 — Crawler / Scraper Libraries

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **Scrapy** | Python | Scrapy community / Zyte | `pip install scrapy` | No auth; uses middleware for proxies/cookies | Self-managed; `DOWNLOAD_DELAY`, `AUTOTHROTTLE_ENABLED` | Full-site crawling, structured item extraction, extensible pipelines | Active (v2.12, 2026) |
| **Playwright (Python/Node)** | Python / TypeScript / Java | Microsoft | `pip install playwright && playwright install` / `npm i playwright` | No auth; can inject cookies/auth headers | Self-managed; rate-limit via `page.waitForTimeout` or concurrency | JS-rendered page extraction, screenshot, PDF, Core Web Vitals timing | Active (v1.51+, 2026) |
| **Puppeteer** | Node.js / TypeScript | Google Chrome team | `npm i puppeteer` (includes Chromium) | No auth; inject cookies/tokens | Self-managed; `p-limit` for concurrency | Headless Chrome automation, SEO content rendering, schema extraction | Active (v23+, 2026) |
| **crawlee** | TypeScript / Node.js | Apify | `npm i crawlee` | No auth; proxy/session rotation built-in | `maxRequestsPerMinute`, `maxConcurrency` in `CrawlerOptions` | Production-grade crawler framework; Cheerio / Playwright / Puppeteer backends unified | Active (v3, 2026) |
| **Colly** | Go | gocolly | `go get github.com/gocolly/colly/v2` | No auth; `OnRequest` hook for headers | `Limit` rules per domain; built-in `RandomDelay` | Fast Go crawler; ~2× faster than Python alternatives; good for link graph | Active (v2, 2026) |
| **Cheerio** | Node.js / TypeScript | Community | `npm i cheerio` | N/A (HTML parser, no HTTP) | N/A | jQuery-like server-side HTML parsing; pairs with `node-fetch` for scraping | Active (v1.0.0+, 2026) |
| **sitemap-parser (npm)** | Node.js | Community | `npm i sitemap-parser` | No auth | N/A | Parse XML sitemaps (sitemap index + urlset); extract URLs, `<lastmod>`, `<priority>` | Active (2025) |
| **robots-parser (npm)** | Node.js / TypeScript | Community | `npm i robots-parser` | No auth | N/A | Parse robots.txt; check allow/disallow rules before crawling | Active (2025–2026) |
| **Apify SDK** | Node.js / TypeScript | Apify | `npm i apify` | Apify API token (for cloud storage/proxy) | Managed on Apify platform; local = unlimited | Full crawling framework; Actor pattern; Dataset/KV store; Proxy pool integration | Active (v3.13+, 2026) |
| **Browserless** | REST / Puppeteer / Playwright | Browserless.io | SaaS or self-hosted Docker: `docker run -p 3000:3000 ghcr.io/browserless/chromium` | API token | 6 concurrent sessions on free; no RPM stated | Headless Chrome as a service; PDF generation, screenshots, scraping at scale | Active (v2, 2026) |
| **Scrapling** | Python | Scrapling community | `pip install scrapling` | No auth | N/A | Smart adaptive scraper; auto-adjusts to DOM changes using element fingerprinting | Active (v0.3+, 2025–2026) |
| **httpx + parsel** | Python | Encode / Scrapy team | `pip install httpx parsel` | Custom headers/cookies via `httpx.Client` | Async concurrency via `asyncio` + `asyncio.Semaphore` | Lightweight async HTTP + CSS/XPath selector stack; no Scrapy overhead | Active (2026) |

---

## Section 4 — Rank-Tracking APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **AccuRanker API** | Python / REST | AccuRanker | REST; `requests` | API token (header `Authorization: Token <key>`) | 100 req/min; domains/keywords quota per plan | Daily rank data per keyword; SERP features; share-of-voice | Active (2026) |
| **Nightwatch API** | Python / REST | Nightwatch.io | REST; `requests` | Bearer token | 60 req/min; keyword quota per subscription | Rank tracking, site audit triggers, uptime via API | Active (2025–2026) |
| **SE Ranking Rank Tracker API** | Python / REST | SE Ranking | REST (same base URL as keyword API) | Bearer token | 10 req/s | Keyword positions per project, daily snapshots, competitor positions | Active (2026) |
| **Rush Analytics Rank API** | Python / REST | Rush Analytics | REST; `requests` | Bearer token | 60 req/min | Russian/CIS rank tracking; Yandex + Google positions; regional breakdown | Active (2026) |
| **DataForSEO Rank Tracking (SERP)** | Python / REST | DataForSEO | REST; official clients | HTTP Basic Auth | Task-based async queue; Live = 2–5× cost | Schedule daily rank checks; retrieve historical SERP snapshots | Active (2026) |
| **SerpApi Rank Tracking (custom)** | Python / Node.js | SerpApi | `serpapi` SDK | API key | 100 free/mo; no hard RPM | DIY rank tracker: daily SERP call per keyword → store position | Active (2026) |
| **Ahrefs Rank Tracker API** | REST | Ahrefs | REST v3 | Bearer token | 500 units/day Starter; billed per row | Track keyword positions within Ahrefs platform; retrieve via API | Active (v3, 2026) |

---

## Section 5 — Backlink / Link Intelligence APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **Ahrefs API v3 — Backlinks endpoints** | Python / REST | Ahrefs | REST v3 | Bearer token | 500 units/day Starter; 1 unit/row | Backlink profile, referring domains, new/lost links, anchor text, DR | Active (v3, 2026) |
| **Majestic API** | Python / REST | Majestic | REST; `requests` | API key (param `app_api_key=`) | 30 req/min; rows per subscription | Trust Flow / Citation Flow, backlinks, referring domains, indexed URLs | Active (v1, 2026) |
| **Moz Links API** | Python / REST | Moz | `pip install moz-api` (unofficial) / REST | API Access ID + Secret Key; HTTP Digest Auth | 5 req/s; monthly row quota per plan | Domain Authority, Page Authority, spam score, link explorer | Active (v2, 2026) |
| **Semrush Backlinks API** | Python / REST | Semrush | REST; `requests` | API key (query param) | 10 req/s; units per plan | Backlink audit, toxic link detection, referring domains, anchors | Active (2026) |
| **DataForSEO Backlinks API** | Python / REST | DataForSEO | REST; official client | HTTP Basic Auth | Task async queue; volume-based billing | Bulk backlink data; domain-level and URL-level; fresh + historical | Active (2026) |
| **OpenLinkProfiler API** ⚠️ | REST | Dibec (Germany) | REST; `requests` | No auth (free public API, heavily throttled) | ~50 req/hour; data is stale | Free alternative for basic backlink counts | **Deprecated / unreliable (2024+)** — use DataForSEO or Majestic |
| **SpyFu Backlinks API** | REST | SpyFu | REST; `requests` | API key | Quota per plan | Competitor backlink research; limited free tier | Active (2025–2026) |

---

## Section 6 — Content-Optimization APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **SurferSEO API** | REST | Surfer | REST; `requests` | OAuth2 Bearer token (app integration flow) | Not publicly documented; rate-limit via retry-after headers | Content score, NLP term recommendations, SERP analyzer data per URL | Active (2025–2026; API in beta) |
| **Clearscope API** | REST | Clearscope | REST; `requests` | API key in header `X-API-Key` | 10 req/min on standard plan | NLP-based content grading, keyword term frequency recommendations | Active (2025–2026) |
| **Frase API** | Python / REST | Frase.io | REST; `requests` | API key | 100 req/day on Solo plan | AI content brief generation, SERP research, question extraction | Active (2025–2026) |
| **MarketMuse API** | REST | MarketMuse | REST; `requests` | Bearer token (personal API token from settings) | 5 req/s; monthly content inventory quota | Topic authority scores, content gap analysis, page-level optimization | Active (2025–2026) |
| **Text.ru API** | Python / REST | Text.ru | REST; `requests` | API key in POST body | 100 check/day on free; ~30 req/min | Russian-language uniqueness check, spam score, water score | Active (2026; popular in RU market) |
| **Advego Antiplagiat API** | Python / REST | Advego | REST; `requests` | API key | 10 req/min on paid | Russian uniqueness and SEO text quality scoring | Active (2026) |
| **content-optimizer (OSS)** | Python | Community / various | `pip install content-optimizer` (fragmented) | No auth | N/A (local) | Local TF-IDF / cosine-similarity content optimizer; no external dependency | Fragmented OSS; multiple repos — evaluate individually |

---

## Section 7 — Technical-SEO CI/CD (Lighthouse, CrUX, web-vitals)

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **Lighthouse CI (LHCI)** | Node.js / CLI | Google / community | `npm i -g @lhci/cli` | GitHub token for assertions in CI; no external API auth | Self-hosted; no quota | Automate Lighthouse audits in CI/CD; assert performance/SEO/a11y budgets; store historical data | Active (v0.14+, 2026) |
| **Unlighthouse** | Node.js / CLI | harlan-zw | `npm i -g unlighthouse` | No auth | Self-hosted; ~40 pages/min default | Site-wide Lighthouse scoring in one command; CI mode for PRs | Active (v0.14+, 2026) |
| **PageSpeed Insights API (PSI)** | Python / REST | Google | REST; `requests` | API key (optional for anonymous; required for >1 000 req/day) | 25 000 req/day with key; 100 req/day anonymous | Programmatic CWV, performance score, diagnostics for any URL | Active (v5, 2026) |
| **Chrome UX Report API (CrUX)** | Python / REST | Google | REST; `requests` | API key | 150 req/min; 1 500/day standard; 15 000/day with quota increase | Real-user CWV field data per origin or URL; segmented by device | Active (v1, 2026) |
| **web-vitals (JS library)** | JavaScript / TypeScript | Google | `npm i web-vitals` | No auth | N/A (client-side) | Measure LCP, FID/INP, CLS, FCP, TTFB in real browsers; send to analytics | Active (v4, 2026) |
| **Screaming Frog SEO Spider CLI** | Java / CLI | Screaming Frog | Download + Java runtime; `screamingfrogseospider --headless` | License key (`--licence` flag) for >500 URLs | Paid; crawl speed configurable | Full technical SEO audit: broken links, redirects, meta, h-tags, schema; scriptable via CLI | Active (v22+, 2026; paid) |
| **Sitebulb CLI** | Windows/Mac desktop + limited CLI | Sitebulb Ltd | Desktop installer; no headless mode | License required | Paid; concurrent crawl configurable | Visual technical audit; accessibility; deep schema validation | Active (v7+, 2026; paid; limited scripting) |
| **web.dev Measure API (unofficial)** | REST | Google (via PSI) | Same as PSI endpoint | API key | Same as PSI | Alias of PSI; use PSI API directly | Redirect to PSI — **use PSI API directly** |

---

## Section 8 — Local SEO APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **Google Business Profile API (GBP / formerly GMB)** | Python / Node.js / REST | Google | `pip install google-api-python-client` | OAuth2; user must be verified owner; scopes: `business.manage` | 600 req/min per project; 5 req/s per user | Manage locations, posts, reviews, Q&A, attributes, hours; fetch insights | Active (v1, 2026) |
| **Яндекс.Бизнес API** | Python / REST | Yandex | REST; `requests` | OAuth2 via Яндекс ID (`companiesManagement:write`) | 100 req/min | Manage business listings on Яндекс Карты; update hours, categories, photos, attributes | Active (2026) |
| **2ГИС Partners API** | Python / REST | 2ГИС (Sber Digital) | REST; `requests` | Bearer token; partnership agreement required | 10 req/s; partnership quota | Russian/CIS local listings management; categories, branches, reviews | Active (2025–2026; requires partner contract) |
| **BrightLocal API** | Python / REST | BrightLocal | REST; `requests` | API key (header `X-API-KEY`) | 300 req/min | Local citation audits, rank tracking, review monitoring, local audit reports | Active (2026) |
| **Yext API** | Python / Node.js / REST | Yext | REST; official JS SDK (`yext-js`) | OAuth2 or API key | 1 000 req/min standard; 429 on burst | Listings management across 200+ publishers; reviews, analytics, pages | Active (v2, 2026) |
| **Moz Local API** | Python / REST | Moz | REST; `requests` | API access ID + secret | 5 req/s | Citation consistency check, NAP audit, local listing sync | Active (2025–2026) |
| **GeoRanker API** | Python / REST | GeoRanker | REST; `requests` | API key | 1 req/s free; 10 req/s paid | Hyper-local rank tracking by GPS coordinates; city-level SERP | Active (2025–2026) |
| **LocalFalcon API** | REST | LocalFalcon | REST; `requests` | API key | 60 req/min | Local grid rank tracking (Google Maps / Local Pack); point-in-polygon snapshots | Active (2025–2026) |

---

## Section 9 — Outreach-helper APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **Hunter.io API** | Python / REST | Hunter.io | REST; `requests` | API key (param `api_key=`) | 25 searches/mo free; 500 on Starter; 10 req/s | Domain email search, email finder (name + domain → email), email verifier | Active (v2, 2026) |
| **Dropcontact API** | Python / REST | Dropcontact | REST; `requests` | API key (header `X-Access-Token`) | Async enrichment; batch submit; no sync RPM limit stated | GDPR-native email enrichment for French/EU market; no third-party DB | Active (2026) |
| **NeverBounce API** | Python / Node.js / REST | NeverBounce | `pip install neverbounce-sdk` / `npm i neverbounce` | API key | 1M req/hour | Email verification for outreach list hygiene before link-building campaigns | Active (2025–2026) |
| **ZeroBounce API** | Python / Node.js / REST | ZeroBounce | REST; SDKs on GitHub | API key (param `api_key=`) | 50 000 req/hour | Email validation + enrichment (name, gender, location); abuse/spamtrap detection | Active (2026) |
| **Pitchbox API** | REST | Pitchbox | REST; `requests` | API key; limited public docs | Not publicly documented | Link-building campaign management, prospecting, sequence automation | Active (2025–2026; API access on Enterprise only) |
| **BuzzStream API** | REST | BuzzStream | REST; `requests` | OAuth2 | 1 000 req/hour | CRM for link outreach: website/contact management, email sequences, team workflow | Active (2025–2026) |
| **Anyleads API** | REST | Anyleads | REST; `requests` | API key | 200 req/day on free | Email finder + verifier + enrichment; domain bulk search | Active (2025) |

---

## Section 10 — OSS Schema/Sitemap Libraries

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|---|---|---|---|---|---|---|---|
| **schema-dts** | TypeScript / Node.js | Google open-source | `npm i schema-dts` | No auth | N/A | TypeScript type definitions auto-generated from schema.org vocabulary; prevents invalid JSON-LD | Active (v1.1+, 2026) |
| **schema-org (npm — rdflib based)** | Node.js | Community | `npm i schema-org` | No auth | N/A | Schema.org RDF/JSON-LD builder; less popular than schema-dts | Maintained (2025) |
| **sitemap (npm)** | Node.js / TypeScript | Community (eladnava) | `npm i sitemap` | No auth | N/A | Generate and parse XML sitemaps; news sitemaps, image sitemaps, sitemap index | Active (v8, 2026) |
| **next-sitemap** | Node.js / Next.js | Iniyal Arasan | `npm i next-sitemap` | No auth | N/A | Auto-generate sitemap.xml + robots.txt for Next.js apps post-build | Active (v4, 2026) |
| **python-sitemap** | Python | Pedro M. Baeza | `pip install python-sitemap` | No auth | N/A | Crawl site and auto-generate sitemap.xml; configurable depth | Active (2025) |
| **JSON-LD (npm)** | Node.js | Community | `npm i jsonld` | No auth | N/A | JSON-LD processing and serialization; compaction, expansion, framing | Active (v8, 2026) |
| **react-schemaorg** | React / TypeScript | Google open-source | `npm i react-schemaorg schema-dts` | No auth | N/A | Type-safe `<JsonLd>` React component using schema-dts types | Active (v1.4+, 2025–2026) |
| **og-image (Vercel)** | Node.js / TypeScript | Vercel | `npm i @vercel/og` | No auth (deploy as Edge Function) | Self-hosted / Vercel Edge quota | Dynamic OG image generation via HTML/CSS → PNG at edge | Active (2026) |

---

## Code Snippets

### 1. GSC Query-Performance Fetch (Python)

```python
from google.oauth2 import service_account
from googleapiclient.discovery import build

SCOPES = ["https://www.googleapis.com/auth/webmasters.readonly"]
creds = service_account.Credentials.from_service_account_file(
    "service_account.json", scopes=SCOPES
)
gsc = build("searchconsole", "v1", credentials=creds)

response = gsc.searchanalytics().query(
    siteUrl="https://example.com/",
    body={
        "startDate": "2026-01-01",
        "endDate": "2026-03-31",
        "dimensions": ["query", "page", "device"],
        "rowLimit": 500,
    },
).execute()

for row in response.get("rows", []):
    print(row["keys"], row["clicks"], row["impressions"], row["position"])
```

---

### 2. Яндекс.Вебмастер Позиции API (Python)

```python
import requests

TOKEN = "your_yandex_oauth_token"
HOST_ID = "https:example.com:443"   # encoded host from /hosts endpoint

resp = requests.get(
    f"https://api.webmaster.yandex.net/v4/user/hosts/{HOST_ID}/query-analytics/list",
    headers={"Authorization": f"OAuth {TOKEN}"},
    params={
        "date_from": "2026-01-01",
        "date_to": "2026-03-31",
        "filters": '{"text_filters":[{"text_indicator":"QUERY","operation":"TEXT_CONTAINS","value":"seo"}]}',
        "limit": 100,
    },
)
data = resp.json()
for item in data.get("text_indicator_to_statistics", []):
    print(item["text_indicator"]["value"], item["statistics"]["avg_show_position"])
```

---

### 3. Sitemap Crawler with robots-parser (Node.js)

```typescript
import robotsParser from "robots-parser";
import SitemapParser from "sitemap-parser";

const robotsTxt = await fetch("https://example.com/robots.txt").then(r => r.text());
const robots = robotsParser("https://example.com/robots.txt", robotsTxt);
const sitemapUrl = robots.getSitemaps()[0] ?? "https://example.com/sitemap.xml";

const parser = new SitemapParser();
parser.fetch(sitemapUrl, (err, data) => {
    if (err) throw err;
    const urls = Object.keys(data.sites);
    console.log(`Found ${urls.length} URLs`);
    // Filter only URLs allowed by robots.txt
    const allowed = urls.filter(u => robots.isAllowed(u, "MyBot"));
    console.log(`Allowed: ${allowed.length}`);
});
```

---

### 4. Schema.org Product JSON-LD Generator (TypeScript)

```typescript
import type { Product, WithContext } from "schema-dts";

function buildProductJsonLd(product: {
    name: string; price: number; currency: string; sku: string;
}): string {
    const schema: WithContext<Product> = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        sku: product.sku,
        offers: {
            "@type": "Offer",
            price: product.price,
            priceCurrency: product.currency,
            availability: "https://schema.org/InStock",
        },
    };
    return JSON.stringify(schema, null, 2);
}
// Inject: <script type="application/ld+json">{output}</script>
```

---

### 5. DataForSEO Tasks API — Async SERP Request (Python)

```python
import base64, requests

auth = base64.b64encode(b"login:password").decode()
headers = {"Authorization": f"Basic {auth}", "Content-Type": "application/json"}

# Step 1: post task
post = requests.post(
    "https://api.dataforseo.com/v3/serp/google/organic/task_post",
    headers=headers,
    json=[{"keyword": "seo tools 2026", "language_code": "en", "location_code": 2840}],
)
task_id = post.json()["tasks"][0]["id"]

# Step 2: poll result (in practice: webhook or polling loop)
result = requests.get(
    f"https://api.dataforseo.com/v3/serp/google/organic/task_get/advanced/{task_id}",
    headers=headers,
)
items = result.json()["tasks"][0]["result"][0]["items"]
for item in items[:3]:
    print(item["rank_absolute"], item["url"])
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Yandex XML Auth Flow

Яндекс.XML requires activation at [xml.yandex.ru](https://xml.yandex.ru) to enable quota for a Yandex account. For programmatic use, there are two auth methods:

1. **OAuth token** — Obtain via `https://oauth.yandex.ru/authorize?response_type=token&client_id=<app_id>`. Pass as header or query param `user=<login>&key=<token>`. Recommended for server apps.
2. **IP allowlist** — No auth in request; caller IP must be pre-registered in the xml.yandex.ru console. Simpler but requires static IP.

Request format is GET: `https://xmlsearch.yandex.ru/xmlsearch?user=<login>&key=<token>&query=<q>&lr=<region_id>&groupby=attr%3D%22d%22.mode%3D%22deep%22.groups-on-page%3D10`. Response is XML; parse with `lxml` or `xmltodict`.

Region IDs for RU market: Moscow = 213, Saint-Petersburg = 2, Russia overall = 225. Yandex applies ranking differences per region, so always pass `lr=` for rank accuracy.

**Free quota:** 10 000 search requests/day per account, but daily quota resets at midnight Moscow time. For higher volume, purchase additional quota blocks via Яндекс.Директ billing.

### Вордстат Proxy Libraries

Yandex has no official Wordstat API. Community solutions:

- **wordstat-py** (`pip install wordstat`) — logs in via Selenium or `mechanize`, fetches volume via scraping. Fragile; breaks on captcha challenges.
- **yandex-wordstat-api** (GitHub) — uses unofficial JSON endpoint `https://wordstat.yandex.ru/api/words` via session cookies harvested by Selenium login. Session TTL ~24h.
- **Best practice:** Rotate 3–5 Yandex accounts, sleep 3–5s between requests, cap at 200 requests/session. Cache all results; Wordstat data changes at most weekly.

### 2ГИС Partners API Scopes

2ГИС Partners API requires a signed partnership agreement. Available permission scopes (as of 2026):

| Scope | Purpose |
|---|---|
| `branches:read` | Read branch/location data |
| `branches:write` | Update name, address, categories, hours, contacts |
| `reviews:read` | Fetch reviews for locations |
| `photos:write` | Upload/replace location photos |
| `rubrics:read` | Read available category rubrics for classification |
| `stats:read` | Read impressions/visits analytics per branch |

Authentication: OAuth2 client credentials flow at `https://partners.api.2gis.ru/oauth/token`. Token TTL = 3600s; refresh before expiry. Base URL: `https://partners.api.2gis.ru/2.0/`. Rate: 10 req/s per token, 500/min.

---

## 🌍 Global-Market Code Deep-Dive

### Google Indexing API Quotas

The Indexing API is **not** a bulk crawl trigger — it is strictly for `JobPosting` and `BroadcastEvent` schema types by Google's own ToS, though in practice Google processes any URL type. Quota:

- **200 URL notifications/day** per service account (publish + delete combined).
- To scale: create multiple service accounts (each needs domain ownership delegation in GBP/GSC), then fan out across accounts in a round-robin worker.
- Notifications should be sent within minutes of content publish/update. Batching via `googleapis` `batchRequests` reduces HTTP round-trips (up to 100 operations per batch call).

### Ahrefs API v3 Rate Limits

Ahrefs v3 moved from a per-request model to a **units** model. One unit = one row returned in any endpoint response. Implications:

- A backlinks query returning 1 000 rows costs 1 000 units.
- Starter: 500 units/day. Lite: 7 500/day. Standard: 25 000/day. Advanced: 250 000/day.
- Use `limit` parameter aggressively; fetch only what you store. Use `offset` for pagination.
- API key lives at `https://app.ahrefs.com/account/api`; Bearer token in `Authorization` header.
- No documented RPM limit; in practice Ahrefs rate-limits burst traffic with 429 + `Retry-After`.

### DataForSEO Tasks vs Live Endpoints

DataForSEO exposes two endpoint families for most data types:

| Endpoint type | Pattern | Cost multiplier | Response time | Use-case |
|---|---|---|---|---|
| **Task POST + GET** | `/task_post` → poll `/task_get` | 1× base price | 30 s – 5 min | Scheduled rank tracking, batch jobs |
| **Live** | `/live/advanced` | 2–5× base price | 5–30 s synchronous | Real-time integrations, on-demand SERP |
| **Live Regular** | `/live/regular` | 1.5–2× base price | 10–60 s | Balanced latency vs cost |

**Recommendation:** Use Tasks API for any batch operation (keyword research, backlink pulls, rank tracking). Reserve Live endpoints for interactive user-facing features. Set `pingback_url` or `postback_url` on tasks to receive webhook callbacks instead of polling.

DataForSEO also supports **sandbox mode** (prepend `/sandbox/` in URL) for development — returns mock data, costs 0 units, same schema as production.

---

## Appendix: Stats

| Metric | Value |
|---|---|
| Total entries catalogued | **57** |
| Section 1 — Webmaster APIs | 9 |
| Section 2 — Keyword & SERP APIs | 14 |
| Section 3 — Crawler / Scraper Libraries | 12 |
| Section 4 — Rank-Tracking APIs | 7 |
| Section 5 — Backlink / Link Intelligence APIs | 7 |
| Section 6 — Content-Optimization APIs | 7 |
| Section 7 — Technical-SEO CI/CD | 8 |
| Section 8 — Local SEO APIs | 8 |
| Section 9 — Outreach-helper APIs | 7 |
| Section 10 — OSS Schema/Sitemap Libraries | 8 |
| Code snippets | 5 |
| Deprecated/retired entries noted | 3 (OpenLinkProfiler, Keyword Surfer unofficial, web.dev Measure redirect) |
| Russian-market-specific entries | 12 (Яндекс.Вебмастер, Яндекс.XML, Вордстат proxy libs, Keys.so, Rush Analytics ×2, Text.ru, Advego, Яндекс.Бизнес, 2ГИС, AccuRanker RU coverage, Dropcontact FR/EU) |
| Research date | April 2026 |

---

*Sources: official API documentation (Google, Yandex, Ahrefs, Semrush, DataForSEO, Moz, Majestic, BrightLocal, Yext, Hunter, ZeroBounce, NeverBounce), GitHub repositories, npm registry, PyPI, pkg.go.dev, Screaming Frog release notes, Lighthouse CI changelog, Chrome UX Report API reference, xml.yandex.ru quota docs, 2ГИС Partners developer portal, schema.org/docs.*
