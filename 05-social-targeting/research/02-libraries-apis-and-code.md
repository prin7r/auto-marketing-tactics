# Таргетированная Реклама (соцсети) — Libraries, APIs & Code Resources (Wave 02)

> Category: `05-social-targeting` | Wave 02 | Research date: April 2026

---

## Table of Contents

1. [Overview](#overview)
2. [Section 1 — Meta Marketing API + SDKs](#section-1--meta-marketing-api--sdks)
3. [Section 2 — Meta Audiences / CAPI Libraries](#section-2--meta-audiences--capi-libraries)
4. [Section 3 — LinkedIn Marketing API + Unofficial Tooling](#section-3--linkedin-marketing-api--unofficial-tooling)
5. [Section 4 — VK Реклама + myTarget APIs](#section-4--vk-реклама--mytarget-apis)
6. [Section 5 — Telegram Ads + adjacent Bot API](#section-5--telegram-ads--adjacent-bot-api)
7. [Section 6 — Cross-Platform Automation APIs](#section-6--cross-platform-automation-apis)
8. [Section 7 — Pixel / Mobile SDKs](#section-7--pixel--mobile-sdks)
9. [Code Snippets](#code-snippets)
10. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
11. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
12. [Appendix: Stats](#appendix-stats)

---

## Overview

The **Meta Marketing API** (formerly Facebook Marketing API) is the most extensive social advertising API ecosystem in existence: it spans campaign management, audience building, conversion tracking, and creative delivery across Facebook, Instagram, Messenger, and WhatsApp, with official SDKs in Python, Node.js, PHP, Java, and Ruby, plus a Graph API Explorer for interactive testing. The post-iOS 14 landscape made the **Conversions API (CAPI)** a mandatory component for any serious advertiser — it bypasses browser-level signal loss by sending server-side events directly to Meta, and is mirrored on LinkedIn, TikTok, and Snap. Meta versions its Graph API on an 18-month deprecation cycle (currently v21.0 in 2026), requiring active version management for any production integration.

**LinkedIn's Marketing Developer Platform** is partner-program-gated (apply at developer.linkedin.com), which means most unofficial tooling — Phantombuster, Linked Helper, Expandi, Dux-Soup, Waalaxy, We-Connect — fills the gap for growth-hacking use cases that the official API does not easily support. **VK Реклама** (the merged VK Ads + myTarget platform) and its surrounding ecosystem (TargetHunter, Pepper Ninja, Cerebro) represent a distinctly Russian-first stack; official VK API coverage is comprehensive but community Python wrappers like `vk-api` are heavily used for audience parsing. **Telegram Ads** has minimal open API surface (ads are managed via Telegram's closed Manager with a minimum €2 000 spend), but the adjacent Bot API ecosystem (python-telegram-bot, aiogram, Telethon) and analytics APIs (Tgstat, Telemetr) provide programmatic entry points for campaign intelligence and organic-channel amplification.

---

## Section 1 — Meta Marketing API + SDKs

### 1.1 facebook-business (Python SDK — Official)
- **URL:** https://github.com/facebook/facebook-python-business-sdk
- **PyPI:** `facebook-business`
- **Language:** Python 3.x
- **Maintainer:** Meta (official)
- **Install:** `pip install facebook-business`
- **Auth:** App access token or user access token via OAuth 2.0; `FacebookAdsApi.init(app_id, app_secret, access_token)`
- **Rate limits:** Ads API has tiered rate limits per ad account; throttled by BCI (Business Use Case) score; ~200 calls per hour for standard tier
- **Use-case:** Full campaign management (campaigns, ad sets, ads), audience creation, reporting, creative management, conversion rules
- **Last updated (2026):** Actively maintained; follows Graph API versioning (v21.0 in Q1 2026)
- **Notes:** Most complete Python SDK; supports async batching for bulk operations

---

### 1.2 facebook-nodejs-business-sdk (Node.js SDK — Official)
- **URL:** https://github.com/facebook/facebook-nodejs-business-sdk
- **npm:** `facebook-nodejs-business-sdk`
- **Language:** TypeScript / Node.js
- **Maintainer:** Meta (official)
- **Install:** `npm install facebook-nodejs-business-sdk`
- **Auth:** Same OAuth 2.0 flow as Python SDK; `FacebookAdsApi.init(appId, appSecret, accessToken)`
- **Rate limits:** Same Ads API tier structure; batch endpoint supports up to 50 operations per request
- **Use-case:** Server-side campaign management, CAPI event dispatch, automated creative rotation
- **Last updated (2026):** Active maintenance; mirrors Python SDK coverage
- **Notes:** TypeScript types included; supports Promise-based and callback patterns

---

### 1.3 facebook-php-business-sdk (PHP SDK — Official)
- **URL:** https://github.com/facebook/facebook-php-business-sdk
- **Packagist:** `facebook/php-business-sdk`
- **Language:** PHP 7.4+
- **Maintainer:** Meta (official)
- **Install:** `composer require facebook/php-business-sdk`
- **Auth:** OAuth 2.0 access tokens; uses Guzzle HTTP client
- **Rate limits:** Identical Ads API BCI tier system
- **Use-case:** WordPress/Magento/WooCommerce integrations, legacy PHP stacks, agency white-label tools
- **Last updated (2026):** Maintained alongside Python and Node SDKs

---

### 1.4 facebook-java-business-sdk (Java SDK — Official)
- **URL:** https://github.com/facebook/facebook-java-business-sdk
- **Maven:** `com.facebook.business.sdk:facebook-java-business-sdk`
- **Language:** Java 8+
- **Maintainer:** Meta (official)
- **Install:** Maven/Gradle dependency
- **Auth:** OAuth 2.0; same token model as other SDKs
- **Rate limits:** Standard Ads API throttling
- **Use-case:** Enterprise Java/Spring stacks, Android advertising data pipelines
- **Last updated (2026):** Maintained; less frequent releases than Python/Node counterparts

---

### 1.5 facebook-ruby-business-sdk (Ruby SDK — Official)
- **URL:** https://github.com/facebook/facebook-ruby-business-sdk
- **Gem:** `facebook_ads`
- **Language:** Ruby 2.6+
- **Maintainer:** Meta (official)
- **Install:** `gem install facebook_ads`
- **Auth:** OAuth 2.0 access token
- **Rate limits:** Standard Ads API throttling
- **Use-case:** Rails-based ad automation, Ruby agency tools
- **Last updated (2026):** Maintained; community PRs merged periodically

---

### 1.6 Graph API Explorer
- **URL:** https://developers.facebook.com/tools/explorer/
- **Language:** Web UI (browser-based)
- **Maintainer:** Meta (official)
- **Install:** No install — web tool
- **Auth:** Interactive OAuth 2.0 token generation in-browser; supports any permission scope
- **Rate limits:** Same as API; rate-limit headers visible in response
- **Use-case:** Manual API exploration, permission debugging, access token testing, response schema discovery
- **Last updated (2026):** Always current with latest Graph API version

---

### 1.7 Instagram Graph API
- **URL:** https://developers.facebook.com/docs/instagram-api
- **Language:** REST API — same SDKs as Meta Marketing API
- **Maintainer:** Meta (official)
- **Install:** Use any of the Meta Business SDKs above
- **Auth:** Instagram Business Account connected to Facebook Page; user/page access token with `instagram_basic`, `instagram_content_publish` permissions
- **Rate limits:** 200 calls per user per hour for standard access; Business Discovery API has separate limits
- **Use-case:** Content publishing, ad comment moderation, insights/analytics, mention monitoring, IG Shopping catalog sync
- **Last updated (2026):** v21.0; v1.0 endpoints deprecated

---

### 1.8 WhatsApp Business API (Cloud API)
- **URL:** https://developers.facebook.com/docs/whatsapp/cloud-api
- **Language:** REST API; use Meta Python/Node SDKs or direct HTTP
- **Maintainer:** Meta (official)
- **Install:** Webhook-based; no client library needed for basic use; `pip install facebook-business` for advanced
- **Auth:** System user access token with `whatsapp_business_messaging` permission; phone number registration
- **Rate limits:** Per-number throughput limits: 80 messages/second (high tier), 20 msg/s (standard); template messages subject to quality-rating caps
- **Use-case:** Customer re-engagement campaigns, order confirmations, promotional broadcasts, opt-in flows
- **Last updated (2026):** Actively developed; Cloud API (Meta-hosted) is the current recommended path over On-Premises

---

## Section 2 — Meta Audiences / CAPI Libraries

### 2.1 Custom Audiences API
- **URL:** https://developers.facebook.com/docs/marketing-api/audiences
- **Language:** REST API; available through all Meta Business SDKs
- **Maintainer:** Meta (official)
- **Install:** Via `facebook-business` (Python) or `facebook-nodejs-business-sdk`
- **Auth:** Ads Manager access token with `ads_management` permission
- **Rate limits:** Batch upsert limited to 10 000 users per call; standard Ads API throttle applies
- **Use-case:** Upload hashed customer lists (email, phone, IDFA, device ID), sync CRM segments to Meta for targeting/exclusion
- **Last updated (2026):** Actively maintained; supports SHA-256 normalization on client or server side
- **Notes:** GDPR/data-processing agreement required; PII must be hashed (SHA-256) before upload

---

### 2.2 Lookalike Audiences API
- **URL:** https://developers.facebook.com/docs/marketing-api/lookalike-audience-targeting
- **Language:** REST API / Meta Business SDKs
- **Maintainer:** Meta (official)
- **Install:** Via Meta SDK; endpoint: `POST /{ad-account-id}/customaudiences`
- **Auth:** `ads_management` token; same as Custom Audiences
- **Rate limits:** Lookalike creation is async; poll status endpoint; standard API throttle
- **Use-case:** Expand reach to users similar to your best customers; supports 1–10% similarity bands, country-level segmentation
- **Last updated (2026):** Current; lookalike refresh runs weekly automatically

---

### 2.3 Offline Conversions API
- **URL:** https://developers.facebook.com/docs/marketing-api/offline-conversions
- **Language:** REST API; Python/Node SDKs
- **Maintainer:** Meta (official)
- **Install:** `POST /{offline-event-set-id}/events`
- **Auth:** `ads_management` token + offline event set connected to ad account
- **Rate limits:** Up to 2 000 events per API call; up to 10 calls per minute per event set
- **Use-case:** Upload CRM-tracked in-store purchases, phone orders, or B2B signed contracts to attribute to campaigns
- **Last updated (2026):** Active; offline upload window is 62 days

---

### 2.4 Conversions API (CAPI) — server-side
- **URL:** https://developers.facebook.com/docs/marketing-api/conversions-api
- **Language:** REST API; all SDKs support CAPI event sending
- **Maintainer:** Meta (official)
- **Install:** `POST https://graph.facebook.com/v21.0/{pixel-id}/events`
- **Auth:** System user access token + pixel ID; `ads_management` or `pixel` permission
- **Rate limits:** 10 000 events per API call; up to 1 000 calls per second per dataset
- **Use-case:** Server-side event tracking bypassing iOS ATT/browser ad-blockers; best-practice pairing with browser Pixel for deduplication via `event_id`
- **Last updated (2026):** Critical infrastructure post-iOS14; Meta actively requires CAPI for Performance+

---

### 2.5 CAPI Gateway (Self-hosted)
- **URL:** https://github.com/facebookincubator/facebook-conversions-api-gateway
- **Language:** Node.js (Docker container)
- **Maintainer:** Meta Incubator (official open source)
- **Install:** Docker Compose; `docker pull ghcr.io/facebookincubator/conversions-api-gateway`
- **Auth:** Configures pixel tokens internally; proxies events to Meta endpoint
- **Rate limits:** Same as CAPI; adds local batching and retry
- **Use-case:** First-party data proxy — all browser pixels route through your own server, improving match quality and privacy compliance
- **Last updated (2026):** Maintained; recommended for GDPR-sensitive deployments

---

### 2.6 facebook-conversions-api-node (Community CAPI Client)
- **URL:** https://github.com/evelasko/facebook-conversions-api-node
- **npm:** `facebook-conversions-api-node`
- **Language:** TypeScript / Node.js
- **Maintainer:** Community (unofficial)
- **Install:** `npm install facebook-conversions-api-node`
- **Auth:** Pixel access token via constructor; wraps raw CAPI POST
- **Rate limits:** Delegates to Meta CAPI limits
- **Use-case:** Lightweight CAPI client for TypeScript projects that want typed event payloads without pulling in the full Meta Business SDK
- **Last updated (2026):** Community maintained; check for v21 API compatibility

---

### 2.7 pyfacebook-business CAPI helpers
- **URL:** https://github.com/facebook/facebook-python-business-sdk/tree/main/facebook_business/adobjects
- **Language:** Python
- **Maintainer:** Meta (official, within facebook-business SDK)
- **Install:** `pip install facebook-business`
- **Auth:** Same SDK auth
- **Rate limits:** Same CAPI limits
- **Use-case:** Typed Python objects for constructing CAPI events: `ServerEvent`, `UserData`, `CustomData`, `EventRequest` — eliminates manual JSON construction
- **Last updated (2026):** Part of main SDK release cycle

---

## Section 3 — LinkedIn Marketing API + Unofficial Tooling

### 3.1 LinkedIn Marketing Developer Platform (Official REST API)
- **URL:** https://developer.linkedin.com/product-catalog/marketing
- **Language:** REST API (OpenAPI 3.0 spec available)
- **Maintainer:** LinkedIn (official)
- **Install:** No library required; standard HTTP; OAuth 2.0 PKCE flow
- **Auth:** OAuth 2.0 with partner-program approval required; scopes: `r_ads`, `w_organization_social`, `rw_ads`; must apply at developer.linkedin.com/partner-programs
- **Rate limits:** 100 calls/day (developer tier), up to 500 calls/day (approved partner); strict daily caps, not per-second
- **Use-case:** Campaign Groups, Campaigns, Creatives, Lead Gen Forms, analytics, Matched Audiences, Revenue Attribution
- **Last updated (2026):** v202501+ (date-versioned); breaking changes published quarterly

---

### 3.2 Sponsored Content API (LinkedIn)
- **URL:** https://developer.linkedin.com/docs/guide/v2/ads/sponsored-content
- **Language:** REST API; part of Marketing Developer Platform
- **Maintainer:** LinkedIn (official)
- **Install:** Same OAuth partner application
- **Auth:** Partner-program OAuth; `w_organization_social` + `rw_ads`
- **Rate limits:** Same daily limit as Marketing Developer Platform
- **Use-case:** Programmatic creation and management of Sponsored Content, Document Ads, Video Ads, Carousel Ads
- **Last updated (2026):** Active; Thought Leader Ads added to API in 2025

---

### 3.3 Matched Audiences API (LinkedIn)
- **URL:** https://developer.linkedin.com/docs/guide/v2/ads/audience-management
- **Language:** REST API
- **Maintainer:** LinkedIn (official)
- **Install:** Partner OAuth application
- **Auth:** Partner-program OAuth; `rw_ads`
- **Rate limits:** Audience upload: 300 000 members per list; standard daily API cap
- **Use-case:** Upload company or contact lists for Account-Based Marketing targeting; create retargeting audiences from website visitors, video views, lead gen form openers
- **Last updated (2026):** Active; DMP segment sync added 2025

---

### 3.4 LinkedIn Conversions API (CAPI LI)
- **URL:** https://developer.linkedin.com/docs/guide/v2/ads/conversion-tracking/conversions-api
- **Language:** REST API
- **Maintainer:** LinkedIn (official)
- **Install:** Endpoint: `POST https://api.linkedin.com/rest/conversionEvents`
- **Auth:** Partner OAuth with `rw_conversions` scope
- **Rate limits:** 10 000 events per batch; rate limits not publicly documented but practically capped per 24h per ad account
- **Use-case:** Server-side conversion tracking (checkout, form submission, demo request); post-cookie signal preservation; pairs with LinkedIn Insight Tag for deduplication
- **Last updated (2026):** GA since 2024; actively promoted by LinkedIn as iOS/cookieless remedy

---

### 3.5 Revenue Attribution Report API (LinkedIn)
- **URL:** https://developer.linkedin.com/docs/guide/v2/ads/reporting/revenue-attribution-report
- **Language:** REST API
- **Maintainer:** LinkedIn (official)
- **Install:** Partner OAuth
- **Auth:** `r_ads_reporting` scope
- **Rate limits:** Report generation is async; poll for completion
- **Use-case:** Cross-channel revenue attribution linking ad exposure to closed deals via CRM data; B2B pipeline ROI reporting
- **Last updated (2026):** Launched 2024; growing adoption among enterprise B2B advertisers

---

### 3.6 linkedin-api (Python — Unofficial)
- **URL:** https://github.com/tomquirk/linkedin-api
- **PyPI:** `linkedin-api`
- **Language:** Python 3.8+
- **Maintainer:** Community (unofficial)
- **Install:** `pip install linkedin-api`
- **Auth:** Username + password login (scrapes LinkedIn web app; violates ToS); no OAuth
- **Rate limits:** LinkedIn aggressively rate-limits and bans accounts; use with residential proxies and low volumes only
- **Use-case:** Personal profile data extraction, connection scraping, DM automation (ToS grey zone); common for sales intelligence pipelines
- **Last updated (2026):** Active but frequently breaks on LinkedIn anti-bot updates; ~4.5K GitHub stars

---

### 3.7 Phantombuster API
- **URL:** https://api.phantombuster.com/api/v2
- **Language:** REST API
- **Maintainer:** Phantombuster (commercial)
- **Install:** No library — REST calls or Zapier/Make triggers; `npm i -g phantombuster` for CLI
- **Auth:** API key (X-Phantombuster-Key header)
- **Rate limits:** Plan-based agent execution time (minutes/day); parallel agent caps
- **Use-case:** LinkedIn automation phantoms: profile scraper, connection requester, message sender, Sales Navigator export; runs headless Chrome in Phantombuster cloud
- **Last updated (2026):** Actively maintained; LinkedIn scraping agents updated regularly

---

### 3.8 Linked Helper (Desktop API Bridge)
- **URL:** https://www.linkedhelper.com
- **Language:** Electron desktop app; exposes local REST API on `localhost:6065`
- **Maintainer:** Linked Helper (commercial)
- **Install:** Desktop installer (Windows/Mac); REST API available for automation integration
- **Auth:** None for local API (runs on localhost); LH2 account authentication for campaigns
- **Rate limits:** Tool enforces LinkedIn-safe rate limits internally (configurable delays)
- **Use-case:** LinkedIn outreach sequences, profile visits, endorsements, connection campaigns; local API allows programmatic campaign management from scripts
- **Last updated (2026):** Active; v2.9+ with local REST API

---

### 3.9 Expandi API
- **URL:** https://expandi.io/api-docs
- **Language:** REST API (cloud-based)
- **Maintainer:** Expandi (commercial)
- **Install:** No library; REST calls
- **Auth:** API key (Bearer token)
- **Rate limits:** Plan-dependent; standard REST throttle
- **Use-case:** Cloud-based LinkedIn automation: campaigns, sequences, smart inbox, webhook integration with CRM/Zapier
- **Last updated (2026):** Active; API updated with campaign analytics endpoints 2025

---

### 3.10 Waalaxy (formerly ProspectIn)
- **URL:** https://www.waalaxy.com/en/developer/
- **Language:** REST API + Chrome extension (hybrid)
- **Maintainer:** Waalaxy (commercial)
- **Install:** No library; Chrome extension for LinkedIn session; REST API for campaign management
- **Auth:** API key; OAuth for LinkedIn session
- **Rate limits:** LinkedIn-safe internal throttle (daily action limits matching LinkedIn guidelines)
- **Use-case:** Multi-channel LinkedIn + email outreach sequences; AI-assisted message personalization; import from Sales Navigator
- **Last updated (2026):** Active; AI personalization API added 2025

---

### 3.11 We-Connect API
- **URL:** https://we-connect.io/integration
- **Language:** REST API
- **Maintainer:** We-Connect (commercial)
- **Install:** No library; Zapier/Make/REST
- **Auth:** API key
- **Rate limits:** Cloud-based with LinkedIn-safe pacing
- **Use-case:** LinkedIn outreach campaigns, A/B testing sequences, team inbox management
- **Last updated (2026):** Active maintenance

---

### 3.12 LaGrowthMachine API
- **URL:** https://developer.lagrowthmachine.com
- **Language:** REST API
- **Maintainer:** LaGrowthMachine (commercial)
- **Install:** No library; REST calls or webhook-based
- **Auth:** API key (Authorization header)
- **Rate limits:** Campaign-level rate controls; standard REST throttle
- **Use-case:** Multi-channel outreach sequences combining LinkedIn, email, and Twitter; CRM integration (Hubspot, Salesforce, Pipedrive); lead enrichment webhooks
- **Last updated (2026):** Active; LinkedIn + email + Twitter unified API since 2025

---

## Section 4 — VK Реклама + myTarget APIs

### 4.1 VK API — ads.* methods (Official)
- **URL:** https://dev.vk.com/ru/method/ads
- **Language:** REST API (JSON/HTTPS)
- **Maintainer:** VK (official)
- **Install:** No library needed; standard HTTP; use `vk-api` or `vkbottle` Python wrappers
- **Auth:** `ads` access token with `ads` scope; obtain via OAuth 2.0 at vk.com/dev
- **Rate limits:** 3 requests/second per token; `ads.getAds` returns max 100 ads per call; batch operations via `execute`
- **Use-case:** Campaign management (createAds, updateAds), budget control, statistics, targeting parameters, audience upload, demographic reporting
- **Last updated (2026):** Active; VK Ads API (new platform) running in parallel; legacy ads.* still functional

---

### 4.2 VK Ads API (New Platform — VK Реклама)
- **URL:** https://ads.vk.com/help/articles/api
- **Language:** REST API
- **Maintainer:** VK (official)
- **Install:** No library; REST calls; Python wrapper community-provided
- **Auth:** VK Ads OAuth token separate from general VK API; apply at ads.vk.com/hq/developer
- **Rate limits:** 100 requests/minute standard; higher limits on partner accounts
- **Use-case:** New VK Ads platform (replacing legacy ads.*) — campaign management, new ad formats (Clips, Stories), cross-channel myTarget + VKontakte unified buying
- **Last updated (2026):** Actively developed; major update Q1 2026 with lead form API

---

### 4.3 vk-api (Python — Unofficial, most popular)
- **URL:** https://github.com/python273/vk_api
- **PyPI:** `vk_api`
- **Language:** Python 3.6+
- **Maintainer:** Community (unofficial)
- **Install:** `pip install vk_api`
- **Auth:** Login/password or token; supports 2FA, CAPTCHA handling
- **Rate limits:** Respects VK API 3 req/sec limit with built-in sleep; batching via `execute`
- **Use-case:** Audience parsing, group member scraping, wall post analysis, ad statistics collection; most widely used Python VK wrapper
- **Last updated (2026):** ~6K GitHub stars; maintained community project

---

### 4.4 VKBottle (Python — Modern async VK wrapper)
- **URL:** https://github.com/vkbottle/vkbottle
- **PyPI:** `vkbottle`
- **Language:** Python 3.9+ (async/await)
- **Maintainer:** Community (unofficial)
- **Install:** `pip install vkbottle`
- **Auth:** User token or bot token
- **Rate limits:** Built-in rate limiter; async batch execution
- **Use-case:** VK bot development, automated community management, audience interaction — useful as adjunct to ad campaigns
- **Last updated (2026):** Active; ~1.5K GitHub stars

---

### 4.5 myTarget API (VK Ads merger context)
- **URL:** https://target.my.com/adv/api/v2/doc/
- **Language:** REST API
- **Maintainer:** VK / Mail.ru Group (official)
- **Install:** No library; standard HTTP; Python `mytarget-api` community wrapper
- **Auth:** OAuth 2.0; obtain token at target.my.com; scopes: `create_ads`, `edit_ads`, `stats`
- **Rate limits:** 100 requests/minute; individual endpoint caps documented per method
- **Use-case:** Advertising on Mail.ru, VK, OK.ru, Moi Mir — myTarget remains distinct API during platform merger into unified VK Рекламы (transition ongoing 2025–2026)
- **Last updated (2026):** API maintained; VK advises migration to new VK Ads API by end 2026

---

### 4.6 TargetHunter API
- **URL:** https://targethunter.ru/api
- **Language:** REST API
- **Maintainer:** TargetHunter (commercial RU)
- **Install:** No library; REST calls; API key header
- **Auth:** API key from TargetHunter account (`token` GET param or Authorization header)
- **Rate limits:** Plan-based; Pro plan ~10 simultaneous task executions; results polled async
- **Use-case:** VK audience parsing — group member scraping, active user detection, community analysis, segment intersection; dominant tool for VK targeted ad audience building in RU market
- **Last updated (2026):** Active; API v3 current; widely used by RU targeting specialists

---

### 4.7 Pepper Ninja API
- **URL:** https://pepper.ninja/api
- **Language:** REST API
- **Maintainer:** Pepper Ninja (commercial RU)
- **Install:** No library; API key authentication
- **Auth:** API key in Authorization header
- **Rate limits:** Plan-based concurrent task limits
- **Use-case:** VK/OK audience parsing tool — competitor audience analysis, community follower extraction, segmentation by geo/age/interests; direct competitor to TargetHunter
- **Last updated (2026):** Active maintenance; updated API docs Q4 2025

---

### 4.8 Cerebro Target (No official API — web scraper pattern)
- **URL:** https://cerebroapp.ru
- **Language:** Desktop app (Windows/Mac); no public REST API
- **Maintainer:** Cerebro (commercial RU)
- **Install:** Desktop installer; unofficial API via local HTTP proxy or browser automation
- **Auth:** Account credentials; no token-based API
- **Rate limits:** VK API limits apply to underlying requests
- **Use-case:** VK audience analysis tool — community intersection (users in multiple groups), look-alike construction, competitor analysis; widely used but API-absent, requires browser/desktop automation for programmatic use
- **Last updated (2026):** App actively maintained; no API roadmap announced

---

### 4.9 eLama API (для VK и мультиканального управления)
- **URL:** https://elama.ru/api/
- **Language:** REST API
- **Maintainer:** eLama (commercial RU)
- **Install:** No library; API key
- **Auth:** API key header; account-level access
- **Rate limits:** Standard REST throttle; campaign operations rate-limited per account
- **Use-case:** Multi-channel ad management API covering VK Рекламы, Яндекс Директ, Google Ads (via agency account); budget management, report generation, cross-channel analytics
- **Last updated (2026):** Active; updated for new VK Ads platform integration 2025

---

### 4.10 VK Ads PHP SDK (Official)
- **URL:** https://github.com/VKCOM/ads-php-client
- **Language:** PHP 7.4+
- **Maintainer:** VK (official)
- **Install:** `composer require vkcom/ads-php-client`
- **Auth:** OAuth 2.0 VK token with `ads` scope
- **Rate limits:** 3 req/sec; built into SDK retry logic
- **Use-case:** PHP-based agency dashboards, WooCommerce ad integrations, legacy PHP stacks managing VK advertising
- **Last updated (2026):** Maintained; updated for new VK Ads API surface 2025

---

## Section 5 — Telegram Ads + adjacent Bot API

### 5.1 Telegram Ads Manager API (Limited)
- **URL:** https://promote.telegram.org
- **Language:** No public REST API — web UI only (Telegram Ads Manager)
- **Maintainer:** Telegram (official)
- **Install:** N/A — managed through promote.telegram.org web interface
- **Auth:** Telegram account login; minimum €2 000 deposit to activate
- **Rate limits:** N/A (web interface only)
- **Use-case:** Sponsored Messages on public Telegram channels (native ad format); targeting by channel language and topic; no programmatic API; budget minimum blocks access for small advertisers
- **Last updated (2026):** Platform active; no API roadmap announced

---

### 5.2 Telemetr API
- **URL:** https://telemetr.io/api
- **Language:** REST API
- **Maintainer:** Telemetr (commercial)
- **Install:** No library; REST + API key
- **Auth:** API key header (`X-Api-Key`)
- **Rate limits:** Plan-based; Startup ~1 000 req/day; Pro ~10 000 req/day
- **Use-case:** Telegram channel analytics — audience dynamics, view statistics, growth tracking, post engagement; used for ad channel selection before buying placements; supports channel search and comparison
- **Last updated (2026):** Active API; used widely by RU Telegram ad buyers

---

### 5.3 Tgstat API
- **URL:** https://tgstat.ru/ru/api/about
- **Language:** REST API
- **Maintainer:** Tgstat (commercial RU)
- **Install:** No library; `token` query parameter
- **Auth:** Token from tgstat.ru account; free tier available with limits
- **Rate limits:** Free tier: 1 000 calls/month; paid: up to 100 000/month; per-method limits apply
- **Use-case:** Channel catalog search, post statistics, channel mention tracking, subscriber dynamics; essential for RU Telegram ad-channel research and programmatic channel-buy pipelines
- **Last updated (2026):** Active API; most comprehensive Telegram channel database for RU market

---

### 5.4 python-telegram-bot
- **URL:** https://github.com/python-telegram-bot/python-telegram-bot
- **PyPI:** `python-telegram-bot`
- **Language:** Python 3.8+ (async)
- **Maintainer:** python-telegram-bot community (unofficial Telegram Bot API wrapper)
- **Install:** `pip install python-telegram-bot`
- **Auth:** Bot token from @BotFather
- **Rate limits:** Telegram Bot API: 30 messages/second per bot; 20 messages/minute per chat; `telegram.error.RetryAfter` exception on throttle
- **Use-case:** Building Telegram bots for campaign lead capture, promotional broadcasts to subscribers, interactive ad response flows, callback-query ad CTAs
- **Last updated (2026):** v21.x; active; 25K+ GitHub stars; well-maintained

---

### 5.5 aiogram (Python async Telegram Bot framework)
- **URL:** https://github.com/aiogram/aiogram
- **PyPI:** `aiogram`
- **Language:** Python 3.10+ (asyncio)
- **Maintainer:** aiogram community
- **Install:** `pip install aiogram`
- **Auth:** Bot token from @BotFather; supports webhook and long-polling modes
- **Rate limits:** Same Telegram Bot API limits; FSM for state management; built-in rate limiter middleware
- **Use-case:** Preferred framework for production Telegram bots; FSM for multi-step ad flows, inline keyboards for rich interactive ads, channel broadcast utilities
- **Last updated (2026):** v3.x; active; ~15K GitHub stars; production-grade

---

### 5.6 AdGram (Telegram In-Bot Ad Network)
- **URL:** https://adgram.ai
- **Language:** JavaScript / TypeScript SDK + REST API
- **Maintainer:** AdGram (commercial)
- **Install:** `npm install @adgram/sdk` or REST API
- **Auth:** Bot token + AdGram account API key
- **Rate limits:** Per-bot daily impression caps; configurable
- **Use-case:** Monetize Telegram bots with ads (in-bot ad network); programmatic ad display within Telegram mini-apps and bots; pay-per-view model; alternative ad channel within Telegram ecosystem
- **Last updated (2026):** Active; growing adoption in RU Telegram bot ecosystem

---

### 5.7 Socialjet API (Telegram channel ad marketplace)
- **URL:** https://socialjet.pro/api
- **Language:** REST API
- **Maintainer:** Socialjet (commercial RU)
- **Install:** No library; REST API key
- **Auth:** API key in `Authorization` header
- **Rate limits:** Standard throttle; plan-based
- **Use-case:** Programmatic buying of native posts in Telegram channels via marketplace; search channels by topic/audience, submit posts for publication, track post performance — direct Telegram advertising without Telegram Ads Manager minimum
- **Last updated (2026):** Active; widely used RU Telegram native ad buying platform

---

## Section 6 — Cross-Platform Automation APIs

### 6.1 Revealbot API
- **URL:** https://help.revealbot.com/en/articles/api
- **Language:** REST API
- **Maintainer:** Revealbot (commercial)
- **Install:** No library; REST + Bearer token
- **Auth:** API key (Authorization: Bearer); OAuth for connected ad accounts
- **Rate limits:** Standard REST throttle; plan-dependent concurrent automations
- **Use-case:** Rules-based ad automation across Meta, Google, TikTok, Snapchat — pause ads on high CPA, scale budgets on ROAS; API for external rule triggers and reporting
- **Last updated (2026):** Active; LinkedIn Ads automation added 2025

---

### 6.2 Madgicx API
- **URL:** https://madgicx.com/integrations
- **Language:** REST API + webhook
- **Maintainer:** Madgicx (commercial)
- **Install:** No library; API key
- **Auth:** API key from Madgicx account settings
- **Rate limits:** Plan-based; standard REST throttle
- **Use-case:** AI-powered Meta and Google Ads automation — audience targeting optimization, creative rotation, bid management; API for syncing external signals into Madgicx automation rules
- **Last updated (2026):** Active; Meta Advantage+ integration via API 2025

---

### 6.3 Smartly.io API
- **URL:** https://developers.smartly.io
- **Language:** REST API
- **Maintainer:** Smartly.io (commercial enterprise)
- **Install:** No library; REST + OAuth
- **Auth:** OAuth 2.0; enterprise account required
- **Rate limits:** Enterprise-grade; high-throughput; specific limits per customer tier
- **Use-case:** Enterprise-scale creative automation across Meta, Pinterest, Snap, TikTok — dynamic creative, feed-based ads, A/B testing at scale; API for creative template management and campaign cloning
- **Last updated (2026):** Active; Pinterest and TikTok API coverage added 2025

---

### 6.4 Shakr API
- **URL:** https://shakr.com/developers
- **Language:** REST API
- **Maintainer:** Shakr (commercial)
- **Install:** No library; API key
- **Auth:** API key
- **Rate limits:** Plan-based video render limits
- **Use-case:** Dynamic video creative generation at scale — data-driven video ads for social platforms; API for triggering video renders with custom data (product catalog, localization, personalization)
- **Last updated (2026):** Active; social ad format templates updated quarterly

---

### 6.5 AdCreative.ai API
- **URL:** https://www.adcreative.ai/api
- **Language:** REST API
- **Maintainer:** AdCreative.ai (commercial)
- **Install:** No library; API key (Authorization header)
- **Auth:** API key from account dashboard
- **Rate limits:** Plan-based generation limits; Pro tier: 50 AI-generated creatives/month via API
- **Use-case:** AI-generated ad creatives (images, banners) for Meta, Google, LinkedIn — API for triggering creative generation with brand assets, copy, and format parameters; score prediction per creative
- **Last updated (2026):** Active; video creative API added Q3 2025

---

### 6.6 Pencil API
- **URL:** https://www.trypencil.com/api
- **Language:** REST API
- **Maintainer:** Pencil (commercial)
- **Install:** No library; REST + API key
- **Auth:** API key
- **Rate limits:** Plan-based creative generation limits
- **Use-case:** AI-powered video and image ad creative generation — Meta and TikTok optimized formats; API for brand-aware creative generation, performance prediction, variant testing
- **Last updated (2026):** Active; TikTok creative formats added 2025

---

### 6.7 AdEspresso API (Retired / Legacy context)
- **URL:** https://adespresso.com (acquired by Hootsuite; API retired 2023)
- **Language:** REST API (historical)
- **Maintainer:** Hootsuite (retired; no new integrations)
- **Install:** N/A — retired
- **Auth:** Was OAuth 2.0 via Hootsuite account
- **Rate limits:** N/A — retired
- **Use-case:** Was widely used for A/B testing Meta ads via API; functionality now absorbed into Hootsuite Ads and third-party tools; referenced in legacy integration code
- **Last updated (2026):** API decommissioned 2023; migrate to Revealbot or Smartly.io

---

## Section 7 — Pixel / Mobile SDKs

### 7.1 Meta Pixel (JavaScript SDK — browser)
- **URL:** https://developers.facebook.com/docs/meta-pixel
- **Language:** JavaScript (browser snippet)
- **Maintainer:** Meta (official)
- **Install:** `<script>` tag injection or tag manager; no npm package (use CAPI for server)
- **Auth:** Pixel ID embedded in script; no token required for browser events
- **Rate limits:** Browser-side; no enforced limit but deduplication required when paired with CAPI
- **Use-case:** Browser-side event tracking for Meta Ads attribution — PageView, ViewContent, AddToCart, Purchase; provides signal for optimization even post-iOS14 (paired with CAPI)
- **Last updated (2026):** Active; Meta now recommends CAPI pairing for all Pixel deployments

---

### 7.2 Meta SDK for iOS (Facebook iOS SDK)
- **URL:** https://github.com/facebook/facebook-ios-sdk
- **Language:** Swift / Objective-C
- **Maintainer:** Meta (official)
- **Install:** Swift Package Manager: `.package(url: "https://github.com/facebook/facebook-ios-sdk.git")`
- **Auth:** App ID + Client Token in `Info.plist`; requires ATT permission request on iOS 14.5+
- **Rate limits:** N/A — local SDK events batched and sent to Meta
- **Use-case:** App Events for mobile ad attribution, App Install campaigns, deep linking, Login with Facebook; requires ATT consent dialog
- **Last updated (2026):** v17.x; actively maintained; ATT-compliant

---

### 7.3 Meta SDK for Android
- **URL:** https://github.com/facebook/facebook-android-sdk
- **Language:** Kotlin / Java
- **Maintainer:** Meta (official)
- **Install:** Gradle: `implementation 'com.facebook.android:facebook-android-sdk:[version]'`
- **Auth:** App ID in `strings.xml`; uses Facebook Login SDK or app access token
- **Rate limits:** N/A — local event batching
- **Use-case:** App Events for Android ad attribution, install campaigns, deferred deep linking, app invites
- **Last updated (2026):** Active; SDK v17.x; Google Play policy compliant

---

### 7.4 LinkedIn Insight Tag
- **URL:** https://business.linkedin.com/marketing-solutions/insight-tag
- **Language:** JavaScript (1×1 pixel + event tracking)
- **Maintainer:** LinkedIn (official)
- **Install:** `<script>` tag injection; Google Tag Manager template available
- **Auth:** Partner ID embedded in script; no user-facing auth
- **Rate limits:** Browser-side; no enforced limit
- **Use-case:** Website visitor retargeting audiences for LinkedIn Ads, conversion tracking for Lead Gen Form completions, B2B demographic insights on website visitors (company, title, industry)
- **Last updated (2026):** Active; server-side LinkedIn CAPI complements for cookieless environments

---

### 7.5 VK Pixel
- **URL:** https://ads.vk.com/help/articles/pixel
- **Language:** JavaScript (browser snippet)
- **Maintainer:** VK (official)
- **Install:** `<script>` tag injection via VK Ads Manager or tag manager
- **Auth:** Pixel ID (from VK Ads account) embedded in script
- **Rate limits:** Browser-side; no enforced limit
- **Use-case:** VK Рекламы retargeting — track website events (page views, add to cart, purchases) for building retargeting audiences in VK Ads; SegmentID for CRM audience sync
- **Last updated (2026):** Active; updated for new VK Ads platform 2025

---

### 7.6 Telegram Web App SDK (Mini Apps)
- **URL:** https://core.telegram.org/bots/webapps
- **Language:** JavaScript (browser, within Telegram client)
- **Maintainer:** Telegram (official)
- **Install:** `window.Telegram.WebApp` global object; no npm package for core SDK; community type definitions: `npm install @types/telegram-web-app`
- **Auth:** `initData` hash signed by bot token for user identity verification
- **Rate limits:** Governed by Bot API limits for backend calls; client SDK has no independent rate limit
- **Use-case:** Telegram Mini Apps for e-commerce, lead capture, ad landing pages, interactive promotions within Telegram; `MainButton`, `BackButton`, payment integration, haptic feedback API
- **Last updated (2026):** Actively developed; Mini Apps 2.0 with new component API launched 2025

---

### 7.7 VK Mini Apps SDK
- **URL:** https://dev.vk.com/ru/mini-apps/getting-started
- **Language:** JavaScript / TypeScript (`@vkontakte/vk-bridge`)
- **Maintainer:** VK (official)
- **Install:** `npm install @vkontakte/vk-bridge`
- **Auth:** VK Login embedded in app context; user ID available via `VKWebAppGetUserInfo`
- **Rate limits:** Standard VK API limits for backend calls
- **Use-case:** VK Mini Apps for product catalogs, interactive ad landing pages, games, services embedded within VK — ad traffic can be directed to Mini Apps as landing destinations
- **Last updated (2026):** Active; `@vkontakte/vkui` design system v7.x; widely used in RU market

---

### 7.8 Telethon (Telegram MTProto Python client)
- **URL:** https://github.com/LonamiWebs/Telethon
- **PyPI:** `telethon`
- **Language:** Python 3.5+
- **Maintainer:** Community (unofficial)
- **Install:** `pip install telethon`
- **Auth:** Phone number + OTP (user account session); API ID + API Hash from my.telegram.org
- **Rate limits:** Telegram MTProto flood limits; `FloodWaitError` with retry-after seconds; variable per account age and activity
- **Use-case:** Advanced Telegram automation beyond Bot API — channel monitoring, mass DM pipelines (grey zone), subscriber analytics, ad performance tracking via reading channel posts; widely used in RU market for Telegram audience building
- **Last updated (2026):** v1.x; active; ~26K GitHub stars

---

## Code Snippets

### Snippet 1 — Meta CAPI Server Event (Python facebook-business)

```python
from facebook_business.adobjects.serverside.event import Event
from facebook_business.adobjects.serverside.event_request import EventRequest
from facebook_business.adobjects.serverside.user_data import UserData
from facebook_business.adobjects.serverside.custom_data import CustomData
from facebook_business.api import FacebookAdsApi
import hashlib, os

FacebookAdsApi.init(access_token=os.environ["META_ACCESS_TOKEN"])
PIXEL_ID = os.environ["META_PIXEL_ID"]

user_data = UserData(
    email=hashlib.sha256("user@example.com".lower().encode()).hexdigest(),
    client_ip_address="192.0.2.1",
    client_user_agent="Mozilla/5.0 ...",
)
custom_data = CustomData(currency="USD", value=99.0, order_id="ORD-12345")
event = Event(
    event_name="Purchase",
    event_time=1714000000,
    event_id="evt-abc123",  # dedup ID matching browser pixel
    user_data=user_data,
    custom_data=custom_data,
)
EventRequest(pixel_id=PIXEL_ID, events=[event]).execute()
```

---

### Snippet 2 — LinkedIn Matched Audiences list create (Python + requests + OAuth)

```python
import requests, os

headers = {
    "Authorization": f"Bearer {os.environ['LINKEDIN_ACCESS_TOKEN']}",
    "Content-Type": "application/json",
    "X-Restli-Protocol-Version": "2.0.0",
}
payload = {
    "name": "CRM Segment Q2 2026",
    "type": "LIST",
    "elements": [
        {"memberExternalId": "user@company.com", "matchType": "EMAIL"}
    ],
}
resp = requests.post(
    "https://api.linkedin.com/rest/dmpSegments",
    json=payload,
    headers=headers,
)
print(resp.status_code, resp.json())  # 201 Created on success
```

---

### Snippet 3 — VK Реклама ads.getCampaigns (Python vk_api)

```python
import vk_api, os

session = vk_api.VkApi(token=os.environ["VK_ADS_TOKEN"])
vk = session.get_api()

campaigns = vk.ads.getCampaigns(
    account_id=int(os.environ["VK_ADS_ACCOUNT_ID"]),
    include_deleted=0,
)
for c in campaigns:
    print(f"[VK_ADS] campaign_id={c['id']} name={c['name']} status={c['status']}")
```

---

### Snippet 4 — Telegram Bot API — send promotional message (aiogram skeleton)

```python
from aiogram import Bot, Dispatcher, types
from aiogram.filters import Command
import asyncio, os

bot = Bot(token=os.environ["TELEGRAM_BOT_TOKEN"])
dp = Dispatcher()

@dp.message(Command("promo"))
async def send_promo(message: types.Message):
    await message.answer(
        "🎯 Специальное предложение!\nПерейдите по ссылке: https://example.com/promo",
        # erid required for Russian ad law compliance (ФЗ о рекламе)
        # append to caption: "Реклама. ООО «Пример». erid: XXXXXXXXXXXX"
    )

async def main():
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
```

---

### Snippet 5 — Tgstat channel search API (Python)

```python
import requests, os

resp = requests.get(
    "https://api.tgstat.ru/channels/search",
    params={
        "token": os.environ["TGSTAT_API_TOKEN"],
        "q": "маркетинг",
        "country": "ru",
        "language": "ru",
        "category": "marketing",
        "limit": 20,
    },
)
data = resp.json()
for ch in data.get("response", {}).get("items", []):
    print(f"{ch['username']:30s}  subscribers={ch['participantsCount']:>8}")
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Meta ban in RF context

Meta (Facebook, Instagram) was recognized as an "extremist organization" in Russia in March 2022. **Meta Ads are fully blocked for RF-based advertisers** — ad accounts with RU billing, RU legal entities, and ad delivery targeting users within the Russian Federation cannot run on Meta platforms. However, from a pure code perspective, the Meta Business SDKs continue to function technically for companies operating outside Russia or targeting global audiences. RF-based performance marketers have fully migrated to VK Рекламы, Яндекс Директ, and Telegram Ads.

### VK API Tokens — практика

VK API поддерживает три типа токенов:
- **Service token** — для серверных вызовов без пользовательского контекста (каталоги, статистика)
- **User token** — для методов `ads.*`; получается через OAuth с scope=`ads`
- **Ads token (VK Ads API)** — отдельная OAuth авторизация через ads.vk.com; **не** является стандартным VK API токеном

Распространённая ошибка: использование стандартного VK User token для нового VK Ads API — он не принимается. Для нового кабинета (VK Рекламы) необходим отдельный токен, полученный через ads.vk.com/hq/developer.

### myTarget → VK Ads migration impact

Платформа myTarget (Mail.ru) официально сливается в VK Рекламы в течение 2025–2026 гг. На апрель 2026 API myTarget (`target.my.com/adv/api/v2`) ещё работает, но VK рекомендует переход на VK Ads API. Основные изменения: единый рекламный кабинет, изменённые форматы аудиторий, обновлённая модель атрибуции. Код на myTarget API необходимо мигрировать до Q4 2026 по официальному роадмапу.

### TargetHunter parse rules — технические особенности

TargetHunter API возвращает задачи асинхронно: `POST /tasks/{method}` запускает задачу и возвращает `task_id`; результат запрашивается через `GET /tasks/{task_id}/result`. Основные ограничения: максимум 10 параллельных задач в Pro; результат хранится 72 часа; парсинг больших сообществ (>500K участников) разбивается на сегменты. При интеграции в пайплайн обязательна реализация polling loop с exponential backoff.

### Telegram Ads Manager API readiness

По состоянию на апрель 2026 Telegram Ads Manager **не имеет публичного API**. Все кампании управляются только через web-интерфейс promote.telegram.org. Для программной закупки рекламы в Telegram-каналах доступны: (1) **Socialjet API** — маркетплейс нативных постов; (2) **AdGram** — in-bot рекламная сеть. Telegram может анонсировать API для крупных рекламодателей, но в открытом доступе инструмент недоступен.

### ФЗ о рекламе — erid-маркировка в сообщениях (2023–2026)

С 1 сентября 2023 года все рекламные материалы в России обязаны содержать **erid-токен** (идентификатор из ЕРИР, Единого реестра интернет-рекламы). Это касается:
- Постов в Telegram-каналах с нативной рекламой (включая Socialjet, AdGram)
- Таргетированных объявлений в VK Рекламах (erid проставляется автоматически кабинетом)
- Нативных интеграций у блогеров в VK, Telegram, YouTube RU

**Технически**: при отправке рекламного сообщения через aiogram/python-telegram-bot или Socialjet API необходимо добавить строку вида `Реклама. [Название ООО/ИП]. erid: XXXXXXXXXXXXXXX` в текст или подпись. ЕРИР API предоставляется через ОРД-площадки (Яндекс ОРД, VK ОРД и др.); для маленьких рекламодателей — через сервис на сайте ФАС. Отсутствие маркировки = штраф до 500 000 руб.

---

## 🌍 Global-Market Code Deep-Dive

### Meta Business API versioning — 18-month deprecation cycle

Meta Graph API releases a new version **quarterly** (v19.0, v20.0, v21.0 in 2026). Each version is supported for **28 months** from release, but functionally deprecated at 18 months when the next two major versions supersede it. Breaking changes include: field removals, endpoint URL changes, permission scope renames, and audience definition changes. The recommended practice is to pin `api_version="v21.0"` in SDK initialization and subscribe to the [Meta for Developers changelog](https://developers.facebook.com/docs/graph-api/changelog) RSS feed for deprecation notices. The `facebook-business` Python SDK auto-targets the latest version if `api_version` is omitted — a maintenance trap.

### LinkedIn developer program partner tiers

LinkedIn's Marketing Developer Platform is **not open access**. There are three tiers:
1. **General developer** — read-only analytics on own company page; very limited ad access
2. **Marketing partner** — requires application + business justification; grants Campaigns, Creatives, Matched Audiences, Conversions API access; reviewed quarterly
3. **Enterprise partner** — invite-only; full API surface including Revenue Attribution, advanced audience management, white-label reseller capabilities

Most third-party tools (Phantombuster, Linked Helper, Expandi) operate at the unofficial level because obtaining partner status is slow (3–6 months) and requires demonstrated ad spend. The partner program directory is at: linkedin.com/marketingsolutions/technology-partners.

### iOS ATT impact on Facebook SDK and Meta advertising

Apple's App Tracking Transparency (ATT) framework (iOS 14.5+, 2021, fully enforced 2022+) fundamentally changed Meta's mobile attribution:
- **Meta SDK IDFA collection** is blocked unless users explicitly opt in (`ATTrackingManager.requestTrackingAuthorization`)
- Opt-in rates average **25–35%** globally (2026 data), meaning 65–75% of iOS ad events are unattributed at the device level
- **Countermeasures**: (1) Aggregated Event Measurement (AEM) — browser-side; (2) **CAPI server-side events** — primary signal for conversion optimization post-ATT; (3) SKAdNetwork — Apple's privacy-preserving attribution for app installs; (4) Meta's Advantage+ audience (machine learning fills the signal gap)
- **Code implication**: Any iOS app using `facebook-ios-sdk` must request ATT permission before calling `AppEvents.activateApp()` and implement CAPI as a parallel server-side signal to maintain bidding quality

---

## Appendix: Stats

| # | Name | Category | Language | Auth | Rate-Limit Note | Status |
|---|------|----------|----------|------|-----------------|--------|
| 1 | facebook-business | Meta SDK | Python | OAuth 2.0 | ~200 calls/hr | Official, active |
| 2 | facebook-nodejs-business-sdk | Meta SDK | TypeScript | OAuth 2.0 | Batch 50/req | Official, active |
| 3 | facebook-php-business-sdk | Meta SDK | PHP | OAuth 2.0 | Standard BCI | Official, active |
| 4 | facebook-java-business-sdk | Meta SDK | Java | OAuth 2.0 | Standard BCI | Official, active |
| 5 | facebook-ruby-business-sdk | Meta SDK | Ruby | OAuth 2.0 | Standard BCI | Official, active |
| 6 | Graph API Explorer | Meta tooling | Web UI | Interactive OAuth | Visible in headers | Official, always current |
| 7 | Instagram Graph API | Meta SDK | REST | OAuth 2.0 | 200 calls/hr/user | Official, v21.0 |
| 8 | WhatsApp Business API | Meta SDK | REST | System user token | 80 msg/s high tier | Official, Cloud API |
| 9 | Custom Audiences API | Meta Audiences | REST/SDK | ads_management token | 10K users/call | Official, active |
| 10 | Lookalike Audiences API | Meta Audiences | REST/SDK | ads_management token | Async, poll status | Official, active |
| 11 | Offline Conversions API | Meta Audiences | REST/SDK | Event set token | 2K events/call | Official, active |
| 12 | Conversions API (CAPI) | Meta CAPI | REST/SDK | System user token + pixel | 10K events/call | Official, critical |
| 13 | CAPI Gateway (OSS) | Meta CAPI | Node.js/Docker | Configures tokens internally | Local batching | Meta Incubator, active |
| 14 | facebook-conversions-api-node | Meta CAPI | TypeScript | Pixel token | Delegates to CAPI | Community, check v21 |
| 15 | pyface-business CAPI helpers | Meta CAPI | Python | SDK token | SDK limits | Official (within SDK) |
| 16 | LinkedIn Marketing Dev Platform | LinkedIn official | REST | OAuth 2.0 partner-gated | 100–500 calls/day | Official, partner-gated |
| 17 | Sponsored Content API (LI) | LinkedIn official | REST | Partner OAuth | Same daily cap | Official, active |
| 18 | Matched Audiences API (LI) | LinkedIn official | REST | Partner OAuth | 300K members/list | Official, active |
| 19 | LinkedIn CAPI | LinkedIn official | REST | Partner OAuth | Batch async | Official, GA 2024 |
| 20 | Revenue Attribution Report API (LI) | LinkedIn official | REST | r_ads_reporting | Async report gen | Official, 2024 |
| 21 | linkedin-api (Python) | LinkedIn unofficial | Python | Username+password | Account-ban risk | Community, ToS grey |
| 22 | Phantombuster API | LinkedIn unofficial | REST | API key | Plan: minutes/day | Commercial, active |
| 23 | Linked Helper | LinkedIn unofficial | Desktop+local REST | localhost:6065 | Internal safe pacing | Commercial, active |
| 24 | Expandi API | LinkedIn unofficial | REST | Bearer token | Plan-based | Commercial, active |
| 25 | Waalaxy | LinkedIn unofficial | REST+Chrome ext | API key+OAuth | LinkedIn-safe | Commercial, active |
| 26 | We-Connect API | LinkedIn unofficial | REST | API key | Cloud LinkedIn-safe | Commercial, active |
| 27 | LaGrowthMachine API | LinkedIn unofficial | REST | API key | Standard REST | Commercial, active |
| 28 | VK API ads.* | VK official | REST | ads OAuth token | 3 req/s | Official, active |
| 29 | VK Ads API (new platform) | VK official | REST | VK Ads OAuth | 100 req/min | Official, active |
| 30 | vk-api (Python) | VK community | Python | Token or login | Built-in 3 req/s | Community, ~6K stars |
| 31 | VKBottle | VK community | Python async | User/bot token | Built-in rate limiter | Community, 1.5K stars |
| 32 | myTarget API | VK/myTarget official | REST | OAuth 2.0 | 100 req/min | Official, migrating |
| 33 | TargetHunter API | VK tooling RU | REST | API key | Plan: 10 parallel tasks | Commercial RU, active |
| 34 | Pepper Ninja API | VK tooling RU | REST | API key | Plan-based concurrent | Commercial RU, active |
| 35 | Cerebro Target | VK tooling RU | Desktop (no API) | Account credentials | VK API limits | Commercial RU, no public API |
| 36 | eLama API | VK/multi-channel | REST | API key | Standard REST | Commercial RU, active |
| 37 | VK Ads PHP SDK | VK official | PHP | OAuth 2.0 | 3 req/s; retry logic | Official, active |
| 38 | Telegram Ads Manager | Telegram official | Web UI only | Telegram login | N/A — no API | Official, closed |
| 39 | Telemetr API | Telegram analytics | REST | X-Api-Key | Plan: 1K–10K req/day | Commercial, active |
| 40 | Tgstat API | Telegram analytics | REST | Token param | Free 1K/mo; paid 100K/mo | Commercial RU, active |
| 41 | python-telegram-bot | Telegram Bot API | Python | Bot token | 30 msg/s; 20 msg/min/chat | Community, 25K stars |
| 42 | aiogram | Telegram Bot API | Python async | Bot token | Bot API limits; FSM | Community, 15K stars |
| 43 | AdGram | Telegram ad network | JS/REST | Bot token + API key | Per-bot daily caps | Commercial, active |
| 44 | Socialjet API | Telegram channel ads | REST | API key | Standard throttle | Commercial RU, active |
| 45 | Revealbot API | Cross-platform | REST | Bearer token | Plan-based automations | Commercial, active |
| 46 | Madgicx API | Cross-platform | REST + webhook | API key | Plan-based | Commercial, active |
| 47 | Smartly.io API | Cross-platform | REST | OAuth enterprise | Enterprise tier | Commercial enterprise |
| 48 | Shakr API | Creative automation | REST | API key | Plan: render limits | Commercial, active |
| 49 | AdCreative.ai API | Creative automation | REST | API key | Plan: 50 gen/mo Pro | Commercial, active |
| 50 | Pencil API | Creative automation | REST | API key | Plan-based gen | Commercial, active |
| 51 | AdEspresso API | Legacy/retired | REST | Was Hootsuite OAuth | Retired 2023 | Retired |
| 52 | Meta Pixel (JS) | Pixel/SDK | JavaScript | Pixel ID (no token) | Browser-side | Official, active |
| 53 | Meta SDK for iOS | Pixel/SDK | Swift/ObjC | App ID + ATT consent | Local batching | Official, v17.x |
| 54 | Meta SDK for Android | Pixel/SDK | Kotlin/Java | App ID | Local batching | Official, v17.x |
| 55 | LinkedIn Insight Tag | Pixel/SDK | JavaScript | Partner ID | Browser-side | Official, active |
| 56 | VK Pixel | Pixel/SDK | JavaScript | Pixel ID | Browser-side | Official, active |
| 57 | Telegram Web App SDK | Pixel/SDK | JavaScript | initData hash | Bot API backend limits | Official, active |
| 58 | VK Mini Apps SDK (@vkontakte/vk-bridge) | Pixel/SDK | TypeScript | VK Login context | VK API backend limits | Official, active |
| 59 | Telethon | Telegram MTProto | Python | Phone + OTP; API ID/Hash | MTProto FloodWait | Community, 26K stars |

**Total entries: 59**

---

*Sources consulted: developers.facebook.com, developer.linkedin.com, dev.vk.com, ads.vk.com, target.my.com, core.telegram.org, promote.telegram.org, telemetr.io/api, tgstat.ru/api, targethunter.ru/api, pepper.ninja/api, cerebroapp.ru, revealbot.com, madgicx.com, smartly.io, shakr.com, adcreative.ai, trypencil.com, github.com/facebook, github.com/python273/vk_api, github.com/python-telegram-bot, github.com/aiogram, github.com/LonamiWebs/Telethon, github.com/facebookincubator/facebook-conversions-api-gateway, github.com/tomquirk/linkedin-api, help.revealbot.com, developer.lagrowthmachine.com, expandi.io/api-docs, waalaxy.com, socialjet.pro, adgram.ai, elama.ru/api*
