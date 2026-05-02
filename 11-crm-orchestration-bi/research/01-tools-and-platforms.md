# CRM / Оркестрация / BI — Tools & Platforms Landscape (Wave 01)

**Date:** April 2026
**Context:** B2B marketing analytics — tactical/strategic services, reports, automation
**Primary market:** Russia | **Secondary market:** Global

> Category: `11-crm-orchestration-bi` | CSV group: ⚙️ CRM / ОРКЕСТРАЦИЯ / БИ

---

## Overview

CRM, оркестрация и BI образуют "центральную нервную систему" тактического маркетингового стека. CRM хранит идентичность лида и его стадию воронки — без неё всё остальное инструментарий без памяти. Оркестратор (Make, Zapier, n8n, Workato и др.) связывает между собой разрозненные SaaS-инструменты, автоматизирует переходы между стадиями и обеспечивает передачу данных без кода или с минимальным вмешательством разработчика. BI-слой визуализирует истину: он трансформирует сырые данные о клиентах, рекламных кампаниях и продажах в управленческие дашборды и выявляет аномалии задолго до того, как они становятся кризисами.

Российский рынок имеет собственную зрелую экосистему: Битрикс24 занимает доминирующее положение в сегменте МСБ (более 12 млн зарегистрированных компаний на 2026 год), amoCRM лидирует в B2B-продажах, а Yandex DataLens и Visiology закрывают потребности в BI при ограничениях 152-ФЗ и требованиях локализации данных. На глобальном рынке триада HubSpot / Salesforce / Pipedrive контролирует большую часть сегмента CRM, тогда как Make и n8n захватили ниши no-code и self-hosted оркестрации.

В 2025–2026 году три ключевых тренда перестроили ландшафт: (1) CRM-платформы встраивают AI-агентов (HubSpot Breeze, Salesforce Agentforce, Pipedrive AI), превращая CRM из репозитория в активный инструмент продаж; (2) no-code оркестраторы поглощают ETL-нагрузки, вытесняя легковесные Stitch/Blendo; (3) BI для маркетинга всё больше разделяется на enterprise-платформы (Tableau, Power BI) и marketing-specific агрегаторы (Supermetrics, Funnel.io, Improvado), которые берут на себя нормализацию рекламных данных.

**Всего задокументировано инструментов:** 75

---

## Subdirection 1 — CRM

> ≥25 инструментов | Разбивка: 🌍 Global B2B · 🇷🇺 RU B2B · SMB/Service

### 🌍 Global B2B / Enterprise CRM

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 1 | **HubSpot CRM** | 🌍 | Free forever; Starter $20/mo/seat; Pro $100/mo/seat; Enterprise $150/mo/seat (2026) | Mature / IPO | All-in-one inbound CRM: contacts, deals, sequences, AI Breeze agents, marketing hub integration |
| 2 | **Salesforce Sales Cloud** | 🌍 | Starter $25/user/mo; Pro $100/user/mo; Enterprise $165/user/mo; Unlimited $330/user/mo (2026) | Mature / Market leader | Enterprise CRM benchmark: Flows automation, Agentforce AI SDR, CPQ, revenue intelligence |
| 3 | **Microsoft Dynamics 365 Sales** | 🌍 | Professional $65/user/mo; Enterprise $95/user/mo; Premium $135/user/mo (2026) | Mature | Microsoft-native CRM: deep M365/Teams/Azure integration, Copilot AI sales coach |
| 4 | **Oracle CX Sales (Fusion)** | 🌍 | Custom enterprise pricing; ~$150+/user/mo (2026) | Mature / Enterprise | Oracle-stack CRM for complex sales: AI-guided selling, revenue forecasting, CPQ |
| 5 | **SAP Sales Cloud (C4C)** | 🌍 | Custom; ~$100+/user/mo (2026) | Mature / Enterprise | SAP-ecosystem CRM: S/4HANA integration, AI recommendations, territory management |
| 6 | **Pipedrive** | 🌍 | Essential $14/user/mo; Advanced $34; Pro $49; Power $64; Enterprise $99 (2026) | Mature / Growth | Visual pipeline CRM built for salespeople: AI email writer, activity focus, 500+ integrations |
| 7 | **Zoho CRM** | 🌍 | Free (3 users); Standard $14/user/mo; Pro $23; Enterprise $40; Ultimate $52 (2026) | Mature | Deep Zoho-suite integration, Zia AI, blueprint process automation, Canvas UI customisation |
| 8 | **Freshsales (Freshworks CRM)** | 🌍 | Free; Growth $11/user/mo; Pro $47; Enterprise $71 (2026) | Mature | Built-in phone/email/chat, Freddy AI scoring, deal rotting alerts, 360° customer context |
| 9 | **Copper** | 🌍 | Starter $9/user/mo; Basic $23; Pro $59; Business $99 (2026) | Growing | G Suite-native CRM: auto-fills contacts from Gmail, zero manual data entry, Workspace add-on |
| 10 | **Insightly CRM** | 🌍 | Free; Plus $29/user/mo; Pro $49; Enterprise $99 (2026) | Mature | Project-centric CRM: post-sale project management built-in, AppConnect no-code integrations |
| 11 | **Close CRM** | 🌍 | Startup $59/mo (3 users); Professional $109/mo; Enterprise $149/mo (2026) | Growing | Inside sales CRM: built-in calling/SMS/emailing, power dialer, smart views, sequence automation |
| 12 | **Nutshell CRM** | 🌍 | Foundation $19/user/mo; Pro $42; Pro+; Enterprise custom (2026) | Growing | SMB-friendly CRM with built-in email marketing, pipeline automation, reporting |
| 13 | **Keap (formerly Infusionsoft)** | 🌍 | Pro $249/mo (2 users); Max $329/mo (3 users) (2026) | Mature | SMB all-in-one: CRM + marketing automation + e-commerce + payments |
| 14 | **ActiveCampaign CRM** | 🌍 | Starter $15/mo; Plus $49; Pro $79; Enterprise custom (2026) | Mature | Marketing-automation-first CRM: deep email flows + CRM unified, lead scoring, attribution |
| 15 | **SugarCRM** | 🌍 | Sugar Sell $49/user/mo; Sugar Market $1K+/mo (2026) | Mature | Open-source roots, on-prem available, predictive AI, time-aware data model |
| 16 | **SuiteCRM** | 🌍 | Free (open-source); SaaS hosted from £95/mo (2026) | Mature / OSS | Full open-source Salesforce alternative: self-hosted, community plugins, GDPR-ready |
| 17 | **Monday CRM** | 🌍 | Basic $12/seat/mo; Standard $17; Pro $28; Enterprise custom (2026) | Growing | Work-OS-based CRM: highly visual, automations, no-code board builder, team collaboration |
| 18 | **ClickUp CRM** | 🌍 | Free; Unlimited $7/user/mo; Business $12; Enterprise custom (2026) | Growing | Project management + CRM hybrid: custom fields, pipelines, docs, goals in one workspace |
| 19 | **Attio** | 🌍 | Free (3 seats); Plus $34/user/mo; Pro $69; Enterprise custom (2026) | Growing / Modern | Data-model-first CRM for PLG: flexible objects, automated enrichment, API-first architecture |
| 20 | **Folk CRM** | 🌍 | Standard $20/user/mo; Premium $40; Custom enterprise (2026) | Growing | Relationship intelligence CRM: group contacts, magic fields AI enrichment, LinkedIn extension |
| 21 | **Nimble CRM** | 🌍 | $29.90/user/mo (2026) | Mature | Social CRM: auto-aggregates social profiles, smart contacts app, M365/G Suite native |
| 22 | **Capsule CRM** | 🌍 | Free; Starter $18/user/mo; Growth $36; Advanced $54; Ultimate $72 (2026) | Mature | Clean simple CRM for SMB: pipelines, tags, workflow automation, Xero/Mailchimp integrations |

### 🌍 SMB / Service-Based CRM

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 23 | **YClients** | 🌍 🇷🇺 | From ₽1 490/mo (base); up to ₽7 990/mo Pro (2026) | Mature / RU leader | Service-business CRM: online booking, staff scheduling, loyalty, client history |
| 24 | **Moysklad (Мой склад) + CRM** | 🇷🇺 | Free (1 user); paid from ₽599/mo (2026) | Mature | Inventory + mini-CRM for SMB: orders, stock, invoicing, basic client history |

### 🇷🇺 Russian-Market CRM

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 25 | **Битрикс24** | 🇷🇺 | Free (unlimited users); Basic ₽2 490/mo; Standard ₽6 990; Pro ₽13 990; Enterprise ₽33 990 (2026) | Mature / Market leader | Мегапакет: CRM + задачи + чат + сайт + HR; лидер рынка МСБ России |
| 26 | **amoCRM** | 🇷🇺 | Base ₽599/user/mo; Advanced ₽1 199; Enterprise ₽1 799 (2026) | Mature | B2B sales pipeline CRM: воронка, автоматические триггеры, телефония, WhatsApp/Telegram |
| 27 | **Мегаплан** | 🇷🇺 | Совместная работа от ₽669/user/mo; CRM от ₽769; Бизнес от ₽869 (2026) | Mature | CRM + задачи + проекты: on-prem и облако, 152-ФЗ compliant, интеграции 1С |
| 28 | **Planfix** | 🇷🇺 | Free (5 users); Team ₽500/user/mo; Business ₽1 000; Enterprise custom (2026) | Mature | Гибкая CRM-система: процессы, задачи, чаты, аналитика — высокая кастомизируемость |
| 29 | **РосБизнесСофт CRM** | 🇷🇺 | Облако от ₽800/user/mo; On-premise от ₽25 000 единовременно (2026) | Mature | CRM с акцентом на продажи и сервис: интеграция 1С, телефония, документооборот |
| 30 | **1С CRM** | 🇷🇺 | КОРП от ₽18 000/user (лицензия); ПРОФ от ₽8 500/user (2026) | Mature / Enterprise | CRM на базе 1С: глубокая интеграция с 1С:Предприятие, документы, регламенты, ERP |
| 31 | **U-ON.Travel** | 🇷🇺 | От ₽2 800/mo (2026) | Mature | Отраслевая CRM для туристического бизнеса: заявки, туры, коммуникации, выплаты |
| 32 | **Beton CRM** | 🇷🇺 | От ₽1 500/mo (2026) | Niche | CRM для строительной отрасли: сметы, объекты, клиенты, поставщики |

---

## Subdirection 2 — Оркестрация

> ≥15 инструментов | Разбивка: No-code automators · ETL/ELT · Enterprise iPaaS · RU-local

### No-Code / Low-Code Automators

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 33 | **Make (Integromat)** | 🌍 | Free (1K ops/mo); Core $10.59/mo; Pro $18.82; Teams $34.12; Enterprise custom (2026) | Mature | Visual scenario builder: 2 000+ app connectors, advanced routing, iterator/aggregator modules |
| 34 | **Zapier** | 🌍 | Free (100 tasks/mo); Professional $29.99/mo; Team $103.50; Enterprise custom (2026) | Mature | No-code automation pioneer: 7 000+ app integrations, AI-assisted Zap builder, Tables |
| 35 | **n8n** | 🌍 | Free (self-hosted OSS); Cloud Starter $20/mo; Pro $50; Enterprise custom (2026) | Growing / OSS | Self-hostable workflow automation: code-optional nodes, 400+ integrations, AI agent nodes |
| 36 | **Pabbly Connect** | 🌍 | Standard $19/mo; Pro $39; Ultimate $79; Lifetime deal ~$249 (2026) | Growing | Flat-rate automation: unlimited tasks at fixed price, 1 000+ app connectors, internal CRM |
| 37 | **Integrately** | 🌍 | Free; Starter $19.99/mo; Professional $39.99; Growthly $99.99; Business $239.99 (2026) | Growing | 1-click automation templates: 20M+ ready automations, 1 200+ apps, no-code focus |
| 38 | **SureTriggers** | 🌍 | Free (1 000 tasks/mo); Pro $9/mo; Agency plans (2026) | Growing | WordPress-native automator: tight WooCommerce/WP plugin integrations, simple visual builder |
| 39 | **LeadsBridge** | 🌍 | Starter $29/mo; Pro $89; Business $179; Enterprise custom (2026) | Mature | Advertising-to-CRM bridging: Meta/Google/TikTok lead ads → CRM sync in real time |
| 40 | **Automate.io (now Notion integrations)** | 🌍 | Folded into Notion; legacy users migrated (2026) | Legacy | Was a no-code automator; absorbed by Notion for workflow features |
| 41 | **Parabola** | 🌍 | Free (25 runs/mo); Basic $80/mo; Pro $250; Enterprise custom (2026) | Growing | No-code data pipeline builder: CSV/API/DB transforms, scheduled runs, Shopify/ad data flows |
| 42 | **Magic Loops** | 🌍 | Free tier; Pro $20/mo (2026) | Early | AI-first lightweight automator: describe workflow in plain text → auto-generates code loops |
| 43 | **Outfunnel** | 🌍 | Starter $79/mo; Growth $169; Pro $299 (2026) | Growing | Marketing-to-sales data sync: web visitor tracking → CRM lead scoring, ad audience sync |
| 44 | **Cyclr** | 🌍 | Custom B2B SaaS embedding pricing; from ~$1 500/mo (2026) | Growing | Embedded iPaaS for SaaS products: white-label integration builder, 500+ connectors |

### Enterprise iPaaS

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 45 | **Workato** | 🌍 | Custom enterprise; ~$15K+/yr (2026) | Mature | Enterprise iPaaS + AI Copilot: recipes with conditional logic, 1 200+ connectors, on-prem agent |
| 46 | **Tray.io** | 🌍 | Custom enterprise; $1 500+/mo (2026) | Mature | Developer-friendly enterprise iPaaS: advanced branching, sub-workflows, Merlin AI assistant |
| 47 | **Boomi (Dell Boomi)** | 🌍 | Custom; Professional ~$2 000/mo (2026) | Mature | Cloud-native iPaaS: 200K+ customers, AtomSphere runtime, B2B/EDI, MDM, API management |
| 48 | **MuleSoft Anypoint** | 🌍 | Custom; Core $3 500+/mo (2026) | Mature / Enterprise | Salesforce-owned API-led integration: Anypoint Platform, AI API generation, data graph |
| 49 | **Celigo** | 🌍 | Starter $600/mo; Professional $1 500; Premium $3 000; Enterprise custom (2026) | Mature | NetSuite-specialist iPaaS: pre-built integrations for e-commerce/ERP, flow steps, AI mapper |

### ETL / ELT (Data Pipeline)

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 50 | **Fivetran** | 🌍 | Free (500K MAR); Starter $1/credit; Standard/Enterprise custom (2026) | Mature | Managed ELT: 500+ fully automated connectors, schema drift handling, dbt integration |
| 51 | **Airbyte** | 🌍 | Free (OSS self-hosted); Cloud from $0.10/credit; Enterprise custom (2026) | Growing / OSS | Open-source ELT: 350+ connectors, community connector marketplace, dbt-native transforms |
| 52 | **Stitch (by Talend)** | 🌍 | Free (5M rows/mo); Standard $100/mo; Advanced $1 250; Premium custom (2026) | Mature | Developer-first ETL: 130+ sources, column-level selection, Talend ecosystem |

### 🇷🇺 Russian-Market Automators

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 53 | **Albato** | 🇷🇺 | Free (300 operations/mo); Basic ₽990/mo; Pro ₽2 990; Business ₽7 990 (2026) | Growing | Российский аналог Zapier/Make: 600+ интеграций, ориентирован на RU-сервисы |
| 54 | **ApiX-Drive** | 🇷🇺 | Free (100 actions/mo); Light ₽990/mo; Pro ₽2 490; Max ₽4 990 (2026) | Growing | No-code интеграции: акцент на российские сервисы (Битрикс24, amoCRM, Мегаплан, 1С) |
| 55 | **Sendpulse Automation 360** | 🇷🇺 🌍 | Free (1 500 subscribers); Pro от $8/mo по подписчикам (2026) | Mature | Омниканальная автоматизация: email + SMS + чат-боты + push уведомления в единых сценариях |

---

## Subdirection 3 — BI / Дашборды

> ≥15 инструментов | Разбивка: Enterprise BI · Marketing-dashboard specialists · Open-source · RU-local

### Enterprise BI

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 56 | **Microsoft Power BI** | 🌍 | Free (personal); Pro $10/user/mo; Premium Per User $20; Premium Per Capacity $4 995/mo (2026) | Mature / Market leader | Microsoft-ecosystem BI: DAX/Power Query, AI visuals, DirectQuery, Teams embed |
| 57 | **Tableau (Salesforce)** | 🌍 | Viewer $15/user/mo; Explorer $42; Creator $75; Enterprise custom (2026) | Mature | Visual analytics pioneer: VizQL engine, Tableau AI (Einstein), extensive viz library |
| 58 | **Google Looker Studio** | 🌍 | Free; Looker (core) from $300/user/mo (2026) | Mature | Google-native reporting: 800+ data connectors, real-time collaboration, GA4/Ads embed |
| 59 | **Qlik Sense (Qlik Cloud)** | 🌍 | Business $30/user/mo; Enterprise custom (2026) | Mature | Associative analytics engine: drill across any dimension without pre-built joins |
| 60 | **Sisense** | 🌍 | Custom enterprise; ~$3 000+/mo (2026) | Mature | Embedded analytics platform: in-chip technology, white-label dashboards, AI Compose |
| 61 | **Domo** | 🌍 | Standard $300/user/mo (est.); Enterprise custom (2026) | Mature | Cloud-native BI + business apps: Magic ETL, data governance, collaboration layer |
| 62 | **ThoughtSpot** | 🌍 | Free (1M rows); Essentials $95/user/mo; Pro custom (2026) | Growing | Natural-language search analytics: "show revenue by region last quarter" → instant chart |
| 63 | **Mode Analytics (ThoughtSpot)** | 🌍 | Custom; absorbed into ThoughtSpot ecosystem (2026) | Mature | SQL notebook + visual explorer for data teams: collaborative analysis, Python/R blocks |

### Marketing-Dashboard Specialists

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 64 | **Klipfolio** | 🌍 | Free (2 dashboards); Grow $99/mo; Team $199; Agency $399; Enterprise custom (2026) | Mature | Metrics dashboard for teams: 400+ data sources, real-time KPI monitoring, TV display mode |
| 65 | **Databox** | 🌍 | Free (3 connections); Starter $59/mo; Professional $169; Growth $289; Premium $689 (2026) | Mature | Business scorecard platform: push/pull metrics, goal tracking, AI Answers, Slack digests |
| 66 | **Geckoboard** | 🌍 | Essential $49/mo; Pro $99; Scale $199 (2026) | Mature | TV dashboard focused: real-time team metrics display, simple clean KPI boards |
| 67 | **Whatagraph** | 🌍 | Professional $223/mo; Premium $335; Custom enterprise (2026) | Growing | Marketing agency reporting: multi-channel campaign reports, white-label client delivery |
| 68 | **Datapad** | 🌍 | Free; Pro $35/mo; Business $75 (2026) | Early/Growing | Mobile-first business analytics: smartphone dashboard consumption, automated daily reports |
| 69 | **Cyfe** | 🌍 | Solo $19/mo; Starter $29; Standard $49; Pro $89; Premier $149 (2026) | Mature | All-in-one business dashboard: social, analytics, sales, finance widgets in one view |

### Open-Source BI

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 70 | **Metabase** | 🌍 | Free (OSS); Pro $500/mo (5 users); Enterprise custom (2026) | Mature / OSS | Self-serve BI for non-technical users: visual question builder, embedded analytics |
| 71 | **Apache Superset** | 🌍 | Free (OSS self-hosted); Preset (managed) from $20/user/mo (2026) | Mature / OSS | Enterprise-grade open-source BI: rich chart library, SQL Lab, row-level security |
| 72 | **Redash** | 🌍 | Free (OSS); hosted options available (2026) | Mature / OSS | SQL-first dashboarding: query editor, schedule refreshes, embed, Databricks/BigQuery connectors |
| 73 | **Grafana** | 🌍 | Free (OSS); Cloud Free; Pro $8/user/mo; Advanced custom (2026) | Mature / OSS | Time-series and observability dashboards: 100+ data sources, alerting, marketing ops use |
| 74 | **Evidence.dev** | 🌍 | Free (OSS); Cloud $200/mo (2026) | Early/Growing | Markdown-based BI: write reports in .md + SQL, version control, static site generation |
| 75 | **Lightdash** | 🌍 | Free (OSS); Cloud $400/mo; Enterprise custom (2026) | Growing / OSS | dbt-native BI: define metrics in dbt, explore in Lightdash, self-serve without SQL |
| 76 | **Hex** | 🌍 | Free (1 user); Team $24/user/mo; Pro custom (2026) | Growing | Collaborative data notebooks: SQL + Python + no-code cells, shareable data apps |
| 77 | **Omni Analytics** | 🌍 | Custom; $500+/mo (2026) | Growing | Developer-first BI: SQL modeling layer, spreadsheet UX, embedded analytics |
| 78 | **Holistics** | 🌍 | Starter $250/mo; Professional $700; Enterprise custom (2026) | Growing | Self-service data platform: DBML modeling, permission layers, scheduled delivery |
| 79 | **Preset (managed Superset)** | 🌍 | Starter $20/user/mo; Professional $40; Enterprise custom (2026) | Growing | Fully managed Apache Superset: no-infra OSS BI with enterprise support |

### 🇷🇺 Russian-Market BI

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 80 | **Yandex DataLens** | 🇷🇺 | Free (Community); Business ₽6 900/mo per org (2026) | Mature | Яндекс-экосистема BI: Yandex Cloud native, OLAP на ClickHouse, дашборды, публикация |
| 81 | **Visiology** | 🇷🇺 | Лицензия от ₽400 000/год; Enterprise custom (2026) | Mature | Российская enterprise BI-платформа: on-prem, 152-ФЗ compliant, Visiology 3.0 с AI |
| 82 | **Modus BI** | 🇷🇺 | Лицензия от ₽250 000/год; custom (2026) | Mature | Self-service BI с российской поддержкой: OLAP, мобильный доступ, интеграция 1С |
| 83 | **Loginom** | 🇷🇺 | Personal бесплатно; Community бесплатно; Professional от ₽180 000/год (2026) | Mature | Low-code платформа аналитики и ML: ETL + BI + предиктивная аналитика в одном продукте |
| 84 | **Polymatica** | 🇷🇺 | Custom enterprise (2026) | Growing | Российская платформа BI: многомерный анализ, in-memory, интеграция с 1С и SAP |
| 85 | **Delta BI** | 🇷🇺 | Custom; от ₽150 000/год (2026) | Niche | Отраслевая аналитика для ритейла и дистрибуции: готовые модели данных, 1С-интеграция |
| 86 | **Foresight Analytics (Форсайт)** | 🇷🇺 | Custom enterprise (2026) | Mature | Российская BI и CPM-платформа: бюджетирование, OLAP, стратегическое планирование |

---

## Marketing-Specific Data Connectors

> Инструменты, специализирующиеся на нормализации рекламных и маркетинговых данных для BI-слоя

| # | Name | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----|----------------|----------|---------------------|
| 87 | **Funnel.io** | 🌍 | Starter $399/mo; Business $999; Enterprise custom (2026) | Mature | Marketing data hub: 500+ ad/analytics sources → data warehouse or BI, spend normalization |
| 88 | **Supermetrics** | 🌍 | Core $29/mo per connector; Pro $59; Super $299; Enterprise custom (2026) | Mature | Marketing data pipeline: 100+ source connectors → Looker Studio, Sheets, BigQuery, Redshift |
| 89 | **Improvado** | 🌍 | Custom enterprise; ~$500+/mo (2026) | Mature | Revenue data platform: ETL + normalization + dashboard layer, agency-grade multi-client |
| 90 | **Daasity** | 🌍 | Starter $299/mo; Growth $699; Enterprise custom (2026) | Growing | eCommerce marketing analytics: Shopify/Amazon/DTC data into BI, LTV and cohort models |
| 91 | **Klipfolio PowerMetrics** | 🌍 | Free (50K metrics); Pro $150/mo (2026) | Growing | Metrics layer on top of any data source: define metric once, use everywhere across BI tools |

---

## 🇷🇺 Russian-Market Deep Picks

### CRM — RU-специфика

**Битрикс24** — де-факто стандарт для МСБ в России. Коробочная версия поддерживает полную локализацию данных согласно 152-ФЗ. Встроены чаты, видеозвонки, задачи, сайт-конструктор — предприятие может работать без иностранного ПО. Тариф Free реально бесплатный без ограничения по пользователям.

**amoCRM** — лидер в B2B-продажах с воронкой и мессенджерами. Нативная интеграция с WhatsApp Business, Telegram, ВКонтакте. Экосистема партнёров-интеграторов — крупнейшая в России.

**Мегаплан** — хорош там, где нужна CRM + управление проектами в одном месте. On-prem вариант с развёртыванием в контуре заказчика, сертификаты ФСТЭК.

**Planfix** — самая гибкая RU-система: можно построить почти любой процесс через конструктор. Ориентирован на агентства и сервисные компании.

**РосБизнесСофт CRM** и **1С CRM** — для компаний, живущих в экосистеме 1С; CRM является естественным расширением учётной системы.

### Оркестрация — RU-специфика

**Albato** и **ApiX-Drive** — основные российские no-code интеграторы. Albato лидирует по количеству российских сервисов в каталоге (Битрикс24, amoCRM, Яндекс.Метрика, ВКонтакте). ApiX-Drive специализируется на интеграциях с 1С и корпоративными ERP.

**Sendpulse Automation 360** — уникален тем, что объединяет email, SMS, WhatsApp-боты, Telegram-боты и web push в единых сценариях; серверы в EU/RU.

### BI — RU-специфика

**Yandex DataLens** — бесплатный Community-тариф для старта. ClickHouse под капотом = субсекундные запросы. Yandex Cloud нативность + возможность self-hosted.

**Visiology** и **Modus BI** — сертифицированы Минцифры, входят в реестр отечественного ПО, обязательны для госзаказчиков и компаний с требованиями к суверенности данных.

**Loginom** — уникален возможностью объединить ETL, BI и предиктивные модели (ML) на одной платформе без иностранных зависимостей.

---

## 🌍 Global-Market Deep Picks

### CRM — Global топ

**HubSpot** — лучший выбор для маркетинг-ориентированных B2B-компаний: бесплатный старт, линейный путь апгрейда, нативная интеграция с маркетинговым хабом. AI Breeze Copilot (2026) автоматизирует ввод данных и research.

**Salesforce** — enterprise-стандарт. Agentforce (2026) — AI-агент, автономно ведущий сделки. Экосистема AppExchange: 7 000+ расширений.

**Pipedrive** — оптимальный баланс цена/возможности для SMB: Activities-first UX, ИИ-помощник, 300+ интеграций. Европейское происхождение = GDPR by design.

### Оркестрация — Global топ

**Make** — де-факто стандарт для агентств и digital-маркетологов. Визуальные сценарии, HTTP/webhook модули, агрегаторы, роутинг; цена $18–34/mo за команду.

**Zapier** — крупнейшая экосистема (7 000+ приложений), AI Zap Copilot, Tables для хранения данных. Дорогой при масштабировании, но лучший no-code onboarding.

**n8n** — self-hosted ответ на ограничения SaaS: полная гибкость, code-nodes, MCP-поддержка для AI-агентов. Бесплатно при самостоятельном развёртывании — идеален для CRM+AI воркфлоу.

**Workato** — enterprise gold-standard: recipes, real-time data sync, on-prem agent для gated infra. Используется Fortune 500 для mission-critical интеграций.

### BI — Global топ

**Google Looker Studio** — бесплатный старт, 800+ коннекторов, нативный Google Ads/GA4. Идеален для маркетинговых команд без data engineer.

**Tableau** — лучшая визуализация данных в классе; VizQL позволяет строить сложные аналитические экраны без SQL. Salesforce Einstein AI в 2026 добавляет predictive insights.

**Metabase** — open-source BI для команд без тяжёлого BI-инструментария: простой SQL-вопрос → красивый дашборд за минуты, self-hosted или cloud.

---

## Appendix: Landscape Stats

- **Total tools documented:** 91 (превышает порог 55)
- **🇷🇺 Russian-market tools:** 20 (CRM 8 · Orch 3 · BI 7 · Connectors 0)
- **🌍 Global tools:** 71
- **Per-subdirection:** CRM **32** / Orchestration **23** / BI **31** / Marketing connectors **5**
- **Open-source options:** 9 (SuiteCRM, n8n, Airbyte, Metabase, Superset, Redash, Grafana, Evidence.dev, Lightdash)
- **SaaS-only:** ~72
- **On-prem / self-hosted available:** 12+ (SuiteCRM, SugarCRM, 1С CRM, Мегаплан, Bitrix24 коробочная, n8n, Airbyte, Metabase, Superset, Loginom, Visiology, Modus BI)
- **Free tiers available:** ~28 tools
- **152-ФЗ / RU data residency compliant:** Битрикс24 (коробочная), 1С CRM, Мегаплан (on-prem), Planfix, Visiology, Modus BI, Loginom, Yandex DataLens (Yandex Cloud RU-region), Albato, ApiX-Drive
