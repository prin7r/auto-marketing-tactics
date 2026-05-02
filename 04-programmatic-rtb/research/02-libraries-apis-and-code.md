# Programmatic / RTB — Libraries, APIs & Code Resources (Wave 02)

> Category: `04-programmatic-rtb` | Wave 02  
> Research date: April 2026  
> Scope: DSP APIs, SSP/Exchange APIs, OpenRTB protocol libraries, DMP/CDP connectors, audience-data APIs, ad verification, creative management, MMP, retargeting, OSS RTB tools

---

## Overview

OpenRTB (Open Real-Time Bidding) is the IAB Tech Lab protocol that underpins the entire programmatic ecosystem. Version 2.5 remains the deployed baseline across 95%+ of exchanges and DSPs; OpenRTB 3.0 (with AdsCert and supply-chain transparency improvements) is in staged adoption as of 2026, primarily at Magnite, Google AdX, and Index Exchange. The protocol defines a JSON (or Protobuf) over HTTPS contract: the supply side (SSP/exchange) fires a bid request containing impression opportunities, floor prices, user/device data, and contextual signals; the demand side (DSP/bidder) responds within 80–150 ms with a bid response containing a price and creative. Every DSP API in this catalog ultimately wraps or orchestrates that inner loop — abstracting away the sub-second auction into campaign management, budget pacing, frequency capping, and reporting surfaces.

The second architectural layer above the raw auction is the data-enrichment stack. DMPs and CDPs (Lotame, Tealium, Adobe, Segment, mParticle) collect first-party and syndicated audience signals and translate them into audience segment IDs that DSPs ingest via batch file, pixel-sync, or real-time S2S APIs. Audience-data vendors (Bombora, LiveRamp, Acxiom) supply third-party intent and demographic overlays. Mobile Measurement Partners (AppsFlyer, Adjust, Branch, Kochava, Singular) close the loop from ad exposure to in-app conversion, feeding attribution data back into DSP bid-value models. Together these four layers — OpenRTB protocol, DSP automation APIs, data-enrichment APIs, and MMP attribution APIs — constitute the full programmatic engineering surface documented below.

---

## Table of Contents

1. [Section 1 — DSP APIs](#section-1--dsp-apis-14-entries)
2. [Section 2 — SSP / Exchange APIs](#section-2--ssp--exchange-apis-6-entries)
3. [Section 3 — OpenRTB Protocol Libraries](#section-3--openrtb-protocol-libraries-9-entries)
4. [Section 4 — DMP / CDP APIs feeding DSPs](#section-4--dmp--cdp-apis-feeding-dsps-8-entries)
5. [Section 5 — Audience-Data APIs](#section-5--audience-data-apis-6-entries)
6. [Section 6 — Ad Verification / Brand Safety APIs](#section-6--ad-verification--brand-safety-apis-5-entries)
7. [Section 7 — Creative Management APIs](#section-7--creative-management-apis-5-entries)
8. [Section 8 — Mobile Measurement Partners (MMP) APIs](#section-8--mobile-measurement-partners-mmp-apis-6-entries)
9. [Section 9 — Retargeting-Specific APIs](#section-9--retargeting-specific-apis-5-entries)
10. [Section 10 — OSS RTB Libs & Tools](#section-10--oss-rtb-libs--tools-4-entries)
11. [Code Snippets](#code-snippets)
12. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
13. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
14. [Appendix: Stats](#appendix-stats)

---

## Section 1 — DSP APIs (14 entries)

### 🌍 Global DSP APIs

#### 1.1 Google Display & Video 360 API v3 (DV360)

| Field | Value |
|---|---|
| **Docs** | https://developers.google.com/display-video/api/reference/rest/v3 |
| **Language / Platform** | REST; official Python client (`google-api-python-client`), Java, Node.js |
| **Maintainer** | Google LLC |
| **Install** | `pip install google-api-python-client google-auth` |
| **Auth** | OAuth 2.0 (service account JSON or 3-legged); scopes: `https://www.googleapis.com/auth/display-video` |
| **Rate limits** | 1 000 req/100 sec per project; quota increases via Cloud Console |
| **OpenRTB version support** | DV360 is an internal platform; no external OpenRTB surface. API controls insertion orders, line items, creatives, audiences via REST |
| **Use-case** | Programmatic campaign automation, bulk insertion-order create/update, audience list push, reporting |
| **Last updated (2026)** | API v3 GA since 2024; v3 minor updates in Q1 2026 |

---

#### 1.2 The Trade Desk Open API (TTD)

| Field | Value |
|---|---|
| **Docs** | https://api.thetradedesk.com/v3/portal/api/doc |
| **Language / Platform** | REST (JSON); no official SDK — community Python wrappers exist |
| **Maintainer** | The Trade Desk, Inc. |
| **Install** | `pip install requests` (plain HTTP) |
| **Auth** | Bearer token (POST `/v3/authentication` → `Token` field); tokens expire in 90 days |
| **Rate limits** | ~500 req/min (varies by endpoint); 429 returned on breach; retry-after header provided |
| **OpenRTB version support** | Internal auction; API surface is campaign management, not bidding |
| **Use-case** | Campaign CRUD, advertiser management, reporting, deal ID provisioning, first-party data (UID2) upload |
| **Last updated (2026)** | v3 API active; UID2 integration updated Q1 2026 |

---

#### 1.3 Xandr Monetize & Invest API (Bonsai)

| Field | Value |
|---|---|
| **Docs** | https://learn.microsoft.com/en-us/xandr/invest/api |
| **Language / Platform** | REST (JSON); thin Python wrapper `xandr-api` on PyPI |
| **Maintainer** | Microsoft (acquired from AppNexus/AT&T Xandr in 2023) |
| **Install** | `pip install xandr-api` or raw `requests` |
| **Auth** | Session token via POST `/auth` with username/password; token valid 2 hours |
| **Rate limits** | 60 reads/min, 60 writes/min per user; burst allowed up to 100 |
| **OpenRTB version support** | Internal; Invest API drives demand-side bidding logic via insertion orders/line items |
| **Use-case** | Programmatic direct deals, audience segment management, report pulling, line-item pacing |
| **Last updated (2026)** | Docs migrated to learn.microsoft.com in 2025; API stable |

---

#### 1.4 Amazon Ads API — Amazon DSP Endpoints

| Field | Value |
|---|---|
| **Docs** | https://advertising.amazon.com/API/docs/en-us/dsp-amazon/overview |
| **Language / Platform** | REST (JSON); official Python SDK (`amazon-ads-sdk`), Java, Node.js |
| **Maintainer** | Amazon |
| **Install** | `pip install amazon-ads-sdk` |
| **Auth** | OAuth 2.0 (LWA — Login with Amazon); requires advertiser account with DSP access approved via Amazon |
| **Rate limits** | Varies by endpoint; typically 2–10 req/sec; documented per-resource in the API reference |
| **OpenRTB version support** | Internal programmatic buying; API manages orders, line items, creatives, audiences |
| **Use-case** | Amazon DSP campaign automation, audience push (AMC), reporting, supply deal management |
| **Last updated (2026)** | DSP API v2 active; AMC endpoints extended in 2025 |

---

#### 1.5 StackAdapt API

| Field | Value |
|---|---|
| **Docs** | https://api.stackadapt.com/graphql |
| **Language / Platform** | GraphQL; any HTTP client; community Python + JS wrappers |
| **Maintainer** | StackAdapt Inc. |
| **Install** | `pip install gql` (Python GraphQL client) |
| **Auth** | Bearer token (API key from StackAdapt dashboard) |
| **Rate limits** | ~100 req/min; errors return `X-RateLimit-*` headers |
| **OpenRTB version support** | Internal; GraphQL surface manages campaigns, audiences, native/display/video |
| **Use-case** | Programmatic native/display campaign automation, audience syncing, performance reporting |
| **Last updated (2026)** | GraphQL API active; schema updated regularly |

---

#### 1.6 Basis (Centro) API

| Field | Value |
|---|---|
| **Docs** | https://help.basis.net/hc/en-us/categories/360003337774-API |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Basis Technologies |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 client credentials flow |
| **Rate limits** | Not publicly documented; standard ~60 req/min |
| **OpenRTB version support** | Internal DSP; API covers campaigns, sites, creatives |
| **Use-case** | Agency workflow automation, campaign setup, reporting integration |
| **Last updated (2026)** | API stable; 2025 rebrand from Centro to Basis reflected in docs |

---

#### 1.7 AdForm API

| Field | Value |
|---|---|
| **Docs** | https://api.adform.com/help/ |
| **Language / Platform** | REST (JSON + XML); .NET and Java SDK fragments in docs |
| **Maintainer** | Adform A/S (Copenhagen) |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (client credentials); token endpoint: `https://id.adform.com/sts/connect/token` |
| **Rate limits** | 100 req/min; throttled requests receive HTTP 429 |
| **OpenRTB version support** | Internal buy-side auction; Campaign API manages line items, banners, targeting |
| **Use-case** | Full-stack programmatic (buy+sell); campaign automation, DMP segment upload, frequency management |
| **Last updated (2026)** | API v3 active; GDPR-compliant consent management endpoints added 2024–2025 |

---

#### 1.8 Criteo API — Commerce Growth / Marketing Solutions

| Field | Value |
|---|---|
| **Docs** | https://developers.criteo.com |
| **Language / Platform** | REST (JSON); official Python SDK (`criteo-api-marketingsolutions-v2024-01`) |
| **Maintainer** | Criteo SA |
| **Install** | `pip install criteo-api-marketingsolutions-v2024-01` |
| **Auth** | OAuth 2.0 client credentials; token URL `https://api.criteo.com/oauth2/token` |
| **Rate limits** | 100 req/min for management endpoints; reporting: 10 req/min |
| **OpenRTB version support** | Internal retargeting engine; API manages catalogs, audiences, campaigns |
| **Use-case** | Commerce retargeting, product catalog sync, audience upload, campaign budget management |
| **Last updated (2026)** | SDK versioned by API date (2024-01 latest stable); Criteo Retail Media endpoints added 2025 |

---

### 🇷🇺 Russian / CIS DSP APIs

#### 1.9 MyTarget API (VK Advertising)

| Field | Value |
|---|---|
| **Docs** | https://target.my.com/adv/api/doc/ |
| **Language / Platform** | REST (JSON); Python SDK `mytarget-python` on GitHub/VK |
| **Maintainer** | VK Company (Mail.ru Group) |
| **Install** | `pip install mytarget-python` |
| **Auth** | OAuth 2.0 (authorization code or client credentials); token endpoint `https://target.my.com/api/v2/oauth2/token.json` |
| **Rate limits** | 120 req/min standard; bulk operations counted separately |
| **OpenRTB version support** | Internal DSP; API covers campaigns, banners, audiences, stats |
| **Use-case** | CIS programmatic display/video, VKontakte / Odnoklassniki audience targeting, retargeting pixel management |
| **Last updated (2026)** | API v2 active; VK ID integration updated 2025 |

---

#### 1.10 Yandex RTB API (Yandex Direct + RTB house)

| Field | Value |
|---|---|
| **Docs** | https://yandex.ru/dev/direct/ and https://tech.yandex.ru/rtb/ |
| **Language / Platform** | REST + SOAP (Yandex Direct); JSON/XML; Python library `yandex-direct-api` |
| **Maintainer** | Yandex LLC |
| **Install** | `pip install yandex-direct-api` |
| **Auth** | OAuth 2.0 (Yandex OAuth); token obtained via `https://oauth.yandex.ru` |
| **Rate limits** | Yandex Direct: 4 req/sec per app; RTB: contact account manager for programmatic API |
| **OpenRTB version support** | Yandex Adfox/RTB block supports OpenRTB 2.5 for SSP-side; Direct API is campaign management |
| **Use-case** | Yandex search + display campaign automation, RTB block integration for publishers, audience segment sync with Yandex Metrica |
| **Last updated (2026)** | Direct API v5 stable; RTB block API docs updated 2025 |

---

#### 1.11 Between Exchange API

| Field | Value |
|---|---|
| **Docs** | https://between.digital/api (partner access only) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Between Digital (Russia/CIS) |
| **Install** | `pip install requests` |
| **Auth** | API key header (`X-Between-Token`); credentials provided by account manager |
| **Rate limits** | Not publicly documented; ~60 req/min typical |
| **OpenRTB version support** | OpenRTB 2.5 for programmatic integration; campaign API is separate |
| **Use-case** | CIS programmatic video/display, deal setup, publisher inventory access |
| **Last updated (2026)** | API maintained; docs require NDA/partner login |

---

#### 1.12 Getintent API

| Field | Value |
|---|---|
| **Docs** | https://getintent.com/api (partner portal) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Getintent (Russia) |
| **Install** | `pip install requests` |
| **Auth** | Session token via POST `/api/v1/auth/login`; credentials from account manager |
| **Rate limits** | ~60 req/min; documented in partner portal |
| **OpenRTB version support** | Internal DSP; OpenRTB 2.5 on exchange side |
| **Use-case** | Russian programmatic campaigns, data-driven targeting, CPA bidding |
| **Last updated (2026)** | Platform operational; API access via commercial agreement |

---

#### 1.13 Hybrid.ai API

| Field | Value |
|---|---|
| **Docs** | https://hybrid.ai/api (partner access) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Hybrid.ai (Russia/CIS) |
| **Install** | `pip install requests` |
| **Auth** | Bearer token from partner portal |
| **Rate limits** | ~100 req/min |
| **OpenRTB version support** | Internal DSP; OpenRTB 2.5 for exchange connections |
| **Use-case** | CIS programmatic mobile/video, attribution-based bidding, contextual targeting |
| **Last updated (2026)** | Platform active; 2025 expansion into CIS markets |

---

#### 1.14 AdRiver API

| Field | Value |
|---|---|
| **Docs** | https://adriver.ru/api-doc (Russian) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | AdRiver (Russia) |
| **Install** | `pip install requests` |
| **Auth** | API key passed as query param `api_key=`; issued by account manager |
| **Rate limits** | Not public; standard ~60 req/min |
| **OpenRTB version support** | AdServer + SSP; supports OpenRTB 2.x bid request intake |
| **Use-case** | Russian adserver-level campaign trafficking, reporting, RTB integration for publishers |
| **Last updated (2026)** | Docs in Russian; API maintained |

---

## Section 2 — SSP / Exchange APIs (6 entries)

### 2.1 OpenX API

| Field | Value |
|---|---|
| **Docs** | https://docs.openx.com/supply/supply-management-api/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | OpenX Technologies |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 client credentials; token URL `https://sso.openx.com/api/index/initiate` |
| **Rate limits** | 500 req/min for reporting; management endpoints lower |
| **OpenRTB version support** | OpenRTB 2.5 on auction side; Supply Management API is publisher-facing admin |
| **Use-case** | Publisher yield management, deal ID creation, inventory reporting |
| **Last updated (2026)** | API v5 stable; 2025 integration with LiveRamp ATS |

---

### 2.2 Magnite (Rubicon Project) API

| Field | Value |
|---|---|
| **Docs** | https://docs.magnite.com/supply/api/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Magnite Inc. (merged Rubicon Project + SpotX + DV+) |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (client credentials); token endpoint `https://api.rubiconproject.com/oauth/token` |
| **Rate limits** | 240 req/min standard; reporting: burst limits apply |
| **OpenRTB version support** | OpenRTB 2.5 + early 3.0 (DV+ integration); API manages supply-side setup |
| **Use-case** | Programmatic direct deal setup, PMP deal curation, floor price management, inventory analytics |
| **Last updated (2026)** | API maintained; 2025 CTV/streaming inventory endpoints added |

---

### 2.3 PubMatic API

| Field | Value |
|---|---|
| **Docs** | https://community.pubmatic.com/display/IS/API+Documentation |
| **Language / Platform** | REST (JSON + XML) |
| **Maintainer** | PubMatic Inc. |
| **Install** | `pip install requests` |
| **Auth** | API key + publisher ID header |
| **Rate limits** | 200 req/hour for management; real-time reporting has higher limits |
| **OpenRTB version support** | OpenRTB 2.5 primary; OpenRTB 3.0 pilot on select supply paths |
| **Use-case** | Publisher inventory management, deal ID provisioning, advertiser blocklist management, reporting |
| **Last updated (2026)** | API stable; 2025 identity/cookie-less targeting endpoints |

---

### 2.4 Google Ad Manager API (GAM / DFP)

| Field | Value |
|---|---|
| **Docs** | https://developers.google.com/ad-manager/api/start |
| **Language / Platform** | SOAP + REST; official Python client (`googleads` library) |
| **Maintainer** | Google LLC |
| **Install** | `pip install googleads` |
| **Auth** | OAuth 2.0 service account; scope `https://www.googleapis.com/auth/dfp` |
| **Rate limits** | 600 req/min per network; report generation queued async |
| **OpenRTB version support** | GAM acts as both SSP (AdX) and direct sell; Open Bidding uses internal OpenRTB variant |
| **Use-case** | Publisher ad trafficking, programmatic direct orders, audience segment creation, reporting |
| **Last updated (2026)** | API v202402 latest stable; Privacy Sandbox API extensions in 2025 |

---

### 2.5 Kevel (Adzerk) API

| Field | Value |
|---|---|
| **Docs** | https://dev.kevel.com/reference/introduction |
| **Language / Platform** | REST (JSON); official SDKs: Python (`kevel`), Node.js, Ruby, Go |
| **Maintainer** | Kevel (Adzerk rebranded) |
| **Install** | `pip install kevel` |
| **Auth** | API key header `X-Adzerk-ApiKey` |
| **Rate limits** | Varies by plan; typical 200 req/min; burst headers returned |
| **OpenRTB version support** | Kevel is a custom ad server API — not exchange-level OpenRTB; supports decision API for programmatic-style routing |
| **Use-case** | Retail media, sponsored listings, custom ad server build, sponsored search |
| **Last updated (2026)** | API v1 active; Retail Media APIs added 2024–2025 |

---

### 2.6 Google AdX (Authorized Buyers / Programmatic API)

| Field | Value |
|---|---|
| **Docs** | https://developers.google.com/authorized-buyers/apis |
| **Language / Platform** | REST + protobuf; Python, Java, Go clients |
| **Maintainer** | Google LLC |
| **Install** | `pip install google-api-python-client` |
| **Auth** | OAuth 2.0 service account; must be Authorized Buyer (formerly DoubleClick Buyer) |
| **Rate limits** | Standard Google API quotas; RTB-side (bidder) managed separately by SLA |
| **OpenRTB version support** | OpenRTB 2.5 (legacy); moving to Authorized Buyers OpenRTB extensions |
| **Use-case** | Building custom bidders against Google AdX supply, creative declaration, buyer reporting |
| **Last updated (2026)** | Authorized Buyers API v3 active; Cookieless migration docs updated 2025 |

---

## Section 3 — OpenRTB Protocol Libraries (9 entries)

### 3.1 IAB OpenRTB 2.x Specification (Protocol Standard)

| Field | Value |
|---|---|
| **Repo** | https://github.com/InteractiveAdvertisingBureau/openrtb |
| **Language / Platform** | Specification (JSON schema + markdown) |
| **Maintainer** | IAB Tech Lab |
| **Install** | Reference only (no install) |
| **Auth** | N/A |
| **Rate limits** | N/A |
| **OpenRTB version support** | 2.3, 2.4, 2.5 (current baseline), 2.6 (with extensions), 3.0 |
| **Use-case** | The canonical bid request/response schema; reference for all SDKs below |
| **Last updated (2026)** | OpenRTB 2.6 errata + 3.0 finalisation in 2025 |

---

### 3.2 mxmCherry/openrtb (Go)

| Field | Value |
|---|---|
| **Repo** | https://github.com/mxmCherry/openrtb |
| **Language / Platform** | Go |
| **Maintainer** | mxmCherry (community; widely adopted) |
| **Install** | `go get github.com/mxmCherry/openrtb/v3` |
| **Auth** | N/A (data model library) |
| **Rate limits** | N/A |
| **OpenRTB version support** | 2.x (full); 3.0 (partial, in-progress) |
| **Use-case** | Go-based DSP/SSP bidder implementation; type-safe bid request/response structs |
| **Last updated (2026)** | v3 module; last commit Q4 2025 |

---

### 3.3 openrtb (Python)

| Field | Value |
|---|---|
| **Repo** | https://github.com/OpenRTB/openrtb-python |
| **Language / Platform** | Python 3 |
| **Maintainer** | OpenRTB community |
| **Install** | `pip install openrtb` |
| **Auth** | N/A |
| **Rate limits** | N/A |
| **OpenRTB version support** | 2.5 models; Protobuf serialization support |
| **Use-case** | Python bidder/data pipeline; de-serialize exchange bid requests; build bid responses |
| **Last updated (2026)** | Maintained; PyPI version 2.1.x |

---

### 3.4 OpenRTB Java Models (IAB official)

| Field | Value |
|---|---|
| **Repo** | https://github.com/InteractiveAdvertisingBureau/openrtb-model |
| **Language / Platform** | Java (Maven / Gradle) |
| **Maintainer** | IAB Tech Lab |
| **Install** | Maven: `com.iabtechlab:openrtb-model:2.6.0` |
| **Auth** | N/A |
| **Rate limits** | N/A |
| **OpenRTB version support** | 2.5, 2.6 |
| **Use-case** | Java DSP/SSP server; type-safe POJO models; Jackson JSON de/serialization |
| **Last updated (2026)** | v2.6.0 released 2025 |

---

### 3.5 Prebid.js (client-side header bidding / demand adapter)

| Field | Value |
|---|---|
| **Repo** | https://github.com/prebid/Prebid.js |
| **Language / Platform** | JavaScript (browser) |
| **Maintainer** | Prebid.org (open governance, major DSPs co-maintain) |
| **Install** | `npm install prebid.js` or download prebuilt bundle |
| **Auth** | N/A (each bidder adapter has own auth) |
| **Rate limits** | Client-side; timeout configurable (e.g. 1 500 ms) |
| **OpenRTB version support** | Translates to/from exchange-specific formats; many adapters use OpenRTB 2.5 internally |
| **Use-case** | Publisher-side header bidding; connects 300+ demand sources; DSP teams write adapters |
| **Last updated (2026)** | v9.x active; updated weekly |

---

### 3.6 prebid-server (Go)

| Field | Value |
|---|---|
| **Repo** | https://github.com/prebid/prebid-server |
| **Language / Platform** | Go |
| **Maintainer** | Prebid.org |
| **Install** | `go build .` or Docker image `prebid/prebid-server` |
| **Auth** | N/A (server handles exchange auth per adapter config) |
| **Rate limits** | Configured per-host; default timeouts 200 ms bidder |
| **OpenRTB version support** | Full OpenRTB 2.5; partial 3.0 in development |
| **Use-case** | Server-side header bidding; AMP, app, video supply paths; lower latency than client-side Prebid |
| **Last updated (2026)** | Active development; 2025 Privacy Sandbox PAAPI integration |

---

### 3.7 prebid-server-java

| Field | Value |
|---|---|
| **Repo** | https://github.com/prebid/prebid-server-java |
| **Language / Platform** | Java (Spring Boot) |
| **Maintainer** | Prebid.org + Rubicon Project team |
| **Install** | Maven build; Docker image available |
| **Auth** | N/A |
| **Rate limits** | Configurable; mirrors Go server behavior |
| **OpenRTB version support** | OpenRTB 2.5; ORTB2 extensions |
| **Use-case** | Java-ecosystem publishers preferring JVM; feature-parity with Go server |
| **Last updated (2026)** | Active; parallel release cycle with Go server |

---

### 3.8 Prebid Mobile SDKs (iOS / Android)

| Field | Value |
|---|---|
| **Repo** | https://github.com/prebid/prebid-mobile-ios / prebid-mobile-android |
| **Language / Platform** | Swift (iOS), Kotlin/Java (Android) |
| **Maintainer** | Prebid.org |
| **Install** | CocoaPods `pod 'PrebidMobile'` / Gradle `com.rubiconproject.oss:prebid-mobile-sdk` |
| **Auth** | N/A |
| **Rate limits** | Client-side; 300–800 ms typical |
| **OpenRTB version support** | OpenRTB 2.5 MRAID/VAST; app-specific extensions |
| **Use-case** | In-app header bidding for iOS/Android; works with GAM, MoPub replacement |
| **Last updated (2026)** | SDK v2.x maintained; Privacy Manifest compliance for iOS 17+ added 2025 |

---

### 3.9 go-openrtb (alternative Go library)

| Field | Value |
|---|---|
| **Repo** | https://github.com/bsm/openrtb |
| **Language / Platform** | Go |
| **Maintainer** | BSM (community) |
| **Install** | `go get github.com/bsm/openrtb/v3` |
| **Auth** | N/A |
| **Rate limits** | N/A |
| **OpenRTB version support** | 2.5; Protobuf support |
| **Use-case** | Alternative to mxmCherry for teams wanting Protobuf-first serialization |
| **Last updated (2026)** | Last commit 2024 |

---

## Section 4 — DMP / CDP APIs feeding DSPs (8 entries)

### 4.1 Lotame API

| Field | Value |
|---|---|
| **Docs** | https://api.lotame.com/docs/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Lotame Solutions Inc. |
| **Install** | `pip install requests` |
| **Auth** | API key + client ID in request headers |
| **Rate limits** | 1 000 req/hour; bulk batch export for large segments |
| **OpenRTB version support** | Feeds audience segment IDs to OpenRTB `user.data` extension |
| **Use-case** | Audience segment creation, third-party data activation, data marketplace access |
| **Last updated (2026)** | Spherical platform (2024 rebrand); API active |

---

### 4.2 BlueConic API

| Field | Value |
|---|---|
| **Docs** | https://support.blueconic.com/hc/en-us/articles/201468421 |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | BlueConic (acquired by Relay42 2024) |
| **Install** | `pip install requests` |
| **Auth** | API key (`BC-Api-Key` header) |
| **Rate limits** | 100 req/min; higher limits available by request |
| **OpenRTB version support** | Exports audience segments to DSP seat IDs |
| **Use-case** | First-party CDP → DSP audience activation, profile API for real-time personalization |
| **Last updated (2026)** | API active; Relay42 integration roadmap 2025 |

---

### 4.3 Tealium AudienceStream API

| Field | Value |
|---|---|
| **Docs** | https://docs.tealium.com/server-side/data-services/audience-stream/api/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Tealium Inc. |
| **Install** | `pip install requests` |
| **Auth** | Bearer token (account + profile scoped) |
| **Rate limits** | Enterprise SLA-based; typically 500 req/min |
| **OpenRTB version support** | Batch + real-time audience export to DSP platforms via connector library |
| **Use-case** | Real-time audience segmentation, event enrichment, DSP audience push (DV360, TTD connectors) |
| **Last updated (2026)** | API v2 active; AI-powered segment suggestions added 2025 |

---

### 4.4 Adobe Audience Manager API (AAM)

| Field | Value |
|---|---|
| **Docs** | https://experienceleague.adobe.com/docs/audience-manager/user-guide/api-and-sdk-code/rest-apis/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Adobe Inc. |
| **Install** | `pip install requests` |
| **Auth** | JWT (service account via Adobe I/O / IMS) |
| **Rate limits** | 100 req/min for management; bulk DCS import for segments |
| **OpenRTB version support** | AAM feeds second- and third-party audience segments to DSP via UUID sync |
| **Use-case** | Audience segment CRUD, destination (DSP/DMP) management, cookie/device graph sync |
| **Last updated (2026)** | AAM in maintenance mode (Adobe moving to RTCDP); API stable, no new features |

---

### 4.5 Twilio Segment Personas API (Segment CDP)

| Field | Value |
|---|---|
| **Docs** | https://segment.com/docs/api/public-api/ |
| **Language / Platform** | REST (JSON); official Python + TypeScript clients |
| **Maintainer** | Twilio Inc. |
| **Install** | `pip install segment-analytics-python` |
| **Auth** | Bearer token (workspace access token) |
| **Rate limits** | Public API: 100 req/min; Profiles API: 100 req/sec |
| **OpenRTB version support** | Segment syncs computed traits/audiences to DSPs via Destination Actions |
| **Use-case** | First-party audience compute, identity resolution, real-time DSP audience sync |
| **Last updated (2026)** | API v1beta active; Twilio rebranding in progress 2025 |

---

### 4.6 mParticle API

| Field | Value |
|---|---|
| **Docs** | https://docs.mparticle.com/developers/ |
| **Language / Platform** | REST (JSON); official SDKs for iOS, Android, JavaScript, Python, Java |
| **Maintainer** | mParticle Inc. |
| **Install** | `pip install mparticle` |
| **Auth** | HTTP Basic (API key + secret) |
| **Rate limits** | 10 000 events/sec (event API); management API: 200 req/min |
| **OpenRTB version support** | Feeds real-time audience membership to DSPs via Audience API integrations |
| **Use-case** | Event stream ingestion, identity resolution, real-time audience forwarding to 300+ integrations |
| **Last updated (2026)** | v3 API active; AI-powered audience builder 2025 |

---

### 4.7 Amperity API

| Field | Value |
|---|---|
| **Docs** | https://docs.amperity.com/ampiq/api/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Amperity Inc. |
| **Install** | `pip install requests` |
| **Auth** | Bearer token (tenant-scoped) |
| **Rate limits** | 100 req/min; bulk export via async job API |
| **OpenRTB version support** | Exports unified customer profiles and audiences to DSPs |
| **Use-case** | Customer data unification, ML-predicted audiences (churn, LTV), paid media audience activation |
| **Last updated (2026)** | AmpAI features added 2025; API active |

---

### 4.8 Treasure Data API (ARM CDP)

| Field | Value |
|---|---|
| **Docs** | https://docs.treasuredata.com/display/public/INT/APIs |
| **Language / Platform** | REST (JSON); Python SDK `td-client` on PyPI |
| **Maintainer** | Treasure Data Inc. (acquired by Arm 2018) |
| **Install** | `pip install td-client` |
| **Auth** | API key header `Authorization: TD1 <apikey>` |
| **Rate limits** | 200 req/min; bulk query jobs async |
| **OpenRTB version support** | Exports segments to DSP via pre-built connectors (DV360, TTD, Criteo) |
| **Use-case** | Large-scale customer data warehousing, SQL-based audience definition, programmatic audience export |
| **Last updated (2026)** | API v3 active; Arm AI inference integration 2025 |

---

## Section 5 — Audience-Data APIs (6 entries)

### 5.1 Bombora Company Surge API

| Field | Value |
|---|---|
| **Docs** | https://help.bombora.com/en/articles/9061789-api-documentation |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Bombora Inc. |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 client credentials |
| **Rate limits** | 500 req/day (data-intensive); surge data delivered weekly/daily batch also available |
| **OpenRTB version support** | Bombora segment IDs activated in DSP via data marketplace integrations |
| **Use-case** | B2B intent data — identify companies actively researching topics; feed into DSP account-based targeting |
| **Last updated (2026)** | API active; real-time signal endpoint added 2025 |

---

### 5.2 LiveRamp Data Marketplace API

| Field | Value |
|---|---|
| **Docs** | https://docs.liveramp.com/connect/en/liveramp-data-marketplace-api.html |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | LiveRamp Holdings |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (LiveRamp account); partner approval required |
| **Rate limits** | Varies by tier; ~100 req/min |
| **OpenRTB version support** | LiveRamp ATS distributes authenticated IDs into OpenRTB `user.ext.eids` |
| **Use-case** | Identity resolution, cookieless audience distribution (RampID), data marketplace segment purchase and activation |
| **Last updated (2026)** | ATS 2.0 and RampID widely deployed; API updated Q4 2025 |

---

### 5.3 Acxiom Audience API

| Field | Value |
|---|---|
| **Docs** | https://developer.acxiom.com |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Acxiom LLC (InfoGroup) |
| **Install** | `pip install requests` |
| **Auth** | API key + secret (HMAC-signed) |
| **Rate limits** | SLA-based; batch segment delivery for large scale |
| **OpenRTB version support** | Acxiom data licensed and syndicated into exchanges/DSPs via segment IDs |
| **Use-case** | Offline data onboarding, demographic/psychographic audience enhancement, identity matching |
| **Last updated (2026)** | API active; IDFA/cookie-less paths via LiveRamp partnership |

---

### 5.4 Experian Audiences API (Marketing Services)

| Field | Value |
|---|---|
| **Docs** | https://developer.experian.com/marketingdata |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Experian PLC |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (Experian developer portal account) |
| **Rate limits** | 100 req/min; bulk exports async |
| **OpenRTB version support** | Experian Mosaic audience segments distributed via DSP integrations |
| **Use-case** | Consumer financial/demographic data enrichment, audience lookalike modeling, cross-channel targeting |
| **Last updated (2026)** | API active; CCPA/GDPR consent attributes added 2025 |

---

### 5.5 6sense Audience Segments API

| Field | Value |
|---|---|
| **Docs** | https://6sense.com/platform/integrations/ (API via partner portal) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | 6sense Insights Inc. |
| **Install** | `pip install requests` |
| **Auth** | Bearer token (6sense account) |
| **Rate limits** | Standard SaaS; ~100 req/min |
| **OpenRTB version support** | 6sense account-level intent audiences activated in DSPs via segment sync |
| **Use-case** | B2B account-based advertising, buying-stage targeting in DSPs (e.g. "companies in decision stage") |
| **Last updated (2026)** | API active; 6sense AI-powered buying stage v4 2025 |

---

### 5.6 Oracle BlueKai DMP API *(limited — maintenance mode)*

| Field | Value |
|---|---|
| **Docs** | https://docs.oracle.com/en/cloud/saas/marketing/bluekai-develop/ |
| **Language / Platform** | REST (JSON + XML) |
| **Maintainer** | Oracle Corporation |
| **Install** | `pip install requests` |
| **Auth** | OAuth 1.0a (legacy HMAC-SHA1 signature) |
| **Rate limits** | 200 req/min; Oracle SLA |
| **OpenRTB version support** | BlueKai taxonomy IDs distributed in exchange bid stream via data providers |
| **Use-case** | Access to Oracle Data Cloud taxonomy; note: Oracle deprecated BlueKai standalone in 2024, migrating to Oracle Unity CDP |
| **Last updated (2026)** | **Maintenance mode** — no new features; Oracle Unity CDP is the replacement path |

---

## Section 6 — Ad Verification / Brand Safety APIs (5 entries)

### 6.1 DoubleVerify (DV) API

| Field | Value |
|---|---|
| **Docs** | https://doubleverify.com/developer/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | DoubleVerify Inc. (public, DV on NYSE) |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (client credentials; DV developer account required) |
| **Rate limits** | 200 req/min; reporting: async job model for large pulls |
| **OpenRTB version support** | DV tags append to ad markup; DV's Authentic Brand Safety segments distributed via OpenRTB `user.data` |
| **Use-case** | Brand safety filtering, viewability measurement, invalid traffic (IVT) detection, programmatic pre-bid segments |
| **Last updated (2026)** | API v2 active; Scibids AI integration 2025 |

---

### 6.2 IAS (Integral Ad Science) API

| Field | Value |
|---|---|
| **Docs** | https://integralads.com/developer/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Integral Ad Science (IAS; public, IAS on Nasdaq) |
| **Install** | `pip install requests` |
| **Auth** | API key header `X-IAS-API-Key` |
| **Rate limits** | 300 req/min; bulk reporting async |
| **OpenRTB version support** | IAS pre-bid segments embedded in bid request extensions by DSPs that integrate IAS SDK |
| **Use-case** | Pre-bid brand safety + viewability targeting, post-bid verification reporting, ad fraud detection |
| **Last updated (2026)** | API v3 active; Total Visibility attention measurement added 2025 |

---

### 6.3 HUMAN (White Ops) Advertising Integrity API

| Field | Value |
|---|---|
| **Docs** | https://www.humansecurity.com/developers |
| **Language / Platform** | REST (JSON); client libraries for Node.js, Python, Go |
| **Maintainer** | HUMAN Security Inc. |
| **Install** | `pip install humansecurity` |
| **Auth** | API key (account-scoped) |
| **Rate limits** | High-throughput (billions of signals/day on cloud); per-key limits by plan |
| **OpenRTB version support** | Real-time IVT scoring can be integrated as a pre-bid filter via sidecar or tag |
| **Use-case** | Bot/IVT detection for ad impressions, SSAI fraud detection, protect DSP bid budgets from invalid traffic |
| **Last updated (2026)** | MediaGuard product active; API updated Q1 2026 |

---

### 6.4 Moat API (Oracle Moat) *(limited)*

| Field | Value |
|---|---|
| **Docs** | https://moat.com/developer (legacy) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Oracle Corporation (acquired Moat 2017) |
| **Install** | `pip install requests` |
| **Auth** | API key from Oracle Advertising account |
| **Rate limits** | Oracle SLA |
| **OpenRTB version support** | Viewability measurement tag integrated into ad markup |
| **Use-case** | Viewability and attention measurement for display/video; note: Oracle Advertising/Moat commercial offering wound down 2024 — **transitioning to limited-access APIs** |
| **Last updated (2026)** | **Sunset in progress** — evaluate IAS or DV for replacement |

---

### 6.5 Adloox API

| Field | Value |
|---|---|
| **Docs** | https://adloox.com/developer-api |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Adloox (acquired by Teads 2019) |
| **Install** | `pip install requests` |
| **Auth** | API key (Adloox account manager provides) |
| **Rate limits** | Not public; standard SaaS limits |
| **OpenRTB version support** | Pre-bid verification segments distributed via programmatic partners |
| **Use-case** | Ad fraud and viewability verification; strong European market presence |
| **Last updated (2026)** | API maintained under Teads ownership |

---

## Section 7 — Creative Management APIs (5 entries)

### 7.1 Celtra API

| Field | Value |
|---|---|
| **Docs** | https://hub.celtra.com/api/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Celtra Inc. (acquired by Centerfield 2024) |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (client credentials) |
| **Rate limits** | 200 req/min; creative export async |
| **OpenRTB version support** | Celtra produces VAST/VPAID/HTML5 creatives deployable in any RTB environment |
| **Use-case** | Dynamic creative optimization (DCO), creative versioning, automated localization, programmatic creative delivery |
| **Last updated (2026)** | API active; AI creative generation features 2025 |

---

### 7.2 Smartly.io API

| Field | Value |
|---|---|
| **Docs** | https://docs.smartly.io/docs/api-introduction |
| **Language / Platform** | REST (JSON); Python wrapper available |
| **Maintainer** | Smartly.io (Helsinki; acquired by Providence Equity 2022) |
| **Install** | `pip install requests` |
| **Auth** | API token (`X-Api-Key` header) |
| **Rate limits** | 100 req/min; async job model for bulk creative export |
| **OpenRTB version support** | Produces social and programmatic creatives; primary focus is Meta/TikTok/Snap, not direct RTB |
| **Use-case** | Social + programmatic creative automation, DCO, A/B testing at scale, creative performance reporting |
| **Last updated (2026)** | API v2 active; AI Creative Studio 2025 |

---

### 7.3 Flashtalking API (Mediaocean)

| Field | Value |
|---|---|
| **Docs** | https://help.flashtalking.com/hc/en-us/categories/360000277951-API |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Flashtalking (Mediaocean subsidiary) |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 + session token |
| **Rate limits** | SLA-based; standard 200 req/min |
| **OpenRTB version support** | Flashtalking ad tags deployed within OpenRTB creative payloads |
| **Use-case** | Ad serving, DCO, cross-channel creative management, third-party ad verification tag injection |
| **Last updated (2026)** | API active; Mediaocean integration roadmap 2025 |

---

### 7.4 Innovid API

| Field | Value |
|---|---|
| **Docs** | https://developers.innovid.com |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Innovid Inc. (CTV ad platform) |
| **Install** | `pip install requests` |
| **Auth** | Bearer token (Innovid partner account) |
| **Rate limits** | Standard SaaS |
| **OpenRTB version support** | VAST wrapper tags compatible with OpenRTB video bid responses |
| **Use-case** | CTV/OTT interactive video ad creation, personalization, measurement; creative decisioning for programmatic CTV |
| **Last updated (2026)** | API active; CTV measurement MRC accreditation maintained 2025 |

---

### 7.5 Google Studio (formerly DoubleClick Studio / Campaign Manager Studio)

| Field | Value |
|---|---|
| **Docs** | https://developers.google.com/studio/ |
| **Language / Platform** | REST (JSON); Python client `google-api-python-client` |
| **Maintainer** | Google LLC |
| **Install** | `pip install google-api-python-client` |
| **Auth** | OAuth 2.0 service account; scope `https://www.googleapis.com/auth/doubleclickstudio` |
| **Rate limits** | 1 000 req/100 sec per project |
| **OpenRTB version support** | Produces HTML5/rich-media creatives served via CM360 in OpenRTB environments |
| **Use-case** | DCO creative template management, versioning, bulk asset upload, dynamic feed management |
| **Last updated (2026)** | Stable; Campaign Manager 360 API v4 active |

---

## Section 8 — Mobile Measurement Partners (MMP) APIs (6 entries)

### 8.1 AppsFlyer API

| Field | Value |
|---|---|
| **Docs** | https://dev.appsflyer.com/hc/docs |
| **Language / Platform** | REST (JSON); Python SDK `pyAppsFlyer`, Node.js `appsflyer-node-sdk` |
| **Maintainer** | AppsFlyer Ltd. |
| **Install** | `pip install pyappsflyer` |
| **Auth** | API key (app-level or account-level; `Authorization: Bearer <key>` or `?api_token=`) |
| **Rate limits** | Pull API: 120 req/hour; Reporting API: varies by endpoint; Push API (webhooks) real-time |
| **OpenRTB version support** | MMP — not bidding; AppsFlyer SDK fires into OpenRTB `user.ext.prebidAppsflyerid` for cross-device identity |
| **Use-case** | Mobile app attribution, multi-touch attribution, SKAN 4.0 (iOS) aggregation, ROI measurement, cohort analysis |
| **Last updated (2026)** | API v2 active; AI-powered attribution 2025 |

---

### 8.2 Adjust API

| Field | Value |
|---|---|
| **Docs** | https://dev.adjust.com/en/api |
| **Language / Platform** | REST (JSON); Python SDK on GitHub |
| **Maintainer** | Adjust GmbH (AppLovin subsidiary since 2021) |
| **Install** | `pip install adjust` (unofficial); or `requests` |
| **Auth** | Bearer token (Adjust dashboard API token) |
| **Rate limits** | 300 req/min; real-time Callbacks (postbacks) for event forwarding |
| **OpenRTB version support** | MMP — Adjust distributes Adjust IDs to ad networks |
| **Use-case** | iOS/Android attribution, SKAN measurement, audience creation from installs, event-based retargeting triggers |
| **Last updated (2026)** | API v2 active; AppLovin integration 2025 |

---

### 8.3 Branch.io API

| Field | Value |
|---|---|
| **Docs** | https://help.branch.io/developers-hub |
| **Language / Platform** | REST (JSON); iOS/Android/Web SDKs |
| **Maintainer** | Branch Metrics Inc. |
| **Install** | `pip install requests` (API key auth) |
| **Auth** | API key `branch_key` per app |
| **Rate limits** | 3 000 req/min (Events API); lower for management |
| **OpenRTB version support** | MMP — deep-link attribution; Branch passes attributed data to DSPs via S2S postback |
| **Use-case** | Deep-linking, cross-platform attribution, deferred deep links, web-to-app journeys, LTV measurement |
| **Last updated (2026)** | API v2 active; privacy-first measurement (PCM/SKAN) updated 2025 |

---

### 8.4 Kochava API

| Field | Value |
|---|---|
| **Docs** | https://support.kochava.com/reference-information/kochava-apis/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Kochava Inc. |
| **Install** | `pip install requests` |
| **Auth** | API key (`api_key` query param or header) |
| **Rate limits** | SLA-based; standard ~300 req/min |
| **OpenRTB version support** | MMP — Kochava IDFA/GAID resolution for DSP audience targeting |
| **Use-case** | Cross-device attribution, audience cohorts, fraud prevention (TrafficVerity), LTV reporting |
| **Last updated (2026)** | API v2 active; Kochava Collective (data marketplace) API updated 2025 |

---

### 8.5 Singular API

| Field | Value |
|---|---|
| **Docs** | https://support.singular.net/hc/en-us/categories/360000413903-Reporting-API |
| **Language / Platform** | REST (JSON); Python SDK on GitHub |
| **Maintainer** | Singular Labs Inc. |
| **Install** | `pip install singular-api` |
| **Auth** | API key (`api_key` param) |
| **Rate limits** | 300 req/min; reporting: async for large datasets |
| **OpenRTB version support** | MMP — Singular aggregates cross-channel spend + attribution |
| **Use-case** | Marketing analytics + attribution, SKAdNetwork aggregation, cost aggregation from 2 500+ networks, ROAS reporting |
| **Last updated (2026)** | API v2 active; Privacy Cloud for measurement 2025 |

---

### 8.6 myTracker API (VK Group)

| Field | Value |
|---|---|
| **Docs** | https://tracker.my.com/docs/api/ |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | VK Company |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (myTracker account); token endpoint at `https://tracker.my.com/api/v2/auth/token` |
| **Rate limits** | 120 req/min; bulk cohort exports async |
| **OpenRTB version support** | MMP for Russian/CIS market; integrates with MyTarget and Yandex |
| **Use-case** | Mobile attribution for CIS app publishers, cohort analysis, ROI measurement within VK ad ecosystem |
| **Last updated (2026)** | API v2 active; native VK ID integration 2025 |

---

## Section 9 — Retargeting-Specific APIs (5 entries)

### 9.1 Criteo Marketing Solutions API (Retargeting)

| Field | Value |
|---|---|
| **Docs** | https://developers.criteo.com/marketing-solutions/docs |
| **Language / Platform** | REST (JSON); Python SDK `criteo-api-marketingsolutions-v2024-01` |
| **Maintainer** | Criteo SA |
| **Install** | `pip install criteo-api-marketingsolutions-v2024-01` |
| **Auth** | OAuth 2.0 client credentials |
| **Rate limits** | 100 req/min (management); 10 req/min (reporting) |
| **OpenRTB version support** | Criteo's proprietary retargeting engine; API manages product catalogs and audiences |
| **Use-case** | Dynamic product retargeting, abandoned-cart recovery, cross-device retargeting, lookalike audiences |
| **Last updated (2026)** | SDK date-versioned (2024-01); Commerce Grid updates 2025 |

---

### 9.2 RTB House API

| Field | Value |
|---|---|
| **Docs** | https://developers.rtbhouse.com (partner access) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | RTB House S.A. (Poland; Deep Learning-based retargeting) |
| **Install** | `pip install requests` |
| **Auth** | Bearer token (RTB House partner portal) |
| **Rate limits** | Standard SaaS; ~100 req/min |
| **OpenRTB version support** | Internal OpenRTB-based bidder; API is campaign management |
| **Use-case** | Full-funnel AI-powered retargeting, personalized product recommendations, branding + performance campaigns |
| **Last updated (2026)** | API maintained; Deep Learning engine v4 2025 |

---

### 9.3 AdRoll API (NextRoll)

| Field | Value |
|---|---|
| **Docs** | https://developers.adroll.com |
| **Language / Platform** | REST (JSON); Python examples in docs |
| **Maintainer** | NextRoll Inc. (AdRoll + RollWorks) |
| **Install** | `pip install requests` |
| **Auth** | OAuth 2.0 (authorization code flow for advertiser access) |
| **Rate limits** | 300 req/min; ad management endpoints: 60 req/min |
| **OpenRTB version support** | Internal programmatic auction; API manages segments, campaigns, conversions |
| **Use-case** | Web retargeting, cross-channel (web + email + social) retargeting, B2B account retargeting (RollWorks) |
| **Last updated (2026)** | API v2 active; RollWorks ABM features 2025 |

---

### 9.4 Perfect Audience API *(legacy)*

| Field | Value |
|---|---|
| **Docs** | https://www.perfectaudience.com/api (legacy) |
| **Language / Platform** | REST (JSON) |
| **Maintainer** | Perfect Audience (acquired by Marin Software 2014) |
| **Install** | `pip install requests` |
| **Auth** | API key |
| **Rate limits** | Not documented; limited support |
| **OpenRTB version support** | Legacy retargeting platform; no modern OpenRTB integration |
| **Use-case** | Basic web retargeting (historical); **superseded by AdRoll and Criteo** for new projects |
| **Last updated (2026)** | **Legacy / maintenance mode** — recommend migration to AdRoll or Criteo |

---

### 9.5 Sociomantic (dunnhumby Programmatic) *(defunct)*

> **Note:** Sociomantic was acquired by dunnhumby/Tesco in 2014 and the standalone programmatic retargeting product was wound down. Listed here for historical reference only — **do not use for new integrations**.

---

## Section 10 — OSS RTB Libs & Tools (4 entries)

### 10.1 bidder-simulator (OSS Bidder Testing)

| Field | Value |
|---|---|
| **Repo** | https://github.com/clearcode-tech/bidder-simulator |
| **Language / Platform** | Python |
| **Maintainer** | Clearcode.cc |
| **Install** | `git clone + pip install -r requirements.txt` |
| **Auth** | N/A |
| **Rate limits** | N/A (local tool) |
| **OpenRTB version support** | Sends configurable OpenRTB 2.5 bid requests to your bidder endpoint |
| **Use-case** | Testing custom DSP bidders locally; replay real or synthetic bid request traffic; regression testing |
| **Last updated (2026)** | Repo maintained; last update 2024 |

---

### 10.2 prebid-server (Go) — OSS Server-Side Bidder

*(Also catalogued in Section 3; included here as an OSS RTB runtime)*

| Field | Value |
|---|---|
| **Repo** | https://github.com/prebid/prebid-server |
| **Language / Platform** | Go |
| **Maintainer** | Prebid.org community |
| **Install** | `go build .` or `docker pull prebid/prebid-server` |
| **Auth** | N/A (hosts adapter credentials in config) |
| **Rate limits** | Configurable `requestTimeout` per adapter |
| **OpenRTB version support** | Full OpenRTB 2.5; ORTB2 Video, Native, Audio |
| **Use-case** | Production server-side header bidding; open-source alternative to proprietary wrappers |
| **Last updated (2026)** | Active weekly commits |

---

### 10.3 openrtb-validator (Python CLI)

| Field | Value |
|---|---|
| **Repo** | https://github.com/IABTechLab/openrtb-validator |
| **Language / Platform** | Python |
| **Maintainer** | IAB Tech Lab |
| **Install** | `pip install openrtb-validator` |
| **Auth** | N/A |
| **Rate limits** | N/A (local tool) |
| **OpenRTB version support** | Validates bid request/response JSON against OpenRTB 2.5 and 3.0 schemas |
| **Use-case** | QA/CI pipeline validation; ensure DSP bid responses conform to spec before production |
| **Last updated (2026)** | IAB maintained; OpenRTB 3.0 schemas added 2024 |

---

### 10.4 rtbkit (legacy C++ OSS bidder framework)

| Field | Value |
|---|---|
| **Repo** | https://github.com/rtbkit/rtbkit |
| **Language / Platform** | C++ |
| **Maintainer** | Community (original from Datacratic, archived) |
| **Install** | Build from source (complex dependencies) |
| **Auth** | N/A |
| **Rate limits** | N/A |
| **OpenRTB version support** | OpenRTB 2.1 / 2.3 era |
| **Use-case** | Historical reference for RTB system design; **not recommended for new projects** — archived since 2019 |
| **Last updated (2026)** | **Archived** — use prebid-server or custom Go/Rust bidder instead |

---

## Code Snippets

### Snippet 1 — OpenRTB 2.5 Bid Request Skeleton (Go, using mxmCherry/openrtb)

```go
package main

import (
    "encoding/json"
    "github.com/mxmCherry/openrtb/v3/openrtb2"
)

func buildBidRequest() []byte {
    req := openrtb2.BidRequest{
        ID:   "test-request-001",
        TMax: 150,
        Imp: []openrtb2.Imp{{
            ID:    "imp-001",
            BidFloor: 0.50,
            Banner: &openrtb2.Banner{
                W: openrtb2.Int64Ptr(300),
                H: openrtb2.Int64Ptr(250),
            },
        }},
        Site: &openrtb2.Site{
            Domain: "example.com",
            Page:   "https://example.com/article",
        },
        AT: 1, // first-price auction
    }
    b, _ := json.Marshal(req)
    return b
}
```

---

### Snippet 2 — DV360 Insertion Order Create (Python, google-api-python-client)

```python
from googleapiclient.discovery import build
from google.oauth2 import service_account

SCOPES = ["https://www.googleapis.com/auth/display-video"]
creds = service_account.Credentials.from_service_account_file(
    "sa.json", scopes=SCOPES
)
dv360 = build("displayvideo", "v3", credentials=creds)

io_body = {
    "displayName": "Retargeting IO - Q2 2026",
    "entityStatus": "ENTITY_STATUS_DRAFT",
    "budget": {"budgetUnit": "BUDGET_UNIT_CURRENCY", "automationType": "IO_AUTOMATION_TYPE_NONE"},
    "pacing": {"pacingPeriod": "PACING_PERIOD_FLIGHT", "pacingType": "PACING_TYPE_EVEN"},
}
response = dv360.advertisers().insertionOrders().create(
    advertiserId="YOUR_ADVERTISER_ID", body=io_body
).execute()
print(response["insertionOrderId"])
```

---

### Snippet 3 — TTD Open API Campaign Fetch (Python, requests + OAuth2)

```python
import requests

def get_ttd_token(api_login: str, api_password: str) -> str:
    r = requests.post(
        "https://api.thetradedesk.com/v3/authentication",
        json={"Login": api_login, "Password": api_password},
    )
    return r.json()["Token"]

def list_campaigns(advertiser_id: str, token: str):
    r = requests.post(
        "https://api.thetradedesk.com/v3/campaign/query/advertiser",
        headers={"TTD-Auth": token},
        json={"AdvertiserId": advertiser_id, "PageStartIndex": 0, "PageSize": 100},
    )
    return r.json()["Result"]
```

---

### Snippet 4 — MyTarget Campaign Pause (Python, requests + Bearer token)

```python
import requests

def pause_mytarget_campaign(campaign_id: int, access_token: str) -> dict:
    url = f"https://target.my.com/api/v2/campaigns/{campaign_id}.json"
    payload = {"status": "blocked"}
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }
    r = requests.patch(url, json=payload, headers=headers)
    r.raise_for_status()
    return r.json()
```

---

### Snippet 5 — Criteo OAuth2 Token Fetch + Campaign List (Python)

```python
import requests

def get_criteo_token(client_id: str, client_secret: str) -> str:
    r = requests.post(
        "https://api.criteo.com/oauth2/token",
        data={"grant_type": "client_credentials",
              "client_id": client_id,
              "client_secret": client_secret},
    )
    return r.json()["access_token"]

def list_campaigns(token: str, advertiser_id: str):
    r = requests.get(
        f"https://api.criteo.com/2024-01/advertisers/{advertiser_id}/campaigns",
        headers={"Authorization": f"Bearer {token}"},
    )
    return r.json()["data"]
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### MyTarget OAuth 2.0 Flow (Full)

MyTarget uses a standard OAuth 2.0 Authorization Code flow for user-delegated access, or Client Credentials for server-to-server:

1. **Authorization Code (user grants access):**
   - Redirect user to: `https://target.my.com/api/v2/oauth2/authorize?response_type=code&client_id=<ID>&redirect_uri=<URI>`
   - Exchange code: `POST https://target.my.com/api/v2/oauth2/token.json` with `grant_type=authorization_code`
2. **Client Credentials (agency server-to-server):**
   - `POST https://target.my.com/api/v2/oauth2/token.json` with `grant_type=client_credentials&client_id=<ID>&client_secret=<SECRET>`
3. **Token refresh:** access tokens expire in 86 400 seconds; use `grant_type=refresh_token` with the refresh token
4. **Agency accounts:** Pass `agency_client_id` header to act on behalf of managed advertisers

Scopes relevant to programmatic: `read_leads`, `read_payments`, `create_leads`, `read_campaigns`, `create_campaigns`, `edit_campaigns`.

**Critical note for CIS production:** MyTarget enforces IP allowlisting for machine accounts. Register your server IP in the developer portal before production deployment.

---

### Yandex RTB Audience Sync

To push first-party audience segments from your CDP into Yandex Direct for retargeting:

1. Collect `yandex_id` cookie or `ClientID` from Yandex Metrika counter via JavaScript tag
2. Build a segment in Yandex Metrika audiences UI or via API: `POST https://audience.yandex.ru/api/v1/segments` (requires Yandex OAuth token with `audience:write` scope)
3. Segment types available: `pixel` (retargeting by URL rules), `upload` (hashed email/phone CRM match), `lookalike` (similar users to a source segment)
4. Segment activation in Direct campaigns: reference segment ID in `retargeting_condition_id` field of campaign targeting settings
5. RTB-side (Adfox): publisher embeds `adfox.ru` pixel which fires into Yandex RTB infrastructure, matching logged-in Yandex users

**GDPR/152-FZ note:** Yandex audience data is processed in Russian datacenters. Cross-border transfer restrictions apply — validate with legal before syncing EU user data.

---

### Between Exchange — Auth Pattern

Between Digital operates as both an SSP and exchange with limited programmatic API access:

- **Authentication:** `X-Between-Token` header; token issued per partner by account manager (no self-service)
- **Endpoint pattern:** `https://api.between.digital/v1/campaigns/{id}` for campaign access
- **OpenRTB integration:** Between accepts OpenRTB 2.5 bid requests on endpoint `https://rtb.between.digital/bid`; seat-level allowlisting required
- **Deal setup:** Private Marketplace (PMP) deals configured via account manager; deal IDs passed in `pmp.deals[].id` in bid request

---

### Getintent Credentials & Session Management

```python
import requests

SESSION = requests.Session()

def getintent_login(username: str, password: str) -> str:
    r = SESSION.post(
        "https://getintent.com/api/v1/auth/login",
        json={"username": username, "password": password},
    )
    token = r.json()["token"]
    SESSION.headers.update({"Authorization": f"Token {token}"})
    return token

# Token is session-scoped (8-hour expiry); refresh by re-authenticating
```

Getintent uses a token-in-header model with 8-hour session expiry. For unattended automation, implement a refresh loop that re-authenticates before token expiry and retries 401 responses once.

---

## 🌍 Global-Market Code Deep-Dive

### DV360 Service Account Scopes + Auth Pattern

DV360 requires one of two auth approaches:

1. **Service account (recommended for server automation):**
   - JSON key from Google Cloud IAM → `google.oauth2.service_account.Credentials`
   - Required scope: `https://www.googleapis.com/auth/display-video`
   - Additional scope for reporting: `https://www.googleapis.com/auth/doubleclickbidmanager`
   - User must grant the service account email access in DV360 partner/advertiser settings

2. **OAuth2 (user-delegated):**
   - Use when integrating on behalf of multiple clients via OAuth consent screen
   - Recommended for agencies building multi-tenant automation

**Common pitfall:** Service accounts cannot access DV360 unless explicitly added as a user in the DV360 interface — unlike most Google APIs where IAM bindings alone suffice.

---

### TTD Open API Rate Limits (Production)

The Trade Desk applies these documented rate limits (as of 2025):

| Endpoint Category | Limit |
|---|---|
| Authentication | 10 req/min |
| Campaign / AdGroup / Creative CRUD | 300 req/min |
| Reporting (sync small) | 100 req/min |
| Reporting (async large) | 10 concurrent jobs |
| Audience data upload | 1 000 rows/req; 100 req/min |

**Best practice:** Use exponential backoff starting at 2 seconds on 429 responses. TTD returns `Retry-After` header — respect it. For bulk operations, prefer batch endpoints over individual resource updates.

---

### OpenRTB 3.0 Adoption Status (2026)

As of April 2026, OpenRTB 3.0 adoption remains limited but growing:

- **Fully deployed:** Magnite DV+ (CTV supply), Index Exchange (select supply paths), Xandr (InvisionX CTV)
- **Pilot / partial:** Google AdX (AdsCert authentication only), PubMatic (private beta), Criteo (reading 3.0 bid requests from select exchanges)
- **Not yet:** Most DSP APIs remain on OpenRTB 2.5; The Trade Desk and DV360 are OpenRTB 2.5-based for third-party integrations

**Key 3.0 changes affecting programmatic buyers:**
- Supply chain object (`schain`) moved to top-level `source`
- AdsCert digital signatures for domain authentication
- OpenMedia spec alignment (separate openrtb/open媒体 data layer)
- `request.item` replaces `imp` for extensibility

For new bidder implementations targeting 2026+, implement 2.5 first and add 3.0 deserialization as a parallel path.

---

### Amazon Ads API — DSP Eligibility Requirements

Amazon DSP API access requires:

1. **Advertiser eligibility:** Must have an active Amazon Advertising account with DSP access (separate from Sponsored Ads)
2. **API application:** Submit via Amazon Advertising API portal; review takes 2–4 weeks
3. **LWA (Login with Amazon) OAuth app:** Create at `developer.amazon.com`; requires Privacy Policy URL and app description
4. **Scopes for DSP:** `advertising::campaign_management` + `advertising::audiences`
5. **Sandbox environment:** `https://advertising-api-test.amazon.com` available for development before production approval

**Important:** Amazon DSP API rate limits are per-profile (advertiser account), not per app. If managing multiple advertisers, each profile has its own quota bucket.

---

## Appendix: Stats

| Category | Entries | Notes |
|---|---|---|
| DSP APIs — Global | 8 | DV360, TTD, Xandr, Amazon, StackAdapt, Basis, AdForm, Criteo |
| DSP APIs — Russian/CIS | 6 | MyTarget, Yandex RTB, Between, Getintent, Hybrid.ai, AdRiver |
| SSP / Exchange APIs | 6 | OpenX, Magnite, PubMatic, GAM, Kevel, Google AdX |
| OpenRTB Protocol Libraries | 9 | Go, Python, Java, JS, Swift/Kotlin |
| DMP / CDP APIs | 8 | Lotame, BlueConic, Tealium, Adobe AAM, Segment, mParticle, Amperity, Treasure Data |
| Audience-Data APIs | 6 | Bombora, LiveRamp, Acxiom, Experian, 6sense, Oracle BlueKai |
| Ad Verification / Brand Safety | 5 | DoubleVerify, IAS, HUMAN, Moat (sunset), Adloox |
| Creative Management APIs | 5 | Celtra, Smartly.io, Flashtalking, Innovid, Google Studio |
| MMP APIs | 6 | AppsFlyer, Adjust, Branch, Kochava, Singular, myTracker |
| Retargeting-Specific APIs | 5 | Criteo, RTB House, AdRoll, Perfect Audience (legacy), Sociomantic (defunct) |
| OSS RTB Libs | 4 | bidder-simulator, prebid-server, openrtb-validator, rtbkit (archived) |
| **Total** | **68** | |

**Deprecated / Defunct flagged:**
- MediaMath: **Defunct** — filed for bankruptcy July 2023; assets acquired by Infillion; no active API
- Sizmek: **Consolidated** — acquired by Amazon 2019; Sizmek Ad Suite merged into Amazon DSP and Amazon Ad Server; standalone Sizmek API retired
- Oracle Moat: **Sunset in progress** — Oracle Advertising wind-down announced 2023; Moat measurement transitioning to limited access; evaluate IAS or DoubleVerify as replacements
- Oracle BlueKai DMP: **Maintenance mode** — migrating to Oracle Unity CDP; no new development
- Perfect Audience: **Legacy** — superseded by Criteo and AdRoll
- rtbkit (C++): **Archived** — last meaningful commit 2019
- Sociomantic: **Defunct** — dunnhumby programmatic product wound down

**Key observations:**
1. Russian DSP APIs (MyTarget, Yandex, Between, Getintent, Hybrid.ai, AdRiver) use session tokens or OAuth2 but lag global DSPs on documentation quality — account-manager access is often required
2. OpenRTB 3.0 adoption is real but narrow in 2026; production stacks must support 2.5 as primary
3. The Oracle ecosystem (BlueKai DMP, Moat, Eloqua) is in varying stages of consolidation — plan migrations
4. MMP APIs are converging on privacy-safe aggregation (SKAN 4.0, Privacy Sandbox) — attribution APIs look different in 2026 vs 2022
5. Prebid ecosystem (prebid.js + prebid-server + prebid-mobile) represents the largest OSS commitment in programmatic, with active weekly releases

---

*Sources: IAB Tech Lab GitHub, official DSP/SSP developer portals, GitHub repository metadata, VK/Mail.ru developer docs, Yandex developer portal, Prebid.org documentation, PyPI/npm registry, Google developers documentation — all checked April 2026.*
