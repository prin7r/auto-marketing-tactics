# Аналитика и Трекинг — Tools & Platforms Landscape (Wave 01)

> Category: `01-analytics-tracking` | CSV group: АНАЛИТИКА И ТРЕКИНГ  
> Date: April 2026 | Context: Automated B2B marketing stack research

---

## Overview

Analytics and tracking form the foundational nervous system of any modern B2B marketing operation. Without reliable event tracking, every campaign budget, every channel experiment, and every funnel optimization decision is made in the dark — you cannot improve what you cannot measure. In an automated marketing stack, analytics is not a reporting layer bolted on at the end; it is the feedback loop that drives real-time reallocation of budget, triggers downstream automation, and validates whether each tactic is generating qualified pipeline. A single improperly configured UTM parameter or a missed conversion event can silently corrupt months of attribution data, making multi-touch ROI calculations unreliable and executive reporting untrustworthy.

The landscape divides into four interdependent subdirections. Web analytics establishes baseline traffic and goal measurement. Behavioral analytics zooms in on individual session replays, heatmaps, and funnel friction points — the "why behind the what." End-to-end attribution (сквозная аналитика) joins marketing spend data to CRM revenue records, revealing true cost-per-lead and cost-per-close at the campaign level. Call tracking closes the offline loop by attributing phone calls, which in Russian B2B often account for 40–70% of conversions, back to the original digital touchpoint. Only when all four layers operate together does a B2B marketing team gain actionable, trustworthy closed-loop intelligence.

For Russian-market operations, the choice of tooling carries additional constraints: ФЗ-152 (federal personal data law) mandates that data on Russian citizens be stored on servers physically located in Russia; Yandex.Metrica is the de-facto standard with native integration into Yandex Direct and Yandex Market; and telephony-based attribution (call tracking) is unusually important because many Russian B2B buyers still prefer phone as the primary contact channel. Global stacks built around Google Analytics 4, Amplitude, and Mixpanel work well for international expansion but require supplemental Russian-local tooling to avoid data sovereignty gaps.

---

## Subdirection 1 — Веб-аналитика (Web Analytics)

Web analytics tools collect, aggregate, and report on pageview-level and session-level traffic data. They are typically the first tag placed on any marketing site and serve as the source of truth for channel-level traffic, goal completions, and audience segmentation. In 2026, the gap between free platforms (GA4, Яндекс.Метрика) and privacy-first alternatives (Matomo, Piwik PRO, PostHog) has widened: regulators in the EU have issued fines for unconsented GA4 use, while Russian regimes require local data residency. Enterprise buyers increasingly run two parallel trackers — one local/compliant instance and one global analytics tool — to satisfy both legal and commercial reporting requirements.

| # | Name | Subdirection(s) | Geo | Pricing | Maturity | Capability |
|---|------|-----------------|-----|---------|----------|------------|
| 1 | **Google Analytics 4** | Веб-аналитика | 🌍🇺🇸🇪🇺 | Free (standard); GA4 360 from $50K/yr (2026) | Stable | Event-based web + app tracking, BigQuery export, predictive metrics, Looker Studio integration |
| 2 | **Яндекс.Метрика** | Веб-аналитика, Поведенческая | 🇷🇺🌍 | Free (2026) | Stable | Full web analytics + Вебвизор session replay, heatmaps, goal funnels, direct Yandex Direct integration |
| 3 | **Matomo** | Веб-аналитика | 🌍🇪🇺🇷🇺 | Free self-hosted; Matomo Cloud from €19/mo (2026) | Stable | Open-source, self-hostable on RU servers, GDPR/ФЗ-152 compliant, full data ownership, GA4 import |
| 4 | **Piwik PRO** | Веб-аналитика | 🇪🇺🌍 | Free Core (up to 500K actions/mo); Enterprise custom (2026) | Stable | Privacy-first, EU cloud or on-premise, consent management built-in, GDPR/HIPAA compliant, tag manager |
| 5 | **PostHog** | Веб-аналитика, Поведенческая | 🌍🇺🇸 | Free (1M events/mo); Team $20/mo; Scale $450/mo (2026) | Stable | Open-source product analytics, session replay, feature flags, A/B testing, self-hostable |
| 6 | **Plausible Analytics** | Веб-аналитика | 🇪🇺🌍 | $9/mo (10K pageviews); $19/mo (100K) (2026) | Stable | Cookieless, GDPR-compliant, lightweight (< 1KB script), no personal data collection, simple dashboard |
| 7 | **Fathom Analytics** | Веб-аналитика | 🇺🇸🇪🇺 | $15/mo (up to 100K pageviews) (2026) | Stable | Privacy-first, cookieless, EU-isolated data, simple one-page dashboard, GDPR/CCPA compliant |
| 8 | **Adobe Analytics** | Веб-аналитика | 🌍🇺🇸🇪🇺 | Custom; est. $30K–150K+/yr (2026) | Stable | Enterprise-grade real-time analytics, pathing, attribution IQ, Customer Journey Analytics, raw data feeds |
| 9 | **Heap** | Веб-аналитика, Поведенческая | 🌍🇺🇸 | Free (10K sessions/mo); Growth custom; Enterprise custom (2026) | Stable | Auto-capture all events retroactively, no tagging plan needed, session replay, funnel analysis |
| 10 | **Countly** | Веб-аналитика | 🌍🇷🇺 | Community free (self-hosted); Enterprise custom (2026) | Stable | Open-source, self-hostable, web + mobile analytics, crash reporting, push notifications, ФЗ-152 via self-host |
| 11 | **Clicky** | Веб-аналитика | 🌍🇺🇸 | Free (3K pageviews/day); Pro $9.99/mo (2026) | Stable | Real-time visitor tracking, individual visitor logs, heatmaps, uptime monitoring, simple UI |
| 12 | **Woopra** | Веб-аналитика | 🌍🇺🇸 | Free (500K actions/mo); Pro $999/mo (2026) | Stable | Customer journey analytics, real-time behavioral profiles, CRM data joining, retention analysis |
| 13 | **Mixpanel** | Веб-аналитика, Поведенческая | 🌍🇺🇸 | Free (20M events/mo); Growth $28/mo; Enterprise custom (2026) | Stable | Event-based product analytics, cohort retention, funnel analysis, A/B testing, warehouse-native mode |
| 14 | **Amplitude** | Веб-аналитика, Поведенческая | 🌍🇺🇸 | Free (50K MTU); Plus $61/mo; Growth custom (2026) | Stable | Digital analytics platform, behavioral cohorts, predictive analytics, session replay, CDP-lite |

---

## Subdirection 2 — Поведенческая аналитика (Behavioral Analytics)

Behavioral analytics moves beyond aggregate numbers to reconstruct the actual user experience: where visitors click, where they hesitate, where they drop off, and what journeys lead to conversion. This subdirection is essential for conversion rate optimization (CRO) and UX improvement cycles. Session replay tools allow marketers to watch anonymized recordings of real sessions, while heatmaps aggregate thousands of mouse movements and scroll depths into visual overlays. For B2B SaaS companies, behavioral data is particularly powerful in identifying where qualified leads abandon multi-step application or demo-request forms. In 2026, the leading platforms increasingly combine session replay with product analytics and experimentation in a single SDK.

| # | Name | Subdirection(s) | Geo | Pricing | Maturity | Capability |
|---|------|-----------------|-----|---------|----------|------------|
| 15 | **Hotjar** | Поведенческая | 🌍🇺🇸🇪🇺 | Free (35 daily sessions); Plus $32/mo; Business $80/mo (2026) | Stable | Heatmaps, session recordings, feedback polls, funnel analysis, EU GDPR compliant, Zapier integration |
| 16 | **Яндекс.Метрика Вебвизор** | Поведенческая, Веб-аналитика | 🇷🇺🌍 | Free (2026) | Stable | Session replay with form analysis, mouse tracks, click maps; free, deep Yandex Direct integration |
| 17 | **FullStory** | Поведенческая | 🌍🇺🇸 | Business custom; estimated $25K+/yr (2026) | Stable | DX data platform, autocapture, rage-click and error detection, funnel analysis, enterprise-grade privacy |
| 18 | **LogRocket** | Поведенческая | 🌍🇺🇸 | Free (1K sessions/mo); Team $99/mo; Enterprise custom (2026) | Stable | Session replay + frontend performance monitoring + error tracking in one; dev-focused, Redux/Redux Toolkit integration |
| 19 | **Contentsquare** | Поведенческая | 🌍🇺🇸🇪🇺 | Custom enterprise (2026) | Stable | Zone-based heatmaps, impact quantification, AI insights, frustration scoring, acquired Hotjar 2021 |
| 20 | **Mouseflow** | Поведенческая | 🌍🇪🇺 | Free (500 recordings/mo); Starter $31/mo; Growth $109/mo (2026) | Stable | Session replay, click/scroll/movement/attention heatmaps, funnel analysis, form analytics, GDPR compliant |
| 21 | **Crazy Egg** | Поведенческая | 🌍🇺🇸 | Starter $29/mo; Plus $49/mo; Pro $99/mo (2026) | Stable | Heatmaps, scrollmaps, A/B testing, traffic analysis, Snapshots, easy no-code CRO |
| 22 | **Lucky Orange** | Поведенческая | 🌍🇺🇸 | Free (100 sessions/mo); Build $39/mo; Grow $79/mo (2026) | Stable | Heatmaps + session recordings + live chat + polls + conversion funnels in one affordable suite |
| 23 | **Microsoft Clarity** | Поведенческая | 🌍🇺🇸 | Free (2026) | Stable | Free session replay + heatmaps by Microsoft, rage-click/dead-click detection, Copilot AI summaries, no limits |
| 24 | **Smartlook** | Поведенческая | 🌍🇪🇺 | Free (3K sessions/mo); Pro $55/mo; Business custom (2026) | Stable | Session replay for web + mobile, funnel events, heatmaps, GDPR compliant, Czech-origin EU tool |
| 25 | **Plerdy** | Поведенческая | 🌍🇪🇺🇺🇸 | Free (limited); Startup $29/mo; Scale $79/mo; Thrive $199/mo (2026) | Stable | Heatmaps, session replay, SEO checker, conversion funnel, pop-up forms, e-commerce analytics |
| 26 | **Inspectlet** | Поведенческая | 🌍🇺🇸 | Free (100 sessions/mo); $39/mo Micro (5K sessions) (2026) | Stable | Session recordings, eye-tracking heatmaps, form analytics, error logging, JavaScript error tracking |
| 27 | **VWO Insights** | Поведенческая | 🌍🇺🇸 | Included in VWO; Starter $199/mo (2026) | Stable | Session recordings, heatmaps, funnel analysis as part of VWO experimentation platform |

---

## Subdirection 3 — Сквозная аналитика (End-to-End / Multi-touch Attribution)

End-to-end attribution, known in Russia as "сквозная аналитика," is the practice of connecting every marketing touchpoint — from the first ad impression or organic search click — through to closed revenue in the CRM. It answers the questions: "Which channels actually generate paying customers?" and "What is the true CPL and CAC per campaign?" This is the layer where marketing budget decisions are made. Without it, B2B marketing teams rely on last-click GA4 data and manually reconcile it with CRM deals, producing inaccurate ROI numbers. In 2026, leading Russian platforms (Roistat, Calltouch) have matured into full CDP-lite solutions with built-in CRM connectors, while global leaders (Northbeam, Dreamdata, Rockerbox) focus heavily on data warehouse-native architectures and algorithmic multi-touch models. The rise of server-side tracking and data clean rooms is driving adoption of warehouse-native tools like OWOX BI and Dreamdata.

| # | Name | Subdirection(s) | Geo | Pricing | Maturity | Capability |
|---|------|-----------------|-----|---------|----------|------------|
| 28 | **Roistat** | Сквозная, Колл-трекинг | 🇷🇺 | From ₽3,990/мес (2026) | Stable | All-in-one RU сквозная аналитика: ad spend + calls + CRM + LTV; integrations with Bitrix24, AmoCRM, Яндекс.Директ |
| 29 | **Calltouch** | Сквозная, Колл-трекинг | 🇷🇺 | From ₽4,500/мес (2026) | Stable | Сквозная аналитика + динамический колл-трекинг, интеграции с Яндекс, Google, AmoCRM, Bitrix24, RU-только |
| 30 | **Smartis** | Сквозная | 🇷🇺 | Custom, from ₽15,000/мес (2026) | Stable | Специализация на недвижимости и авто; агрегация офлайн-источников, BI-отчёты, amoCRM/Bitrix24 |
| 31 | **PrimeGate** | Сквозная, Колл-трекинг | 🇷🇺 | From ₽3,500/мес (2026) | Stable | Колл-трекинг + сквозная аналитика + чат-агрегатор; CRM-интеграции, динамический номер-пул |
| 32 | **Alytics** | Сквозная | 🇷🇺 | From ₽5,900/мес (2026) | Stable | Контекстная + SEO + offline-attribution, автоматизация ставок Яндекс/Google, сквозные отчёты |
| 33 | **OWOX BI** | Сквозная | 🇷🇺🌍 | From ₽12,000/мес; Google BigQuery edition custom (2026) | Stable | Сбор сырых hit-level данных в BigQuery, GDPR-совместим, ML-атрибуция, SQL-based reporting |
| 34 | **Northbeam** | Сквозная | 🌍🇺🇸 | Custom; est. from $1,000/mo (2026) | Stable | ML multi-touch attribution, media mix modeling, 1st-party pixel, real-time ROAS optimization for DTC/B2B |
| 35 | **Dreamdata** | Сквозная | 🌍🇪🇺 | Team $999/mo; Business $1,799/mo; Enterprise custom (2026) | Stable | B2B revenue attribution, Snowflake/BigQuery native, account-based analytics, pipeline influence reporting |
| 36 | **Rockerbox** | Сквозная | 🌍🇺🇸 | Custom; est. from $2,000/mo (2026) | Stable | Unified marketing measurement, multi-touch + MMM, first-party data, channel-level incrementality testing |
| 37 | **Ruler Analytics** | Сквозная, Колл-трекинг | 🌍🇬🇧🇪🇺 | Starter $199/mo; Business $649/mo; Enterprise custom (2026) | Stable | UK-origin; visitor-level attribution, call tracking, form tracking, CRM revenue tie-back, GDPR |
| 38 | **Triple Whale** | Сквозная | 🌍🇺🇸 | Growth $129/mo; Pro $249/mo; Enterprise custom (2026) | Stable | E-commerce attribution (Shopify-native), pixel + blended dashboard, media mix modeling, Creative Cockpit |
| 39 | **Attribution (Attribution.com)** | Сквозная | 🌍🇺🇸 | Custom enterprise (2026) | Stable | Multi-touch B2B attribution, algorithmic and rules-based models, CRM + ad platform join, funnel stage weighting |
| 40 | **HubSpot Marketing Analytics** | Сквозная, Веб-аналитика | 🌍🇺🇸🇪🇺 | Free; Starter $20/mo; Pro $890/mo; Enterprise $3,600/mo (2026) | Stable | Native attribution in HubSpot CRM, contact-level journey, revenue attribution report, multi-touch built-in |
| 41 | **Wicked Reports** | Сквозная | 🌍🇺🇸 | From $250/mo (2026) | Stable | Cohort-based LTV attribution, Facebook/Google Ads join, Klaviyo integration, subscription business focus |
| 42 | **Hyros** | Сквозная | 🌍🇺🇸 | Custom; est. $500–3,000+/mo (2026) | Stable | AI ad attribution, call tracking, phone sales attribution, info-product and coaching market focus |
| 43 | **LeadsRx** | Сквозная | 🌍🇺🇸 | Pricing TBD (2026) | Stable | Impartial multi-touch attribution, offline touchpoint ingestion, broadcast media attribution |
| 44 | **Supermetrics** | Сквозная | 🌍🇪🇺 | Starter $29/mo; Core $99/mo; Business $349/mo (2026) | Stable | Data aggregator/pipeline to Google Sheets, Looker Studio, BigQuery; 100+ source connectors; not an attribution engine itself |
| 45 | **Segment (Twilio)** | Сквозная | 🌍🇺🇸 | Free (1K MTU); Team $120/mo; Business custom (2026) | Stable | Customer data infrastructure/CDP, event routing to 300+ destinations, identity resolution, personas |

---

## Subdirection 4 — Колл-трекинг (Call Tracking)

Call tracking assigns unique virtual phone numbers to each marketing channel or individual visitor (dynamic number insertion), enabling attribution of inbound phone calls to the specific ad, keyword, or campaign that generated them. In the Russian B2B market, call tracking is especially critical: enterprise buyers frequently prefer phone as their first contact method, meaning that campaigns optimized only on form-fill conversions systematically undervalue channels that drive phone-heavy buyer profiles. Modern call tracking platforms have evolved beyond simple DNI to include AI transcription, keyword spotting, CRM-integrated call scoring, and integration with сквозная аналитика suites. Integration with Bitrix24 and AmoCRM is table-stakes for Russian-market tools.

| # | Name | Subdirection(s) | Geo | Pricing | Maturity | Capability |
|---|------|-----------------|-----|---------|----------|------------|
| 46 | **Calltouch** | Колл-трекинг, Сквозная | 🇷🇺 | From ₽4,500/мес (2026) | Stable | Динамический и статический КТ, Речевая аналитика, интеграция с Яндекс/Google, AmoCRM, Bitrix24 |
| 47 | **Roistat** | Колл-трекинг, Сквозная | 🇷🇺 | From ₽3,990/мес (2026) | Stable | КТ как часть всей сквозной аналитики; пул номеров, запись разговоров, CRM-синхронизация |
| 48 | **CoMagic (Коллтач/CoMagic)** | Колл-трекинг | 🇷🇺 | From ₽3,000/мес (2026) | Stable | Виртуальная АТС + КТ + омниканальная аналитика, интеграции с Яндекс/Google/VK, сопровождение сделок |
| 49 | **UIS (Универсальная Интеллектуальная Система)** | Колл-трекинг | 🇷🇺 | From ₽2,000/мес (2026) | Stable | Виртуальная АТС + КТ, речевая аналитика, интеграции с AmoCRM, Bitrix24, Creatio, обработка и запись |
| 50 | **Mango Office** | Колл-трекинг | 🇷🇺 | From ₽2,500/мес (2026) | Stable | Виртуальная АТС + КТ + чат + email-трекинг; один из старейших игроков RU-рынка; облачная и on-premise версии |
| 51 | **PrimeGate** | Колл-трекинг, Сквозная | 🇷🇺 | From ₽3,500/мес (2026) | Stable | КТ + чат-агрегатор + сквозная аналитика в одной платформе, пул номеров, CRM-интеграции |
| 52 | **CallRail** | Колл-трекинг | 🌍🇺🇸 | Call Tracking $45/mo; Analytics Suite $85/mo (2026) | Stable | DNI, AI call transcription, keyword attribution, Lead Center inbox, HubSpot/Salesforce native integration |
| 53 | **Invoca** | Колл-трекинг | 🌍🇺🇸 | Custom enterprise; est. $1,000+/mo (2026) | Stable | AI-powered signal-based call tracking, real-time bid adjustment via Google/Meta APIs, enterprise healthcare/finance |
| 54 | **DialogTech (Invoca)** | Колл-трекинг | 🌍🇺🇸 | Merged into Invoca (2026) | Legacy | Now part of Invoca; enterprise DNI + voice analytics — migrate to Invoca platform |
| 55 | **Marchex** | Колл-трекинг | 🌍🇺🇸 | Custom enterprise (2026) | Stable | Conversation intelligence, AI call analytics, automotive/telco specialization, omnichannel call attribution |
| 56 | **Ruler Analytics** | Колл-трекинг, Сквозная | 🌍🇬🇧 | Starter $199/mo; Business $649/mo (2026) | Stable | Visitor-level call + form + chat attribution, multi-touch revenue reporting, CRM tie-back |
| 57 | **Ringostat** | Колл-трекинг | 🇷🇺🇺🇦🌍 | From ₽2,500/мес (2026) | Stable | КТ + IP-телефония + end-to-end аналитика; поддержка RU/UA рынков, интеграции Яндекс/Google/Bitrix24 |

---

## Cross-Subdirection Platforms

These platforms span multiple subdirections and are frequently used as the central analytics hub in both Russian and global stacks.

| # | Name | Subdirections Covered | Geo | Pricing | Maturity | Capability |
|---|------|-----------------------|-----|---------|----------|------------|
| 58 | **Adobe Analytics** | Веб + Поведенческая + Сквозная | 🌍🇺🇸🇪🇺 | Custom; est. $30K–150K+/yr (2026) | Stable | Enterprise DXP analytics, Customer Journey Analytics, Real-Time CDP integration, Adobe Experience Platform |
| 59 | **HubSpot** | Веб + Сквозная | 🌍🇺🇸🇪🇺 | Free–$3,600/mo (2026) | Stable | All-in-one CRM + marketing analytics + attribution + website tracking natively; most complete free tier |
| 60 | **Amplitude** | Веб + Поведенческая + Сквозная | 🌍🇺🇸 | Free–custom (2026) | Stable | Digital analytics platform with session replay, cohorts, experimentation, warehouse-native pipeline |
| 61 | **Mixpanel** | Веб + Поведенческая | 🌍🇺🇸 | Free–custom (2026) | Stable | Event-based product analytics with retention and revenue analysis; strong B2B SaaS adoption |
| 62 | **PostHog** | Веб + Поведенческая | 🌍🇺🇸 | Free–custom (2026) | Stable | Open-source; combines product analytics, session replay, feature flags, experiments, surveys, and CDP-lite |
| 63 | **Segment (Twilio)** | Сквозная + CDP routing | 🌍🇺🇸 | Free–custom (2026) | Stable | Customer Data Platform: collects events and routes to 300+ analytics/activation destinations |
| 64 | **Roistat** | Сквозная + Колл-трекинг | 🇷🇺 | From ₽3,990/мес (2026) | Stable | Most complete all-in-one RU analytics + КТ + CRM platform; single source of truth for Russian B2B |
| 65 | **Calltouch** | Сквозная + Колл-трекинг | 🇷🇺 | From ₽4,500/мес (2026) | Stable | Dominant RU call tracking + multi-touch attribution; tightly coupled with Яндекс.Директ bid management |

---

## 🇷🇺 Russian-Market Deep Picks

The following five tools represent the highest-priority choices for a Russian-market B2B marketing stack, based on ФЗ-152 compliance posture, Yandex ecosystem depth, and native CRM integrations.

**1. Яндекс.Метрика**
The undisputed default for web analytics in Russia — completely free with no traffic limits. Метрика stores data on Yandex servers in Russia (ФЗ-152 compliant by default), integrates natively with Яндекс.Директ and Яндекс.Маркет for closed-loop attribution, and includes Вебвизор (session replay), heat maps, and funnel analytics at no additional cost. For any Russian-first B2B marketing operation, Метрика is the non-negotiable starting point; GA4 can run in parallel for international reporting.

**2. Roistat**
The market-leading сквозная аналитика platform for mid-market and enterprise Russian businesses. Roistat aggregates spend from Яндекс.Директ, Google Ads, VK, and offline channels, joins them with CRM deal data from AmoCRM or Bitrix24, and surfaces true CPL and LTV per campaign. The built-in call tracking module eliminates the need for a separate call tracking vendor for most use cases. ФЗ-152 compliant (RU data centers). At ₽3,990/мес entry pricing it is accessible to SMB while scaling to enterprise with custom reporting.

**3. Calltouch**
The most widely integrated dynamic call tracking platform in Russia, with pre-built connectors to every major RU ad platform and CRM. Calltouch's Речевая аналитика (speech analytics) module automatically transcribes calls, scores lead quality, and pushes deal scores back to the CRM, closing the loop between media spend and sales outcomes. It is the default choice for real estate, automotive, and healthcare verticals where phone is the primary conversion channel. ФЗ-152 compliant; Russian-only product.

**4. OWOX BI**
The preferred choice for data-mature Russian marketing teams that want to own their analytics infrastructure. OWOX BI streams raw hit-level Google Analytics event data into Google BigQuery, enabling SQL-based custom attribution models, cohort analysis, and LTV calculations that GA4's UI cannot produce. The GDPR/ФЗ-152 data handling is configurable (EU or RU storage). At ₽12,000+/мес it targets mid-market and enterprise teams with an analytics engineer or data analyst on staff.

**5. CoMagic**
A mature all-in-one virtual PBX + call tracking + omnichannel analytics platform that has served the Russian market since 2013. CoMagic's differentiator is its deep integration across voice, chat, and email as a unified customer communication layer — call tracking is one module of a broader omnichannel CX analytics suite. Strong in retail, real estate, and professional services B2B. Fully ФЗ-152 compliant, hosted in Russia.

---

## 🌍 Global-Market Deep Picks

The following five tools represent best-in-class for US/EU/MENA B2B marketing stacks, evaluated on GDPR/CCPA compliance posture, data warehouse-native architecture, and B2B attribution depth.

**1. Amplitude**
The leading digital analytics platform for product-led growth and B2B SaaS companies globally. Amplitude's warehouse-native mode sends events directly to Snowflake or BigQuery, enabling data teams to build custom models while keeping Amplitude's visual analytics layer for non-technical stakeholders. Session Replay (acquired 2023) is now natively integrated, eliminating the need for a separate behavioral analytics tool. GDPR compliant with EU data residency options; CCPA ready. Pricing is accessible from free (50K MTU) through enterprise custom.

**2. Dreamdata**
The clearest purpose-built B2B multi-touch attribution platform for global revenue teams. Dreamdata maps the entire account buying journey — from anonymous first touch through multiple contacts in the same account to closed-won — in a Snowflake or BigQuery data model. It natively integrates with HubSpot, Salesforce, LinkedIn Ads, Google Ads, and G2/intent data sources. GDPR compliant, Danish-origin EU company. Ideal for B2B SaaS with long sales cycles (30–180 days) where account-level aggregation is required.

**3. PostHog**
The open-source all-in-one product analytics platform that has rapidly gained enterprise adoption as a privacy-respecting alternative to Amplitude + Hotjar + LaunchDarkly. PostHog self-hosted on a company's own infrastructure is fully GDPR/CCPA compliant by design (no third-party data transfer). Combines session replay, product analytics, A/B testing, feature flags, and event pipelines in one SDK. Actively maintained with 2026 warehouse-native and LLM analytics features. Free generous tier (1M events/mo) makes it viable for bootstrapped teams.

**4. Northbeam**
The leading ML-powered multi-touch attribution tool for performance marketing teams running significant paid media budgets ($500K+/yr). Northbeam builds a first-party pixel on your site, ingests ad platform data via API, and applies probabilistic attribution models to produce channel-level ROAS recommendations updated intraday. Its media mix modeling module allows "what-if" budget scenario planning. Particularly strong for B2B companies running Google + LinkedIn + Meta simultaneously. No GDPR data residency guarantee currently — primarily US-market.

**5. Segment (Twilio)**
The foundational Customer Data Platform layer that enables analytics stack modularity. Rather than sending events directly from your site to GA4, Mixpanel, Amplitude, and Intercom separately, Segment collects once and routes to all. In 2026 it supports 300+ destinations and includes Unify (identity resolution) and Engage (audience activation). GDPR/CCPA compliant; EU data residency available via EU workspace. For B2B marketing teams building a composable analytics stack, Segment is the data infrastructure layer that prevents vendor lock-in.

---

## Appendix: Landscape Stats

- **Total tools documented:** 65
- 🇷🇺 (Russia-primary): 16 · 🌍 (Global/multi-geo): 43 · Multi-geo (RU+Global): 6
- **Free tier available:** 22 · Paid-only: 43
- **Stable:** 62 · Beta/new: 0 · Legacy/deprecated: 1 (DialogTech — merged into Invoca)
- **Subdirection coverage:**
  - Веб-аналитика: 14 tools
  - Поведенческая аналитика: 13 tools
  - Сквозная аналитика: 18 tools
  - Колл-трекинг: 12 tools
  - Cross-subdirection: 8 tools (some overlap)

### Notes on Pricing

All prices as of April 2026. SaaS pricing changes frequently; verify directly with vendor before procurement. Russian-market tools are priced in ₽ (RUB); global tools in $ (USD) or € (EUR). Tools marked "Custom" require direct sales engagement for pricing; estimates based on publicly available analyst benchmarks.

### ФЗ-152 Compliance Summary

| Tier | Tools | Notes |
|------|-------|-------|
| Native RU storage | Яндекс.Метрика, Roistat, Calltouch, CoMagic, UIS, Mango Office, PrimeGate, Alytics, Ringostat | Store data in Russia by default |
| Self-hostable (can comply) | Matomo, PostHog, Countly, OWOX BI | Deploy on RU servers to achieve ФЗ-152 compliance |
| EU-only storage | Piwik PRO, Plausible, Fathom, Dreamdata, Ruler Analytics | Not ФЗ-152 compliant; use for international segments only |
| US-only / no RU residency | GA4, Adobe Analytics, Amplitude, Mixpanel, Hotjar, FullStory | Cannot store RU personal data; use Яндекс.Метрика in parallel |
