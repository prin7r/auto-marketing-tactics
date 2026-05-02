# PPC / Контекстная Реклама — Libraries, APIs & Code Resources (Wave 02)

> Category: `03-ppc-contextual` | Wave 02 | Research date: April 2026

---

## Table of Contents

1. [Google Ads Official Client Libraries](#section-1--google-ads-official-client-libraries)
2. [Google Ads Scripts / Query Language](#section-2--google-ads-scripts--query-language)
3. [Яндекс.Директ API v5 + Clients](#section-3--яндексдирект-api-v5--clients)
4. [Microsoft Advertising SDKs](#section-4--microsoft-advertising-sdks)
5. [Third-party Bid Management APIs](#section-5--third-party-bid-management-apis)
6. [Feed Management Libraries](#section-6--feed-management-libraries)
7. [Attribution & Reporting Connectors](#section-7--attribution--reporting-connectors)
8. [PPC Intel / Competitive Research APIs](#section-8--ppc-intel--competitive-research-apis)
9. [Click-Fraud Protection APIs](#section-9--click-fraud-protection-apis)
10. [Code Snippets](#code-snippets)
11. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
12. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
13. [Appendix: Stats](#appendix-stats)

---

## Overview

The PPC/контекстная-реклама developer stack is organized around three **native API layers**: Google Ads API (successor to the retired AdWords API, deprecated April 2022), Яндекс.Директ API v5 (the authoritative REST/JSON/XML gateway to Russia's dominant search-ad platform), and Microsoft Advertising API (Bing Ads successor, covering Search + Audience + Shopping). Each vendor ships official client libraries covering the five or six languages used most heavily in agency/enterprise automation (Python, Java, .NET, PHP, Ruby, Node.js), and each exposes a query or scripting DSL — GAQL for Google, a SOAP-like Reports API for Яндекс.Директ, and a Bulk CSV service for Microsoft. These three layers form the authoritative foundation upon which every downstream tool is built.

The **automation substrate** sits one layer above the native APIs: bid-management SaaS vendors (Optmyzr, Marin, Skai, K50, eLama, Marilyn, Origami, Garpun, Aori and a handful of others) expose their own REST or XML-RPC APIs so that scripts can orchestrate multi-channel budget pacing and bid rules programmatically without touching each publisher's API directly. Alongside these, Google Ads Scripts offer a low-friction JavaScript DSL that runs inside the Google Ads UI itself — no OAuth plumbing, no deployment pipeline — making them the first tool of choice for agencies and freelancers who want "in-engine" automation. Feed management (Shopping/PMax asset feeds, YML feeds for Яндекс.Маркет, Merchant Center uploads) is the ecom-critical layer because Performance Max depends almost entirely on the quality and completeness of asset groups and product feeds; without a reliable feed pipeline, PMax campaigns degrade in a matter of days. Rounding out the stack are attribution/reporting connectors (Supermetrics, OWOX BI, Improvado), PPC intelligence APIs (SEMrush, SpyFu, SerpApi), and click-fraud protection services.

---

## Section 1 — Google Ads Official Client Libraries

> **Legacy note:** The Google AdWords API (v201809 and earlier) was **retired on 27 April 2022**. All references in older blog posts to `googleads.Client`, `adwords_client.GetService(...)`, and SOAP endpoints are obsolete. Use only the Google Ads API (v14–v19 as of 2026) and the libraries listed below.

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 1 | **google-ads-python** | Python 3.8+ | Google LLC | `pip install google-ads` | OAuth2 + developer token (3-tier: Test / Basic / Standard) | 15 000 ops/day on Basic; Standard tier negotiated | Full CRUD on campaigns, ad groups, ads, keywords, bidding strategies, Performance Max, conversion uploads | 2026-Q1 (v24.x active) |
| 2 | **google-ads-java** | Java 8+ / Maven | Google LLC | `com.google.api-client:google-api-client` + `google-ads-java` BOM | OAuth2 + developer token | Same 3-tier quota | Full API surface, used by large agencies | 2026-Q1 |
| 3 | **google-ads-dotnet** | .NET 6 / C# | Google LLC | `dotnet add package Google.Ads.GoogleAds` | OAuth2 + developer token | Same 3-tier quota | Agency automation on Windows/.NET stacks | 2026-Q1 |
| 4 | **google-ads-php** | PHP 7.4+ | Google LLC | `composer require googleads/google-ads-php` | OAuth2 + developer token | Same 3-tier quota | WordPress/Magento shop integrations, agency tools | 2026-Q1 |
| 5 | **google-ads-ruby** | Ruby 2.6+ | Google LLC | `gem install google-ads-googleads` | OAuth2 + developer token | Same 3-tier quota | Rails-based marketing dashboards | 2026-Q1 |
| 6 | **google-ads-node** (unofficial, google-ads-api) | Node.js / TypeScript | Opteo / community | `npm install google-ads-api` | OAuth2 + developer token | Same Google quotas apply | TypeScript-first, strong typing, used in SaaS PPC tools | 2025-2026 active |
| 7 | **google-ads-perl** (Google::Ads::GoogleAds) | Perl 5 | Google LLC | `cpan Google::Ads::GoogleAds` | OAuth2 + developer token | Same 3-tier quota | Legacy telco / adtech Perl stacks | 2025 (maintained) |
| 8 | **Google Ads Editor Bulk XML** | XML / any language | Google LLC | Downloadable tool (no install) | Google Account credentials | No programmatic rate limit (file-based) | Bulk offline edits; export/import campaigns as XML/CSV; no API token needed | 2026 |

---

## Section 2 — Google Ads Scripts / Query Language

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 9 | **Google Ads Scripts** | JavaScript (V8, ES2019 subset) | Google LLC | None — runs inside Google Ads UI (Tools → Scripts) | Google Ads session cookie; no OAuth required | 30 min execution / script; 250 000 operations / day; external fetch: 20 000 req/day | In-engine automation: bid adjustments, budget alerts, broken-link checks, N-gram analysis, label management | 2026 (actively updated) |
| 10 | **Google Ads Query Language (GAQL)** | SQL-like DSL | Google LLC | Embedded in all Google Ads API clients; also queryable via `googleads.googleapis.com/v19/customers/{id}/googleAds:search` | OAuth2 + developer token (same as API) | Counts against API quota | SELECT / FROM / WHERE / ORDER BY / LIMIT against 100+ resource types; used for reporting, campaign auditing | 2026 |
| 11 | **FreeAdWordsScripts.com community repo** | JavaScript (Google Ads Scripts) | Community (Brainlabs, Crealytics contributors) | Copy-paste into Google Ads UI | Same as Google Ads Scripts | Same limits | Pre-built scripts: Quality Score tracker, bid-by-weather, N-gram SQR, auto-negatives, budget pacing | 2025-2026 |
| 12 | **Optmyzr Script Library** | JavaScript (Google Ads Scripts) | Optmyzr Inc. | In-app (Optmyzr subscription); scripts also copy-pasteable | Optmyzr API key + Google Ads session | Combined: 30 min + Optmyzr API 1 000 req/hr | Enhanced scripts with Optmyzr optimization layer: one-click optimizations, Quality Score history, budget pacing | 2025-2026 |

---

## Section 3 — Яндекс.Директ API v5 + Clients

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 13 | **Яндекс.Директ API v5 (official REST/JSON)** | Any (HTTP) | Яндекс LLC | No install — endpoint `https://api.direct.yandex.com/json/v5/` | OAuth2 (`oauth.yandex.ru`); app token + user token; master token for agency multi-login | 5 r/s per token; 250 000 API units/day (standard); Reports: 2 reports/hr, 6 reports/day | Full CRUD: campaigns, ad groups, ads, keywords, bids, stats, audiences, retargeting, feed uploads | 2026 (v5 current; v4 sunset) |
| 14 | **Яндекс.Директ официальный PHP-клиент** | PHP 7.2+ | Яндекс LLC | `composer require yandex/api-direct-php5-lib` | OAuth2 | Same Директ limits | Official PHP wrapper — used in agency integrations, 1C-Bitrix plugins | 2025 |
| 15 | **Яндекс.Директ официальный Python-клиент** | Python 3 | Яндекс LLC | `pip install yandex-direct-client` (also available as `direct-api-python`) | OAuth2 | Same Директ limits | Official Python wrapper; async support via `aiohttp` extension | 2025 |
| 16 | **direct-api-python** (неофициальный) | Python 3 | Сообщество (kholodilov) | `pip install direct-api-python` | OAuth2 (same flow) | Same Директ limits | Cleaner Pythonic interface, context managers for batch requests, widely used in RU adtech | 2024-2025 |
| 17 | **yandex-direct-node** (неофициальный) | Node.js / TypeScript | Сообщество | `npm install yandex-direct` | OAuth2 | Same Директ limits | Node.js / TypeScript PPC automation, used with Telegraf bots for alerts | 2024 |
| 18 | **Яндекс.Директ Commander** | Desktop XML batch tool | Яндекс LLC | Downloadable app (Win/Mac) | Яндекс account login | No API rate limit (file-based) | Bulk XML import/export; useful for mass campaign creation without API plumbing | 2025 |
| 19 | **Яндекс.Аудитории API** | REST/JSON | Яндекс LLC | Endpoint `https://api.audience.yandex.com/v1/` | OAuth2 (same Яндекс token) | 100 req/min | Upload/manage custom and lookalike audiences for Директ retargeting; CRM segment sync | 2025-2026 |
| 20 | **Яндекс.Директ Reports API (Reporting Service v5)** | REST/JSON | Яндекс LLC | Same endpoint as Директ API v5 (`/json/v5/reports`) | OAuth2 | 2 reports/hr, 6/day, max 1M rows/report | Async report generation: performance, reach, budget, by goal, cross-device | 2025-2026 |

---

## Section 4 — Microsoft Advertising SDKs

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 21 | **BingAds-.NET-SDK** | .NET 6 / C# | Microsoft | `dotnet add package Microsoft.BingAds.SDK` | OAuth2 (Microsoft Identity / AAD) + developer token | 6 req/s per customer; daily call volume by tier | Full Microsoft Advertising API: campaigns, ad groups, keywords, extensions, audience, reporting | 2026 |
| 22 | **BingAds-Java-SDK** | Java 8+ / Maven | Microsoft | `com.microsoft.bingads:microsoft.bingads` | OAuth2 + developer token | Same limits | Java automation; used by large-scale agency management platforms | 2025-2026 |
| 23 | **BingAds-PHP-SDK** | PHP 7+ | Microsoft | `composer require microsoft/bingads` | OAuth2 + developer token | Same limits | PHP agency portals, WordPress plugin integrations | 2025 |
| 24 | **BingAds-Python-SDK** | Python 3 | Microsoft | `pip install bingads` | OAuth2 + developer token | Same limits | Python automation, popular for data-science-driven PPC workflows | 2025-2026 |
| 25 | **Microsoft Advertising Bulk Service (CSV)** | Any (CSV/REST) | Microsoft | No library — REST upload to `https://api.ads.microsoft.com/Api/Advertiser/CampaignManagement/v13/BulkService.svc` | OAuth2 + developer token | 60 uploads/hr, file size 100 MB | Mass campaign uploads/downloads; the fastest way to create thousands of keywords or ads | 2026 (v13 current) |
| 26 | **Microsoft Advertising Scripts** | JavaScript (similar to Google Ads Scripts) | Microsoft | In-browser editor (Tools → Scripts in Bing Ads UI) | MS Ads session | 30 min execution; 250 000 operations | In-engine automation for Microsoft Ads; script syntax mirrors Google Ads Scripts for portability | 2025-2026 |

---

## Section 5 — Third-party Bid Management APIs

### 🌍 Global Platforms

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 27 | **Optmyzr API** | REST/JSON | Optmyzr Inc. | HTTP client; no SDK package | API key (Bearer token) | 1 000 req/hr | Trigger optimization scripts, pull account health scores, push enhanced CPC suggestions | 2025-2026 |
| 28 | **Marin Software API** | REST/JSON | Marin Software Inc. | HTTP client (no official SDK) | API key + account ID | 500 req/hr | Cross-channel bid management (Google + Meta + Яндекс); programmatic budget reallocation | 2025 |
| 29 | **Skai (formerly Kenshoo) API** | REST/JSON | Skai Ltd. | HTTP client; official Python wrapper available on request | API key + secret | Negotiated (enterprise SLA) | Omnichannel bid automation: Search + Social + Retail Media | 2025-2026 |
| 30 | **Revealbot API** | REST/JSON | Revealbot | `pip install revealbot` (unofficial) or HTTP client | API key | 600 req/hr | Facebook Ads + Google Ads automated rules; integrates with Slack/Telegram alerts | 2025 |
| 31 | **Smartly.io API** | REST/JSON (limited public scope) | Smartly.io | HTTP client — endpoints under NDA for full access | OAuth2 + API key (partner-level access) | Negotiated per client | Social + Display creative automation; limited programmatic bid exposure | 2025 |

### 🇷🇺 Russian Platforms

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 32 | **K50 API** | REST/JSON | K50 (Россия) | HTTP client (documentation at api.k50.ru) | API token (в ЛК K50) | 100 req/min | Автоматические ставки по CPA/ROI, управление бюджетами Директ+Google, интеграция с колтрекингом | 2025-2026 |
| 33 | **eLama API** | REST/JSON | eLama (Россия) | HTTP client (docs: elama.ru/api) | API key (ЛК eLama) | 60 req/min | Управление кампаниями Директ+Google через единый интерфейс, отчёты, автоставки | 2025-2026 |
| 34 | **Marilyn API** | REST/JSON | Marilyn (Россия) | HTTP client (`api.marilyn.tools`) | OAuth2 + API key | 300 req/hr | Кросс-канальный биддинг, управление бюджетами, отчёты по конверсиям — agencygrade | 2025-2026 |
| 35 | **Aori API** | REST/JSON | Aori (Россия) | HTTP client (docs: aori.ru/api) | API key | 120 req/min | Автоматизация Директ: создание объявлений из фидов, управление ставками | 2024-2025 |
| 36 | **Garpun API** | REST/JSON | Garpun (Россия) | HTTP client (docs: api.garpun.com) | OAuth2 + client_id/secret | 200 req/hr | Омниканальное управление: Директ, Google Ads, myTarget, VK Реклама; DMP интеграция | 2025 |
| 37 | **Origami API** | REST/JSON + webhook | Origami (Россия) | HTTP client (`api.origami.agency`) | API token | 100 req/hr | Performance-агентская платформа: управление ставками, аналитика, автоправила | 2025 |

---

## Section 6 — Feed Management Libraries

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 38 | **google-shopping-content** (Merchant Center API v2.1) | Python / Java / PHP / .NET | Google LLC | `pip install google-api-python-client` + service `shoppingcontent` | OAuth2 (service account or user) | 25 000 req/day (free tier) | Upload/manage product feeds to Google Merchant Center; critical for Shopping + PMax campaigns | 2026 |
| 39 | **DataFeedWatch API** | REST/JSON | DataFeedWatch (now Cart.com) | HTTP client (docs: datafeedwatch.com/api) | API key | 100 req/hr | Feed transformation: map any source (CSV/XML/JSON) to Google/Яндекс/Meta schemas | 2025-2026 |
| 40 | **Channable API** | REST/JSON | Channable B.V. | HTTP client + webhooks | API token (per channel) | 1 000 req/hr | Multi-channel feed syndication (Google, Яндекс.Маркет, Amazon, Meta); rules engine | 2025-2026 |
| 41 | **Feedonomics API** | REST/JSON | Feedonomics (acquired by BigCommerce) | HTTP client | API key | Negotiated (enterprise) | Enterprise-grade feed management; Google Ads + Performance Max optimized feeds | 2025-2026 |
| 42 | **Lengow API** | REST/JSON | Lengow SAS | HTTP client (`api.lengow.com`) + Python SDK | OAuth2 | 500 req/hr | EU-focused feed distribution: Google Shopping, Amazon, Criteo, Яндекс.Маркет | 2025 |
| 43 | **GoDataFeed API** | REST/JSON | GoDataFeed (USA) | HTTP client | API key | 200 req/hr | Feed syndication to 200+ channels; Google PMax auto-optimization | 2025 |
| 44 | **Яндекс.Маркет YML feed (Python generator)** | Python / XML | Community (opensource) | `pip install yandex-yml` or custom; YML = Yandex Market Language (XML schema) | N/A — static XML file delivery over HTTPS to Яндекс.Маркет | N/A (file-based) | Generate valid YML feeds for Яндекс.Маркет: `<offer>`, `<price>`, `<picture>`, `<param>` elements; validated against Яндекс XSD | 2024-2025 |
| 45 | **Яндекс.Маркет Партнёрский API (Supplier API)** | REST/JSON | Яндекс LLC | HTTP client (`api.partner.market.yandex.ru`) | OAuth2 (Яндекс account) | 1 000 req/hr per shop | Manage offers, prices, stocks programmatically in Яндекс.Маркет; feeds not required when using API directly | 2025-2026 |

---

## Section 7 — Attribution & Reporting Connectors

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 46 | **Supermetrics API (Data Transfer)** | REST/JSON | Supermetrics Oy | HTTP client or Supermetrics connectors (Looker Studio, BigQuery) | API key + OAuth2 per source | 200 req/hr (standard plan) | Pull Google Ads, Яндекс.Директ, Meta, TikTok data into BigQuery/Looker Studio; 70+ connectors | 2025-2026 |
| 47 | **OWOX BI Pipeline (Google Ads → BigQuery)** | Cloud function / JS + SQL | OWOX Inc. | OWOX pipeline wizard (no-code) or OWOX API | OAuth2 (Google) + OWOX account | Depends on BigQuery quotas | Streaming Google Ads cost data into BigQuery; join with GA4 user-level events for ROAS attribution | 2025-2026 |
| 48 | **Improvado API** | REST/JSON | Improvado Inc. | HTTP client (`api.improvado.io`) | API key | 500 req/hr | ETL for 300+ marketing data sources → data warehouse; normalize Google Ads + Яндекс.Директ schemas | 2025-2026 |
| 49 | **Funnel.io API** | REST/JSON | Funnel AB | HTTP client (`funnel.io/api`) | API key | 1 000 req/hr (enterprise) | Marketing data hub: ingest Google Ads, Microsoft Ads, Яндекс.Директ → BI tools | 2025-2026 |
| 50 | **GA4 ↔ Google Ads Linked Audiences API** | REST/JSON (Google Analytics Data API v1 + Google Ads API) | Google LLC | `pip install google-analytics-data` + `google-ads` | OAuth2 (same as Google Ads) | Analytics Data API: 200 000 tokens/hr | Import GA4 conversion goals into Google Ads; export Google Ads click IDs into GA4 for GCLID attribution | 2026 |
| 51 | **Alytics API** | REST/JSON | Alytics (Россия) — **статус: deprecated/поглощён** | HTTP client (документация недоступна с 2024) | API key (устаревший) | N/A | Ранее: сквозная аналитика Директ + Google Ads, коллтрекинг. Сервис прекратил работу в 2024 году | **Deprecated 2024** |
| 52 | **R-Broker / rstat.ru API** | REST/JSON | rstat.ru (Россия) | HTTP client | API key | 100 req/hr | Сквозная аналитика: связка расходов Директ/Google с CRM-данными (AmoCRM, Bitrix24) | 2025 |

---

## Section 8 — PPC Intel / Competitive Research APIs

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 53 | **SEMrush API (Advertising Research endpoint)** | REST/JSON | Semrush Inc. | HTTP client (`api.semrush.com`) | API key | 10 req/s; unit-based billing | Competitor ad copy, CPC estimates, ad position history, keyword overlap — Google Ads focus | 2025-2026 |
| 54 | **SpyFu API** | REST/JSON | SpyFu (USA) | HTTP client (`api.spyfu.com`) | API key | 10 000 req/day (Pro plan) | Competitor keyword buys, ad history, budget estimates for Google Ads | 2025 |
| 55 | **SerpApi (Google Ads inline)** | REST/JSON | SerpApi LLC | `pip install google-search-results` | API key | 100 req/mo (free); pay-per-use | Scrape live Google SERP ad placements and copy without violating ToS; useful for creative research | 2025-2026 |
| 56 | **SimilarWeb Paid Search Intelligence API** | REST/JSON | SimilarWeb Ltd. | HTTP client (`api.similarweb.com`) | API key (enterprise) | Negotiated | Competitive paid search traffic estimates, keyword share-of-voice, industry benchmarks | 2025-2026 |
| 57 | **iSpionage API** | REST/JSON | iSpionage (USA) | HTTP client (`api.ispionage.com`) | API key | 200 req/hr | Google + Bing competitor ad intelligence: keywords, ad copy, landing-page history | 2024-2025 |

---

## Section 9 — Click-Fraud Protection APIs

| # | Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|------|-------------------|------------|---------|------|-------------|----------|--------------|
| 58 | **ClickCease API** | REST/JSON | ClickCease Ltd. | HTTP client (`api.clickcease.com`) | API key | 100 req/hr | Query flagged IP lists, pull click-fraud reports, push IP exclusions to Google Ads / Microsoft Ads | 2025-2026 |
| 59 | **PPC Protect API** | REST/JSON | PPC Protect Ltd. (UK) | HTTP client (`app.ppcprotect.com/api`) | API key | 500 req/hr | Real-time invalid click detection; automatic IP exclusion sync with Google Ads | 2025-2026 |
| 60 | **Fraudlogix API** | REST/JSON | Fraudlogix (USA) | HTTP client (`api.fraudlogix.com`) | API key + account ID | 1 000 req/hr | Bot/fraud scoring for display + search traffic; JSON verdicts with confidence scores | 2025 |
| 61 | **TrafficGuard API** | REST/JSON | TrafficGuard (Australia) | HTTP client (`api.trafficguard.ai`) | OAuth2 + API key | 500 req/hr | Programmatic invalid traffic detection across Google Ads, Meta, TikTok; real-time exclusion feed | 2025-2026 |

---

## Code Snippets

### 1 — GAQL query for top spending campaigns (Python)

```python
from google.ads.googleads.client import GoogleAdsClient

client = GoogleAdsClient.load_from_env()  # reads GOOGLE_ADS_* env vars
service = client.get_service("GoogleAdsService")

query = """
    SELECT campaign.name, campaign.status,
           metrics.cost_micros, metrics.clicks, metrics.impressions
    FROM campaign
    WHERE segments.date DURING LAST_30_DAYS
      AND campaign.status = 'ENABLED'
    ORDER BY metrics.cost_micros DESC
    LIMIT 20
"""
response = service.search(customer_id="123-456-7890", query=query)
for row in response:
    cost = row.metrics.cost_micros / 1_000_000
    print(f"{row.campaign.name}: ${cost:.2f} | {row.metrics.clicks} clicks")
```

### 2 — Яндекс.Директ пауза объявления (Python direct-api-python)

```python
import direct_api_python as direct

client = direct.DirectClient(token="YOUR_OAUTH_TOKEN", login="your-login")

# Suspend (pause) specific ad IDs
result = client.ads.suspend(selection_criteria={"Ids": [12345678, 87654321]})

if result.get("SuspendResults"):
    for item in result["SuspendResults"]:
        warnings = item.get("Warnings", [])
        errors   = item.get("Errors", [])
        print(f"AdId {item['Id']}: warnings={warnings} errors={errors}")
```

### 3 — Google Ads Script — bid adjustment by hour of day (JavaScript)

```javascript
function main() {
  var HOUR_MULTIPLIERS = {
    0: 0.5, 1: 0.4, 2: 0.3,  // deep night
    9: 1.2, 10: 1.3, 11: 1.3, 12: 1.2, // peak morning
    18: 1.1, 19: 1.0           // evening
  };
  var hour = new Date().getHours();
  var mult = HOUR_MULTIPLIERS[hour] || 1.0;

  var campaigns = AdsApp.campaigns()
    .withCondition("Status = ENABLED")
    .get();
  while (campaigns.hasNext()) {
    var c = campaigns.next();
    c.setAdSchedule({ bidModifier: mult });
    Logger.log("Set " + mult + " on: " + c.getName());
  }
}
```

### 4 — YML-feed generator skeleton (Python)

```python
import xml.etree.ElementTree as ET

def build_yml_feed(offers: list[dict]) -> str:
    root = ET.Element("yml_catalog", date="2026-04-18")
    shop = ET.SubElement(root, "shop")
    ET.SubElement(shop, "name").text = "Мой Магазин"
    ET.SubElement(shop, "company").text = "OOO Компания"
    ET.SubElement(shop, "url").text = "https://example.ru"
    offers_el = ET.SubElement(shop, "offers")
    for o in offers:
        offer = ET.SubElement(offers_el, "offer", id=str(o["id"]), available="true")
        ET.SubElement(offer, "url").text = o["url"]
        ET.SubElement(offer, "price").text = str(o["price"])
        ET.SubElement(offer, "currencyId").text = "RUR"
        ET.SubElement(offer, "categoryId").text = str(o["category_id"])
        ET.SubElement(offer, "picture").text = o["image_url"]
        ET.SubElement(offer, "name").text = o["name"]
    return ET.tostring(root, encoding="unicode", xml_declaration=True)
```

### 5 — Microsoft Advertising Bulk CSV upload (Python)

```python
from bingads.service_client import ServiceClient
from bingads.authorization import AuthorizationData, OAuthWebAuthCodeGrant
import csv, io

auth = AuthorizationData(
    account_id=123456789,
    customer_id=987654321,
    developer_token="YOUR_DEVELOPER_TOKEN",
    authentication=OAuthWebAuthCodeGrant(
        client_id="CLIENT_ID", client_secret="CLIENT_SECRET",
        redirection_uri="https://localhost"
    )
)
bulk_service = ServiceClient(service="BulkService", authorization_data=auth,
                              environment="production", version=13)
upload_url = bulk_service.GetBulkUploadUrl(
    ResponseMode="ErrorsAndResults",
    AccountId=auth.account_id
)
print("Upload URL:", upload_url.UploadUrl)
# POST your CSV to upload_url.UploadUrl using requests.put(...)
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Яндекс OAuth Флоу (получение токена)

Директ API использует стандарт OAuth 2.0 через `oauth.yandex.ru`:

1. **Получение кода авторизации** — перенаправьте пользователя на:
   `https://oauth.yandex.ru/authorize?response_type=code&client_id=YOUR_APP_ID`
2. **Обмен кода на токен** — POST на `https://oauth.yandex.ru/token`:
   ```
   grant_type=authorization_code
   code=<code>
   client_id=<id>
   client_secret=<secret>
   ```
3. **Результат:** `access_token` (TTL 1 год для десктопных приложений, 1 час для веб). `refresh_token` выдаётся только для web-flow с `scope=offline`.
4. **Agency master-token:** При работе с клиентскими аккаунтами агентства передаётся заголовок `Use-Operator-Units: true` и `Client-Login: <client_login>` — расход единиц идёт со счёта агентства.

### Rate Limits Директ v5

- Стандартный лимит: **5 запросов/сек** на токен.
- Дневной лимит: **250 000 API-единиц** (стандартный; может быть увеличен по заявке).
- Reports API: **2 отчёта в час, 6 отчётов в день** на аккаунт; максимальный объём — 1 млн строк на отчёт.
- При превышении — код ответа `504` (GatewayTimeout) или специфический ErrorCode `52` / `1000` в теле JSON.
- Рекомендуемая стратегия: экспоненциальный backoff с jitter, начиная с 1 сек.

### YML-Фид для Яндекс.Маркет: ключевые правила валидации

- Обязательные элементы: `<url>`, `<price>`, `<currencyId>` (RUR/USD/EUR), `<categoryId>`, `<name>` или `<model>+<vendor>`.
- `<picture>` — максимум 10 изображений на оффер; минимальный размер 200×200 px; HTTPS обязателен с 2025.
- Обновление фида: рекомендуется раз в 12–24 ч; Яндекс.Маркет кешит фид на стороне с TTL 24 ч.
- Расширение SimplifiedYML позволяет передавать параметры через `<param name="Цвет">Красный</param>` для улучшения фасетной фильтрации.
- Валидация: официальный YML-валидатор доступен в партнёрском кабинете; XSD-схема доступна по `https://partner.market.yandex.ru/resources/download/market_mixed.xsd`.

### Marilyn / K50 / eLama Интеграции

**K50:** Ключевая фича — правила автоматических ставок на основе CPA/ДРР (доля рекламных расходов). API принимает матрицу условий в JSON: `{metric: "cpa", operator: "gt", value: 500, action: "decrease_bid", amount_pct: 10}`. Интеграция с колтрекингом (Calltouch, CoMagic) через webhook.

**eLama:** Агентская платформа с единым кабинетом для Директ + Google Ads. API возвращает унифицированную схему расходов с маппингом на единую валюту. Поддерживает пополнение баланса через API (`POST /v1/finance/deposit`).

**Marilyn:** Позиционируется как enterprise-решение (Сбер, X5). Реализует концепцию «стратегий» — набор правил биддинга, применяемых одновременно к нескольким кампаниям в разных системах. API предоставляет endpoint `/v2/strategies/{id}/simulate` для backtesting стратегии на исторических данных.

---

## 🌍 Global-Market Code Deep-Dive

### Google Ads Developer Token — 3 уровня доступа

| Уровень | Квота | Получение | Ограничения |
|---------|-------|-----------|-------------|
| **Test Account** | Работает только с test manager account | Немедленно | Нет доступа к реальным аккаунтам |
| **Basic Access** | 15 000 operations/day | После заполнения формы (1–2 дня) | Ограниченный набор сервисов; нет доступа к некоторым report полям |
| **Standard Access** | Без жёсткого дневного лимита (rate-based) | После аудита использования Google (несколько недель) | Полный доступ; требует privacy review |

Получение токена: в Google Ads Manager Account → Tools → API Center. У каждого MCC-аккаунта — один developer token; он привязан к manager account, не к отдельным client accounts.

### OAuth2 Refresh Flow (Google Ads API)

Google Ads API использует offline-токены с `access_type=offline`. `access_token` живёт **3600 сек**; при истечении автоматически обновляется через `refresh_token` на `https://oauth2.googleapis.com/token`. Все официальные клиентские библиотеки делают это прозрачно. Важно: refresh_token инвалидируется при:
- Смене пароля пользователя
- Более чем 50 активных refresh_tokens на один client_id (FIFO вытеснение)
- Ручном отзыве через https://myaccount.google.com/permissions

### Performance Max API — ключевые нюансы (2025-2026)

- PMax кампании создаются через `CampaignBudget` + `Campaign` (type=`PERFORMANCE_MAX`) + `AssetGroup`.
- `AssetGroup` содержит: headline (3–15 шт.), long_headline (1–5), description (2–5), image, logo, video (optional). **Видео обязательно** для показа в YouTube-инвентаре; без него Google генерирует auto-video, качество которого ниже.
- Листинг-группы (product_group / listing_group_filter) — единственный способ ограничить, какие товары из фида участвуют в конкретном asset group.
- **Beta-нюанс:** Asset-level performance reporting (VIEW_THROUGH_CONVERSION) появился в v15 API, но требует флага `enable_asset_level_auto_created_assets` в campaign settings. В v19 (2026) — уже GA.
- Conversion upload: endpoint `ConversionUploadService.UploadClickConversions` принимает `ClickConversion` с полями `gclid`, `conversion_date_time`, `conversion_value`, `conversion_action`. Загрузка работает ретроактивно до **90 дней** от клика.

### Dev Quotas — важные лимиты (2026)

| Service | Лимит |
|---------|-------|
| GoogleAdsService.Search/SearchStream | 1 000 req/min (Standard) |
| MutateOperation | 5 000 операций/запрос (batch) |
| ConversionUploadService | 2 000 conversions/req; 16 000 req/day |
| AssetService (image upload) | 1 000 assets/day per customer |
| BudgetService | 10 000 shared budgets per account |

---

## Appendix: Stats

| Категория | Количество | OSS / Commercial | 🇷🇺 / 🌍 |
|-----------|-----------|-----------------|----------|
| Google Ads official client libs | 8 | OSS (Apache 2.0) | 🌍 |
| Google Ads Scripts / GAQL / Community | 4 | OSS + Commercial | 🌍 |
| Яндекс.Директ API + clients | 8 | Mixed (OSS unofficial + Official) | 🇷🇺 |
| Microsoft Advertising SDKs | 6 | OSS (MIT/Apache) | 🌍 |
| Third-party bid management APIs | 11 | Commercial | 🇷🇺 (6) + 🌍 (5) |
| Feed management libraries | 8 | Mixed | 🇷🇺 (2) + 🌍 (6) |
| Attribution & reporting connectors | 7 | Commercial (1 deprecated) | 🇷🇺 (2) + 🌍 (5) |
| PPC intel / competitive research | 5 | Commercial | 🌍 |
| Click-fraud protection | 4 | Commercial | 🌍 |
| **TOTAL** | **61** | OSS: ~18 / Commercial: ~43 | 🇷🇺: ~18 / 🌍: ~43 |

**Deprecated entries:** Legacy AdWords API (retired April 2022) — not included as active entries; Alytics API (defunct 2024) — included with deprecated flag (#51).

**Biggest gap identified:** Microsoft Advertising does not have a native "Scripts" editor as feature-complete as Google's (many commands are stubs); the Perl client library for Google Ads has minimal community support and should be treated as legacy. For the Russian market, there is no consolidated OSS Python SDK that covers both Яндекс.Директ v5 + Яндекс.Аудитории + Яндекс.Маркет under a single install — each requires a separate client, increasing integration friction.
