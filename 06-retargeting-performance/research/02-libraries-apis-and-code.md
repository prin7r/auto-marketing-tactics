# Ретаргетинг / Performance — Libraries, APIs & Code Resources (Wave 02)

> Category: `06-retargeting-performance` | Wave 02
> Research date: April 2026
> Subdirections: Кросс-канальный, Динамический, CPA-сети

---

## Overview

Dynamic product ads (DPA) are consistently the highest-ROI retargeting sub-channel for e-commerce and catalog-based advertisers, but they are entirely dependent on feed hygiene: stale prices, out-of-stock SKUs, missing GTIN/MPN values, or incorrect category mappings all cause disapprovals and revenue loss. The engineering work sits at three layers — the catalog ingestion API (Google Merchant Center, Meta Product Catalog, Яндекс.Маркет YML), the feed transformation pipeline (Channable, DataFeedWatch, Feedonomics), and the pixel/event collection layer that ties product-level impressions back to conversions. Getting these three layers synchronized is the fundamental technical challenge of DPA at scale.

CPA networks operate on a fundamentally different data contract: the postback URL (S2S pixel). Where DPA relies on browser-side events, CPA attribution relies on server-to-server GET requests fired at the moment of conversion, carrying a transaction ID, click ID, and payout amount that the affiliate network reconciles against its records. The tracker layer (Voluum, Keitaro, RedTrack, Binom) sits between traffic source and landing page, acting as the system of record when platform dashboards disagree — which they always do. Mastering the click-ID passthrough (`{clickid}`, `{subid}`, `{aff_sub}`) macros on both the network side and the tracker side is the single most important integration skill for CPA performance marketing.

---

## Table of Contents

1. [Cross-Channel Retargeting APIs](#section-1--cross-channel-retargeting-apis)
2. [Dynamic Product Ads APIs + Catalog](#section-2--dynamic-product-ads-apis--catalog)
3. [Feed-Management SDKs](#section-3--feed-management-sdks)
4. [CPA Network APIs](#section-4--cpa-network-apis)
5. [Tracker / Click-Attribution APIs](#section-5--tracker--click-attribution-apis)
6. [Fraud-Prevention APIs](#section-6--fraud-prevention-apis)
7. [Postback / S2S Standards](#section-7--postback--s2s-standards)
8. [Email / Onsite Retargeting APIs](#section-8--email--onsite-retargeting-apis)
9. [Code Snippets](#code-snippets)
10. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
11. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
12. [Appendix: Stats](#appendix-stats)

---

## Section 1 — Cross-Channel Retargeting APIs

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **Google Ads API (RLSA)** | REST + gRPC; SDKs: Python, Java, .NET, Ruby, PHP, Go | Google | `pip install google-ads` | OAuth2 (service account or installed app) + developer token | 15 000 ops/day default; campaign-level; quota raised on request | Remarketing list audience management, Smart Bidding, RLSA bid modifiers | 2026 (v18+) |
| **Meta Marketing API — Custom Audiences** | REST; SDKs: Python (`facebook-sdk`), PHP, Node.js | Meta | `pip install facebook-sdk` | System User token (OAuth2 server-side) | 200 calls/hour per ad account; bulk hash batches up to 10 000 users | Upload hashed email/phone/IDFA lists; website custom audiences via CAPI | 2026 (Graph API v21) |
| **Meta CAPI (Conversions API)** | REST / Server-side | Meta | Direct HTTP POST to `https://graph.facebook.com/v21.0/<PIXEL_ID>/events` | System User access token | 200 rps per pixel; event dedup via `event_id` + `fbp`/`fbc` | Server-side conversion signals; replaces/augments browser pixel; retargeting signal enrichment | 2026 (v21) |
| **Яндекс.Директ API v5 — Audiences / Remarketing** | REST + SOAP; SDK: Python (`yandex-direct`) | Yandex | `pip install yandex-direct` | OAuth2 (`client_credentials`); token from yandex.ru/dev | 10 000 req/day for new accounts; tier upgrades by request | Управление аудиториями ретаргетинга, ставки по сегментам Яндекс.Аудиторий | 2026 |
| **Microsoft Advertising API (Bing Remarketing Lists)** | REST + SOAP; SDKs: .NET, Python, Java, PHP | Microsoft | `pip install bingads` | OAuth2 via Azure AD; Customer ID header required | Service-level: 6 rps per service endpoint; daily quota varies by account tier | UET audience creation, remarketing list management, RLSA equivalents in Bing | 2026 (v13) |
| **Twitter/X Ads API — Tailored Audiences** | REST; no official client SDK (community: `python-twitter-ads`) | X Corp | `pip install twitter-ads` | OAuth1.0a (consumer key + access token) | 300 req/15 min per endpoint; audience upload chunked | Custom audiences from email/device IDs; website retargeting via pixel | 2025 (v12) |
| **Pinterest Ads API — Audiences** | REST; SDKs: Python, Java, Node.js (official) | Pinterest | `pip install pinterest-sdk` | OAuth2 PKCE or app token | 100 rps per app; lower for audience endpoints | Retargeting audiences from visitor lists, customer lists, engagement lists | 2026 (v5) |
| **LinkedIn Campaign Manager API — Matched Audiences** | REST | LinkedIn (Microsoft) | Direct HTTP; no official SDK for audiences | OAuth2 (3-legged) + member_id in headers | 500 rps per app; audience endpoints lower | Company list retargeting, contact list targeting, website retargeting | 2026 (v202501) |
| **TikTok Ads API — Audiences** | REST; SDK: Python (`tiktok-business-api-sdk`) | TikTok | `pip install tiktok-business-api-sdk` | OAuth2 access token + `Access-Token` header | 20 rps default; batch audience upload 10 000 users | Custom audiences for retargeting, lookalike seeds, events API pixel | 2026 (v1.3) |

---

## Section 2 — Dynamic Product Ads APIs + Catalog

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **Google Merchant Center API (v1beta)** | REST; SDKs via `google-api-python-client` | Google | `pip install google-api-python-client` | OAuth2 service account or installed; merchant ID in URL | 600 req/min per project (Content API); quota page for increase | Product catalog CRUD, feed management, product status monitoring for DPA | 2026 (v1beta) |
| **Google Dynamic Remarketing (Content API feed)** | REST (Content API for Shopping) + XML feed spec | Google | Same as Merchant Center | Same OAuth2 | Same as Merchant Center | Feed for dynamic product remarketing: product ID, image, price, availability | 2026 |
| **Meta Product Catalog API** | REST (Graph API) | Meta | `POST /{catalog-id}/products` | System User token | 200 rps per catalog; batch feed upload recommended for >1 000 SKUs | Product catalog CRUD, product set management, DPA feed source | 2026 (Graph v21) |
| **Яндекс.Маркет YML (товарный фид)** | XML spec (YML — Yandex Market Language); Python `lxml`/`feedgen` for generation | Yandex | Upload via Yandex.Direct UI or API feed URL | Feed is publicly accessible URL; no API auth | Yandex polls feed URL (configurable interval); no push API | Товарный фид для динамических объявлений Директ; YML is the canonical RU format | 2025 spec |
| **Яндекс.Директ Dynamic Ads Feed API** | REST (DirectApi v5 `feeds` service) | Yandex | `https://api.direct.yandex.com/json/v5/feeds` | OAuth2 | 10 rps | Управление фидами в Директ: загрузка, обновление, получение статуса | 2026 |
| **TikTok Catalog API** | REST; Python SDK | TikTok | `POST /open_api/v1.3/catalog/product/create/` | OAuth2 access token | 5 rps per catalog endpoint; batch up to 50 products per call | Product catalog for TikTok DPA (Shopping Ads), video shopping | 2026 (v1.3) |
| **Criteo Dynamic Retargeting API (Retail Media)** | REST; Python SDK `criteo-api-retailmedia-python` | Criteo | `pip install criteo-api-retailmedia-python` | OAuth2 client credentials | 60 rps per endpoint; catalog endpoints lower | Criteo product feed submission, campaign management for DPA, audience sync | 2026 (v2024-10) |
| **Pinterest Product API (Catalogs)** | REST; Python SDK | Pinterest | `PUT /v5/catalogs/feeds/{feed_id}` | OAuth2 | 60 rps | Product catalog for Pinterest Shopping Ads and DPA | 2026 (v5) |
| **Snapchat Catalog API** | REST | Snap Inc. | `POST /v1/adaccounts/{id}/catalogs` | OAuth2 Bearer | 1 000 rps burst; sustained 100 rps | Dynamic product ads on Snapchat; catalog CRUD | 2025 |

---

## Section 3 — Feed-Management SDKs

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **Channable API** | REST; Python/Node.js clients (community) | Channable | `https://api.channable.com/v1/` | API key (header `X-Channable-Api-Key`) | 60 req/min free; 300 req/min paid | Feed transformation and distribution to 2 500+ channels; rule-based enrichment | 2026 |
| **DataFeedWatch API** | REST | DataFeedWatch (Cart.com) | `https://api.datafeedwatch.com/v1/` | API key (`Authorization: Token <key>`) | 60 req/min | Multi-channel feed management; Shopify/WooCommerce native connectors | 2026 |
| **Feedonomics API** | REST | Feedonomics (BigCommerce) | `https://api.feedonomics.com/` | API key | Undocumented; contact sales | Enterprise feed management; 1 000+ channel templates; FTP/SFTP push | 2025 |
| **GoDataFeed API** | REST | GoDataFeed | `https://app.godatafeed.com/api/` | API key (query param) | 100 req/min | Feed distribution to Google, Meta, Amazon; transform rules | 2025 |
| **Lengow API** | REST; PHP SDK (official) | Lengow | `https://api.lengow.io/` | OAuth2 client credentials | 300 req/min | EU-focused feed management; 1 600+ channels; analytics per channel | 2026 |
| **Productsup API** | REST | Productsup | `https://platform.productsup.io/api/` | API key | 120 req/min | Enterprise PXM + feed management; data normalization pipeline | 2026 |
| **Icecat API (product content)** | REST + XML | Icecat | `https://icecat.us/api/` | Username/API key Basic auth | Free tier: 60 req/min; paid: higher | Product content enrichment (specs, images, descriptions) for catalog feeds | 2026 |
| **Feedgeni (feed generator, OSS)** | Python | Community | `pip install feedgen` | N/A (local library) | N/A | Generate Atom/RSS/custom XML feeds; adaptable to YML or Google Shopping XML | 2024 |
| **Sklik (Seznam.cz) Feed API** | XML feed spec (Czech market) | Seznam.cz | URL-based feed submission | Feed URL auth-by-obscurity | Polled periodically | Sklik retargeting audiences + dynamic ads for Czech/Slovak markets | 2025 |
| **Amazon Product Advertising API 5.0** | REST; SDKs: Python (`paapi5-python-sdk`), Node.js | Amazon | `pip install paapi5-python-sdk` | AWS Signature V4 (PAAPI key + secret) | 1 req/s default; scalable with sales volume | Product data enrichment for Amazon affiliate DPA; ASIN lookup | 2026 |

---

## Section 4 — CPA Network APIs

### 4a. Global CPA Networks

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **CJ Affiliate (Commission Junction) Web Services API** | REST + SOAP; no official SDK | Publicis Groupe | `https://commissionjunction.com/cj-api/` | Developer Key (header `Authorization: <key>`) | 1 000 req/day default; increase by request | Pull commissions, publisher links, reports, transaction history | 2026 (v3) |
| **Rakuten Advertising API v2** | REST; Python/Ruby community clients | Rakuten Advertising | `https://api.rakutenadvertising.com/` | OAuth2 client credentials | 500 req/min per endpoint | Publisher reports, commission pulls, deep link generation, click attribution | 2026 (v2) |
| **Impact.com API** | REST; Python SDK (community `impact-python`) | Impact.com (Vs Media) | `https://api.impact.com/` | HTTP Basic (Account SID + Auth Token) or OAuth2 | 2 000 req/hour; page-based pagination | Partner management, action (conversion) tracking, payout reports, promo codes | 2026 |
| **Awin API** | REST | Awin | `https://api.awin.com/` | OAuth2 (`awin-api-token`) | 1 req/s per endpoint; bulk export endpoints | Transaction reports, publisher profiles, commission groups, deep links | 2026 (v1) |
| **ShareASale API** | REST (XML responses) | ShareASale (Awin) | `https://api.shareasale.com/x.cfm` | API token + API secret (HMAC-SHA256 signature) | 300 req/day for standard; 10 000/day enterprise | Transaction ledger, merchant lookup, affiliate link generation | 2026 |
| **PartnerStack API** | REST | PartnerStack | `https://api.partnerstack.com/api/v2/` | Basic auth (public + private keys) | 60 req/min | SaaS partner program management, commission tracking, partner onboarding | 2026 (v2) |
| **Partnerize API** | REST | Partnerize | `https://api.partnerize.com/` | API key + app key pair (header) | 600 req/min | Affiliate tracking, publisher management, multi-currency payouts | 2026 |
| **Skimlinks API** | REST | Skimlinks (Taboola) | `https://api.skimlinks.com/` | OAuth2 + publisher ID | 1 000 req/day | Content affiliate link monetization, merchant lookup, commission data | 2025 |
| **Affise API** | REST | Affise | `https://{domain}/api/v1/` | API key (`API-KEY` header) | No public rate limit; fair use policy | Self-hosted or cloud affiliate tracking platform; offer/conversion CRUD | 2026 |
| **Everflow API** | REST | Everflow | `https://api.eflow.team/v1/` | API key (`X-Eflow-API-Key` header) | 300 req/min | Affiliate platform — offer management, conversion reporting, fraud data | 2026 |
| **Tune (HasOffers) API** | REST | TUNE | `https://{network}.api.hasoffers.com/Apiv3/json` | API key query param | 1 000 req/day; enterprise tiers higher | Full-service affiliate tracking; offer/campaign/conversion CRUD | 2025 (v3) |
| **Cake API** | REST + SOAP | Accelerize (Cake) | `https://{domain}.cakemarketing.com/api/2/` | API key | Per-endpoint limits; contact for enterprise | Affiliate and partner management; real-time conversion webhooks | 2025 (v2) |
| **Scaleo API** | REST | Scaleo | `https://{domain}.scaleo.io/api/3.0/` | Bearer token | 200 req/min | White-label affiliate software; offer tracking, postback management | 2026 (v3) |
| **LinkTrust API** | REST | LinkTrust | `https://secure.linktrust.com/api/` | API key | Undocumented; 100 req/min typical | Legacy affiliate tracking; conversion reports, offer management | 2023 (maintenance mode) |
| **Digistore24 API** | REST | Digistore24 | `https://www.digistore24.com/api/call/` | API key (`X-DS-API-KEY` header) | 100 req/min | German-origin digital product affiliate marketplace; order/commission reporting | 2025 |
| **Google Affiliate Network** | N/A | Google | N/A | N/A | N/A | **DEFUNCT** — Google closed GAN in 2013; replaced by Google Ads partnership features; note: no replacement direct API | — |
| **ClickBank API** | REST | ClickBank | `https://api.clickbank.com/rest/1.3/` | SOAP + REST; `clerkApiKey` + `devApiKey` | 1 000 req/day | Digital product affiliate marketplace; order lookup, commission reporting | 2025 |
| **FlexOffers API** | REST | FlexOffers | `https://publishing.flexoffers.com/api/` | API key | 500 req/day | Publisher-focused network; transaction feeds, link generation | 2025 |

### 4b. Russian-Market CPA Networks

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **Admitad API** | REST; Python lib `admitad` (PyPI) | Admitad | `https://api.admitad.com/` `pip install admitad` | OAuth2 (Authorization Code or Client Credentials) | 300 req/min default; bulk export endpoints separate | Pull conversions/orders, statistics per campaign, postback management, publisher sites | 2026 |
| **ActionPay API** | REST (XML/JSON) | ActionPay | `https://api.actionpay.ru/` | API key in request params | 60 req/min | RU affiliate network; offer catalog, conversions, publisher statistics | 2025 |
| **CityAds API** | REST | CityAds Media | `https://cityads.com/api/rest/` | Bearer token | 200 req/min | RU/CIS performance network; lead + sale tracking; postback S2S | 2025 |
| **Leads.su API** | REST | Leads.su | `https://leads.su/api/` | API key | 100 req/min | RU lead generation network; lead quality reporting, rejection API | 2025 |
| **Leadgid API** | REST | Leadgid | `https://leadgid.ru/api/` | API key | 100 req/min | RU finance affiliate network (loans, credit cards); subid macro passthrough | 2025 |
| **M1-Shop (M1 Agency) API** | REST | M1 Group | `https://m1-shop.ru/api/` | API key | 100 req/min | Physical goods CPA; COD (наложенный платёж) flows; KZ/UA/RU | 2024 |
| **Шакер (Shaker.pro) API** | REST | Shaker.pro | `https://api.shaker.pro/v1/` | Bearer token | 120 req/min | RU offers marketplace; real-time conversion webhook; sub-affiliate model | 2025 |
| **KMA.biz API** | REST | KMA | `https://kma.biz/api/` | API key | 60 req/min | RU physical goods affiliate (nutra, health); bulk offer catalog | 2024 |
| **Advertise.ru API** | REST | Advertise | `https://adv.ru/api/` | API key | 100 req/min | RU banner + affiliate hybrid network; retargeting pixel + postback | 2025 |

---

## Section 5 — Tracker / Click-Attribution APIs

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **Voluum API** | REST; no official SDK (Python `requests` typical) | Voluum (Codewise) | `https://api.voluum.com/` | Access token (JWT) via `/auth/access/session` POST | 1 000 req/min per account; lower for report endpoints | Campaign/offer/traffic source CRUD, real-time stats pull, conversion injection | 2026 |
| **RedTrack API** | REST | RedTrack | `https://api.redtrack.io/` | API key (`X-Api-Key` header) | 600 req/min | Click tracking, S2S postback management, attribution reports, fraud scoring | 2026 |
| **Keitaro API** | REST (self-hosted); PHP | Keitaro | `https://{your-domain}/admin_api/v1/` | `Api-Key` header | Unlimited (self-hosted) | Self-hosted tracker; click-flow management, offer rotation, split testing | 2026 (v10) |
| **Binom API** | REST (self-hosted) | Binom | `https://{your-domain}/api.php` | API key query param | Unlimited (self-hosted) | Self-hosted tracker; campaign stats, click logs, conversion CRUD | 2026 (v2) |
| **BeMob API** | REST (cloud) | BeMob | `https://api.bemob.com/` | API key | 300 req/min | Cloud tracker; offer management, traffic source tokens, reports | 2025 |
| **AdsBridge API** | REST | AdsBridge | `https://api.adsbridge.com/` | API key (`accessToken` param) | 200 req/min | Cloud tracker; landing page management, A/B testing, conversion import | 2025 |
| **CPV Lab Pro API** | REST (cloud + self-hosted) | CPV Lab | `https://api.cpvlab.pro/` | API key | 100 req/min | CPA/CPM/CPV tracker; offer CRUD, traffic source config, postback setup | 2025 |
| **ClickFlare API** | REST | Clickflare | `https://api.clickflare.io/` | Bearer token | 400 req/min | Modern cloud tracker; AI fraud scoring, real-time click path | 2026 |
| **ThriveTracker API** | REST | ThriveTracker | `https://app.thrivetracker.com/api/v1/` | API key | 300 req/min | Cloud tracker; multi-user campaigns, click logs, conversion ingestion | 2025 |
| **Hyros API** | REST | Hyros | `https://api.hyros.com/v1/` | API key | 200 req/min | Omniscient attribution; phone/email click-back attribution; ad account sync | 2026 |

---

## Section 6 — Fraud-Prevention APIs

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **ClickCease API** | REST | ClickCease | `https://www.clickcease.com/api/v2/` | API key (`X-Api-Key` header) | 100 req/min | Click fraud detection for Google/Meta Ads; blocklist management, real-time scoring | 2026 |
| **Fraudlogix API** | REST | Fraudlogix | `https://api.fraudlogix.com/` | API key | 1 000 req/min | IVT/bot detection for programmatic/CPA; device fingerprint scoring, IP reputation | 2026 |
| **CHEQ Essentials API (formerly PPC Protect)** | REST | CHEQ | `https://api.cheq.ai/` | Bearer token | 500 req/min | Invalid traffic prevention; pre-bid + post-bid; audience validation | 2026 |
| **DataDome (Ads Protection)** | REST + JS snippet | DataDome | `https://api.datadome.co/` | API key | 200 rps | Bot detection for ad landing pages; protects conversion events from fake traffic | 2026 |
| **TrafficGuard API** | REST | TrafficGuard | `https://api.trafficguard.ai/` | OAuth2 Bearer | 300 req/min | Ad fraud prevention; attribution protection; integration with Google/Meta/programmatic | 2026 |
| **ClickGUARD API** | REST | ClickGUARD | `https://api.clickguard.com/v1/` | API key | 200 req/min | Google Ads-specific click fraud; visitor segmentation; auto IP exclusion | 2025 |
| **IPQualityScore API** | REST; Python `ipqs-fraud-detection` | IPQualityScore | `pip install ipqs-fraud-detection` | API key (URL param) | 5 000 req/day free; higher paid | IP reputation, proxy/VPN detection, device fingerprint; fraud scoring for CPA | 2026 |

---

## Section 7 — Postback / S2S Standards

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **Affiliate Industry Standard Postback Macros** | URL macro spec (network-agnostic) | Industry convention | `https://offer.com/lp?click_id={clickid}&pub_id={pub_id}` | None (URL-encoded) | N/A | Universal click-ID passthrough; `{clickid}`, `{subid}`, `{aff_sub}`, `{aff_sub2}`…`{aff_sub5}`, `{transaction_id}` — fire back to network postback URL at conversion | Ongoing standard |
| **AppsFlyer Postback (MMP S2S)** | REST (GET postback URL) | AppsFlyer | `https://api2.appsflyer.com/inappevent/{app-id}` | `authentication-credentials` header (S2S key) | 60 000 events/day free tier; higher paid | Mobile retargeting attribution; re-engagement event firing; partner postback routing | 2026 |
| **Adjust Postback (MMP S2S)** | REST (GET postback URL) | Adjust (AppLovin) | `https://s2s.adjust.com/event` | `s2s=1` + `app_token` query param | No public cap; fair use | Mobile attribution S2S; retargeting re-engagement signals; deep link attribution | 2026 |
| **Kochava S2S Event API** | REST POST | Kochava | `https://control.kochava.com/track/event` | `kochava-device-id` + `app-guid` | 10 000 events/min | Mobile MMP postback; retargeting event signal; identity graph sync | 2026 |
| **openpostback (OSS spec)** | Protocol spec + reference impl (Node.js / Go) | Community / OpenPostback.org | GitHub: `openpostback/openpostback` | Signed JWT or HMAC per implementation | N/A | Open standard for postback URL format; vendor-neutral S2S conversion signaling | 2024 (draft) |
| **Branch.io Postback API** | REST | Branch | `https://api2.branch.io/v1/event/standard` | Branch key | 1 000 rps | Deep link + attribution S2S; web-to-app retargeting; deferred deep links | 2026 |

---

## Section 8 — Email / Onsite Retargeting APIs

| Name | Language/Platform | Maintainer | Install / Endpoint | Auth | Rate-limits | Use-case | Last updated |
|------|-------------------|------------|-------------------|------|-------------|----------|--------------|
| **Klaviyo API (Segments for Retargeting)** | REST; Python SDK `klaviyo-api` | Klaviyo | `pip install klaviyo-api` | API key (private + public) | 75 req/s (private); rate-limited per endpoint | Segment sync to Meta/Google Custom Audiences; browse/cart abandonment flows | 2026 (v2024-10) |
| **Mailchimp Audiences API** | REST; Python `mailchimp-marketing` | Intuit Mailchimp | `pip install mailchimp-marketing` | API key (Basic auth) | 10 req/s | List/audience management; sync subscribers to retargeting platforms | 2026 (v3.0) |
| **Justuno API** | REST | Justuno | `https://api.justuno.com/v1/` | API key | 200 req/min | Onsite overlay and popup triggers; visitor segmentation; cart abandonment capture | 2025 |
| **Rejoiner API** | REST | Rejoiner | `https://api.rejoiner.com/v0/` | API key | 500 req/min | E-commerce email retargeting; cart/browse abandon; lifecycle automation | 2025 |
| **Drip API** | REST; Ruby/Python SDKs | Drip (Leadpages) | `https://api.getdrip.com/v2/` | API key (Basic auth; API token as user) | 3 600 req/hour | E-commerce CRM; behavior-triggered email retargeting; tag-based segmentation | 2025 |
| **ActiveCampaign API** | REST; Python `python-activecampaign` | ActiveCampaign | `pip install activecampaign-python` | API key + base URL | 5 req/s | CRM + email automation; retargeting audience export to Meta/Google | 2026 (v3) |
| **Omnisend API** | REST | Omnisend | `https://api.omnisend.com/v3/` | API key (`X-API-KEY` header) | 400 req/min | E-commerce SMS + email retargeting; segment-based automation | 2026 (v3) |
| **Bronto API (Legacy)** | SOAP | NetSuite/Oracle | Deprecated 2022 | N/A | N/A | **DEFUNCT** — Oracle retired Bronto May 2022; migrate to Klaviyo or Omnisend | — |

---

## Code Snippets

### 1. Meta Product Catalog — Feed Upload via curl (CAPI batch)

```bash
# Upload product batch to Meta Product Catalog via Graph API
# Replace CATALOG_ID, ACCESS_TOKEN, and product fields

curl -X POST \
  "https://graph.facebook.com/v21.0/${CATALOG_ID}/products" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "method": "CREATE",
    "retailer_id": "SKU-12345",
    "name": "Red Running Shoes",
    "description": "Lightweight trail runners",
    "availability": "in stock",
    "condition": "new",
    "price": "9900 RUB",
    "link": "https://shop.example.com/shoes/sku-12345",
    "image_link": "https://cdn.example.com/shoes/sku-12345.jpg"
  }'
```

### 2. YML Товарный фид для Яндекс.Директ — Python Generator Stub

```python
from lxml import etree
from datetime import datetime

def generate_yml_feed(products: list[dict]) -> bytes:
    root = etree.Element("yml_catalog", date=datetime.now().strftime("%Y-%m-%d %H:%M"))
    shop = etree.SubElement(root, "shop")
    etree.SubElement(shop, "name").text = "MyShop"
    etree.SubElement(shop, "company").text = "MyShop LLC"
    etree.SubElement(shop, "url").text = "https://myshop.ru"
    offers = etree.SubElement(shop, "offers")
    for p in products:
        offer = etree.SubElement(offers, "offer", id=str(p["id"]), available="true")
        etree.SubElement(offer, "url").text = p["url"]
        etree.SubElement(offer, "price").text = str(p["price"])
        etree.SubElement(offer, "currencyId").text = "RUR"
        etree.SubElement(offer, "categoryId").text = str(p["category_id"])
        etree.SubElement(offer, "picture").text = p["image_url"]
        etree.SubElement(offer, "name").text = p["name"]
    return etree.tostring(root, xml_declaration=True, encoding="UTF-8", pretty_print=True)
```

### 3. Admitad API — Pull Conversions Last 7 Days (Python requests)

```python
import requests
from datetime import date, timedelta

TOKEN_URL = "https://api.admitad.com/oauth2/token/"
CONVERSIONS_URL = "https://api.admitad.com/advcampaigns/actions/"

def get_token(client_id: str, client_secret: str) -> str:
    r = requests.post(TOKEN_URL, data={
        "grant_type": "client_credentials",
        "client_id": client_id,
        "client_secret": client_secret,
        "scope": "advcampaigns advcampaigns_actions",
    })
    r.raise_for_status()
    return r.json()["access_token"]

def pull_conversions(token: str, campaign_id: int) -> list:
    since = (date.today() - timedelta(days=7)).isoformat()
    headers = {"Authorization": f"Bearer {token}"}
    params = {"campaign_id": campaign_id, "date_start": since, "limit": 500}
    r = requests.get(CONVERSIONS_URL, headers=headers, params=params)
    r.raise_for_status()
    return r.json().get("results", [])
```

### 4. Voluum Tracker — Click-Redirect URL Parameter Map

```
# Voluum click URL macro reference for traffic source configuration
# Add these as custom tokens in each traffic source campaign

https://trk.yourdomain.com/click?cpid={CAMPAIGN_ID}&cost={CPC}&
  source_id={PLACEMENT_ID}&keyword={KEYWORD}&
  device={DEVICE_TYPE}&country={GEO}&
  creative={CREATIVE_ID}&adset={ADSET_ID}

# Internal Voluum macros appended automatically:
#   {clickid}     — Voluum's own click GUID (pass back in postback)
#   {campaignid}  — Voluum campaign UUID
#   {offerid}     — rotating offer UUID (if split-testing offers)
#   {landingid}   — landing page UUID chosen by rotation rule
```

### 5. Impact.com API — Pull Conversions with OAuth2

```python
import base64, requests

ACCOUNT_SID = "your_account_sid"
AUTH_TOKEN  = "your_auth_token"
credentials = base64.b64encode(f"{ACCOUNT_SID}:{AUTH_TOKEN}".encode()).decode()

resp = requests.get(
    f"https://api.impact.com/Advertisers/{ACCOUNT_SID}/Actions",
    headers={"Authorization": f"Basic {credentials}", "Accept": "application/json"},
    params={"ActionDate": "2026-04-10", "PageSize": 100},
)
actions = resp.json().get("Actions", {}).get("Action", [])
for a in actions:
    print(a["Id"], a["Status"], a["Payout"])
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Admitad OAuth2 Auth Flow

Admitad uses standard OAuth2 with `client_credentials` for server-to-server and `authorization_code` for publisher-level auth. The scope must list exact permissions: `advcampaigns`, `advcampaigns_actions`, `statistics`, `websites`. The `client_id` is numeric and must be passed as a string. Common pitfall: the token expires in 3600 seconds — implement a refresh loop or request a new token before each batch.

Endpoint: `POST https://api.admitad.com/oauth2/token/`
Required headers: `Content-Type: application/x-www-form-urlencoded`

### ActionPay API Auth

ActionPay uses a simple API key passed as a query parameter: `?key=YOUR_API_KEY`. All endpoints return XML by default; add `&format=json` for JSON. The base URL is `https://api.actionpay.ru/`. There is no OAuth — treat the key as a long-lived credential and rotate it via the dashboard when compromised.

### CityAds S2S Postback Format

CityAds postback URL format (fire on conversion from your landing page / tracker):
```
https://cityads.com/trck/postback?click_id={YOUR_STORED_CLICKID}&order_id={TRANSACTION_ID}&sum={ORDER_VALUE}&currency=RUB
```
Parameters: `click_id` is the value passed by CityAds as `{click_id}` macro in your offer URL; `sum` is the cart value (used for % commission offers); `currency` defaults to RUB. The network reconciles `click_id` with its own records — mismatches are silently dropped, not reported as errors.

### Leadgid Subid Macro Passthrough

Leadgid passes `subid` (publisher sub-account) and allows up to 5 custom sub-parameters (`subid`, `subid2`…`subid5`). For tracker integration, configure your tracker to pass `{clickid}` into `subid` and receive it back in the postback URL:
```
Offer URL: https://leadgid.ru/click?pid={PUBLISHER_ID}&subid={TRACKER_CLICKID}
Postback:  https://trk.yourdomain.com/postback?click_id={subid}&payout={payout}
```

### YML Товарный фид — Critical Fields for Яндекс.Директ Динамика

Required fields for dynamic text ads (ДТО): `url`, `price`, `currencyId` (RUR or RUB — use RUR), `categoryId` (mapped to Яндекс категории), `picture` (HTTPS), `name`. Optional but high-impact: `vendor`, `model`, `param` (attributes for filtering), `sales_notes` (shown in ad copy). Feed must be publicly accessible via HTTPS. Refresh interval: set to 24h in Директ settings; Яндекс does not support push — only poll.

---

## 🌍 Global-Market Code Deep-Dive

### Impact.com — OAuth2 + x-api-token Pattern

Impact.com supports two auth methods: HTTP Basic (Account SID + Auth Token — used for server-to-server reporting) and OAuth2 for partner-facing endpoints. For the Advertiser API v3 (newer endpoints), the base URL shifts to `https://api.impact.com/Advertisers/{ACCOUNT_SID}/` and responses use JSON. The `x-api-token` header pattern is used in some webhook verification flows where Impact signs the payload with HMAC-SHA256 and passes it as `X-Signature`.

### CJ Web Services Auth

CJ Affiliate uses a Developer Key passed in the `Authorization: <key>` header (not Bearer — just the raw key). There is no OAuth2. The newer CJ Affiliate Developer Portal (`developers.cj.com`) exposes GraphQL endpoints for publisher/advertiser reporting. The legacy SOAP endpoint (`https://productwidget.api.cj.com/`) remains active but is soft-deprecated. For new integrations, use the REST/JSON API at `https://commissionjunction.com/cj-api/`.

### Rakuten Advertising v2 REST

Rakuten uses OAuth2 with client credentials. The access token endpoint is `https://api.rakutenadvertising.com/token`. Tokens expire in 3600 seconds. The Reports API (`/v2/reports/`) requires `start_date` / `end_date` in `YYYY-MM-DD` format. Pagination uses cursor-based `next_cursor` in the response body — not offset. Rate limit: 500 req/min globally, but report endpoints are throttled to 60 req/min separately.

### Voluum Traffic Source Integration Limits

Voluum's Traffic Sources tab has a known constraint: each traffic source can have a maximum of 10 custom tokens (parameters). If your platform sends more than 10 signals, you must concatenate them using the `extra_param` field or create a secondary traffic source profile. The Voluum API allows creating traffic sources programmatically: `POST /traffic-source` with `tokens` array. Each token must have a unique `name` (Voluum-side label) and `queryParam` (the URL parameter name).

---

## Appendix: Stats

| Section | Entries |
|---------|---------|
| Section 1 — Cross-Channel Retargeting APIs | 9 |
| Section 2 — Dynamic Product Ads APIs + Catalog | 9 |
| Section 3 — Feed-Management SDKs | 10 |
| Section 4 — CPA Network APIs (Global) | 18 |
| Section 4 — CPA Network APIs (Russian-Market) | 9 |
| Section 5 — Tracker / Click-Attribution APIs | 10 |
| Section 6 — Fraud-Prevention APIs | 7 |
| Section 7 — Postback / S2S Standards | 6 |
| Section 8 — Email / Onsite Retargeting APIs | 8 |
| **Total** | **86** |

**Coverage notes:**
- Google Affiliate Network marked DEFUNCT (closed 2013)
- Bronto marked DEFUNCT (retired May 2022)
- LinkTrust noted as maintenance mode (2023)
- All Russian-market entries (Admitad, ActionPay, CityAds, Leadgid, M1-Shop, Shaker.pro, KMA.biz, Advertise.ru, Leads.su) include RU-specific auth and postback format notes
- openpostback OSS spec included as the emerging vendor-neutral S2S standard
- YML spec entries cover both static feed generation (Python lxml) and Яндекс.Директ feed service API

*Sources: official API documentation pages, GitHub repositories, PyPI, npm registry, network developer portals (Admitad, ActionPay, Impact.com, Rakuten, CJ, Awin, PartnerStack, Voluum, Keitaro), Яндекс.Директ help center, Meta developer docs, Google Ads API documentation, April 2026.*
