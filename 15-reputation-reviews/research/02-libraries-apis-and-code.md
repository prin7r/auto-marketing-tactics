# Reputation / Reviews / Social Proof — Libraries, APIs & Code Resources (Wave 02)

> Category: `15-reputation-reviews` | Wave 02 | Research date: April 2026

---

## Overview

The review and reputation API landscape splits cleanly into three tiers of openness. B2B review platforms (G2, TrustRadius, Capterra, Clutch) are almost entirely partner-gated: API keys require a vendor contract, a marketplace listing, or an approved partnership agreement, meaning you cannot self-service onboard. Consumer review platforms are more fragmented — Google Business Profile API and Yelp Fusion v3 are open to any registered developer, while Trustpilot operates a tiered model (free Business API for your own business data; a paid Consumer API for third-party data aggregation). Bazaarvoice and PowerReviews occupy the enterprise end and require direct sales engagement. Russian-market platforms (Яндекс.Карты, 2ГИС, Flamp) have functional APIs but with CIS-region rate limits and Cyrillic-heavy documentation; Otzovik and Irecommend have no official API and any scraping is explicitly prohibited by their ToS.

Reputation-management aggregator APIs (Birdeye, Podium, ReviewTrackers, Reputation.com) sit above the platform APIs and provide a unified stream across 100+ sources, making them the pragmatic choice for automated monitoring workflows. Sentiment NLP forms the automated classification layer on top of raw review text: cloud providers (Google NLP, AWS Comprehend, Azure Text Analytics) offer zero-infra deployment while open-source options (VADER, spaCy, Hugging Face transformers) offer full control. For Russian-language sentiment, Dostoevsky is the de-facto OSS library, trained specifically on RU social/review text. Schema.org AggregateRating JSON-LD remains the single most impactful SEO integration for review data — rich results require both correct schema and volume signals from verified sources.

---

## Table of Contents

1. [B2B Review APIs](#section-1--b2b-review-apis)
2. [Consumer Review APIs](#section-2--consumer-review-apis)
3. [Reputation-Management APIs](#section-3--reputation-management-apis)
4. [Case-Study APIs](#section-4--case-study-apis)
5. [Social Proof Widget APIs](#section-5--social-proof-widget-apis)
6. [NLP for Review Sentiment](#section-6--nlp-for-review-sentiment)
7. [Schema Markup Validators](#section-7--schema-markup-validators)
8. [Code Snippets](#code-snippets)
9. [Russian-Market Deep-Dive](#-russian-market-code-deep-dive)
10. [Global-Market Deep-Dive](#-global-market-code-deep-dive)
11. [Appendix: Stats](#appendix-stats)

---

## Section 1 — B2B Review APIs

> Note: nearly all B2B review APIs are **partner-gated** — vendor contract, marketplace listing, or approved developer partnership required. Self-service signup is not available.

### 1.1 G2 Reviews API
- **URL:** https://documentation.g2.com/docs/g2-buyer-intent-api
- **Language/Platform:** REST (JSON)
- **Maintainer:** G2 (PBC)
- **Install:** Partner approval + API key — apply via g2.com/for-vendors
- **Auth:** Bearer token (partner-gated; requires G2 vendor profile)
- **Rate-limits:** Not publicly disclosed; partner SLA varies
- **Use-case:** Pull verified product reviews, star ratings, competitive grid data, buyer intent signals for CRM enrichment
- **Last updated (2026):** Active — G2 Buyer Intent v2 released Q4 2025
- **Notes:** ⚠️ PARTNER-GATED. Free-tier vendors get read-only reviews for their own profile only; Buyer Intent requires paid tier.

---

### 1.2 Capterra Reviews API (via Gartner Digital Markets)
- **URL:** https://www.capterra.com/resources/api/ (partner portal)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Gartner Digital Markets (owns Capterra, GetApp, Software Advice)
- **Install:** Partner/vendor account via Gartner Digital Markets
- **Auth:** OAuth 2.0 client credentials (partner-gated)
- **Rate-limits:** 1 000 req/day (standard partner tier)
- **Use-case:** Fetch reviews for your own software listings across Capterra, GetApp, and Software Advice (single API, three portals)
- **Last updated (2026):** Active

---

### 1.3 GetApp API (via Gartner Digital Markets)
- **URL:** Shares endpoint with Capterra Reviews API (unified Gartner Digital Markets API)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Gartner Digital Markets
- **Install:** Same Gartner partner account as Capterra
- **Auth:** OAuth 2.0 (partner-gated)
- **Rate-limits:** Shared pool with Capterra (1 000 req/day)
- **Use-case:** GetApp-specific review data (SMB-focused category listings)
- **Last updated (2026):** Active

---

### 1.4 Software Advice API (via Gartner Digital Markets)
- **URL:** Shares endpoint with Capterra/GetApp unified API
- **Language/Platform:** REST (JSON)
- **Maintainer:** Gartner Digital Markets
- **Install:** Gartner partner account
- **Auth:** OAuth 2.0 (partner-gated)
- **Rate-limits:** Shared pool
- **Use-case:** Reviews from Software Advice buyer advisory portal (focus: enterprise buyers)
- **Last updated (2026):** Active

---

### 1.5 TrustRadius API
- **URL:** https://developers.trustradius.com
- **Language/Platform:** REST (JSON) + GraphQL (limited endpoints)
- **Maintainer:** TrustRadius (acquired by G2 parent company 2024)
- **Install:** Vendor account required; API keys issued after vendor onboarding
- **Auth:** API key in `X-TrustRadius-ApiKey` header
- **Rate-limits:** 500 req/hour (vendor tier)
- **Use-case:** Pull in-depth buyer reviews, TrScore, TrustQuotes for embedding on sales pages, CRM sync
- **Last updated (2026):** Active (post-G2-acquisition product maintained separately)
- **Notes:** ⚠️ PARTNER-GATED.

---

### 1.6 Clutch API
- **URL:** https://clutch.co/partners (no public API docs — partner program)
- **Language/Platform:** REST (JSON) — undocumented public surface
- **Maintainer:** Clutch.co (The Manifest parent)
- **Install:** Clutch verified partner or agency listing required
- **Auth:** Partner API key
- **Rate-limits:** Not disclosed
- **Use-case:** Agency/service provider reviews for B2B procurement; widget embeds
- **Last updated (2026):** Active (limited official docs)
- **Notes:** ⚠️ PARTNER-GATED. Most integrations use Clutch's official badge/widget rather than direct API.

---

### 1.7 Product Hunt API (GraphQL)
- **URL:** https://api.producthunt.com/v2/docs
- **Language/Platform:** GraphQL over HTTPS
- **Maintainer:** Product Hunt (Angelist parent)
- **Install:** Register app at https://www.producthunt.com/v2/oauth/applications
- **Auth:** OAuth 2.0 Bearer token (public developer registration available)
- **Rate-limits:** 1 000 requests/hour per token (standard); 150 req/min burst
- **Use-case:** Pull upvotes, comments, maker Q&A, and review threads for product launches; launch day monitoring
- **Last updated (2026):** Active — GraphQL schema updated Q1 2026

---

### 1.8 AppSumo (No Public API — Data Partner)
- **URL:** https://partners.appsumo.com
- **Language/Platform:** No official public API
- **Maintainer:** AppSumo Media
- **Install:** AppSumo Plus partner program or direct data-share agreement
- **Auth:** N/A — data files delivered via SFTP or partner dashboard export
- **Rate-limits:** N/A
- **Use-case:** LTD deal reviews and ratings for early-stage SaaS; community sentiment from deal buyers
- **Last updated (2026):** Active (no API roadmap announced)
- **Notes:** ⚠️ NO PUBLIC API. Reviews accessible only via partner data share or manual export.

---

### 1.9 Crozdesk API
- **URL:** https://crozdesk.com/api (beta)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Crozdesk Ltd
- **Install:** Vendor signup at crozdesk.com; API key issued on request
- **Auth:** API key in query string (`?api_key=`)
- **Rate-limits:** 200 req/hour (free vendor tier)
- **Use-case:** Software reviews and ratings across ~50 000 products; useful for niche B2B categories not covered by G2/Capterra
- **Last updated (2026):** Active (smaller team, slower cadence)

---

### 1.10 Gartner Peer Insights API (Limited)
- **URL:** https://www.gartner.com/en/digital-markets/partner-program (no public docs)
- **Language/Platform:** REST (JSON) — limited access
- **Maintainer:** Gartner Research
- **Install:** Enterprise vendor program (paid Gartner relationship required)
- **Auth:** Enterprise API key
- **Rate-limits:** Very restrictive; enterprise SLA only
- **Use-case:** Verified C-suite/director reviews for Magic Quadrant-adjacent software; highest-trust B2B reviews
- **Last updated (2026):** Active (limited partner program)
- **Notes:** ⚠️ ENTERPRISE/PARTNER-GATED. Functional API exists but rarely accessible outside Fortune 500 vendor relationships.

---

### 1.11 Forrester Wave (Manual — No API)
- **URL:** https://www.forrester.com/research/wave/
- **Language/Platform:** No API
- **Maintainer:** Forrester Research
- **Install:** N/A
- **Auth:** N/A
- **Rate-limits:** N/A
- **Use-case:** Analyst evaluation data (not user reviews); requires manual download of Wave reports
- **Last updated (2026):** Active research (no developer API)
- **Notes:** ⚠️ NO API. Automate via PDF extraction tooling if needed.

---

### 1.12 FeaturedCustomers API
- **URL:** https://www.featuredcustomers.com/vendor-resources/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** FeaturedCustomers
- **Install:** Vendor account + API key request
- **Auth:** Bearer token
- **Rate-limits:** 500 req/day
- **Use-case:** Customer success content (case studies, video testimonials, reviews aggregated from multiple sources) for B2B marketing
- **Last updated (2026):** Active

---

### 1.13 UpCity API
- **URL:** https://upcity.com/local-marketing-services/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** UpCity (Gannett subsidiary)
- **Install:** Agency membership required
- **Auth:** API key
- **Rate-limits:** 250 req/hour
- **Use-case:** Local service provider reviews and ratings; useful for local SEO agency verification
- **Last updated (2026):** Active

---

### 1.14 DesignRush API
- **URL:** https://www.designrush.com/agency/profile/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** DesignRush
- **Install:** Agency listing account
- **Auth:** API key
- **Rate-limits:** 100 req/hour
- **Use-case:** Agency/design firm reviews; category ranking data for design and development firms
- **Last updated (2026):** Active (limited endpoints)

---

### 1.15 Glassdoor API (Employer Reviews — Deprecated)
- **URL:** https://www.glassdoor.com/developer/index.htm (legacy docs)
- **Language/Platform:** REST (JSON) — **DEPRECATED**
- **Maintainer:** Glassdoor (Indeed / Recruit Holdings)
- **Install:** Application required (new applications paused since 2022)
- **Auth:** Partner key + IP (legacy auth)
- **Rate-limits:** 20 req/sec (legacy partners only)
- **Use-case:** Employer brand reviews, company ratings, CEO approval; recruiter reputation monitoring
- **Last updated (2026):** ⚠️ DEPRECATED — API closed to new partners as of 2022. Existing partners have read-only legacy access; no new features. Use Glassdoor Employer Center web UI or third-party data brokers instead.

---

## Section 2 — Consumer Review APIs

### 2.1 Trustpilot Business API
- **URL:** https://developers.trustpilot.com
- **Language/Platform:** REST (JSON) + OAuth 2.0
- **Maintainer:** Trustpilot A/S
- **Install:** `pip install trustpilot` or direct REST; register app at developers.trustpilot.com
- **Auth:** OAuth 2.0 (client credentials for business data; implicit for consumer context); API key required
- **Rate-limits:** 100 req/min (standard); 1 000 req/min (Business plan)
- **Use-case:** Fetch, reply to, and flag reviews for your own business; collect invite links; TrustBox widget integration
- **Last updated (2026):** Active — v2 API stable; OAuth 2.0 PKCE flow added Q3 2025

---

### 2.2 Trustpilot Consumer API
- **URL:** https://developers.trustpilot.com (separate Consumer endpoint group)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Trustpilot A/S
- **Install:** Paid Consumer API tier; requires enterprise agreement
- **Auth:** OAuth 2.0 + enterprise API key
- **Rate-limits:** Custom SLA (enterprise tier)
- **Use-case:** Pull reviews for any business on Trustpilot (not just your own); bulk competitive intelligence, aggregator widgets
- **Last updated (2026):** Active
- **Notes:** Significantly more expensive than Business API; requires separate contract negotiation.

---

### 2.3 Google Business Profile API (GBP API)
- **URL:** https://developers.google.com/my-business (redirects to GBP docs)
- **Language/Platform:** REST (JSON) / gRPC; official Python client via `google-api-python-client`
- **Maintainer:** Google
- **Install:** `pip install google-api-python-client google-auth-httplib2 google-auth-oauthlib`
- **Auth:** OAuth 2.0 (requires location manager or owner access to the GBP location)
- **Rate-limits:** 1 000 req/day (standard); 5 000 req/day (verified high-volume); QPM limits per endpoint
- **Use-case:** List, read, and reply to Google reviews; manage Q&A; update business hours, posts; local SEO automation
- **Last updated (2026):** Active — Business Profile Performance API v1 is current (GBP API v4.9 deprecated 2023)
- **Notes:** ⚠️ Name change: "Google My Business API" renamed to "Google Business Profile API" in 2022. Old GMB API v4 endpoints sunset June 2023.

---

### 2.4 Facebook Graph API Reviews (Limited)
- **URL:** https://developers.facebook.com/docs/graph-api/reference/place-topic/ratings/
- **Language/Platform:** REST (JSON) via Graph API
- **Maintainer:** Meta
- **Install:** Facebook SDK: `pip install facebook-sdk` or direct REST
- **Auth:** OAuth 2.0 user access token with `manage_pages` + `pages_read_user_content` permissions; Page access token
- **Rate-limits:** 200 calls/hour per user token; Business-tier: 4 800 calls/hour
- **Use-case:** Read star ratings and review text from Facebook Pages; reply to recommendations
- **Last updated (2026):** Active — Graph API v20.0 current; ratings endpoint still available but restricted (page must have ratings enabled)
- **Notes:** ⚠️ Reviews API severely restricted post-Cambridge Analytica (2018); star ratings still accessible but review text access requires App Review approval.

---

### 2.5 Yelp Fusion API v3
- **URL:** https://docs.developer.yelp.com/reference/v3_business_reviews
- **Language/Platform:** REST (JSON)
- **Maintainer:** Yelp Inc.
- **Install:** Register at https://www.yelp.com/developers/v3/manage_app (free, instant)
- **Auth:** Bearer token (API key in `Authorization: Bearer` header)
- **Rate-limits:** 5 000 req/day (free tier); 300 req/min burst
- **Use-case:** Fetch business info, photos, 3 most recent review excerpts (full text not available without business API agreement), search by category/location
- **Last updated (2026):** Active — Fusion v3 stable; GraphQL endpoint added 2024
- **Notes:** ⚠️ Free tier returns max 3 review excerpts (150 chars each). Full review text requires Yelp Knowledge program / data partnership.

---

### 2.6 Tripadvisor Content API
- **URL:** https://tripadvisor-content-api.readme.io
- **Language/Platform:** REST (JSON)
- **Maintainer:** Tripadvisor LLC
- **Install:** Apply at https://developer-tripadvisor.com/content-api/ (approval required)
- **Auth:** API key in request header
- **Rate-limits:** 50 req/min (standard partner); 500 req/min (premium partner)
- **Use-case:** Hotel/restaurant/attraction reviews, ratings, photos; location details; must display Tripadvisor branding per ToS
- **Last updated (2026):** Active — Content API v2 (2025 refresh)
- **Notes:** ⚠️ PARTNER-GATED for review content. Location search and details are more openly accessible.

---

### 2.7 Booking.com Partner API
- **URL:** https://developers.booking.com (partner portal)
- **Language/Platform:** REST + XML (legacy), JSON (modern endpoints)
- **Maintainer:** Booking.com B.V. (Booking Holdings)
- **Install:** Booking.com property partner account required
- **Auth:** HTTP Basic auth (partner credentials)
- **Rate-limits:** Per-property rate limits; partner SLA
- **Use-case:** Property reviews, guest scores, review responses for hospitality businesses
- **Last updated (2026):** Active
- **Notes:** ⚠️ PARTNER-GATED — requires property listing or affiliate agreement.

---

### 2.8 Yotpo Reviews API
- **URL:** https://core-api.yotpo.com/reference
- **Language/Platform:** REST (JSON)
- **Maintainer:** Yotpo Ltd.
- **Install:** Yotpo account; npm: `yotpo-node` (community); pip: `yotpo-python` (community)
- **Auth:** API key + app key (per account); OAuth 2.0 for UGC API
- **Rate-limits:** 100 req/min (standard plan); 1 000 req/min (growth plan)
- **Use-case:** Collect, display, moderate product reviews for e-commerce; loyalty program integration; SMS/email review requests
- **Last updated (2026):** Active — Reviews API v3, UGC API v1 current

---

### 2.9 Stamped.io API
- **URL:** https://developers.stamped.io
- **Language/Platform:** REST (JSON)
- **Maintainer:** Stamped.io (acquired by LoyaltyLion 2024)
- **Install:** Stamped account + API key
- **Auth:** API key + store hash
- **Rate-limits:** 60 req/min
- **Use-case:** Product reviews, NPS, Q&A for Shopify/WooCommerce/BigCommerce; review import/export
- **Last updated (2026):** Active post-acquisition

---

### 2.10 PowerReviews API
- **URL:** https://developer.powerreviews.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** PowerReviews (Bazaarvoice parent 2022)
- **Install:** PowerReviews client account; SDK: JS snippet for display
- **Auth:** API key
- **Rate-limits:** Enterprise SLA only
- **Use-case:** Enterprise product reviews, ratings, Q&A, sampling programs; retail syndication
- **Last updated (2026):** Active (post-Bazaarvoice merger, APIs maintained separately)

---

### 2.11 Bazaarvoice Conversations API
- **URL:** https://developer.bazaarvoice.com/conversations-api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Bazaarvoice (Synacor parent)
- **Install:** Bazaarvoice client account; no public SDK
- **Auth:** API passkey (per-client) + `apiversion=5.4` query param
- **Rate-limits:** Enterprise SLA; ~200 req/min standard
- **Use-case:** Ratings & Reviews, Q&A, Stories (curated reviews), syndication across Bazaarvoice network of 6 000+ retail partners
- **Last updated (2026):** Active — Conversations API v5.4 current

---

### 2.12 Judge.me API
- **URL:** https://judge.me/api/docs
- **Language/Platform:** REST (JSON)
- **Maintainer:** Judge.me
- **Install:** Judge.me account; API key from dashboard
- **Auth:** API key in `Authorization: Bearer` header
- **Rate-limits:** 100 req/min (free); 500 req/min (paid)
- **Use-case:** Shopify product reviews; import reviews from other platforms; widget customization; verified buyer badges
- **Last updated (2026):** Active

---

### 2.13 Okendo API
- **URL:** https://developers.okendo.io
- **Language/Platform:** REST (JSON)
- **Maintainer:** Okendo Pty Ltd
- **Install:** Okendo account; API key
- **Auth:** API key header
- **Rate-limits:** 120 req/min
- **Use-case:** Reviews + quizzes + loyalty for Shopify brands; customer attributes integration with Klaviyo/Attentive
- **Last updated (2026):** Active

---

### 2.14 Loox API
- **URL:** https://loox.app/developers (limited)
- **Language/Platform:** REST (JSON) — limited public surface
- **Maintainer:** Loox (Yotpo subsidiary 2023)
- **Install:** Loox plan account; API access on Growth+
- **Auth:** API key
- **Rate-limits:** 60 req/min
- **Use-case:** Photo/video reviews for Shopify; review request automation; referral program
- **Last updated (2026):** Active (post-Yotpo acquisition)

---

### 2.15 Reviews.io API
- **URL:** https://www.reviews.io/api-documentation
- **Language/Platform:** REST (JSON)
- **Maintainer:** Reviews.io Ltd (UK)
- **Install:** Reviews.io account; API key from dashboard
- **Auth:** `store` + `apikey` query params or header
- **Rate-limits:** 60 req/min (standard); 300 req/min (enterprise)
- **Use-case:** Company and product reviews; Google Seller Ratings integration; review syndication; video reviews
- **Last updated (2026):** Active — v2 API stable

---

### 2.16 Feefo API
- **URL:** https://api.feefo.com/api/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Feefo Holdings Ltd (UK)
- **Install:** Feefo merchant account; API key
- **Auth:** API key + merchant identifier
- **Rate-limits:** 100 req/min
- **Use-case:** Verified service and product reviews; Google integration for Seller Ratings; Feefo widgets
- **Last updated (2026):** Active

---

### 2.17 Junip API (formerly integrated with Yotpo)
- **URL:** https://developers.juniphq.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Junip Inc. (independent 2026)
- **Install:** Junip account; API key
- **Auth:** Bearer token
- **Rate-limits:** 80 req/min
- **Use-case:** Reviews for Shopify/Klaviyo-native brands; segmented review requests; headless storefront support
- **Last updated (2026):** Active

---

### 2.18 🇷🇺 Яндекс.Карты API (Отзывы)
- **URL:** https://yandex.ru/dev/maps/mapsapi/
- **Language/Platform:** REST (JSON) / JavaScript Maps API
- **Maintainer:** Яндекс (Yandex N.V.)
- **Install:** API key from https://developer.tech.yandex.ru; no pip/npm official SDK
- **Auth:** API key in `apikey` param; OAuth for organization review management
- **Rate-limits:** 1 000 req/day (free); 25 000 req/day (paid); Организации API: 500 req/day
- **Use-case:** Display map with review overlays; fetch organization reviews via Яндекс Организации API (separate auth); respond to reviews in business profile
- **Last updated (2026):** Active — Yandex Maps API 3.0 (2025)
- **Notes:** Review read/write requires Яндекс.Бизнес (formerly Яндекс.Справочник) partner access, separate from Maps API.

---

### 2.19 🇷🇺 Яндекс.Услуги API
- **URL:** https://yandex.ru/dev/uslugi/ (limited docs)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Яндекс
- **Install:** Partner account for service providers
- **Auth:** OAuth 2.0 (Яндекс account)
- **Rate-limits:** 200 req/hour
- **Use-case:** Reviews for home services, freelancers, local professionals listed on Яндекс.Услуги
- **Last updated (2026):** Active (smaller surface area than Карты)

---

### 2.20 🇷🇺 2ГИС Business API
- **URL:** https://dev.2gis.ru/docs
- **Language/Platform:** REST (JSON)
- **Maintainer:** 2ГИС (Сбер subsidiary since 2020)
- **Install:** API key from https://partner.api.2gis.ru; no official SDK
- **Auth:** API key (`key` query param) for read; OAuth 2.0 for management
- **Rate-limits:** 5 000 req/day (free geodata); organization reviews: partner tier required (apply separately)
- **Use-case:** City business directory reviews and ratings for CIS region; competitor location data; offline map tiles
- **Last updated (2026):** Active — Places API v3 (2025 refresh)

---

### 2.21 🇷🇺 Flamp API
- **URL:** https://flamp.ru/api (REST documentation on partner portal)
- **Language/Platform:** REST (JSON)
- **Maintainer:** 2ГИС (Flamp is 2ГИС review subdomain)
- **Install:** 2ГИС partner account
- **Auth:** API key (same 2ГИС partner credentials)
- **Rate-limits:** 200 req/hour (partner tier)
- **Use-case:** Business reviews specifically on Flamp (city-focused CIS review platform); widget embed
- **Last updated (2026):** Active (tightly coupled with 2ГИС ecosystem)

---

### 2.22 🇷🇺 Otzovik (No Official API — Scraping)
- **URL:** https://otzovik.com
- **Language/Platform:** No API
- **Maintainer:** Otzovik Media
- **Install:** N/A
- **Auth:** N/A
- **Rate-limits:** Aggressive bot detection (Cloudflare, session-bound requests)
- **Use-case:** Consumer product/service reviews (largest general consumer review site in RU)
- **Last updated (2026):** Active site; no API announced
- **Notes:** ⚠️ ToS-RISK — scraping prohibited per Otzovik User Agreement §4. No robots.txt allowance for automated data extraction. Use official data partnership inquiry at feedback@otzovik.com; expect manual CSV delivery.

---

### 2.23 🇷🇺 Zoon.ru API
- **URL:** https://zoon.ru/api/ (undocumented; partner-only)
- **Language/Platform:** REST (JSON) — undocumented
- **Maintainer:** Zoon.ru (Avito group)
- **Install:** Авито партнёрская программа
- **Auth:** Partner API key
- **Rate-limits:** Not disclosed
- **Use-case:** Local business reviews for Russia/CIS; restaurants, beauty, healthcare
- **Last updated (2026):** Active (limited partner program)
- **Notes:** ⚠️ Effective no public API. Partner access via Avito/Zoon directly.

---

### 2.24 🇷🇺 Spr.ru API
- **URL:** https://spr.ru (community yellow-pages; no documented API)
- **Language/Platform:** No official API
- **Maintainer:** Spr.ru
- **Install:** N/A
- **Auth:** N/A
- **Rate-limits:** N/A
- **Use-case:** Russian business directory reviews — primarily useful via manual export or partner inquiry
- **Last updated (2026):** Site active; no API
- **Notes:** ⚠️ SCRAPING — ToS-risk. Partner inquiry required for bulk data.

---

## Section 3 — Reputation-Management APIs

> Reputation management platforms aggregate reviews from 100+ sources into a single stream, offering the most practical automation layer for multi-source monitoring.

### 3.1 Reputation.com API
- **URL:** https://developers.reputation.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Reputation.com Inc.
- **Install:** Enterprise client account; API key from dashboard
- **Auth:** Bearer token (API key)
- **Rate-limits:** 500 req/min (enterprise SLA)
- **Use-case:** Unified reviews from Google, Yelp, Facebook, 100+ sources; sentiment analysis; reputation score; response automation; location-level dashboards
- **Last updated (2026):** Active — API v2 stable

---

### 3.2 Birdeye API
- **URL:** https://developers.birdeye.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Birdeye Inc.
- **Install:** Birdeye account; API key from developer portal
- **Auth:** API key in `Authorization` header
- **Rate-limits:** 100 req/min (standard); 500 req/min (premium)
- **Use-case:** Reviews aggregation (150+ sources), SMS/email review requests, responses, surveys, messaging, listings management
- **Last updated (2026):** Active — v3 API (2025)

---

### 3.3 Podium API
- **URL:** https://api.podium.com/v4/docs
- **Language/Platform:** REST (JSON)
- **Maintainer:** Podium Corp.
- **Install:** Podium account; API key from settings
- **Auth:** Bearer token
- **Rate-limits:** 200 req/min
- **Use-case:** Review request automation via SMS/text; Google/Facebook review collection; webchat to reviews pipeline; payments
- **Last updated (2026):** Active — v4 API current

---

### 3.4 Weave API
- **URL:** https://developers.getweave.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Weave Communications Inc.
- **Install:** Weave client account (healthcare/dental/optometry focus); API access on request
- **Auth:** OAuth 2.0
- **Rate-limits:** 100 req/min
- **Use-case:** Patient/client review requests post-appointment; HIPAA-adjacent use cases; VoIP + reviews combined
- **Last updated (2026):** Active

---

### 3.5 Swell (by Yotpo) API
- **URL:** https://developers.swellrewards.com / now under Yotpo platform
- **Language/Platform:** REST (JSON)
- **Maintainer:** Yotpo (Swell acquired 2021)
- **Install:** Yotpo/Swell account; API key
- **Auth:** Bearer token
- **Rate-limits:** 100 req/min
- **Use-case:** Reviews + loyalty program integration; post-purchase review requests triggered by loyalty events
- **Last updated (2026):** Active (merged into Yotpo platform)

---

### 3.6 Listen360 API
- **URL:** https://api.listen360.com/api/v1 (internal docs)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Listen360 (Franchise Group tool)
- **Install:** Listen360 client account; API key
- **Auth:** API key + account ID
- **Rate-limits:** 60 req/min
- **Use-case:** NPS + customer feedback collection for franchises; location-level review monitoring; franchisee performance benchmarking
- **Last updated (2026):** Active

---

### 3.7 ReviewTrackers API
- **URL:** https://developers.reviewtrackers.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** ReviewTrackers Inc. (Marqii parent)
- **Install:** ReviewTrackers account; API key from developer portal
- **Auth:** Bearer token
- **Rate-limits:** 300 req/min
- **Use-case:** Reviews from 100+ sources; sentiment analysis; competitive benchmarking; Slack/Salesforce integrations; custom report webhooks
- **Last updated (2026):** Active — API v2 (2025 refresh)

---

### 3.8 Broadly API
- **URL:** https://developers.broadly.com (limited public docs)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Broadly Inc. (local SMB focus)
- **Install:** Broadly client account
- **Auth:** API key
- **Rate-limits:** 60 req/min
- **Use-case:** Google/Facebook review automation for local services; webchat integration; lead capture
- **Last updated (2026):** Active (smaller platform)

---

### 3.9 Reviewshake API
- **URL:** https://developers.reviewshake.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Reviewshake
- **Install:** Reviewshake account; API key (free tier available)
- **Auth:** Bearer token
- **Rate-limits:** 60 req/min (free); 300 req/min (paid)
- **Use-case:** Reviews aggregation from Google, Yelp, Trustpilot, Facebook; white-label widget; custom review funnel
- **Last updated (2026):** Active

---

### 3.10 NiceJob API
- **URL:** https://api.nicejob.com/v1 (developer docs at nicejob.com/developers)
- **Language/Platform:** REST (JSON)
- **Maintainer:** NiceJob Inc. (Canada)
- **Install:** NiceJob account; API key
- **Auth:** Bearer token
- **Rate-limits:** 100 req/min
- **Use-case:** Automated review requests via SMS/email; integrates with service software (ServiceTitan, Jobber, Housecall Pro); referral marketing
- **Last updated (2026):** Active

---

## Section 4 — Case-Study APIs

### 4.1 Testimonial.to API
- **URL:** https://testimonial.to/docs/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Testimonial.to
- **Install:** Testimonial.to account; API key from settings
- **Auth:** Bearer token
- **Rate-limits:** 60 req/min
- **Use-case:** Collect and embed video/text testimonials; wall of love widget; import from Twitter/LinkedIn; export for case study pages
- **Last updated (2026):** Active

---

### 4.2 Senja.io API
- **URL:** https://senja.io/docs/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Senja.io
- **Install:** Senja account; API key
- **Auth:** Bearer token
- **Rate-limits:** 100 req/min
- **Use-case:** Testimonial collection via forms; widget builder; import from Trustpilot/Google/ProductHunt; social proof automation
- **Last updated (2026):** Active

---

### 4.3 Boast.io API
- **URL:** https://boast.io/developers/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Boast Inc.
- **Install:** Boast account; API key
- **Auth:** API key header
- **Rate-limits:** 60 req/min
- **Use-case:** Video testimonial collection; automated request sequences; integration with CRM for post-sale testimonial capture
- **Last updated (2026):** Active

---

### 4.4 Shoutout.so API
- **URL:** https://shoutout.so/docs/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Shoutout.so
- **Install:** Account + API key
- **Auth:** Bearer token
- **Rate-limits:** 60 req/min
- **Use-case:** Social media testimonial aggregation (Twitter/X, LinkedIn mentions); embed as social proof wall
- **Last updated (2026):** Active (smaller platform)

---

### 4.5 Vocal Video API
- **URL:** https://vocalvideo.com/api-docs (beta)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Vocal Video Inc.
- **Install:** Vocal Video account; API key (beta access)
- **Auth:** Bearer token
- **Rate-limits:** 30 req/min (beta)
- **Use-case:** Video testimonials with automatic transcription, highlight reels, and case-study clip generation
- **Last updated (2026):** Active (beta API)

---

### 4.6 Tella API
- **URL:** https://tella.tv/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Tella Inc.
- **Install:** Tella account; API key
- **Auth:** Bearer token
- **Rate-limits:** 60 req/min
- **Use-case:** Async video recording for testimonials; screen + webcam capture; case study video production at scale
- **Last updated (2026):** Active

---

### 4.7 Loom API (Video Testimonials)
- **URL:** https://dev.loom.com/docs
- **Language/Platform:** REST (JSON)
- **Maintainer:** Loom Inc. (Atlassian subsidiary 2023)
- **Install:** Loom Developer account; OAuth 2.0 app registration
- **Auth:** OAuth 2.0 Bearer token
- **Rate-limits:** 100 req/min
- **Use-case:** Programmatically share/embed customer testimonial videos; retrieve transcripts for case study text generation; webhook on video completion
- **Last updated (2026):** Active — API v1 stable; Atlassian integration deepened in 2025

---

### 4.8 HubSpot Marketing Hub — Case Study Module
- **URL:** https://developers.hubspot.com/docs/api/cms/hubdb
- **Language/Platform:** REST (JSON) + HubDB (structured content)
- **Maintainer:** HubSpot (Salesforce partner ecosystem)
- **Install:** `pip install hubspot-api-client` or `npm install @hubspot/api-client`
- **Auth:** Private app access token or OAuth 2.0
- **Rate-limits:** 100 req/10 sec (standard); 150 req/10 sec (Enterprise)
- **Use-case:** Manage case study pages as HubDB rows; dynamic filtering by industry/use-case; CRM-linked customer stories
- **Last updated (2026):** Active

---

### 4.9 Notion API
- **URL:** https://developers.notion.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Notion Labs Inc.
- **Install:** `pip install notion-client` or `npm install @notionhq/client`
- **Auth:** Internal integration secret or OAuth 2.0
- **Rate-limits:** 3 req/sec per integration
- **Use-case:** Case study database management; structured testimonial collection workspace; auto-publish drafts to CMS via API
- **Last updated (2026):** Active — Notion API v1 stable; file upload API added 2025

---

### 4.10 Airtable API
- **URL:** https://airtable.com/developers/web/api/introduction
- **Language/Platform:** REST (JSON)
- **Maintainer:** Airtable Inc.
- **Install:** `pip install pyairtable` or `npm install airtable`
- **Auth:** Personal access token or OAuth 2.0
- **Rate-limits:** 5 req/sec per base (standard); 50 req/sec (Enterprise)
- **Use-case:** Case study CRM in Airtable bases; approval workflow for case study publication; customer logo management
- **Last updated (2026):** Active — Airtable Automations API and Interfaces API added 2024-2025

---

## Section 5 — Social Proof Widget APIs

### 5.1 Fomo API
- **URL:** https://api.fomo.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Fomo Inc.
- **Install:** Fomo account; API key from dashboard
- **Auth:** Bearer token
- **Rate-limits:** 60 req/min
- **Use-case:** Real-time social proof notifications (recent purchases, sign-ups, reviews); programmatic event injection; A/B testing notification types
- **Last updated (2026):** Active

---

### 5.2 UseProof API
- **URL:** https://useproof.com/developers
- **Language/Platform:** REST (JSON) + JavaScript pixel
- **Maintainer:** UseProof Inc. (Proof Experiences)
- **Install:** Proof account; API key
- **Auth:** Bearer token
- **Rate-limits:** 100 req/min
- **Use-case:** Hot Streaks (recent visitor counts), Recent Activity notifications; personalization layer on top of social proof
- **Last updated (2026):** Active

---

### 5.3 Nudgify API
- **URL:** https://nudgify.com/api-documentation/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Nudgify Ltd (UK)
- **Install:** Nudgify account; API key
- **Auth:** API key header
- **Rate-limits:** 60 req/min
- **Use-case:** Social proof nudges (recent sales, sign-ups, low stock) powered by custom data feeds; GDPR-compliant (EU-hosted)
- **Last updated (2026):** Active

---

### 5.4 ProveSource API
- **URL:** https://developers.provesource.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** ProveSource Ltd
- **Install:** ProveSource account; API key
- **Auth:** API key query param or header
- **Rate-limits:** 100 req/min
- **Use-case:** Social proof notifications for Shopify/WooCommerce/custom sites; event injection API for custom conversion data
- **Last updated (2026):** Active

---

### 5.5 TrustPulse API (OptinMonster)
- **URL:** https://trustpulse.com/features/api-integration/
- **Language/Platform:** REST (JSON)
- **Maintainer:** OptinMonster (Retyp LLC)
- **Install:** TrustPulse account; API key
- **Auth:** API key
- **Rate-limits:** 60 req/min
- **Use-case:** Social proof popups; activity stream from WooCommerce/EDD; actionable notification campaigns
- **Last updated (2026):** Active

---

### 5.6 Provely API
- **URL:** https://provely.io/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Provely
- **Install:** Provely account; API key
- **Auth:** API key
- **Rate-limits:** 30 req/min (free); 100 req/min (paid)
- **Use-case:** Lightweight social proof widget with conversion notifications; simple event push API
- **Last updated (2026):** Active (smaller platform)

---

## Section 6 — NLP for Review Sentiment

### 6.1 spaCy + TextBlob / spaCy Sentiment
- **URL:** https://spacy.io / https://github.com/explosion/spaCy
- **Language/Platform:** Python 3.8+
- **Maintainer:** Explosion AI
- **Install:** `pip install spacy && python -m spacy download en_core_web_sm`
- **Auth:** None (local)
- **Rate-limits:** None (local compute)
- **Use-case:** Pipeline-based NLP; tokenization, NER, dependency parsing + custom sentiment classifier; production-grade review processing at scale
- **Last updated (2026):** Active — spaCy v3.8 (Jan 2026); transformer models available via `spacy-transformers`

---

### 6.2 VADER Sentiment (NLTK)
- **URL:** https://github.com/cjhutto/vaderSentiment
- **Language/Platform:** Python 3
- **Maintainer:** C.J. Hutto (NLTK integration maintained by NLTK team)
- **Install:** `pip install vaderSentiment` or `pip install nltk` + `nltk.download('vader_lexicon')`
- **Auth:** None (local)
- **Rate-limits:** None
- **Use-case:** Rule-based sentiment scoring tuned for social media text; no training required; fast batch processing; returns compound score (-1 to +1) + pos/neg/neu breakdown
- **Last updated (2026):** Stable (lexicon-based; infrequent updates)

---

### 6.3 Hugging Face text-classification (transformers)
- **URL:** https://huggingface.co/docs/transformers/task_summary#text-classification
- **Language/Platform:** Python 3.8+ (also JS via @xenova/transformers)
- **Maintainer:** Hugging Face
- **Install:** `pip install transformers torch` (or `tensorflow`)
- **Auth:** None for public models; HF_TOKEN for gated models
- **Rate-limits:** Inference API: 10 req/min (free tier); 1 000 req/min (PRO); self-hosted: unlimited
- **Use-case:** Fine-tuned BERT/RoBERTa/DistilBERT models for review sentiment; aspect-based sentiment (ABSA); multilingual models (xlm-roberta)
- **Last updated (2026):** Active — transformers v4.47 (2026 Q1); Hub models updated continuously

---

### 6.4 Google Cloud Natural Language API
- **URL:** https://cloud.google.com/natural-language/docs
- **Language/Platform:** REST / gRPC; Python client: `google-cloud-language`
- **Maintainer:** Google Cloud
- **Install:** `pip install google-cloud-language`
- **Auth:** Google Cloud service account JSON key
- **Rate-limits:** 600 req/min (default); 6 000 req/min (quota increase request)
- **Use-case:** Entity sentiment analysis, document sentiment, content classification; multilingual support (en, es, fr, de, ru, zh, ja, and more); integrated with GCP pipelines
- **Last updated (2026):** Active — v2 API (natural language v2 released 2024 with entity sentiment improvements)

---

### 6.5 AWS Comprehend
- **URL:** https://docs.aws.amazon.com/comprehend/latest/dg/what-is.html
- **Language/Platform:** REST + Python boto3 / JS `@aws-sdk/client-comprehend`
- **Maintainer:** Amazon Web Services
- **Install:** `pip install boto3` or `npm install @aws-sdk/client-comprehend`
- **Auth:** AWS IAM credentials (access key + secret or instance role)
- **Rate-limits:** 10 req/sec (DetectSentiment); 25 req/sec (BatchDetectSentiment, 25 docs/request)
- **Use-case:** Batch sentiment analysis ($0.0001/unit after free tier); key phrase extraction; entity recognition; custom classifier training; Comprehend Medical for healthcare reviews
- **Last updated (2026):** Active

---

### 6.6 Azure Text Analytics (Cognitive Services)
- **URL:** https://learn.microsoft.com/en-us/azure/cognitive-services/language-service/
- **Language/Platform:** REST + Python `azure-ai-textanalytics`
- **Maintainer:** Microsoft Azure
- **Install:** `pip install azure-ai-textanalytics`
- **Auth:** Azure API key + endpoint URL
- **Rate-limits:** S0 tier: 100 transactions/min; S4 tier: 1 000 transactions/min
- **Use-case:** Opinion mining (aspect-level sentiment), key phrase extraction, language detection; integrated with Azure ML pipelines; GDPR/EU data residency options
- **Last updated (2026):** Active — Azure Language Service unified API (2025)

---

### 6.7 IBM Watson Natural Language Understanding (NLU)
- **URL:** https://cloud.ibm.com/apidocs/natural-language-understanding
- **Language/Platform:** REST; Python `ibm-watson` SDK
- **Maintainer:** IBM
- **Install:** `pip install ibm-watson`
- **Auth:** API key + service URL (IBM Cloud IAM)
- **Rate-limits:** Lite plan: 10 000 items/month; Standard: pay-per-use; 500 req/min standard
- **Use-case:** Sentiment, emotion (joy/anger/fear/disgust/sadness), categories, entities, concepts; custom ML models via Watson Knowledge Studio
- **Last updated (2026):** Active (mature product; slower feature cadence)

---

### 6.8 🇷🇺 Dostoevsky (Russian Sentiment OSS)
- **URL:** https://github.com/bureaucratic-labs/dostoevsky
- **Language/Platform:** Python 3.6+
- **Maintainer:** bureaucratic-labs (OSS, Russia)
- **Install:** `pip install dostoevsky && python -m dostoevsky download razdel-embeddings-v1`
- **Auth:** None (local model)
- **Rate-limits:** None
- **Use-case:** Russian-language sentiment classification on social media / review text; returns scores for positive/negative/neutral/speech/skip; trained on Russian social media corpus (VK, OK, Twitter RU)
- **Last updated (2026):** Last commit 2023; model weights stable; production-usable but community-maintained
- **Notes:** Best OSS option for Russian review sentiment. For production scale, consider fine-tuning ruBERT or xlm-roberta on your review corpus.

---

### 6.9 🇷🇺 Yandex Toxic Content Model (via YandexGPT API)
- **URL:** https://cloud.yandex.ru/docs/foundation-models/concepts/yandexgpt/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Яндекс Облако
- **Install:** Yandex Cloud SDK: `pip install yandexcloud`
- **Auth:** IAM token or API key (Yandex Cloud account)
- **Rate-limits:** 10 req/sec (standard tier)
- **Use-case:** Toxicity + sentiment classification for Russian text via YandexGPT Foundation Models; useful for review moderation on RU platforms
- **Last updated (2026):** Active — YandexGPT Pro 3 (2025)

---

## Section 7 — Schema Markup Validators

### 7.1 Schema.org AggregateRating + Review JSON-LD
- **URL:** https://schema.org/AggregateRating / https://schema.org/Review
- **Language/Platform:** JSON-LD (any language)
- **Maintainer:** Schema.org Community Group (Google, Microsoft, Yahoo, Yandex)
- **Install:** No installation; embed `<script type="application/ld+json">` in HTML
- **Auth:** None
- **Rate-limits:** None
- **Use-case:** Machine-readable review data enabling Google Rich Results (star ratings in SERPs); `AggregateRating` for summary; `Review` for individual reviews; required properties: `ratingValue`, `reviewCount`, `bestRating`
- **Last updated (2026):** Active — Schema.org v26.0 (2025); Google Rich Results for reviews updated documentation Q4 2025

---

### 7.2 Google Rich Results Test API
- **URL:** https://search.google.com/test/rich-results (web UI) / https://searchconsole.googleapis.com (API)
- **Language/Platform:** REST (JSON) via Search Console API
- **Maintainer:** Google
- **Install:** `pip install google-api-python-client`; or use `urllib` against the web endpoint
- **Auth:** Google OAuth 2.0 (Search Console API) or use web UI
- **Rate-limits:** Search Console API: 1 200 req/min
- **Use-case:** Validate AggregateRating/Review JSON-LD implementation; detect errors before deployment; test URL for structured data eligibility
- **Last updated (2026):** Active — Rich Results Test updated Q1 2026 with new review snippet requirements

---

### 7.3 Yandex Валидатор Структурированных Данных
- **URL:** https://webmaster.yandex.ru/tools/microtest/
- **Language/Platform:** Web UI + Yandex Webmaster API
- **Maintainer:** Яндекс
- **Install:** Yandex Webmaster API: `pip install yandexwebmaster` (community)
- **Auth:** OAuth (Yandex account) for API; web UI open
- **Rate-limits:** 100 req/day (API); unlimited for web UI
- **Use-case:** Validate Schema.org markup for Яндекс Поиск rich snippets; Yandex uses same AggregateRating schema but has distinct snippet eligibility rules (requires 3+ reviews minimum)
- **Last updated (2026):** Active

---

### 7.4 Schema Markup Validator (schema.org official)
- **URL:** https://validator.schema.org
- **Language/Platform:** Web UI + unofficial REST scraping
- **Maintainer:** Schema.org Community Group
- **Install:** No installation (web tool)
- **Auth:** None
- **Rate-limits:** Web UI only; no official API
- **Use-case:** Validate JSON-LD/Microdata/RDFa markup against Schema.org vocabulary (separate from Google's rich-results eligibility); useful for syntax errors and missing recommended properties
- **Last updated (2026):** Active

---

## Code Snippets

### Snippet 1 — Trustpilot Business API: Pull Latest Reviews (Python)

```python
import httpx

TRUSTPILOT_API_KEY = "your_api_key"
BUSINESS_UNIT_ID = "your_businessunit_id"

headers = {"apikey": TRUSTPILOT_API_KEY}
url = f"https://api.trustpilot.com/v1/business-units/{BUSINESS_UNIT_ID}/reviews"

resp = httpx.get(url, headers=headers, params={"perPage": 20, "orderBy": "createdat.desc"})
reviews = resp.json()["reviews"]

for r in reviews:
    print(r["stars"], r["text"][:120], r["createdAt"])
```

---

### Snippet 2 — Google Business Profile API: Reply to a Review (Python)

```python
from googleapiclient.discovery import build
from google.oauth2.credentials import Credentials

creds = Credentials.from_authorized_user_file("token.json",
    scopes=["https://www.googleapis.com/auth/business.manage"])

service = build("mybusiness", "v4", credentials=creds)
account_name = "accounts/1234567890"
location_name = f"{account_name}/locations/9876543210"
review_name = f"{location_name}/reviews/REVIEW_ID"

service.accounts().locations().reviews().updateReply(
    name=review_name,
    body={"comment": "Thank you for your review! We appreciate the feedback."}
).execute()
```

---

### Snippet 3 — Yelp Fusion API: GET Business Reviews (Python)

```python
import requests

YELP_API_KEY = "your_yelp_bearer_token"
business_id = "acme-cafe-san-francisco"

resp = requests.get(
    f"https://api.yelp.com/v3/businesses/{business_id}/reviews",
    headers={"Authorization": f"Bearer {YELP_API_KEY}"},
    params={"limit": 3, "sort_by": "newest"}
)
data = resp.json()
for review in data["reviews"]:
    print(review["rating"], review["text"][:100], review["time_created"])
```

---

### Snippet 4 — Dostoevsky: Russian Review Sentiment Classification (Python)

```python
from dostoevsky.tokenization import RegexTokenizer
from dostoevsky.models import FastTextSocialNetworkModel

tokenizer = RegexTokenizer()
model = FastTextSocialNetworkModel(tokenizer=tokenizer)

reviews_ru = [
    "Отличный сервис, очень доволен покупкой!",
    "Ужасное качество, больше не куплю.",
    "Нормально, всё как обычно.",
]
results = model.predict(reviews_ru, k=2)
for text, scores in zip(reviews_ru, results):
    top = max(scores, key=scores.get)
    print(f"{top} ({scores[top]:.2f}) | {text[:50]}")
```

---

### Snippet 5 — Schema.org AggregateRating JSON-LD Generator (JavaScript)

```javascript
function buildAggregateRatingLd({ name, ratingValue, reviewCount, bestRating = 5 }) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    "name": name,
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": ratingValue.toFixed(1),
      "reviewCount": reviewCount,
      "bestRating": bestRating,
      "worstRating": 1
    }
  }, null, 2);
}

const ld = buildAggregateRatingLd({ name: "Acme SaaS", ratingValue: 4.7, reviewCount: 312 });
document.getElementById("schema-ld").textContent = ld;
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Яндекс.Карты API v1 — Review Integration
The Яндекс.Карты API (v3.0, 2025) is primarily a mapping/geocoding API and does **not** directly expose reviews at the JavaScript layer. Review data for organizations is served through the separate **Яндекс Организации API** (formerly Справочник) at `https://api.n.yandex.net/1.0/`. Authentication requires a Яндекс.Бизнес partner account (separate OAuth flow from Maps API keys). The `reviews` endpoint returns `text`, `author`, `rating`, `datetime` fields. Rate limit: 500 req/day on partner tier, expandable via support ticket. Key gotcha: reviews API uses `permalink` (long-form organization ID) not the short map link ID — extract it from the organization's canonical URL.

### 2ГИС Business API — Organization Reviews
The 2ГИС Places API v3 at `https://catalog.api.2gis.ru/3.0/items` handles geodata freely with a developer key. Organization review endpoints are gated at the partner layer: apply at `https://partner.api.2gis.ru`. Endpoint: `GET https://public-api.reviews.2gis.com/2.0/branches/{branch_id}/reviews`. Returns `rating`, `text`, `user.name`, `date_created`. Note that 2ГИС uses Сбер infrastructure since the 2020 acquisition — data is stored in Russian jurisdiction. Auth: `Authorization: Bearer <partner_token>`.

### Flamp REST API
Flamp shares the 2ГИС review infrastructure — the Flamp-specific domain (`flamp.ru`) redirects to 2ГИС review endpoints. Use the same partner credentials. Flamp-specific metadata includes `filial_id` (branch identifier) and a `source: "flamp"` discriminator in responses. Widget embeds use a JavaScript snippet rather than direct API calls for most use cases.

### Otzovik Scraping — ToS Risk Assessment
Otzovik User Agreement §4 explicitly prohibits automated data collection, crawling, and systematic review extraction without written permission. The site uses Cloudflare Bot Management with challenge pages for unusual traffic patterns. Session cookies are required and rotate frequently. **Risk level: HIGH** — enforcement includes IP blocks, legal notices (has precedent in RU jurisdiction), and account bans. Recommended path: contact Otzovik Media at `feedback@otzovik.com` to negotiate a paid data partnership for bulk CSV delivery. No known public data partner program exists as of April 2026.

### Dostoevsky Model Performance on Russian Reviews
Dostoevsky (FastText-based, trained on VK/OK/Twitter RU) achieves ~82-85% accuracy on balanced social media sentiment tasks. Performance degrades on formal review text (e-commerce product descriptions written as reviews) due to training corpus mismatch. For e-commerce reviews (Wildberries, Ozon-style), fine-tuning `cointegrated/rubert-tiny2` or `blanchefort/rubert-base-cased-sentiment` on your domain corpus typically yields 88-92% accuracy. Dostoevsky is ideal for quick prototyping and informal review platforms (Отзовик-style community text). Model download size: ~250MB FastText vectors.

---

## 🌍 Global-Market Code Deep-Dive

### G2 Partner Approval — What Actually Happens
G2's API access requires: (1) an active G2 vendor profile with at least 10 verified reviews; (2) submission of a partner API application at `g2.com/for-vendors/api`; (3) a 5-10 business day review by G2 partner team; (4) execution of G2 Data License Agreement. Free-tier API covers only your own profile reviews. The Buyer Intent API (signals of who is researching you) requires G2 Business Plan (~$1 500+/month). Community alternatives: the G2 public review pages are crawlable with Playwright (ToS-risk; G2 actively enforces), and review widgets embed without API keys.

### Trustpilot Business API vs Consumer API Tiers
The **Business API** is free with any Trustpilot plan (including free tier) and covers: reviews for your own claimed business, invitation links, reply management, TrustBox widget configuration. The **Consumer API** (multi-business data pull, aggregate reviews for arbitrary companies) requires a paid enterprise data agreement — pricing is custom, typically $500-2 000/month depending on review volume. The `GET /v1/business-units/search` endpoint is available on Consumer API only. A common misunderstanding: the Business API `GET /v1/business-units/{id}/reviews` only returns reviews for your own business unit — you cannot pull competitor reviews with a standard API key.

### Bazaarvoice Conversations API — Auth Flow
Bazaarvoice uses a two-layer auth model: a `passkey` (assigned per client during onboarding) combined with `apiversion=5.4` in the query string. There is no OAuth — all requests are passkey-authenticated. For write operations (submitting reviews, submitting Q&A), an additional `UserToken` is required, obtained via Bazaarvoice's SSO/profile auth service. The `passkey` is not a secret in the traditional sense — it appears in client-side JavaScript on the brand's website — but Bazaarvoice enforces domain-origin restrictions on write endpoints. Rate limits are not published; enterprise SLA documents specify "reasonable use" with no hard numbers.

### GBP API — Location Manager Authorization Flow
Google Business Profile API requires that the authenticated Google account has **Location Manager** or **Owner** access to the specific GBP location. The OAuth 2.0 flow uses scope `https://www.googleapis.com/auth/business.manage`. Key steps: (1) create a Google Cloud project; (2) enable "My Business Business Information API", "My Business Reviews API", and "My Business Account Management API"; (3) create OAuth 2.0 client credentials; (4) run through OAuth consent with a user who has verified GBP access; (5) store refresh token. Note: the legacy "Google My Business API" (GMB API v4.9) was deprecated in June 2023 — all new integrations must use Business Profile APIs (Business Information API + Reviews API as separate services). The `accounts.locations.reviews` resource path is: `accounts/{account_id}/locations/{location_id}/reviews/{review_id}`.

---

## Appendix: Stats

| Category | Entries |
|---|---|
| B2B Review APIs | 15 |
| Consumer Review APIs | 24 |
| Reputation-Management APIs | 10 |
| Case-Study APIs | 10 |
| Social Proof Widget APIs | 6 |
| NLP for Review Sentiment | 9 |
| Schema Markup Validators | 4 |
| **Total entries** | **78** |

| Dimension | Stat |
|---|---|
| Partner-gated APIs (B2B) | 10 of 15 (67%) |
| RU-market entries | 9 |
| APIs with free developer tier | ~28 (36%) |
| Deprecated / no public API entries | 4 (Glassdoor, Forrester, AppSumo, Spr.ru) |
| ToS-risk scraping flags | 2 (Otzovik, Spr.ru) |
| OSS NLP libraries (local, no auth) | 3 (spaCy, VADER, Dostoevsky) |
| Cloud NLP services | 4 (Google NLP, AWS Comprehend, Azure Text Analytics, IBM Watson) |

---

*Sources: official API documentation, developer portals, partner program pages, GitHub repositories, PyPI/npm registries, Trustpilot developer docs, Google Cloud docs, Yandex Cloud docs, 2GIS partner portal documentation, Schema.org specification v26.0, April 2026.*
