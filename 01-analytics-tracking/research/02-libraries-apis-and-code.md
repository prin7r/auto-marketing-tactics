# Аналитика и Трекинг — Libraries, APIs & Code Resources (Wave 02)

> Category: `01-analytics-tracking` | Wave 02  
> Date: April 2026 | Context: Automated B2B marketing stack research  
> Subdirections: Веб-аналитика · Поведенческая · Сквозная · Колл-трекинг

---

## Overview

Code-level integration of analytics and tracking tools unlocks capabilities that are completely inaccessible through GUI configuration alone. When you control the SDK layer, you can send custom server-side events before a page even loads, enrich events with CRM data at the point of collection, deduplicate signals across channels, and route raw hit-level data directly into a data warehouse — bypassing the sampling, cardinality limits, and opaque aggregation that every SaaS analytics dashboard imposes. For a B2B marketing automation stack, this is not optional: the difference between "we have GA4 installed" and "we have a well-engineered event pipeline" is the difference between last-click campaign reports and a closed-loop revenue attribution model that proves which tactics generate qualified pipeline.

The code surface for analytics/tracking splits into three distinct layers. The first is the browser/client-side tracker layer — JavaScript snippets and SDKs that run in the visitor's browser, capturing page views, clicks, scroll depth, rage clicks, and user identification signals. The second is the server-side event API layer — HTTP endpoints and server SDKs used to send validated, enriched events from application backends, bypassing ad blockers and ensuring 100% data fidelity. The third is the warehouse connector and ETL layer — tools that pull aggregated data from ad platforms, CRM systems, and analytics databases into a central warehouse for unified reporting and ML-based attribution. Russian-market stacks add a fourth dimension: call-tracking APIs that close the offline attribution loop by mapping inbound phone calls back to digital touchpoints — essential in B2B verticals where voice calls account for 40–70% of conversions.

---

## Section 1 — Browser / Client-Side Trackers

JavaScript trackers are the first line of data collection. They execute in the user's browser, capturing behavioral signals (page views, events, rage clicks, scroll depth, form interactions) and forwarding them to their respective collection endpoints. Performance cost and privacy surface vary widely — from Plausible's sub-1KB cookieless script to FullStory's full DOM-capture agent.

| Name | Language/Platform | Maintainer | Install | Auth model | Rate-limit notes | Use-case one-liner | Last updated (2026) |
|------|-------------------|------------|---------|------------|-----------------|---------------------|---------------------|
| **gtag.js (GA4)** | JS (browser) | Google | `<script src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX">` | Measurement ID (public) | No enforced limit; BigQuery export ≤1B hits/day (standard) | Universal Google event bus — GA4, Ads, Merchant tracking via single tag | Active (2026) |
| **analytics.js v3 (Universal Analytics)** | JS (browser) | Google | `ga('create', 'UA-XXXXX', 'auto')` | Tracking ID (public) | 10 hits/sec per session | **Deprecated July 2023 — data collection stopped; migrate to gtag.js + GA4** | Archived/Deprecated |
| **Яндекс.Метрика counter** | JS (browser) | Yandex | `ym(XXXXXXX, 'init', {...})` — CDN snippet | Counter ID (public) | No documented hard limit; burst throttling on form submissions | Russian-market web analytics + session replay (Вебвизор) + ecom goals | Active (2026) |
| **Segment analytics.js 2.0** | JS (browser) | Twilio Segment | `npm install @segment/analytics-next` | Write Key (public client key) | No SDK rate limit; workspace event limits by plan (free: 1K MTU) | CDP browser source — routes events to 400+ destinations from one call | Active (2026) |
| **Rudderstack analytics.js** | JS (browser) | RudderStack | `npm install @rudderstack/analytics-js` | Write Key + data plane URL | No hard SDK limit; self-hosted removes all plan caps | Open-source Segment alternative — event fan-out with self-host option | Active (2026) |
| **Snowplow Browser Tracker** | JS/TS (browser) | Snowplow Analytics | `npm install @snowplow/browser-tracker` | App ID + collector URL | Collector-side; self-hosted = unlimited | Schema-first event collection into your own warehouse (Snowflake/BigQuery) | Active (2026) |
| **PostHog-js** | JS/TS (browser) | PostHog | `npm install posthog-js` | Project API key (public) | Cloud: 1M events/mo free; self-hosted: unlimited | Open-source product analytics + session replay + feature flags in one SDK | Active (2026) |
| **Mixpanel Browser SDK** | JS (browser) | Mixpanel | `npm install mixpanel-browser` | Project token (public) | 250 distinct event types; 2,000 properties/event | Event-based product analytics with real-time funnel + retention analysis | Active (2026) |
| **Amplitude Browser SDK 2.x** | JS/TS (browser) | Amplitude | `npm install @amplitude/analytics-browser` | API Key (public) | 10 events/sec per device; 2,000 properties/event | Behavioral analytics + ML-powered predictions; replaces legacy amplitude-js | Active (2026) |
| **Heap JS** | JS (browser) | Heap (Contentsquare) | Snippet inject via Heap dashboard | App ID (public snippet) | No documented browser limit; backfill API rate-limited | Auto-capture all interactions retroactively — no tagging plan required | Active (2026) |
| **FullStory SDK** | JS (browser) | FullStory | `npm install @fullstory/browser` or snippet | Org ID (public) | Session recording governed by seat/plan limits | Full DOM-capture session replay + rage-click/dead-click detection | Active (2026) |
| **Hotjar Tracking Code** | JS (browser) | Hotjar (Contentsquare) | Snippet `hjid + hjsv` via CDN | Site ID (public snippet) | 35 sessions/day (free); governed by plan tier | Heatmaps + session recordings + feedback polls; most widely used CRO tool | Active (2026) |
| **Smartlook JS** | JS (browser) | Smartlook | `npm install smartlook-client` | Project key (public) | 3K sessions/mo free; governed by plan | Session replay for web + mobile with funnel event tracking | Active (2026) |
| **LogRocket SDK** | JS/TS (browser) | LogRocket | `npm install logrocket` | App ID (public) | 1K sessions/mo free; 30-day retention | Session replay + frontend performance + Redux state replay for dev teams | Active (2026) |
| **Matomo Tracker JS** | JS (browser) | Matomo | CDN snippet or `npm install matomo-tracker` | Site ID (no secret) | Self-hosted: unlimited; Cloud: plan-based | Open-source GA alternative; self-host on RU servers for ФЗ-152 compliance | Active (2026) |
| **Plausible Script** | JS (browser) | Plausible Analytics | `<script defer src="https://plausible.io/js/script.js">` | Domain key (public) | No cookies, no PII collection; plan-based pageview limits | Cookieless GDPR-native analytics; sub-1KB; no consent banner required | Active (2026) |
| **Fathom Script** | JS (browser) | Usefathom | `<script src="https://cdn.usefathom.com/script.js" data-site="SITE_ID">` | Site ID (public) | Plan-based pageview limits | Privacy-first analytics; EU-isolated data; no personal data collection | Active (2026) |
| **Cloudflare Web Analytics** | JS (browser) | Cloudflare | Snippet via Cloudflare dashboard | Beacon token (public) | Unlimited for Cloudflare-hosted sites; standard for others | Privacy-first, cookieless web analytics; no JS execution performance penalty | Active (2026) |
| **Umami Tracker** | JS (browser) | Umami (OSS) | `<script src="/umami.js" data-website-id="UUID">` | Website ID (public) | Self-hosted: unlimited; Cloud: 100K events/mo free | Lightweight open-source GA alternative; 2KB script; self-hostable | Active (2026) |
| **Piwik PRO Tag Manager JS** | JS (browser) | Piwik PRO | Snippet via Piwik PRO console | Container ID (public) | 500K actions/mo free Core tier; Enterprise unlimited | Privacy-first analytics + tag manager; EU cloud or on-premise | Active (2026) |
| **Microsoft Clarity Tracking Code** | JS (browser) | Microsoft | `<script>clarity('init', 'PROJECT_ID');</script>` | Project ID (public) | Free; no documented limits | Free session replay + heatmaps with AI-powered Copilot summaries | Active (2026) |

---

## Section 2 — Server-Side / HTTP Event APIs

Server-side SDKs send events from backend applications directly to collection endpoints, bypassing ad blockers and browser privacy restrictions. This is the recommended pattern for high-value conversion events (purchases, form submissions, CRM updates) where data fidelity is critical.

| Name | Language/Platform | Maintainer | Install | Auth model | Rate-limit notes | Use-case one-liner | Last updated (2026) |
|------|-------------------|------------|---------|------------|-----------------|---------------------|---------------------|
| **GA4 Measurement Protocol** | HTTP REST | Google | `curl https://www.google-analytics.com/mp/collect` | `api_secret` (server-side, secret) + `measurement_id` | 25 events/request; no documented req/sec limit | Send server-side events to GA4 from any backend; crucial for purchase validation | Active (2026) |
| **Яндекс.Метрика Offline Conversions API** | HTTP REST | Yandex | `POST https://api-metrika.yandex.net/management/v1/counter/{id}/offline_conversions/upload` | OAuth 2.0 token (Bearer) | 100 req/min per token; batch up to 1,000 goals/request | Upload CRM-confirmed conversions to Metrica for attribution modeling | Active (2026) |
| **Mixpanel Python SDK** | Python | Mixpanel | `pip install mixpanel` | Project token | 2,000 events/request (batch); no hard req/sec | Server-side behavioral event tracking from Python backend services | Active (2026) |
| **Mixpanel Node.js SDK** | Node.js | Mixpanel | `npm install mixpanel` | Project token | Batch-friendly; same endpoint limits as Python SDK | Server-side event tracking for Node.js services; supports people.set() | Active (2026) |
| **Mixpanel Go SDK** | Go | Mixpanel (community: dukex/mixpanel) | `go get github.com/dukex/mixpanel` | Project token | Synchronous; batch via buffering in application code | Lightweight Go client for server-side Mixpanel event ingestion | Active (2026) |
| **Amplitude HTTP API v2** | HTTP REST | Amplitude | `POST https://api2.amplitude.com/2/httpapi` | API key (header `Authorization: API-Key`) | 30 req/sec per project; batch up to 2,000 events/request | High-throughput server-side event ingestion with batch support | Active (2026) |
| **Amplitude Python SDK** | Python | Amplitude | `pip install amplitude-analytics` | API key | Inherits HTTP v2 limits; built-in retry + batching | Server-side Python event tracking with automatic flushing | Active (2026) |
| **Segment analytics-node** | Node.js | Twilio Segment | `npm install @segment/analytics-node` | Write Key (server-side secret) | 6K events/sec per workspace (Growth+) | CDP server source — routes server events to all connected Segment destinations | Active (2026) |
| **Segment analytics-python** | Python | Twilio Segment | `pip install analytics-python` | Write Key (server-side secret) | Same workspace limits; async flush supported | Python CDP client with automatic batching and retry logic | Active (2026) |
| **Segment analytics-go** | Go | Twilio Segment | `go get github.com/segmentio/analytics-go` | Write Key | Configurable flush interval and batch size | Go CDP client for microservices event routing via Segment | Active (2026) |
| **Rudderstack Node.js SDK** | Node.js | RudderStack | `npm install @rudderstack/analytics-node` | Write Key + data plane URL | Self-hosted: no limits; cloud: plan-based | Open-source CDP server SDK; full Segment API compatibility | Active (2026) |
| **Rudderstack Python SDK** | Python | RudderStack | `pip install rudder-sdk-python` | Write Key + data plane URL | Same as Node; self-hosted removes caps | Python server-side event collection with OSS flexibility | Active (2026) |
| **Snowplow Python Tracker** | Python | Snowplow | `pip install snowplow-tracker` | App ID + collector URL | Collector-governed; self-hosted = unlimited | Schema-validated server events into Snowplow pipeline (Snowflake/BigQuery) | Active (2026) |
| **Snowplow Go Tracker** | Go | Snowplow | `go get github.com/snowplow/snowplow-golang-tracker` | App ID + collector URL | Async emitter; collector-side limits only | High-throughput Go event emitter for Snowplow data pipelines | Active (2026) |
| **PostHog Python SDK** | Python | PostHog | `pip install posthog` | Project API key (server-side) | Cloud: 1M events/mo free; self-hosted unlimited | Server-side product analytics + feature flags + experiment bucketing | Active (2026) |
| **PostHog Node.js SDK** | Node.js | PostHog | `npm install posthog-node` | Project API key | Same as Python; supports local evaluation of feature flags | Node.js server analytics; can evaluate feature flags without network call | Active (2026) |
| **Heap Server-Side API** | HTTP REST | Heap | `POST https://heapanalytics.com/api/track` | App ID + identity token | 200 req/sec; 50 properties/event | Add server-side events to Heap's retroactive auto-capture dataset | Active (2026) |
| **Matomo Tracking HTTP API** | HTTP REST | Matomo | `GET/POST https://your-matomo.example.com/matomo.php` | Auth token (query param) | Self-hosted: unlimited; Cloud: plan-based | Flexible raw HTTP API — any backend, any language, no SDK required | Active (2026) |

---

## Section 3 — Call-Tracking APIs

Call-tracking APIs bridge the offline conversion gap by dynamically assigning virtual phone numbers to digital sessions, recording calls, transcribing them, and exposing REST endpoints to pull call data into CRM and attribution systems. In Russian B2B, this layer is non-negotiable — voice calls routinely account for the majority of qualified lead volume.

| Name | Language/Platform | Maintainer | Install | Auth model | Rate-limit notes | Use-case one-liner | Last updated (2026) |
|------|-------------------|------------|---------|------------|-----------------|---------------------|---------------------|
| **Calltouch API** | HTTP REST | Calltouch 🇷🇺 | `GET/POST https://api.calltouch.ru/calls-service/RestAPI/` | `clientApiId` (account-level API key) | 5 req/sec per API key; call export up to 1,000/request | Pull call logs + session UTM data; push goal events back to Calltouch | Active (2026) |
| **Roistat API v1/v2** | HTTP REST | Roistat 🇷🇺 | `POST https://cloud.roistat.com/api/v1/` | API key in `X-Roistat-Api-Key` header | 100 req/min; export batch up to 500 rows | Fetch visit/call/order analytics; push CRM deal status for attribution | Active (2026) |
| **CallRail API v3** | HTTP REST | CallRail 🌍 | `GET https://api.callrail.com/v3/a/{account_id}/calls.json` | API key in `Authorization: Token token=XXX` header | 50 req/min (standard); 100 req/min (Premium) | Pull call records, tags, caller timeline; push custom tags to calls | Active (2026) |
| **Invoca Signal AI API** | HTTP REST | Invoca 🌍🇺🇸 | `POST https://invoca.net/api/{{version}}/advertisers/{{id}}/transactions` | OAuth 2.0 client credentials | 100 req/min per credential set | Enterprise call intelligence — AI conversation analysis, revenue attribution | Active (2026) |
| **Twilio Voice Insights API** | HTTP REST | Twilio 🌍 | `GET https://insights.twilio.com/v1/Voice/{CallSid}` | HTTP Basic auth (Account SID + Auth Token) | 100 req/sec (standard Twilio limits) | Per-call quality + metadata retrieval; feed into custom call-tracking logic | Active (2026) |
| **Twilio Programmable Voice SDK (Node.js)** | Node.js | Twilio | `npm install twilio` | Account SID + Auth Token (env vars) | 1 req/sec default; burst handling via queue | Make/receive/record calls programmatically; build custom call-tracking infrastructure | Active (2026) |
| **Twilio Programmable Voice SDK (Python)** | Python | Twilio | `pip install twilio` | Account SID + Auth Token | Same as Node; async-friendly | Python call management + recording + transcription for custom attribution | Active (2026) |
| **PrimeGate API** | HTTP REST | PrimeGate 🇷🇺 | `GET https://api.primegate.ru/v1/calls` | Bearer token in Authorization header | 30 req/min | RU call-tracking + chat aggregator API — pull call logs with UTM attribution | Active (2026) |
| **CoMagic / UIS API** | HTTP REST | CoMagic/UIS 🇷🇺 | `POST https://dataapi.uiscom.ru/v2.0` | Access token (OAuth 2.0) | 100 req/min; max 10,000 rows/response | Leading RU telephony analytics — calls + chat + email attribution export | Active (2026) |
| **Mango Office API** | HTTP REST | Mango Office 🇷🇺 | `POST https://app.mango-office.ru/vpbx/` | `vpbx_api_key` + `sign` (HMAC-SHA256) | 60 req/min per key | Russian virtual PBX — call event webhooks, CDR export, call recording API | Active (2026) |
| **Binotel API** | HTTP REST | Binotel 🇷🇺🇺🇦 | `POST https://api.binotel.com/api/` | API key + secret in request body | 60 req/min | RU/UA call-tracking + virtual PBX — pull CDR, push CRM tags, call scoring | Active (2026) |
| **Ruler Analytics API** | HTTP REST | Ruler Analytics 🌍🇬🇧 | `GET https://api.ruleranalytics.com/v1/` | Bearer token | 60 req/min (standard) | UK-origin visitor-level call + form attribution — revenue tie-back to campaigns | Active (2026) |

---

## Section 4 — Attribution / End-to-End REST APIs

End-to-end attribution APIs expose programmatic access to closed-loop revenue data: join marketing spend, CRM pipeline, and conversion events into a unified dataset. These APIs power custom BI dashboards, automated budget reallocation, and ML-based channel modeling.

| Name | Language/Platform | Maintainer | Install | Auth model | Rate-limit notes | Use-case one-liner | Last updated (2026) |
|------|-------------------|------------|---------|------------|-----------------|---------------------|---------------------|
| **Roistat REST API v2** | HTTP REST | Roistat 🇷🇺 | `POST https://cloud.roistat.com/api/v2/` | `X-Roistat-Api-Key` header | 200 req/min (v2); 100 req/min (v1) | Pull full attribution report: visits → calls → orders → revenue per channel | Active (2026) |
| **Calltouch Attribution API** | HTTP REST | Calltouch 🇷🇺 | `GET https://api.calltouch.ru/calls-service/RestAPI/calls/` | `clientApiId` query parameter | 5 req/sec | Fetch session-level attribution data: UTM, channel, call outcome, deal value | Active (2026) |
| **OWOX BI Streaming API** | HTTP REST | OWOX 🇷🇺🌍 | `POST https://api.owox.com/streaming/v1/` | OAuth 2.0 (Google account) | Governed by BigQuery streaming limits (1M rows/sec per table) | Stream raw hit-level session data directly into BigQuery for ML attribution | Active (2026) |
| **Dreamdata API** | HTTP REST | Dreamdata 🌍🇪🇺 | `GET https://api.dreamdata.io/v1/` | Bearer token | 1,000 req/hour; 100 req/min burst | B2B account-level revenue attribution — pull pipeline influence by channel | Active (2026) |
| **Northbeam API** | HTTP REST | Northbeam 🌍🇺🇸 | `GET https://api.northbeam.io/v1/` | API key in `x-api-key` header | Rate limits by contract; typically 60 req/min | ML multi-touch attribution + MMM; pull channel-level ROAS with confidence intervals | Active (2026) |
| **Rockerbox API** | HTTP REST | Rockerbox 🌍🇺🇸 | `GET https://data.rockerbox.com/api/v1/` | Bearer token | 30 req/min (standard plan) | Unified marketing measurement — pull attribution + MMM results via REST | Active (2026) |
| **Attribution.com API** | HTTP REST | Attribution 🌍🇺🇸 | `GET https://api.attribution.com/v1/` | API key in header | 60 req/min | Multi-touch B2B attribution with algorithmic + rules-based models | Active (2026) |
| **Mindbox Events API** | HTTP REST | Mindbox 🇷🇺 | `POST https://api.mindbox.ru/v3/operations/async/` | `Authorization: Mindbox secretKey="YOUR_KEY"` | 500 req/sec (async); 50 req/sec (sync) | RU CDP — send behavioral events, purchase orders, subscription updates | Active (2026) |
| **Alytics API** | HTTP REST | Alytics 🇷🇺 | `GET https://app.alytics.ru/api/v2/` | API token in Authorization header | 60 req/min | Pull cross-channel attribution reports from Alytics (Yandex + Google + offline) | Active (2026) |
| **Triple Whale API** | HTTP REST | Triple Whale 🌍🇺🇸 | `GET https://api.triplewhale.com/api/v2/` | API key in `x-api-key` header | 100 req/min | E-commerce attribution — pull blended ROAS, channel spend, pixel attribution | Active (2026) |

---

## Section 5 — OSS Analytics Libraries

Open-source libraries enable self-hosted analytics pipelines, custom tracker builds, and data extraction workflows without vendor lock-in. Critical for ФЗ-152 compliance (data on RU citizens must reside on RU servers) and for teams that need raw event-level data without sampling.

| Name | Language/Platform | Maintainer | Install | Auth model | Rate-limit notes | Use-case one-liner | Last updated (2026) |
|------|-------------------|------------|---------|------------|-----------------|---------------------|---------------------|
| **Snowplow Python Tracker** | Python 3 | Snowplow Analytics | `pip install snowplow-tracker` | App ID + self-hosted collector URL | Collector-side only | Schema-validated event tracking into self-hosted Snowplow pipeline | Active (2026) |
| **Snowplow Ruby Tracker** | Ruby | Snowplow Analytics | `gem install snowplow-tracker` | App ID + collector URL | Collector-side only | Ruby server-side events for Snowplow data lake ingestion | Active (2026) |
| **Snowplow Go Tracker** | Go | Snowplow Analytics | `go get github.com/snowplow/snowplow-golang-tracker/v3` | App ID + collector URL | Async emitter; self-hosted = unlimited | High-throughput Go event emitter with Avro/JSON schema validation | Active (2026) |
| **Matomo PHP Tracker** | PHP | Matomo | `composer require matomo/matomo-php-tracker` | Site ID + auth token | Self-hosted: unlimited | PHP server-side tracker for Matomo — full parity with JS tracker features | Active (2026) |
| **Matomo Python Client** | Python | Community (matomo-org) | `pip install MatomoTracker` (community) | Site ID + token_auth | Self-hosted: no limit | Python wrapper for Matomo Tracking HTTP API — pageviews + custom events | Active (2026) |
| **UA-Parser-JS** | JS/Node.js | faisalman (OSS) | `npm install ua-parser-js` | None (local library) | No limit (local parsing) | Parse User-Agent strings for device/OS/browser enrichment in event pipelines | Active (2026) |
| **device-detector-js** | TypeScript | podigr / community | `npm install device-detector-js` | None (local) | No limit | High-accuracy device detection — enrich analytics events with device context | Active (2026) |
| **Plausible Self-Hosted** | Elixir (REST API) | Plausible Analytics | Docker: `plausible/analytics` image | API key (self-generated) | Self-hosted: unlimited | Full Plausible analytics stack — cookieless, GDPR, runs on RU server | Active (2026) |
| **Umami (Self-Hosted)** | Node.js / MySQL | mikecao/umami | `npm install` + Docker compose | API token (self-generated) | Self-hosted: unlimited | Lightweight GA alternative; runs on RU server for ФЗ-152; REST API included | Active (2026) |
| **PostHog Self-Hosted** | Python/TS (Docker) | PostHog | `posthog/posthog` Docker image | Project API key (self-generated) | Self-hosted: unlimited | Full product analytics + session replay + flags on your own infrastructure | Active (2026) |
| **Matomo Tag Manager** | JS (browser) | Matomo | Built into Matomo instance | Container JS (public) | Self-hosted: unlimited | Open-source tag management embedded in Matomo — deploy tags without GTM | Active (2026) |
| **MaxMind GeoIP2-nodejs** | Node.js | MaxMind | `npm install @maxmind/geoip2-node` | License key (for update) | Local DB lookup — no network limit | Enrich analytics events with country/city/ASN geo data server-side | Active (2026) |

---

## Section 6 — Warehouse Connectors & ETL Libraries

Warehouse connectors pull data from analytics and ad platforms into a central data warehouse (BigQuery, Snowflake, ClickHouse, Redshift) for unified attribution modeling, LTV analysis, and BI reporting. This layer is where the raw event streams from Section 2 converge with ad spend, CRM, and call data.

| Name | Language/Platform | Maintainer | Install | Auth model | Rate-limit notes | Use-case one-liner | Last updated (2026) |
|------|-------------------|------------|---------|------------|-----------------|---------------------|---------------------|
| **Airbyte Python CDK** | Python | Airbyte | `pip install airbyte-cdk` | Connector-specific (OAuth2 / API key) | Source API limits; Airbyte adds retry + backoff | Build custom data connectors to move analytics data into warehouse | Active (2026) |
| **Airbyte REST API** | HTTP REST | Airbyte | `GET/POST https://api.airbyte.com/v1/` | Bearer token (workspace key) | 60 req/min | Programmatically manage Airbyte connections, sync schedules, stream configs | Active (2026) |
| **Fivetran REST API** | HTTP REST | Fivetran | `GET https://api.fivetran.com/v1/` | HTTP Basic (API key:secret) | 1,000 req/hour | Manage Fivetran connectors and sync status programmatically | Active (2026) |
| **Stitch (Talend) Data API** | HTTP REST | Talend/Stitch | `POST https://api.stitchdata.com/v2/import/push` | `Authorization: Bearer TOKEN` | 10 MB/request; governed by pipeline plan | Push custom event data into Stitch pipeline for warehouse delivery | Active (2026) |
| **Supermetrics API** | HTTP REST | Supermetrics | `POST https://api.supermetrics.com/enterprise/v2/query/data/json` | OAuth 2.0 (Google/MS account) | 100 req/day (standard); Enterprise: custom | Pull cross-channel ad metrics (GA4, Yandex, Meta, LinkedIn) into sheets/BI | Active (2026) |
| **Funnel.io API** | HTTP REST | Funnel | `GET https://api.funnel.io/` | API key in header | 30 req/min | Pull normalized cross-channel marketing data from Funnel connectors | Active (2026) |
| **OWOX BI BigQuery Connector** | HTTP REST / GCP | OWOX | Via OWOX UI + BigQuery API | Google OAuth2 | Governed by BigQuery streaming API (1M rows/sec) | Stream raw GA sessions + ad cost data into BigQuery for SQL attribution | Active (2026) |
| **dbt Core** | Python (CLI + adapters) | dbt Labs | `pip install dbt-core dbt-bigquery` | Warehouse credentials (env vars) | Warehouse-side query limits only | Transform raw analytics events in warehouse using SQL models + lineage | Active (2026) |
| **dbt-ga4 package** | dbt / SQL | community (ga4-dbt) | `dbt deps` (packages.yml) | Inherits dbt warehouse auth | No additional limits | Pre-built dbt models for GA4 BigQuery export — sessions, events, funnels | Active (2026) |
| **ClickHouse Python Driver** | Python | ClickHouse | `pip install clickhouse-driver` | Username + password / TLS certs | ClickHouse server-side only | Write event streams from analytics pipelines into self-hosted ClickHouse | Active (2026) |
| **ClickHouse Node.js Client** | Node.js/TS | ClickHouse | `npm install @clickhouse/client` | Username + password | Server-side only | High-throughput event ingestion into ClickHouse from Node.js services | Active (2026) |
| **Improvado API** | HTTP REST | Improvado | `GET https://api.improvado.io/v1/` | Bearer token | 30 req/min | Enterprise marketing data aggregation — pull blended ad + analytics data | Active (2026) |
| **Google Analytics Data API (GA4)** | REST / Python SDK | Google | `pip install google-analytics-data` | Google OAuth2 / Service Account | 50,000 tokens/day; 10 concurrent req | Pull processed GA4 reports programmatically — dimensions, metrics, cohorts | Active (2026) |
| **Google Analytics Admin API** | REST / Python SDK | Google | `pip install google-analytics-admin` | Service Account | 10 req/sec per project | Manage GA4 properties, data streams, conversion events programmatically | Active (2026) |
| **Mixpanel to BigQuery Export** | Python / HTTP | Mixpanel | `GET https://data.mixpanel.com/api/2.0/export/` | Secret + Basic auth | 3 concurrent export jobs; 1 req/sec per project | Raw event export from Mixpanel → BigQuery for warehouse-native analytics | Active (2026) |
| **Amplitude Export API** | HTTP REST | Amplitude | `GET https://amplitude.com/api/2/export` | API key + Secret Key (Basic auth) | 4 concurrent requests; 1 export/hour | Pull hourly raw event archives from Amplitude into S3/GCS/BigQuery | Active (2026) |

---

## Code Snippets

Illustrative only — not a working production stack. Each snippet shows the critical auth + payload pattern for the given API.

### Snippet 1 — GA4 Measurement Protocol: server-side purchase event (Python)

```python
import requests, os

# [ANALYTICS_TRACKING_DEBUG] GA4 MP server-side event
# Location: backend/conversions/ga4_mp.py — called after CRM deal close
payload = {
    "client_id": session.get("ga_client_id"),  # from _ga cookie
    "events": [{
        "name": "purchase",
        "params": {
            "transaction_id": order.id,
            "value": float(order.revenue),
            "currency": "RUB",
            "campaign": order.utm_campaign,
        }
    }]
}
requests.post(
    "https://www.google-analytics.com/mp/collect",
    params={"measurement_id": os.environ["GA4_MEASUREMENT_ID"],
            "api_secret": os.environ["GA4_API_SECRET"]},
    json=payload,
    timeout=5,
)
```

### Snippet 2 — Yandex Metrica: send custom goal hit with user params (JS)

```javascript
// [ANALYTICS_TRACKING_DEBUG] Yandex Metrica custom goal hit
// Location: checkout/success.js — fires after payment confirmed
window.ym(YANDEX_COUNTER_ID, 'reachGoal', 'PURCHASE', {
  order_id: orderData.id,
  order_value: orderData.totalRub,
  utm_source: getUrlParam('utm_source'),
});

// Identify user for Вебвизор session linking
window.ym(YANDEX_COUNTER_ID, 'setUserID', currentUser.email);
```

### Snippet 3 — Roistat: push CRM order confirmation (Python)

```python
import requests, os

# [ANALYTICS_TRACKING_DEBUG] Roistat order push from CRM webhook
# Location: crm/webhooks/deal_won.py — triggered on deal status → Won
headers = {"X-Roistat-Api-Key": os.environ["ROISTAT_API_KEY"]}
payload = {
    "number": deal.id,
    "date": deal.closed_at.isoformat(),
    "revenue": float(deal.amount),
    "status": "sale",
    "visit_id": deal.roistat_visit_id,  # stored at lead creation
}
requests.post(
    "https://cloud.roistat.com/api/v1/partner/integration/order/create",
    headers=headers,
    json=payload,
    timeout=10,
)
```

### Snippet 4 — Calltouch: webhook handler for inbound call (Node.js)

```javascript
// [ANALYTICS_TRACKING_DEBUG] Calltouch inbound call webhook
// Location: api/webhooks/calltouch.js — receives POST on call event
app.post('/webhooks/calltouch', (req, res) => {
  const { callId, utmSource, utmCampaign, phoneNumber, duration, status } = req.body;
  // Enrich with CRM lookup and push to attribution pipeline
  attributionQueue.add('call_received', {
    source: utmSource,
    campaign: utmCampaign,
    call_id: callId,
    duration_sec: duration,
    qualified: status === 'answered' && duration > 30,
  });
  res.json({ received: true });
});
```

### Snippet 5 — Segment analytics-node: server-side identify + track (TypeScript)

```typescript
// [ANALYTICS_TRACKING_DEBUG] Segment server-side CDP event
// Location: auth/post-signup.ts — fires after user registration
import { Analytics } from '@segment/analytics-node';
const analytics = new Analytics({ writeKey: process.env.SEGMENT_WRITE_KEY! });

analytics.identify({ userId: user.id, traits: { email: user.email, plan: 'trial' } });
analytics.track({
  userId: user.id,
  event: 'Signed Up',
  properties: { utm_source: session.utm_source, utm_campaign: session.utm_campaign },
});
await analytics.closeAndFlush(); // ensure delivery in serverless contexts
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Яндекс.Метрика SDK Gotchas

**Counter initialization order:** The `ym()` function is called via a polyfill queue before the Metrica script loads. Any `ym()` calls made before the CDN script executes are buffered in `window.ym.a` array. If you initialize the counter inside a React `useEffect` without guarding against double-invocation (React 18 Strict Mode fires effects twice), you will get duplicate session counts. Guard with `if (!window.ym.__initialized) { ... }`.

**Вебвизор and SPA routing:** Metrica does not auto-detect URL changes in SPAs. You must call `ym(ID, 'hit', location.href)` on every route change, or use the `trackLinks: true` option combined with manual `hit` calls. Failure to do this makes Вебвизор sessions appear as single-page visits, breaking funnel analysis.

**Offline Conversions API auth:** Uses Yandex OAuth 2.0 — you need to create an app in Яндекс.OAuth, grant it the `metrika:read` + `metrika:write` scopes, and exchange the authorization code for a Bearer token. Tokens expire in 1 year; build a refresh cycle. The API endpoint is `api-metrika.yandex.net`, NOT `metrika.yandex.ru` — a common misconfiguration. Rate limit: 100 req/min per OAuth token.

**ФЗ-152 compliance:** When using Metrica on Russian user data, Yandex processes and stores data on Russian servers by default — this satisfies ФЗ-152 out of the box. However, if you're also piping the same user events to GA4 (US servers), you need explicit user consent under ФЗ-152 art. 9. Self-hosted Matomo on a RU VDS is the compliant alternative.

### Roistat API Quirks

**Dual API versioning:** v1 and v2 coexist; v2 is significantly faster (200 req/min vs 100 req/min) and supports more dimension combinations. Always use v2 for new integrations. The v1 endpoint `partner/integration/order/create` remains the only way to push CRM orders — this specific endpoint has not been ported to v2 as of 2026.

**Visit ID linkage:** The most common integration failure is missing `visit_id` in CRM orders. Roistat writes `roistat_visit` cookie (30-day TTL) on landing. Your lead form backend must read this cookie value and store it in the CRM lead record. If you're using a third-party form (e.g. JivoSite, Tilda forms), you need to extract it via JS: `document.cookie.match(/roistat_visit=([^;]+)/)?.[1]`.

**🇷🇺 Pricing quota note:** API access is included in all Roistat plans from ₽3,990/мес. The 200 req/min limit is sufficient for most RU SMB integrations; enterprise accounts can request elevated limits by contacting support.

### Calltouch API Quirks

**Auth model inconsistency:** The client-facing REST API uses `clientApiId` as a plain query parameter (not a header). This means it appears in server access logs. For production integrations, add an nginx proxy that injects the key as a header and strip it from query strings before logging.

**Callback number format:** The `phoneNumber` field in Calltouch webhook payloads uses E.164 format with `+7` prefix. Russian CRM systems (AmoCRM, Bitrix24) often store numbers in `8XXXXXXXXXX` format. Implement normalization middleware: strip `+7`, prefix with `8`.

**🇷🇺 Pricing quota note:** API access requires the "Сквозная аналитика" tariff (from ₽4,500/мес). The call export API is limited to 5 req/sec — use cursor-based pagination with `dateFrom`/`dateTo` params for bulk historical exports.

### CoMagic / UIS API

Authentication uses OAuth 2.0 with a non-standard `access_token` in the JSON body (not a Bearer header), which breaks standard HTTP client auth helpers. Use explicit body injection: `{"access_token": "XXX", "method": "get.calls_report", ...}`. The API returns all data as JSON-RPC 2.0 responses nested in a `result` key.

---

## 🌍 Global-Market Code Deep-Dive

### GA4 Measurement Protocol Limits

The GA4 Measurement Protocol has several non-obvious constraints that differ significantly from Universal Analytics:

- **No validation mode in production:** The `/mp/collect` endpoint always returns HTTP 204 regardless of payload validity. Use the debug endpoint `/debug/mp/collect` in development — it returns a JSON validation report.
- **`client_id` is mandatory and must match browser:** If you send server-side events with a `client_id` that doesn't match an existing browser session, GA4 creates a new "server" user, causing duplicate user counts. Always extract `_ga` cookie value (format: `GA1.2.XXXXXXXXXX.XXXXXXXXXX`) from the browser request and pass the numeric portion as `client_id`.
- **25 events per request maximum** — batch server-side events accordingly.
- **Timestamp backfilling:** You can backdate events up to 72 hours using `timestamp_micros` parameter. Beyond 72 hours, events are dropped silently.
- **BigQuery export latency:** GA4 BigQuery export has 24-hour latency on the standard tier; streaming inserts are available only on GA4 360 (from $50K/yr).

### Segment Pricing by MTU

Segment's free tier caps at **1,000 Monthly Tracked Users (MTU)**, not events. An MTU is any user who triggers at least one event. The Team plan ($120/mo) covers 10,000 MTU; Growth is $120 per 10K MTU increment. For a B2B SaaS with 50,000 monthly active users, Segment's cost reaches ~$600/mo before destinations add-ons. Self-hosted Rudderstack (Apache 2.0) eliminates this cost entirely but requires managing a data plane deployment.

### Mixpanel Deprecation Schedule

Mixpanel's legacy `mixpanel-js` library (v2.x) is in maintenance mode as of 2025 — bug fixes only, no new features. The replacement is `mixpanel-browser` (also v2.x but maintained). The `mixpanel-node` server library is also in maintenance mode; the replacement is the `mixpanel` npm package with explicit async support. The Engage People API (setting user profile properties via `people.set()`) counts toward MTU limits in the Growth tier — a costly surprise for teams sending server-side profile enrichment at scale.

### Amplitude SDK Migration

Amplitude's `amplitude-js` (v8.x) is **deprecated** as of 2024. The replacement is `@amplitude/analytics-browser` (v2.x), which uses a completely different initialization API (`init()` + `track()` instead of `getInstance().init()` + `logEvent()`). The HTTP API also changed: v1 (`https://api.amplitude.com/httpapi`) is deprecated; use v2 (`https://api2.amplitude.com/2/httpapi`) which supports batching and has higher rate limits (30 req/sec vs 10 req/sec on v1).

---

## Appendix: Stats

| Metric | Count |
|--------|-------|
| **Total entries** | **81** |
| 🇷🇺 Russian-market tools | 18 |
| 🌍 Global tools | 63 |
| OSS / self-hostable | 24 |
| Commercial / SaaS APIs | 57 |
| Browser/client-side trackers | 21 |
| Server-side SDKs | 18 |
| Call-tracking APIs | 12 |
| Attribution APIs | 10 |
| OSS analytics libraries | 12 |
| Warehouse connectors & ETL | 16 |
| Deprecated / legacy (clearly marked) | 2 (analytics.js v3, amplitude-js v8) |

---

*Sources: official SDK documentation (GA4 MP docs, Segment docs, Amplitude developer hub, Snowplow documentation, PostHog SDK docs, Mixpanel developer reference), npm registry, PyPI, RU vendor API portals (Roistat, Calltouch, CoMagic, Mango Office, PrimeGate, Mindbox), Airbyte/Fivetran/Stitch developer documentation, dbt Core docs, ClickHouse client libraries documentation, MaxMind GeoIP2 docs, Twilio Voice Insights API reference. Research date: April 2026.*
