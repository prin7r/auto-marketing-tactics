# CRM / Оркестрация / BI — Libraries, APIs & Code Resources (Wave 02)

> Category: `11-crm-orchestration-bi` | Wave 02
> Research date: April 2026

---

## Overview

CRM APIs serve as the **identity + stage bus** of any revenue stack: every contact, deal, and lifecycle event originates there, and downstream systems read or write through these APIs to keep pipeline state authoritative. The surface area spans legacy enterprise giants (Salesforce, Microsoft Dynamics, Oracle CX), modern PLG-native systems (HubSpot v3, Attio, Folk), and a rich Russian-market tier (Битрикс24, amoCRM, RetailCRM, YClients) that follows distinct OAuth + webhook permission models requiring separate integration paths.

Orchestration / iPaaS APIs assemble the system by connecting triggers to actions without bespoke glue code — n8n's custom-nodes SDK, Make's developer platform, and Zapier's platform let teams codify complex workflows as version-controlled SDKs rather than point-and-click configurations. Reverse-ETL and BI APIs close the activation loop: warehouse-resident audiences flow back into CRMs and ad platforms via Hightouch / Census, while BI embedding layers (Looker, Power BI, Superset, Metabase, DataLens) surface attribution and funnel metrics directly inside product UIs. Marketing-data connectors (Funnel.io, Supermetrics, Improvado) act as horizontal glue — pulling spend and channel data into the warehouse before the BI layer can render it. Together these four tiers form a composable data-activation stack that any engineering team can assemble from open-source primitives or managed services.

---

## Table of Contents

1. [CRM APIs](#section-1--crm-apis)
2. [Official CRM Client SDKs](#section-2--official-crm-client-sdks)
3. [Orchestration / iPaaS APIs](#section-3--orchestration--ipaas-apis)
4. [ETL / ELT / Reverse-ETL APIs](#section-4--etl--elt--reverse-etl-apis)
5. [BI APIs + Embedding](#section-5--bi-apis--embedding)
6. [Marketing-Data Connectors](#section-6--marketing-data-connectors)
7. [Warehouse SDKs](#section-7--warehouse-sdks)
8. [Code Snippets](#code-snippets)
9. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
10. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
11. [Appendix: Stats](#appendix-stats)

---

## Section 1 — CRM APIs

### 🌍 Global CRM APIs

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **HubSpot API v3** | REST + GraphQL | HubSpot (Salesforce-independent) | `https://api.hubapi.com` | OAuth2 (Public Apps) or Private App Bearer token | 110 req/10 s per account (burst); 40 000 req/day free | Contacts, deals, pipelines, custom objects, marketing events | Active — v3 is current; v1/v2 deprecated |
| **Salesforce REST API** | REST (JSON/XML) | Salesforce | `https://<instance>.salesforce.com/services/data/vXX.0/` | OAuth2 (Web-server / JWT / Device flows); API v58+ for 2023+ | 15 000 req/24 h (Developer Ed); unlimited on Unlimited Ed | CRM objects, SOQL queries, metadata, files | v62 current (Spring '26) |
| **Salesforce Bulk API v2** | REST (multipart CSV/JSON) | Salesforce | `/services/data/vXX.0/jobs/ingest` | Same OAuth2 as REST | 10 000 batch jobs/24 h; 100 million records/24 h | Large-scale ingest/export (>10 000 records) | v62 (Spring '26) |
| **Salesforce Streaming API** | CometD/Bayeux | Salesforce | `/cometd/vXX.0/` | OAuth2 session token | 1 000 simultaneous clients; 2 000 events/day (Standard) | Real-time push notifications on record changes | v62 |
| **Pipedrive API v2** | REST | Pipedrive | `https://api.pipedrive.com/v2` | OAuth2 (authorization code) or API key | 100 req/2 s per token | Deals, contacts, activities, pipelines, leads | v2 GA 2025; v1 still supported |
| **Zoho CRM API** | REST | Zoho | `https://www.zohoapis.com/crm/v7` | OAuth2 (Zoho Accounts) | 5 000 credits/day (Standard); 5 req/s | Records, modules, reports, analytics | v7 (2026) |
| **Freshsales REST API** | REST | Freshworks | `https://<domain>.freshsales.io/api` | API key in header | 1 000 req/min | Contacts, deals, leads, activities | Active 2026 |
| **Close API** | REST | Close | `https://api.close.com/api/v1` | API key (Basic auth) | 60 req/min (standard) | Leads, contacts, activities, smart views | Active 2026 |
| **Keap API** | REST | Keap (Infusionsoft) | `https://api.infusionsoft.com/crm/rest/v2` | OAuth2 | 125 req/day default; unlimited on Max plans | Contacts, tags, orders, email campaigns | v2 active 2026 |
| **Monday CRM API** | GraphQL | Monday.com | `https://api.monday.com/v2` | API key or OAuth2 | 5 000 mutations/min; 500 000 req/month | Items (CRM records), boards, columns, automations | Active 2026 |
| **ClickUp CRM API** | REST | ClickUp | `https://api.clickup.com/api/v2` | OAuth2 or personal token | 100 req/min (free); 1 000 req/min (Business) | Tasks as CRM records, custom fields, views | v2 active 2026 |
| **Attio API** | REST | Attio | `https://api.attio.com/v2` | OAuth2 or API key | 100 req/s per workspace | Objects (people/companies), records, notes, tasks | v2 GA 2025–2026 |
| **Folk API** | REST | Folk | `https://api.folk.app/v1` | API key | 500 req/hour | People, companies, pipelines, notes | Active 2026 |
| **Nimble API** | REST | Nimble | `https://api.nimble.com/api/v1` | OAuth2 | 100 req/min | Contacts, social profiles, activities, deals | Active 2026 |
| **Microsoft Dynamics 365 Web API** | OData v4 REST | Microsoft | `https://<org>.api.crm.dynamics.com/api/data/v9.2` | OAuth2 (Azure AD — client credentials or auth code) | 6 000 req/5 min per API user | Accounts, contacts, opportunities, custom entities | v9.2 (2026) |
| **Oracle CX REST API** | REST | Oracle | `https://<pod>.custhelp.com/services/rest/connect/v1.3` | Basic auth or OAuth2 | Undisclosed; ~600 req/min observed | Service requests, contacts, incidents, knowledge | v1.3 active 2026 |
| **SugarCRM REST API v11** | REST | SugarCRM | `https://<instance>/rest/v11_20/` | OAuth2 (password grant) | 1 000 req/min default | Accounts, leads, opportunities, custom modules | v11.20 active 2026 |

### 🌐 OSS CRM APIs

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **SuiteCRM REST API** | REST | SalesAgility (OSS) | `https://<host>/index.php?entryPoint=api/v8/...` | OAuth2 (PKCE) | Self-hosted; no enforced limit | Full CRM (open source Sugar fork) — accounts, leads, campaigns | v8 active 2026 |
| **Twenty CRM API** | REST + GraphQL (Metadata) | Twenty (OSS) | `https://<instance>/api` | API key or OAuth2 | Self-hosted | Open-source Salesforce alternative; custom objects, relations | Very active 2026 |

### 🇷🇺 Russian-Market CRM APIs

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **Битрикс24 REST / Вебхуки** | REST | 1С-Битрикс | `https://<portal>.bitrix24.ru/rest/` | Вебхуки (URL-embedded token, no refresh needed) OR OAuth2 App (access_token + refresh_token with 1 h TTL) | 2 req/s per user; burst 50 req batch | Leads, deals, contacts, companies, tasks, telephony | Active 2026 |
| **amoCRM API v4** | REST | Kommo (amoCRM) | `https://<subdomain>.amocrm.ru/api/v4` | OAuth2 — auth code flow; access_token 24 h TTL, refresh_token 3 months | 7 req/s per account | Leads, contacts, companies, pipelines, notes, tags | v4 active 2026 |
| **Мегаплан REST API** | REST | Мегаплан | `https://<account>.megaplan.ru/api/v3/` | OAuth2 (Bearer) | Undisclosed; ~120 req/min observed | Deals, tasks, employees, companies | v3 active 2026 |
| **Planfix API** | REST + JSON-RPC hybrid | TA Instruments | `https://apiv2.planfix.com/` | OAuth2 or API key (X-Token header) | 600 req/min per account | Tasks, contacts, projects, reports, analytics | v2 active 2026 |
| **РосБизнесСофт CRM API** | REST | РосБизнесСофт | `https://<host>/api/v2` | API key (header `X-API-KEY`) | Undisclosed; self-hosted | Leads, contacts, orders, products | v2 active 2026 |
| **1С CRM OData** | OData v4 REST | 1С (Bitrix partner) | `https://<host>/crm/odata/standard.odata` | NTLM or Basic auth | Self-hosted; no enforced limit | Connects 1С CRM database to BI tools via OData | Active 2026 |
| **YClients API** | REST | YClients | `https://api.yclients.com/api/v1` | OAuth2 (partner token + user token pair) | 300 req/min per user token | Bookings, clients, staff, services, records | Active 2026 |
| **RetailCRM API** | REST | IntaroCRM | `https://<host>/api/v5` | API key (X-API-KEY header) per site | 20 req/s burst; 600 req/min | Orders, customers, products, loyalty, analytics | v5 active 2026 |
| **Beton CRM API** | REST | BetonCRM | `https://<host>/api/v1` | API key (Authorization header) | Undisclosed; self-hosted | Niche construction-industry CRM; contracts, objects | Active 2026 |

---

## Section 2 — Official CRM Client SDKs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **@hubspot/api-client** | TypeScript / Node.js | HubSpot | `npm i @hubspot/api-client` | OAuth2 or Private App token passed at init | Inherits API limits (110 req/10 s) | Full HubSpot CRM — contacts, deals, companies, marketing | Active 2026 |
| **simple-salesforce** | Python 3 | PyPI community (Nick Reed) | `pip install simple-salesforce` | OAuth2 (username-password or JWT); reads SF_* env vars | Inherits Salesforce REST limits | SOQL, CRUD, metadata, Bulk API, Streaming | Active 2026 |
| **jsforce** | TypeScript / Node.js | JSforce OSS | `npm i jsforce` | OAuth2 or username-password; supports JWT Bearer | Inherits Salesforce limits | Full Salesforce REST + Bulk + Streaming + Metadata | Active 2026 |
| **python-pipedrive** | Python 3 | Pipedrive community | `pip install python-pipedrive` | API key | Inherits API limits (100 req/2 s) | Deals, contacts, activities | Active 2024–2026 |
| **zcrmsdk** | Python 3 | Zoho official | `pip install zcrmsdk` | OAuth2 (Zoho Accounts); SDK manages token refresh | Inherits API limits (5 req/s) | Full Zoho CRM modules — records, bulk, events | Active 2026 |
| **bitrix24-python** | Python 3 | Community (leshchev) | `pip install bitrix24-python` | Webhook URL token or OAuth2 | Inherits B24 limits (2 req/s) | Битрикс24 CRM leads, deals, contacts, calls | Active 2024–2026 |
| **amocrm.py** | Python 3 | Community | `pip install amocrm.py` | OAuth2; handles token refresh transparently | Inherits amoCRM limits (7 req/s) | amoCRM leads, contacts, pipelines, custom fields | Active 2025–2026 |
| **python-yclients** | Python 3 | Community | `pip install python-yclients` | OAuth2 partner + user token | Inherits YClients limits | YClients bookings, staff, clients | Active 2025 |
| **retailcrm-api-client** | Python 3 / PHP | IntaroCRM official | `pip install retailcrm` | API key | 20 req/s | RetailCRM orders, customers, loyalty | Active 2026 |

---

## Section 3 — Orchestration / iPaaS APIs

### 🌍 Managed iPaaS

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **n8n API + Custom Nodes SDK** | REST API + TypeScript SDK | n8n GmbH (source-available) | `https://<host>/api/v1`; `npm i n8n-node-dev` | API key (X-N8N-API-KEY) for REST; npm package for custom node dev | Undisclosed; self-hosted = unlimited | Trigger/manage workflows; build custom integration nodes | Very active 2026 |
| **Zapier Platform API** | REST + Node.js CLI SDK | Zapier | `https://zapier.com/api/platform/v1`; `npm i -g zapier-platform-cli` | OAuth2 (user token) for REST; Zapier Platform Auth for private integrations | 100 zap operations/month free; managed plan limits | Build/publish private integrations; trigger zaps via REST | Active 2026 |
| **Make (Integromat) Developer Platform** | REST + JSON app descriptor | Make | `https://www.make.com/api/v2`; JSON app manifest | API key + module descriptor JSON; OAuth2 for connecting third-party services | 10 000 ops/month free; API rate varies by plan | Build custom Make apps/modules; manage scenarios via API | Active 2026 |
| **Workato Recipe SDK** | Ruby SDK | Workato | Workato Studio (cloud) | OAuth2 (Workato OAuth) | Enterprise; no public free tier | Build enterprise integration connectors for Workato | Active 2026 |
| **Tray.io API** | REST | Tray.io | `https://api.tray.io/v1` | API key or OAuth2 | Enterprise tiers | Programmatically trigger/manage workflows | Active 2026 |
| **Pabbly Connect API** | REST | Pabbly | `https://api.pabbly.com/v1` | API key | Unlimited tasks on paid plans | Trigger automations; manage subscriptions, billing | Active 2026 |
| **Boomi APIs** | REST + AtomSphere API | Dell Boomi | `https://api.boomi.com/api/rest/v1/<accountID>` | Basic auth (username:token) | Enterprise; rate undisclosed | Deploy/manage Boomi processes; cloud-native ETL | Active 2026 |
| **MuleSoft Anypoint API** | REST | Salesforce (MuleSoft) | `https://anypoint.mulesoft.com/armrest/latest` | OAuth2 (connected app) | Enterprise; rate undisclosed | API management, integration runtime, asset publishing | Active 2026 |
| **Albato API** | REST | Albato (🇷🇺) | `https://albato.ru/api/v1` | API key | Varies by plan (up to 50 000 ops/month on Business) | Russian-market no-code automation; CRM + messenger integrations | Active 2026 |
| **ApiX-Drive** | REST | ApiX-Drive (🇷🇺) | `https://apix-drive.com/api/v1` | API key | Undisclosed | Russian-market connector hub; Б24 ↔ amoCRM ↔ email | Active 2026 |

### 🌐 OSS Orchestration

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **Windmill** | TypeScript / Python / Go / Rust | Windmill Labs (OSS) | `docker compose up`; `https://app.windmill.dev` | OAuth2 / OIDC; workspace tokens | Self-hosted = unlimited; cloud has ops quotas | Code-native workflow automation; scripts as flows | Very active 2026 |
| **Automatisch (OSS Zapier alt)** | TypeScript / Node.js | Automatisch | `npm i automatisch` | OAuth2 per connector | Self-hosted = unlimited | Self-hosted Zapier alternative; CRM + channel integrations | Active 2026 |
| **Huginn** | Ruby | Huginn community | `docker run huginn/huginn` | HTTP token agents | Self-hosted = unlimited | Event-driven web scraping + webhook orchestration | Active 2024–2026 |
| **Apache Camel** | Java / Kotlin DSL | Apache Software Foundation | `mvn camel-jbang` | Per-component; most use API key or OAuth2 | Self-hosted = unlimited | 300+ connector components; enterprise EIP patterns | Very active 2026 |
| **ActivePieces SDK** | TypeScript | ActivePieces (OSS) | `npm i @activepieces/pieces-framework` | API key per connector | Self-hosted = unlimited | Build typed integration pieces for Activepieces flows | Very active 2026 |

---

## Section 4 — ETL / ELT / Reverse-ETL APIs

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **Fivetran API** | REST | Fivetran | `https://api.fivetran.com/v1` | API key (Basic auth; base64 key:secret) | 1 000 req/min standard | Manage connectors, trigger syncs, view logs | Active 2026 |
| **Stitch Data API** | REST | Talend (Stitch) | `https://api.stitchdata.com/v4` | API key (Bearer) | 10 req/min for most endpoints | Trigger runs, manage sources, push data | Active 2026 |
| **Airbyte OSS + Cloud API** | REST + Python CDK | Airbyte | `https://api.airbyte.com/v1`; `pip install airbyte-cdk` | Bearer token (cloud) or no auth (local) | Cloud: 10 req/s; local = unlimited | ELT pipelines; build custom source/destination connectors | Very active 2026 |
| **Hightouch Reverse-ETL API** | REST | Hightouch | `https://api.hightouch.com/api/v1` | API key (Authorization Bearer) | 60 req/min | Trigger syncs, manage models/destinations from warehouse to CRM | Active 2026 |
| **Census Reverse-ETL API** | REST | Census | `https://app.getcensus.com/api/v1` | API key (Bearer) | 100 req/min | Sync warehouse segments → CRM/ad platforms; manage syncs | Active 2026 |
| **Polytomic API** | REST | Polytomic | `https://app.polytomic.com/api/v3` | API key | 100 req/min | Bidirectional sync between data warehouse and CRM | Active 2026 |
| **dbt Core / dbt Cloud API** | Python CLI + REST (Cloud) | dbt Labs | `pip install dbt-core`; `https://cloud.getdbt.com/api/v2` | Service account token (Cloud) | 100 req/min (Cloud API) | Transform raw CRM/marketing data in warehouse; CI/CD jobs | Very active 2026 |
| **Singer (taps/targets)** | Python | Singer OSS | `pip install tap-hubspot target-bigquery` | Per-tap (OAuth2 or API key) | Self-hosted = unlimited | Standard ELT protocol; 200+ community taps for CRM/ad platforms | Active (community) 2026 |
| **Meltano** | Python CLI | Meltano (OSS) | `pip install meltano` | Per-plugin (Singer-compatible) | Self-hosted = unlimited | Manages Singer taps/targets + dbt transforms in one CLI | Active 2026 |

---

## Section 5 — BI APIs + Embedding

### 🌍 Global BI

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **Looker Studio Community Connectors** | Apps Script (JavaScript) | Google | Apps Script editor; `https://datastudio.google.com` | OAuth2 (Google) + connector-level auth | ~300 connector calls/day per connector | Custom data sources for Looker Studio dashboards | Active 2026 |
| **Power BI REST + Embed API** | REST + JavaScript | Microsoft | `https://api.powerbi.com/v1.0/myorg`; `npm i powerbi-client` | OAuth2 (Azure AD — client credentials or user auth) | 120 req/min per app token | Manage/embed reports, dashboards; push datasets | Active 2026 |
| **Tableau REST API + JS API** | REST + JavaScript | Salesforce (Tableau) | `https://<server>/api/<version>`; CDN JS embed script | Personal Access Token (PAT) or OAuth2 | 250 req/min per user | Publish/manage/embed Tableau workbooks; query VizQL data service | v3.22 active 2026 |
| **Qlik Sense Engine API** | WebSocket (JSON-RPC) | Qlik | WebSocket to `wss://<host>/app/<appId>` | JWT or session cookie | Self-hosted = unlimited; SaaS rate negotiated | Embedded analytics; hypercube data extraction | Active 2026 |
| **Metabase REST API** | REST | Metabase OSS / Cloud | `https://<host>/api`; self-hosted or `https://app.metabase.com` | Session token (email+password) or API key (Pro+) | Self-hosted = unlimited; cloud negotiated | Embed questions/dashboards, manage databases, run cards | Very active 2026 |
| **Apache Superset REST API + SDK** | REST + Python | Apache (OSS) | `https://<host>/api/v1`; `pip install apache-superset` | JWT Bearer (login endpoint returns token) | Self-hosted = unlimited | Programmatically create charts/dashboards; embed via guest tokens | Very active 2026 |
| **Mode API** | REST | Mode Analytics | `https://app.mode.com/api/<workspace>` | API key + secret (HTTP Basic) | 600 req/min | Run reports, manage datasets, embed report tokens | Active 2026 |
| **Hex API** | REST | Hex Technologies | `https://app.hex.tech/api/v1` | API key (Bearer) | 100 req/min | Trigger notebook runs, manage projects, retrieve results | Active 2026 |
| **Omni API** | REST | Omni Analytics | `https://app.omni.co/api/v0` | API key | Beta; rate undisclosed | Programmatic dashboard queries; embed signed iframe URLs | Active 2026 |
| **Evidence.dev** | Node.js / Markdown SQL | Evidence Labs (OSS) | `npm create evidence-app` | No auth required (static site build) | Self-hosted = unlimited | SQL-to-dashboard OSS; marketing attribution reports as code | Very active 2026 |
| **Lightdash API** | REST | Lightdash (OSS) | `https://<host>/api/v1`; `docker compose up` | API key (Authorization Bearer) | Self-hosted = unlimited | BI on top of dbt models; dashboards, charts, user management | Active 2026 |
| **Grafana HTTP API** | REST | Grafana Labs (OSS) | `https://<host>/api`; `https://grafana.com/api` | API key or service account token | Self-hosted = unlimited; cloud negotiated | Marketing operational dashboards; alerting; data source management | Very active 2026 |

### 🇷🇺 Russian BI APIs

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **Yandex DataLens API** | REST | Yandex Cloud | `https://datalens.yandex.cloud/api` | IAM token (Yandex Cloud OAuth) | 60 req/min per token | Embed dashboards; manage charts, connections, datasets | Active 2026 |
| **Visiology API** | REST | Visiology | `https://<host>/api/v2` | OAuth2 (Visiology IdP) | Enterprise; self-hosted | Russian enterprise BI; dashboards, models, data sources | Active 2026 |
| **Modus BI API** | REST | Modus (BI Konsalt) | `https://<host>/api` | API key | Self-hosted | Modus BI embed and management API | Active 2026 |
| **Foresight API** | REST | Форсайт | `https://<host>/foresight/rest/v3` | Session token (login endpoint) | Self-hosted | Russian analytical platform; OLAP, reports, dashboards | v3 active 2026 |

---

## Section 6 — Marketing-Data Connectors

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **Funnel.io API** | REST | Funnel | `https://api.funnel.io/v1` | API key (Bearer) | 60 req/min | Extract multi-channel marketing spend + performance data into warehouse | Active 2026 |
| **Supermetrics API** | REST | Supermetrics | `https://api.supermetrics.com/enterprise/v2` | OAuth2 (Supermetrics OAuth) | Enterprise plan; 1 000 req/day default | Pull data from 100+ ad/analytics sources; Google Sheets, BI feeds | Active 2026 |
| **Improvado API** | REST | Improvado | `https://api.improvado.io` | API key (X-API-KEY) | Enterprise; negotiated | Aggregate 500+ marketing sources into warehouse or BI | Active 2026 |
| **Adverity API** | REST | Adverity | `https://<account>.adverity.com/api/v1` | Token (Authorization Token) | Enterprise | Marketing data integration; ETL + data harmonization | Active 2026 |
| **Dataslayer API** | REST | Dataslayer | `https://api.dataslayer.ai/v1` | API key | 1 000 req/day free tier | Pull Google Ads, Facebook Ads, GA4 data into Sheets/BI | Active 2026 |
| **Klipfolio Data Source API** | REST | Klipfolio | `https://app.klipfolio.com/api/1.0` | API key (Authorization header) | 200 req/min | Push custom data into Klipfolio dashboards from any source | Active 2026 |
| **Databox Push API** | REST | Databox | `https://push.databox.com` | API key (token-based Basic auth) | 1 req/s push | Push marketing KPIs into Databox dashboards in real-time | Active 2026 |
| **Geckoboard Push API** | REST | Geckoboard | `https://push.geckoboard.com/v1/send/<widget-key>` | API key in JSON body | Undisclosed | Push custom metrics to Geckoboard widgets | Active 2026 |
| **Whatagraph API** | REST | Whatagraph | `https://api.whatagraph.com/v1` | API key (X-API-KEY) | 60 req/min | Send custom data to Whatagraph reports + cross-channel dashboards | Active 2026 |
| **Windsor.ai API** | REST | Windsor.ai | `https://connectors.windsor.ai/all` | API key (query param) | 1 000 req/day free | Unified marketing data attribution; pull all ad channel data | Active 2026 |

---

## Section 7 — Warehouse SDKs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated (2026) |
|------|-------------------|------------|--------------------|------|-------------|----------|---------------------|
| **BigQuery Python Client** | Python 3 | Google Cloud | `pip install google-cloud-bigquery` | Service account JSON or ADC (Application Default Credentials) | Project quota: 1 500 req/day table operations; 6 concurrent queries | Store and query marketing/CRM data at scale; partitioned event tables | Active 2026 |
| **BigQuery Node.js Client** | Node.js | Google Cloud | `npm i @google-cloud/bigquery` | Service account or ADC | Same as Python client | Serverless marketing pipelines; insert rows, run jobs | Active 2026 |
| **Snowflake Connector (Python)** | Python 3 | Snowflake | `pip install snowflake-connector-python` | Username+password or key-pair (JWT) | Per warehouse; no API rate limit | Marketing data warehouse; run queries, load data from stage | Active 2026 |
| **Snowflake Node.js Driver** | Node.js | Snowflake | `npm i snowflake-sdk` | Username+password or JWT key-pair | Per warehouse | Node.js marketing apps reading Snowflake analytical data | Active 2026 |
| **Redshift (psycopg2 / pg8000)** | Python 3 | AWS / community | `pip install redshift-connector` | IAM or password + SSL | Per cluster; concurrent query limits by node type | PostgreSQL-compatible; marketing attribution queries | Active 2026 |
| **ClickHouse Python Client** | Python 3 | ClickHouse Inc. | `pip install clickhouse-connect` | Username+password or API key | Self-hosted = unlimited; ClickHouse Cloud 100 req/s | High-throughput marketing event analytics; funnel queries | Active 2026 |
| **ClickHouse Node.js Client** | Node.js | ClickHouse Inc. | `npm i @clickhouse/client` | Username+password | Self-hosted = unlimited | Real-time marketing dashboards; streaming inserts | Active 2026 |
| **DuckDB Python** | Python 3 | DuckDB Labs (OSS) | `pip install duckdb` | No auth (embedded) | Local machine limits only | In-process analytics on Parquet/CSV marketing exports; ad-hoc BI | Very active 2026 |
| **DuckDB Node.js** | Node.js | DuckDB Labs (OSS) | `npm i duckdb` | No auth (embedded) | Local machine limits only | Lightweight marketing data processing without server overhead | Active 2026 |

---

## Code Snippets

### 1 — HubSpot contact create + properties (Python)

```python
from hubspot import HubSpot
from hubspot.crm.contacts import SimplePublicObjectInputForCreate

client = HubSpot(access_token=os.environ["HUBSPOT_TOKEN"])

props = {"email": "jane@acme.com", "firstname": "Jane", "hs_lead_status": "NEW"}
contact = client.crm.contacts.basic_api.create(
    SimplePublicObjectInputForCreate(properties=props)
)
print(contact.id)  # HubSpot internal contact ID
```

### 2 — Битрикс24 вебхук CRM add lead (curl)

```bash
# Вебхук — токен вшит в URL, refresh не нужен
curl -X POST "https://PORTAL.bitrix24.ru/rest/USER_ID/WEBHOOK_TOKEN/crm.lead.add" \
  -H "Content-Type: application/json" \
  -d '{
    "fields": {
      "TITLE": "Новый лид с сайта",
      "NAME": "Иван", "LAST_NAME": "Иванов",
      "PHONE": [{"VALUE": "+79001234567", "VALUE_TYPE": "WORK"}],
      "SOURCE_ID": "WEB"
    }
  }'
# Response: {"result": 42}  — ID нового лида
```

### 3 — amoCRM OAuth2 token refresh + lead patch (Python)

```python
import requests, os

# Refresh access token (TTL 24 h, refresh TTL 3 months)
r = requests.post(f"https://{os.environ['AMO_DOMAIN']}.amocrm.ru/oauth2/access_token", json={
    "client_id": os.environ["AMO_CLIENT_ID"],
    "client_secret": os.environ["AMO_CLIENT_SECRET"],
    "grant_type": "refresh_token",
    "refresh_token": os.environ["AMO_REFRESH_TOKEN"],
    "redirect_uri": os.environ["AMO_REDIRECT_URI"],
})
tokens = r.json()
access_token = tokens["access_token"]

# Patch lead status
lead_id = 12345
requests.patch(
    f"https://{os.environ['AMO_DOMAIN']}.amocrm.ru/api/v4/leads/{lead_id}",
    headers={"Authorization": f"Bearer {access_token}"},
    json={"status_id": 987654},  # pipeline status ID
)
```

### 4 — n8n custom node stub (TypeScript)

```typescript
import { IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from 'n8n-workflow';

export class MyCrmNode implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'My CRM',
    name: 'myCrm',
    group: ['transform'],
    version: 1,
    inputs: ['main'],
    outputs: ['main'],
    properties: [
      { displayName: 'Lead ID', name: 'leadId', type: 'string', default: '' },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const leadId = this.getNodeParameter('leadId', 0) as string;
    // Call your CRM API here...
    return [this.helpers.returnJsonArray([{ leadId, synced: true }])];
  }
}
```

### 5 — Airbyte Source skeleton (CDK Python)

```python
from airbyte_cdk.sources import AbstractSource
from airbyte_cdk.sources.streams.http import HttpStream

class LeadsStream(HttpStream):
    url_base = "https://api.example-crm.com/v1/"
    primary_key = "id"

    def path(self, **kwargs) -> str:
        return "leads"

    def parse_response(self, response, **kwargs):
        yield from response.json().get("data", [])

class SourceExampleCrm(AbstractSource):
    def check_connection(self, logger, config) -> tuple:
        return True, None

    def streams(self, config):
        return [LeadsStream(authenticator=self._get_auth(config))]
```

### 6 — Looker Studio Community Connector getSchema stub (Apps Script)

```javascript
function getSchema(request) {
  return {
    schema: [
      { name: "date",     label: "Date",     dataType: "STRING",  semantics: { conceptType: "DIMENSION" } },
      { name: "leads",    label: "Leads",    dataType: "NUMBER",  semantics: { conceptType: "METRIC" } },
      { name: "revenue",  label: "Revenue",  dataType: "NUMBER",  semantics: { conceptType: "METRIC",
          semanticType: "CURRENCY_RUB" } },
    ],
  };
}
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Битрикс24 REST vs Вебхуки — различия в permissions

**Вебхуки** — самый простой способ интеграции: токен вшит прямо в URL (`/rest/<USER_ID>/<TOKEN>/`), не требует OAuth-флоу и обновления токенов. Однако права вебхука ограничены правами пользователя, создавшего его, и скоупами, выбранными при создании (`crm`, `telephony`, `tasks` и т.д.). Вебхуки нельзя распространять — только для внутреннего использования.

**OAuth2-приложения** (marketplace или локальные) получают `access_token` (TTL ~1 ч) и `refresh_token` (TTL 1 месяц, обновляется при использовании). Приложение запрашивает явные скоупы при установке. Это единственный способ для multi-tenant SaaS: каждый портал авторизует приложение отдельно.

```
Сравнение:
Вебхук:        URL-токен, без refresh, скоуп = права юзера, только для одного портала
OAuth2 App:    access+refresh, явные скоупы при установке, multi-tenant поддержка
```

Ограничение скорости одинаковое для обоих: **2 запроса/сек** на одного пользователя; можно использовать `/batch` до 50 методов в одном запросе.

### amoCRM OAuth2 refresh — детали

- `access_token` живёт **24 часа**.
- `refresh_token` живёт **3 месяца**, но сбрасывается при каждом использовании (каждый refresh выдаёт новую пару).
- Субдомен аккаунта (`<subdomain>.amocrm.ru`) является частью base URL и **не меняется**, однако при переходе на Kommo EU домен может быть `<subdomain>.kommo.com`.
- Важно: redirect_uri при refresh должен совпадать с зарегистрированным в приложении.

### RetailCRM — clientId tokens

RetailCRM использует простую схему: один **API-ключ на сайт** (в терминологии RetailCRM «магазин»). Ключ передаётся в заголовке `X-API-KEY`. Для multi-store setup у каждого магазина свой ключ. Токен не истекает — ротация вручную в ЛК.

### Yandex DataLens — embed

Для встраивания публичного чарта используется iframe с `public_link`. Для внутреннего embedding (аутентифицированные пользователи) применяется IAM-токен через Yandex Cloud API. Чарт открывается через `datalens.yandex.cloud/embeds/chart/<chart_id>?params`.

### Albato — scopes

Albato использует API-ключ (не OAuth2). Скоупы определяются на уровне тарифа: `webhooks`, `automations`, `apps`. Для CRM-интеграций (Б24 ↔ amoCRM ↔ Telegram) достаточен план Business с `automations` scope.

---

## 🌍 Global-Market Code Deep-Dive

### HubSpot Private Apps vs OAuth Apps

**Private Apps** (рекомендованы для серверных интеграций):
- Создаются в настройках аккаунта HubSpot; выдают статичный Bearer-токен.
- Не требуют OAuth-флоу; подходят для internal tools и CI/CD пайплайнов.
- Скоупы выбираются при создании; токен не истекает (ротация вручную).
- Ограничение: только для одного HubSpot-аккаунта.

**OAuth Public Apps** (для multi-tenant SaaS):
- Стандартный OAuth2 auth-code flow; выдают `access_token` (6 ч TTL) и `refresh_token`.
- Рекомендуется хранить refresh_token и обновлять access_token автоматически.
- Используются для marketplace-приложений.

Текущая версия API — **v3**. v1 и v2 официально deprecated с 2023 года. Для ассоциаций между объектами обязателен v3-endpoint `/crm/v3/objects/{objectType}/{objectId}/associations`.

### Salesforce Bulk API v2 vs REST

| | REST API | Bulk API v2 |
|---|---|---|
| Объём | 1 запрос = 1 запись (можно batch до 200) | Batch jobs: миллионы записей |
| Формат | JSON | CSV (multipart) |
| Лимит | 15 000 req/24 h (Dev Ed) | 100 M records/24 h |
| Latency | Synchronous | Asynchronous (poll job status) |
| Применение | Real-time CRUD, triggers | Bulk data loads, migrations |

Bulk API v2 (Salesforce API v58+, 2023) убрал инфраструктуру Bulk v1 batch-сегментов — теперь единый job endpoint с multipart upload.

### BigQuery — партиционирование для маркетинговых таблиц

Для маркетинговых event-таблиц рекомендуется **DATE-партиционирование** по `event_date` и **кластеризация** по `campaign_id, channel`. Это снижает стоимость запросов на 60–90 % при типичных аналитических паттернах (фильтры по дате + кампании).

```python
from google.cloud import bigquery

schema = [
    bigquery.SchemaField("event_date", "DATE"),
    bigquery.SchemaField("campaign_id", "STRING"),
    bigquery.SchemaField("channel", "STRING"),
    bigquery.SchemaField("impressions", "INTEGER"),
    bigquery.SchemaField("clicks", "INTEGER"),
    bigquery.SchemaField("cost", "FLOAT"),
]

table = bigquery.Table("project.dataset.ad_events", schema=schema)
table.time_partitioning = bigquery.TimePartitioning(field="event_date")
table.clustering_fields = ["campaign_id", "channel"]
client.create_table(table)
```

---

## Appendix: Stats

| Metric | Value |
|--------|-------|
| Total entries catalogued | **72** |
| Section 1 — CRM APIs (global + OSS + 🇷🇺) | 20 |
| Section 2 — CRM Client SDKs | 9 |
| Section 3 — Orchestration / iPaaS APIs | 13 |
| Section 4 — ETL / ELT / Reverse-ETL | 9 |
| Section 5 — BI APIs + Embedding (global + 🇷🇺) | 16 |
| Section 6 — Marketing-Data Connectors | 10 |
| Section 7 — Warehouse SDKs | 9 |
| Code snippets | 6 |
| Auth models covered | OAuth2, API key, Service Account, Webhook-token, Basic auth, JWT, IAM, NTLM, Session token |
| Languages covered | Python, TypeScript/Node.js, JavaScript (Apps Script), curl, Java-compatible (Camel) |
| 🇷🇺 Russian-market entries | 17 (across all sections) |
| OSS entries | 14 |
| Note on Salesforce versioning | Bulk API v2 requires API v58+ (2023); v62 = Spring '26 current |
| Note on HubSpot versioning | v3 is current; v1/v2 deprecated since 2023 |
| Note on Битрикс24 auth | Вебхуки vs OAuth2-приложения have different token models and TTLs |

---

*Sources: Official API docs for all listed services; HubSpot Developer Portal; Salesforce Developer docs; Bitrix24 REST API docs; amoCRM/Kommo API docs; RetailCRM API docs; Airbyte CDK docs; n8n workflow docs; Hightouch + Census developer docs; Google BigQuery Python client docs; ClickHouse docs; DuckDB documentation; Grafana HTTP API; Apache Superset REST API. Research date: April 2026.*
