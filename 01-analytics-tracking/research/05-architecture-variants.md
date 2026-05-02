# Аналитика и Трекинг — Architecture Variants (Wave 05)

**Date:** April 2026
**Category:** `01-analytics-tracking` | Wave 05 — design blueprints for the full analytics & tracking stack
**Based on research:** files 01–04 (tools, platforms, APIs, methodologies, automation templates)
**Markets:** Russia (primary), Global (secondary)

---

## Overview

Analytics architecture is not a product decision — it is a **choice function** over five axes: **budget × geo × data-maturity × team-size × compliance posture**. A solo-founder spending $2K/month in ad spend needs no warehouse; a Series A e-commerce brand burning $500K needs server-side event streaming, a CDP, and a query layer that can backfill three years of history. The mistake most teams make is copying the "modern data stack" template from a SaaS blog without checking whether they have a data engineer, a BI analyst, or even consistent UTM hygiene.

The twelve variants below cover the realistic spectrum from a free-tier-only MVP to a multi-region, AI-augmented analytics fabric. Each architecture is opinionated and complete — not a list of tools, but a full data-flow diagram, cost envelope, and honest assessment of failure modes. Russian-market variants explicitly address ФЗ-152 data localization, Яндекс.Метрика's dominance as a closed-loop attribution source, and the Roistat orchestration model that is standard for performance agencies in the RU market. Global variants address the post-iOS14/ATT reality: server-side tagging, Conversions API, and the collapse of third-party cookie attribution.

---

## Decision Matrix — Which Variant for Which Persona

| Persona | Recommended Variant(s) |
|---|---|
| Solo founder, global product, <$500 ad spend | Variant 1 (GA4 Minimalist) or Variant 11 (Ultra-Lean PostHog) |
| Russian SMB, mixed RU + global traffic | Variant 2 (Dual-Stack RU+Global) |
| Russian performance agency / lead-gen | Variant 5 (Roistat Pure-RU) or Variant 9 (Call-Tracking Centric) |
| E-commerce brand, Shopify, $10K–$200K/mo GMV | Variant 7 (Shopify Stack) |
| B2B SaaS, HubSpot CRM, US/EU | Variant 6 (B2B Full-Funnel) |
| Post-iOS14 performance marketer, heavy Meta | Variant 4 (Server-Side-First) |
| GDPR-strict EU company or privacy-first | Variant 8 (Self-Hosted Privacy-First) |
| Series A / enterprise, warehouse-first | Variant 3 (Warehouse-First Enterprise) |
| Offline-heavy business (auto, medical, legal) | Variant 9 (Call-Tracking Centric) |
| AI-first data team with analytics engineers | Variant 10 (AI-Augmented MDS) |
| Startup, MVP stage, ~$50/mo budget | Variant 11 (Ultra-Lean) |
| Multi-market: RU + EU + US simultaneously | Variant 12 (Multi-Region) |

---

## Variant 1 — GA4-Only Minimalist

**Tagline:** "The global solo-founder default — zero cost, zero ops, zero excuses."

### Best For
- Solo founders and micro-teams running global (non-RU) products
- Budget: $0–$50/month
- Team: 1–3 people, no dedicated analyst
- Geo: US, EU, LATAM, APAC (not Russia — GA4 is blocked on Roskomnadzor watchlists in some contexts)
- Stage: Pre-PMF, MVP, early growth

### Stack

| Layer | Tool |
|---|---|
| Web analytics | Google Analytics 4 (free) |
| Tag management | Google Tag Manager (free) |
| BI / reporting | Looker Studio (free) |
| Goal tracking | GA4 Goals + Conversion Events |
| A/B testing | Google Optimize (sunset) → VWO Free or Optimizely free |
| CRM integration | GA4 → Zapier → HubSpot Free |

### Data-Flow Diagram

```
[User Browser]
      │
      ▼
[GTM Container]
   ├── GA4 Tag (page view, events)
   ├── Google Ads Conversion Tag
   └── Custom Event Triggers
      │
      ▼
[GA4 Property]
   ├── Events Explorer (real-time)
   ├── Explorations (funnel, path)
   └── BigQuery Export (free tier: 10GB/mo)
      │
      ▼
[Looker Studio]
   ├── GA4 native connector
   ├── Traffic dashboard
   ├── Conversion funnel report
   └── Channel attribution model
```

### Monthly Cost Estimate
~$0–$30/mo (2026) — only cost is optional VWO/Optimizely A/B tier or Zapier automation

### Pros
- Zero cost, zero maintenance, available globally in 24 hours
- GTM makes no-code event tracking accessible to marketers
- Looker Studio has 200+ connectors — can pull Ads, Search Console, YouTube
- BigQuery export gives SQL access at no extra cost within free tier
- GA4 is the industry lingua franca — every agency, contractor, and tool integrates with it
- Best documentation and community of any analytics platform

### Cons
- Sampling above 500K events/day in Explorations — free tier data is lossy at scale
- No server-side events → post-iOS14 attribution is degraded by 20–40% for paid traffic
- Not GDPR-compliant out of the box without Consent Mode v2 + CMP setup
- No behavioral analytics (session recordings, heatmaps, funnels by user property)
- GA4's UI is still widely criticized as unintuitive; steep learning curve for non-analysts
- No user-level identity stitching without paid CRM integration

### Who It's NOT For
- Any company with >$50K/mo ad spend (attribution accuracy too low)
- Any company serving Russian users (Яндекс ecosystem required)
- Teams needing product analytics (feature usage, retention cohorts)
- Companies with GDPR compliance mandates (requires CMP + DPA with Google)

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 3 | Sampling at scale; no server-side; cookie degradation |
| Cost | 5 | Free tier covers 99% of solo-founder use cases |
| Time-to-Deploy | 5 | GTM + GA4 setup under 2 hours with templates |
| Scalability | 2 | Hits ceiling fast; needs migration at Series A |
| Vendor Lock-in | 3 | BigQuery export provides escape; but UI lock-in is real |
| Privacy/Compliance | 2 | Requires Consent Mode v2 + CMP to be GDPR-compliant |

---

## Variant 2 — Dual-Stack 🇷🇺: Yandex Metrica + GA4

**Tagline:** "The required architecture for any company serving both Russian and global markets simultaneously."

### Best For
- Russian companies with 20–40% international traffic
- E-commerce, SaaS, media, marketplaces with RU+global audience
- Budget: $0–$150/month
- Team: 1–5 people; one person assigned to analytics
- Geo: Russia (primary) + EU/US/CIS

### Stack

| Layer | Tool |
|---|---|
| Web analytics (RU) | Яндекс.Метрика (free, unlimited hits) |
| Web analytics (Global) | Google Analytics 4 (free) |
| Tag management | GTM + Яндекс.Метрика Tag (no GTM needed for YM) |
| Call tracking | CoMagic or Calltouch (RU, starter plans) |
| BI | Yandex DataLens (free, native YM connector) OR Looker Studio |
| CRM | amoCRM or Bitrix24 (RU-hosted, ФЗ-152 compliant) |
| CDN / session storage | Yandex Cloud (optional, ФЗ-152 safe) |

### Data-Flow Diagram

```
[User Browser — RU traffic]              [User Browser — Global traffic]
         │                                         │
         ▼                                         ▼
[Яндекс.Метрика counter]              [GTM Container]
   ├── Session recording                    ├── GA4 Tag
   ├── Click maps / scroll maps             ├── Google Ads Tag
   ├── Webvisor (full replay)               └── Conversion events
   ├── E-commerce goals                             │
   └── Goal funnels                                 ▼
         │                               [GA4 Property]
         ▼                                    ├── Explorations
[Яндекс.Директ]                              └── BigQuery export
   └── Closed-loop attribution                      │
       (YM goals → Direct bids)                     ▼
         │                               [Looker Studio]
         ▼                                    └── Global traffic board
[Яндекс DataLens]
   ├── YM + Direct unified view
   └── Cost vs conversion by channel

[CoMagic / Calltouch] → [amoCRM] → shared conversion goals → both platforms
```

### Monthly Cost Estimate
~$0–$120/mo (2026) — YM is free; GA4 is free; CoMagic/Calltouch lite starts at ₽1,500–4,000/мес (~$17–$45); DataLens free

### Pros
- Яндекс.Метрика provides unlimited hits with NO sampling — superior raw data vs GA4 free tier
- Webvisor session recordings are free and uncapped (GA4 has no native replay)
- DataLens is free with native YM/Direct/AppMetrica connectors — zero BI cost for RU-focused analytics
- Closed-loop GA4↔Ads and YM↔Direct attribution for both ad ecosystems
- Fully ФЗ-152 compliant — YM stores RU user data on Yandex infrastructure in Russia
- Zero vendor conflict — both tools complement rather than compete

### Cons
- Two separate analytics silos — no unified user identity across YM and GA4
- Double GTM/counter implementation effort; event naming must be kept in sync manually
- DataLens lacks advanced cohort analysis; Looker Studio has weak YM connector via unofficial adapters
- Call tracking adds a third data silo unless routed through Roistat (see Variant 5)
- No CDP layer — cross-channel attribution requires manual Google Sheets reconciliation
- YM's API is less mature than GA4 Data API; automation is harder

### Who It's NOT For
- Pure Russian market (GA4 overhead adds complexity without benefit → use Variant 5)
- Privacy-first EU companies (YM's privacy policy is a non-starter for GDPR/DPA)
- Teams needing a single source of truth across all channels

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 4 | YM unlimited + GA4 coverage = high fidelity; no server-side |
| Cost | 5 | Near-zero for core stack; call tracking is optional |
| Time-to-Deploy | 4 | Two counters = 2× setup; still under 1 day |
| Scalability | 3 | Dual silo becomes painful above 1M sessions/mo |
| Vendor Lock-in | 3 | Two vendors, but both have data export APIs |
| Privacy/Compliance | 4 | ФЗ-152 ✓; GDPR requires additional CMP layer |

---

## Variant 3 — Warehouse-First Enterprise

**Tagline:** "When your data team asks 'why can't we just query everything in SQL?' — this is the answer."

### Best For
- Series A/B companies, 50–500 employees
- Annual analytics budget: $2,000–$10,000/month
- Dedicated data team: 1–3 data engineers + 1 analyst
- Geo: Global (US/EU primary)
- Heavy SQL users; multi-source attribution needed

### Stack

| Layer | Tool |
|---|---|
| CDP / event collection | Segment (Business, ~$1,200+/mo or Twilio volume) |
| Data warehouse | BigQuery (or Snowflake; BQ preferred for cost) |
| Transformation | dbt Cloud (developer tier free; team ~$100/mo) |
| Product analytics overlay | Mixpanel (Growth, ~$200–500/mo) |
| Web analytics | GA4 (free, as an additional source) |
| BI | Looker (Google, ~$3,000/mo) or Metabase Cloud ($500/mo) |
| Marketing attribution | Segment → warehouse → dbt attribution models |
| Reverse ETL | Census or Hightouch (~$200–500/mo) |
| Data observability | Elementary (open-source, free) |

### Data-Flow Diagram

```
[Web / App / Server Events]
         │
         ▼
[Segment Sources]
   ├── Analytics.js (web)
   ├── iOS/Android SDK
   └── Server-side (Node/Python)
         │ Segment Destinations
         ├──────────────────────────────────────────────────┐
         ▼                                                  ▼
[BigQuery Raw Layer]                               [Mixpanel direct]
   ├── segment_tracks                               └── Real-time funnels
   ├── segment_identifies                                   │
   ├── segment_pages                              [GA4 Property]
   └── segment_groups                              └── BigQuery export
         │                                                  │
         ▼ (dbt transforms)                                 │
[BigQuery Modelled Layer]                                   │
   ├── dim_users (stitched identity)  ◄────────────────────┘
   ├── fct_conversions
   ├── fct_sessions (attributed)
   └── mart_channel_performance
         │
         ▼
[Looker / Metabase]
   ├── Executive dashboard
   ├── Marketing attribution model
   ├── Cohort retention reports
   └── Revenue attribution
         │
         ▼
[Census / Hightouch — Reverse ETL]
   ├── → HubSpot (enriched user data)
   ├── → Intercom (behavioral triggers)
   └── → Google Ads (audience sync)
```

### Monthly Cost Estimate
~$2,200–$5,500/mo (2026) — Segment Business ~$1,500, BigQuery ~$100–300, dbt ~$100, Mixpanel ~$300, Metabase ~$500, Hightouch ~$200

### Pros
- Single source of truth: every team queries the same warehouse; no more "my numbers don't match"
- dbt lineage graph makes data transformations auditable and testable
- Reverse ETL closes the loop: warehouse insights flow back into CRM and ad platforms
- Mixpanel overlay gives product team self-serve without touching SQL
- Segment schema enforcement prevents event drift across engineering teams
- Scales to 100B events with no architectural changes (just BigQuery costs)

### Cons
- Requires a data engineer — setup time is 2–6 weeks for a production-grade stack
- Segment Business pricing is non-transparent and spikes with event volume
- Looker is expensive and requires LookML expertise; Metabase is cheaper but less powerful
- dbt Cloud adds another SaaS to manage; open-source self-hosting is complex
- Total cost exceeds $3,000/mo for any meaningful usage — not viable for pre-revenue startups
- Latency: warehouse is batch (1–24h delay); real-time decisions require Mixpanel or separate stream

### Who It's NOT For
- Pre-revenue startups (cost and complexity vastly exceed need)
- Companies without at least one data engineer on payroll
- Russian-market-only companies (Segment lacks native YM/Roistat integration)

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 5 | Full event stream, identity resolution, dbt-tested models |
| Cost | 2 | $2K–$5K+/mo; enterprise-only |
| Time-to-Deploy | 1 | 4–8 weeks to production; 3+ months to full maturity |
| Scalability | 5 | Warehouse-native; scales to IPO |
| Vendor Lock-in | 3 | BQ/Snowflake are portable; Segment schema lock-in is real |
| Privacy/Compliance | 4 | GDPR-ready with Segment's consent APIs + BQ DLP |

---

## Variant 4 — Server-Side-First Post-iOS14

**Tagline:** "When your Meta ROAS dropped 40% in 2021 and never recovered — this fixes it."

### Best For
- Performance marketers with $20K–$500K/mo ad spend on Meta/Google
- E-commerce, lead gen, DTC brands
- iOS app traffic > 30% of sessions
- Budget: $300–$1,500/mo
- Geo: Global (US/EU/MENA focus)

### Stack

| Layer | Tool |
|---|---|
| Client-side analytics | GA4 + GTM (measurement baseline) |
| Server-side tag manager | Google Tag Manager Server-Side (sGTM) on Cloud Run |
| Event relay | GA4 Measurement Protocol + Meta Conversions API (CAPI) |
| CDP (optional) | Segment (or Rudderstack self-hosted) as event router |
| First-party data enrichment | Customer data → sGTM via dataLayer |
| Hashing / PII | sGTM client-side hashing (SHA256 email/phone) |
| Deduplication | Meta CAPI deduplication via `event_id` parameter |
| Attribution model | Meta EMQ (Event Match Quality) scoring |
| BI | Looker Studio (free) connecting to GA4 + Meta Ads Manager |

### Data-Flow Diagram

```
[User Browser]
   ├── GTM client container
   │     ├── GA4 client tag (page_view, events)
   │     └── Custom dataLayer pushes (checkout, lead)
   │                 │
   │                 ▼
   │   [sGTM — Google Cloud Run]
   │        ├── GA4 Server Tag → GA4 Property
   │        ├── Meta CAPI Tag  → Meta Events Manager
   │        │     └── SHA256(email, phone, fbclid)
   │        ├── Google Ads Tag → Google Ads Conversions
   │        └── TikTok Events API Tag (optional)
   │
   ├── First-party cookie (1st-party domain)
   │     └── Extends attribution window beyond Safari ITP (7d → 13mo)
   │
[Server / Backend]
   ├── Purchase events → sGTM HTTP endpoint (Measurement Protocol)
   ├── CRM events (deal closed, refund) → sGTM
   └── Offline conversions → Google Ads Offline Import
                 │
                 ▼
[Meta Events Manager]              [GA4 Property]
   ├── Deduplication check               ├── Explorations
   ├── EMQ score (aim >6.0)              └── BQ export
   └── Attribution window (7d click)

[Looker Studio]
   └── Unified paid media dashboard (Meta + Google + GA4 goals)
```

### Monthly Cost Estimate
~$150–$600/mo (2026) — sGTM on Cloud Run ~$20–$80 (depending on traffic); Segment optional ~$120–$500; everything else free/included

### Pros
- Meta CAPI closes the iOS14 attribution gap — typical EMQ improvement from 4.0 → 7.5+
- First-party cookies via sGTM domain extend cookie lifetime past Safari ITP restrictions
- Reduces client-side JavaScript load → 10–30% faster page load (tags moved server-side)
- PII hashing server-side is more secure than client-side (no browser exposure)
- Works alongside GA4 without replacement — additive, not a migration
- sGTM logs provide a full audit trail of every event fired

### Cons
- Requires developer for initial sGTM setup (Cloud Run deployment, custom domain, dataLayer schema)
- sGTM on Cloud Run has cold-start latency; proper min-instance config needed ($$$)
- Meta CAPI deduplication is imperfect — event_id must be consistent across client and server
- Does NOT solve attribution for new users who never shared PII (email/phone hashing is null)
- GA4 Measurement Protocol has strict hit validation — malformed events are silently dropped
- Multi-platform (Meta + TikTok + Pinterest) requires separate CAPI integrations; no single relay

### Who It's NOT For
- Companies without any developer resources (sGTM is not a no-code tool)
- Pure SEO/content businesses with no paid performance budget
- Russian-market-only companies (use Yandex.Metrica + Директ closed loop instead)

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 5 | Best achievable post-iOS14; first-party, server-validated |
| Cost | 4 | Marginal cost vs. massive attribution recovery on ad spend |
| Time-to-Deploy | 2 | 2–4 weeks with developer; complex dataLayer schema design |
| Scalability | 4 | sGTM auto-scales on Cloud Run; BQ handles volume |
| Vendor Lock-in | 3 | Google infra; but sGTM is open GTM standard |
| Privacy/Compliance | 4 | First-party + SHA256 hashing; GDPR-ready with CMP |

---

## Variant 5 — Roistat Pure-RU Attribution

**Tagline:** "The performance marketer's operating system for the Russian market."

### Best For
- Russian performance agencies and in-house marketing teams
- Industries: e-commerce, real estate, auto dealers, legal, medical
- Monthly ad spend: ₽200K–₽5M ($2,200–$55,000)
- Budget: ₽15,000–₽60,000/мес ($165–$660/mo)
- Geo: Russia only (or CIS with Яндекс ecosystem)

### Stack

| Layer | Tool |
|---|---|
| Attribution orchestrator | Roistat (end-to-end multi-touch attribution) |
| Web analytics | Яндекс.Метрика (goals fed to Roistat) |
| CRM | amoCRM (native Roistat integration, ФЗ-152) |
| Call tracking | Calltouch (native Roistat integration) — OR Roistat built-in call tracking |
| Paid channels | Яндекс.Директ + ВКонтакте Ads (both native Roistat connectors) |
| Email / messengers | UniSender or SendPulse → Roistat UTM tracking |
| BI | Roistat Dashboard + Яндекс DataLens |
| Data storage | Roistat cloud (RU data centers) |

### Data-Flow Diagram

```
[Traffic Sources]
   ├── Яндекс.Директ (UTM + auto-tags)
   ├── ВКонтакте Ads (UTM)
   ├── Google Ads (UTM)
   ├── SEO / Direct
   └── Email / SMS (UTM from UniSender)
            │
            ▼
[Roistat Tracking Script on Site]
   ├── Visit capture → roistat_visit cookie
   ├── UTM attribution chain (first/last/linear)
   └── Session → Lead linkage
            │
            ├──────────────────────────────────────────────┐
            ▼                                              ▼
[Яндекс.Метрика counter]                        [Calltouch]
   ├── Goals → Roistat goal sync                  ├── Dynamic number substitution
   ├── Webvisor (session recordings)              ├── Call recording
   └── E-commerce data                            └── Lead → amoCRM
            │                                              │
            ▼                                              ▼
[amoCRM]  ◄─────────────────────────────────────────────────
   ├── Deal pipeline
   ├── Lead source = Roistat channel ID
   ├── Revenue attached to deals
   └── Status changes → Roistat revenue attribution
            │
            ▼
[Roistat Analytics]
   ├── ROI by channel (including call-sourced leads)
   ├── Pipeline by traffic source
   ├── Cost per lead / cost per deal by channel
   └── Budget optimizer recommendations
            │
            ▼
[Яндекс DataLens]
   └── Executive dashboard (optional)
```

### Monthly Cost Estimate
₽18,000–₽55,000/мес (~$200–$610/mo) (2026) — Roistat ₽8,000–₽25,000 (по объему сессий), Calltouch ₽3,000–₽10,000, amoCRM ₽3,000–₽7,000, YM бесплатно

### Pros
- Roistat is the deepest multi-touch attribution system native to the Russian ad ecosystem
- End-to-end revenue attribution: from Яндекс.Директ click to closed deal in amoCRM
- Call tracking is first-class — offline leads get the same attribution treatment as web leads
- All data stored in Russia — ФЗ-152 compliance is built-in, not bolted-on
- Roistat "Revenue Summary" report is the single ROI source of truth that agencies present to clients
- Built-in A/B testing for landing pages with conversion attribution

### Cons
- Roistat pricing scales with sessions — costs can spike unexpectedly during campaign peaks
- Limited utility for non-RU ad channels (Meta, LinkedIn have weaker Roistat integrations)
- Proprietary platform — no SQL access to raw data; custom analysis requires export
- Call tracking requires number substitution pool (telecom cost adds up for high-traffic sites)
- amoCRM is required; integrating with other CRMs (HubSpot, Salesforce) is painful
- Not suitable for SaaS/product analytics — it's a marketing attribution tool, not a product analytics tool

### Who It's NOT For
- Global-market companies (no native integration with Meta CAPI, Shopify, HubSpot)
- B2B SaaS with long sales cycles and product-led growth
- Companies needing raw SQL access to event data

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 4 | Best RU attribution; call tracking included; no warehouse depth |
| Cost | 3 | Mid-range; scales with traffic |
| Time-to-Deploy | 4 | 1–2 days with Roistat onboarding; amoCRM integration same day |
| Scalability | 3 | Works to ₽10M/mo ad spend; above that needs warehouse layer |
| Vendor Lock-in | 2 | Deep Roistat dependency; data export is CSV-only |
| Privacy/Compliance | 5 | ФЗ-152 fully covered; RU data centers |

---

## Variant 6 — B2B Full-Funnel: HubSpot + Segment + Amplitude

**Tagline:** "When pipeline velocity and feature adoption are both on your OKR dashboard."

### Best For
- B2B SaaS companies, 20–200 employees
- Sales-led or product-led hybrid motion
- Budget: $800–$3,000/mo
- Geo: US, EU, global (not RU-focused)
- CRM: HubSpot (required)

### Stack

| Layer | Tool |
|---|---|
| CRM | HubSpot (Sales Hub Pro/Enterprise) |
| CDP / event routing | Segment (Teams, ~$600/mo) |
| Product analytics | Amplitude (Growth, ~$500–$1,000/mo) |
| Web analytics | GA4 (free, as lightweight traffic layer) |
| Marketing attribution | HubSpot Attribution Reports + Segment UTM stitching |
| Account-level analytics | Clearbit Enrichment → HubSpot (or Apollo.io) |
| Reverse ETL | Segment → HubSpot destinations (built-in) |
| BI | HubSpot Reports + Amplitude Charts + Looker Studio |
| Email marketing | HubSpot Marketing Hub |

### Data-Flow Diagram

```
[Website / App / Product Events]
         │
         ▼
[Segment SDK — Analytics.js + Server]
   ├── identify(userId, traits)        ← from auth system
   ├── track("Signed Up", {...})
   ├── track("Feature Used", {...})
   └── page("Pricing Page")
         │
         ├─────────────────────────────────────────────────┐
         ▼                                                 ▼
[Amplitude]                                      [HubSpot]
   ├── User journey charts                         ├── Contact created
   ├── Feature adoption funnels                    ├── Deal pipeline
   ├── Retention cohorts                           ├── Attribution source (UTM)
   ├── Experiment results (A/B)                    └── Revenue per contact
   └── Behavioral segments                                 │
                                                           ▼
[Clearbit / Apollo Enrichment]                   [HubSpot Marketing Hub]
   └── Company size, industry, tech stack →        ├── Email nurture sequences
       HubSpot contact properties                  └── Lifecycle stage triggers

[GA4 Property]
   └── Top-of-funnel traffic source data
       → Segment → HubSpot UTM source field

[Looker Studio / HubSpot Reports]
   ├── Pipeline by channel (UTM → deal)
   ├── Feature adoption → conversion correlation
   └── CAC by channel (ad spend / deals won)
```

### Monthly Cost Estimate
~$1,500–$3,500/mo (2026) — HubSpot Sales Pro ~$500–$900, Segment ~$600, Amplitude Growth ~$600–$1,200, Clearbit ~$200–$400

### Pros
- HubSpot + Segment creates a single user identity from first anonymous visit to closed deal
- Amplitude behavioral data enriches HubSpot contacts — sales can see product engagement before outreach
- Segment's HubSpot destination is turnkey — no reverse ETL tool required
- Attribution is end-to-end: UTM → contact → deal → revenue in one platform
- Amplitude experimentation layer lets product and marketing run A/B tests from the same data
- HubSpot's marketing attribution report gives multi-touch by channel with deal value attached

### Cons
- HubSpot Enterprise pricing escalates sharply with contact count and features
- Amplitude's session replay and autocapture add cost (separate add-on in 2026)
- No warehouse layer — analytics is platform-confined; no ad-hoc SQL
- Segment → Amplitude → HubSpot identity stitching breaks without consistent userId from day one
- Not suitable for e-commerce or high-volume B2C (Amplitude costs explode with event volume)
- No Russian market support (HubSpot data residency is US/EU only)

### Who It's NOT For
- B2C or e-commerce (event volume economics don't work)
- Companies using Salesforce as CRM (HubSpot-centric; Salesforce variant needs different CDP)
- Russian market (no ФЗ-152 data residency; no YM/Директ integration)

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 4 | Full-funnel identity resolution; behavioral + CRM merged |
| Cost | 2 | $1,500–$3,500/mo is real money for early-stage B2B |
| Time-to-Deploy | 3 | 2–4 weeks for proper userId setup + Segment schema |
| Scalability | 4 | Works to ~$10M ARR; warehouse needed above that |
| Vendor Lock-in | 2 | HubSpot + Amplitude + Segment = three proprietary silos |
| Privacy/Compliance | 4 | GDPR-ready; CCPA-ready; EU data residency available |

---

## Variant 7 — E-commerce Shopify Stack

**Tagline:** "Pixel-perfect revenue attribution for Shopify brands in the post-cookie era."

### Best For
- Shopify brands, $50K–$5M/mo GMV
- DTC e-commerce, fashion, beauty, consumer goods
- Budget: $300–$1,200/mo
- Heavy Meta/TikTok/Google Shopping ad spend
- Geo: Global (US/EU primary)

### Stack

| Layer | Tool |
|---|---|
| E-commerce platform | Shopify (standard events via Shopify Pixels) |
| Tag management | Shopify Web Pixels (replaces GTM for Shopify) |
| CDP / event relay | Segment (or Elevar for Shopify-native server-side) |
| Email / SMS | Klaviyo (native Shopify events, behavioral triggers) |
| Meta attribution | Meta CAPI via Segment or Elevar |
| Product analytics | Amplitude or PostHog |
| Web analytics | GA4 (via Segment destination) |
| BI | Polar Analytics or Triple Whale (Shopify-native BI) |
| Loyalty | Yotpo or LoyaltyLion → Segment |

### Data-Flow Diagram

```
[Shopify Storefront]
   ├── Shopify Web Pixels (checkout events)
   │     ├── page_viewed
   │     ├── product_viewed / added_to_cart
   │     ├── checkout_started / completed
   │     └── purchase (with order_id, value, SKUs)
   │                 │
   │                 ▼
   │       [Elevar / Segment Shopify Source]
   │           ├── Server-side order events (Shopify Webhook)
   │           ├── Customer identify (hashed email/phone)
   │           └── Refund / cancellation events
   │                 │
   ├─────────────────┼──────────────────────────────────────┐
   ▼                 ▼                                      ▼
[GA4]          [Meta CAPI]                            [Klaviyo]
 └─ Traffic     ├── purchase (deduped w/ pixel)        ├── Abandoned cart flow
    source       ├── EMQ score >7.0                    ├── Post-purchase sequence
    data         └── Custom audience sync              └── Win-back campaign

[Triple Whale / Polar Analytics]
   ├── Blended ROAS (all channels)
   ├── True LTV cohorts
   ├── MER (Marketing Efficiency Ratio)
   └── New vs returning customer split

[Amplitude / PostHog]
   └── Product funnel (PDP → cart → checkout)
       + A/B test results
```

### Monthly Cost Estimate
~$400–$1,200/mo (2026) — Elevar ~$200–$400, Klaviyo ~$100–$400 (by list size), Triple Whale ~$200–$400, Amplitude free tier or $200+

### Pros
- Shopify Web Pixels + Elevar give server-side purchase events with Shopify's server-side webhook — most reliable e-com attribution available
- Klaviyo behavioral triggers (abandoned cart, browse abandonment) directly consume Segment events — no separate integration
- Triple Whale/Polar provide "blended MER" view — the metric that actually matters for DTC brands
- Meta CAPI through Elevar achieves 90th+ percentile EMQ scores — better than most custom setups
- Refund/cancellation events flow back automatically via Shopify webhooks → accurate revenue numbers
- Klaviyo + Meta custom audience sync enables behavioral retargeting based on purchase history

### Cons
- Elevar is Shopify-specific — non-portable to custom storefronts or headless commerce
- Triple Whale/Polar are expensive relative to what Looker Studio could do with manual setup
- Klaviyo costs scale aggressively with list size (above 100K contacts, consider Braze or Iterable)
- No warehouse layer — no ad-hoc analysis across seasons or custom cohort building
- Shopify Plus is required for some Pixel customization features ($2,000/mo platform cost not included)
- Stack is US-centric; no RU market support; Яндекс.Маркет requires separate integration

### Who It's NOT For
- Non-Shopify e-commerce (WooCommerce, Magento — use GA4 + sGTM instead)
- B2B companies (wrong analytics primitives)
- Russian market (no Shopify in RU at scale; use separate RU e-com stack)

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 5 | Server-side Shopify webhooks + CAPI = best e-com attribution |
| Cost | 3 | $400–$1,200/mo reasonable at $100K+ GMV; steep at lower volume |
| Time-to-Deploy | 4 | Elevar/Segment have Shopify apps; 1–3 days to full setup |
| Scalability | 4 | Scales to $50M GMV; above that needs custom warehouse |
| Vendor Lock-in | 2 | Shopify ecosystem lock-in + Elevar/Triple Whale proprietary |
| Privacy/Compliance | 4 | First-party Shopify data; GDPR-compliant with CMP |

---

## Variant 8 — Self-Hosted Privacy-First

**Tagline:** "Zero third-party data transfer. Zero GDPR risk. Zero cloud dependency."

### Best For
- European companies in healthcare, fintech, legal, or government-adjacent sectors
- GDPR zealots; DPA officers who reject cookie consent banners
- Companies with in-house DevOps capacity
- Budget: $50–$300/mo (hosting only; tools are open-source)
- Geo: EU (Germany, France, Netherlands are primary markets)

### Stack

| Layer | Tool |
|---|---|
| Web analytics | Matomo (self-hosted, AGPL) — cookieless mode |
| Product analytics | PostHog OSS (self-hosted, MIT) |
| Lightweight traffic monitoring | Plausible Analytics (self-hosted, AGPL) |
| Session replay | PostHog OSS session recordings |
| A/B testing | PostHog OSS feature flags + experiments |
| Data warehouse | ClickHouse (self-hosted — PostHog's underlying DB) |
| BI | Grafana (free, connects to ClickHouse) or Metabase CE |
| Server infra | Hetzner VPS (EU, €40–€150/mo) or Scaleway (France) |

### Data-Flow Diagram

```
[User Browser]
   │ (no third-party scripts; only first-party JS)
   │
   ▼
[Self-hosted Tracking Domain: analytics.yourcompany.de]
   ├── Matomo (cookieless tracking, server-side hashing)
   │     ├── Page views, goals, e-commerce
   │     ├── Campaign attribution (UTM)
   │     └── GDPR-exempt in cookieless mode (many EU DPAs confirmed)
   │
   ├── PostHog (behavioral + product analytics)
   │     ├── autocapture events
   │     ├── Funnels / retention / paths
   │     ├── Session recordings (stored in EU only)
   │     └── Feature flags + A/B experiments
   │
   └── Plausible (lightweight script, < 1KB)
         └── Simple traffic dashboard (backup / public-facing stats)

[Hetzner VPS or Scaleway — EU data centers]
   ├── Docker Compose: Matomo + MariaDB
   ├── Docker Compose: PostHog + ClickHouse + Kafka + Redis
   ├── Plausible + PostgreSQL
   └── Grafana (metrics visualization)

[ClickHouse (PostHog's DB)]
   └── Direct SQL via Grafana connector
       → Custom retention, funnel, cohort queries
```

### Monthly Cost Estimate
~$60–$280/mo (2026) — Hetzner CPX31 €60/mo (~$65), or Scaleway DEV1-XL €120/mo for PostHog's ClickHouse; backups €10–20/mo; optional Grafana Cloud free tier

### Pros
- Zero GDPR consent banner required for Matomo in cookieless mode (confirmed by EU DPAs including CNIL)
- All data stored in your own EU infrastructure — no transfers to US companies; GDPR Art. 44 satisfied
- PostHog OSS contains session replay, feature flags, A/B tests, and product analytics in one stack
- ClickHouse underlying PostHog supports custom SQL queries — analyst-grade ad-hoc analysis
- No per-event or per-user pricing — costs are flat hosting regardless of scale
- Full data ownership: DSAR requests, deletion requests, and audit trails are under your control

### Cons
- DevOps overhead is real: Docker Compose setup, upgrades, ClickHouse tuning, backup policies
- PostHog self-hosted is notoriously resource-hungry — ClickHouse needs 8GB+ RAM for production
- No vendor SLA; incident response is internal; on-call responsibility falls on your team
- Matomo cookieless mode loses cross-session user identity — cohort analysis is limited
- No native CRM/ad platform integrations (Meta CAPI, Google Ads) — must build custom relay
- Plausible + Matomo + PostHog = three separate UIs; no unified analytics view

### Who It's NOT For
- Teams without Linux/Docker administration skills
- Performance marketers needing ad attribution (no CAPI integration)
- Companies prioritizing ease-of-use over compliance purity

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 3 | Cookieless Matomo loses session stitching; PostHog is strong |
| Cost | 5 | Flat hosting cost; no per-event fees |
| Time-to-Deploy | 2 | 1–3 days for Docker setup; weeks to production hardening |
| Scalability | 4 | ClickHouse is highly scalable; needs infra investment |
| Vendor Lock-in | 5 | Full data ownership; open-source; no vendor |
| Privacy/Compliance | 5 | Best-in-class; GDPR-exempt tracking possible |

---

## Variant 9 — Call-Tracking-Centric B2B

**Tagline:** "For businesses where the phone still closes the deal — and you need to know exactly which ad made it ring."

### Best For
- Offline-heavy B2B: auto dealerships, legal firms, medical clinics, real estate agencies, repair services
- Russian market; CIS
- Monthly ad spend: ₽300K–₽3M ($3,300–$33,000)
- Budget: ₽25,000–₽80,000/мес ($275–$880/mo)
- 30–70% of leads come via phone calls

### Stack

| Layer | Tool |
|---|---|
| Call tracking (primary) | Calltouch (RU market leader; dynamic number substitution) |
| Attribution orchestrator | Roistat (receives Calltouch call leads with source attribution) |
| Web analytics | Яндекс.Метрика (goals for online conversions) |
| CRM | amoCRM (Calltouch + Roistat native integration) |
| Paid channels | Яндекс.Директ + ВКонтакте Ads + Google Ads (via UTM) |
| Call recording + AI tagging | Calltouch SmartTag (auto-categorizes calls: lead, spam, repeat) |
| BI | Roistat dashboard + Calltouch analytics + DataLens |
| Speech analytics (optional) | Calltouch Speech Analytics / Яндекс SpeechKit |

### Data-Flow Diagram

```
[Traffic Sources]
   ├── Яндекс.Директ (клик → UTM → roistat_visit)
   ├── ВКонтакте Ads
   ├── Google Ads
   └── SEO / Direct
            │
            ▼
[Site with Calltouch Dynamic Number Pool]
   ├── Visitor arrives → Calltouch reads roistat_visit cookie
   ├── Substitutes phone number (unique per UTM combination)
   └── Records: source, keyword, session, device
            │
            │                    ┌───────────────────────────────┐
            ▼                    ▼                               │
[User Calls Phone Number]    [Online Lead / Form]               │
            │                    │                               │
            ▼                    ▼                               │
[Calltouch Platform]         [Яндекс.Метрика Goal]             │
   ├── Call recording               │                           │
   ├── SmartTag: "целевой/нецелевой"│                           │
   ├── Duration, source, keyword    │                           │
   └── Lead → amoCRM (webhook)      │                           │
            │                    │                               │
            └──────────┬─────────┘                              │
                       ▼                                        │
              [Roistat Attribution]                             │
                 ├── Call leads with source                     │
                 ├── Online leads with source                   │
                 ├── Revenue from closed deals (amoCRM sync)    │
                 └── ROI by channel (including calls)           │
                                │                               │
                                ▼                               │
                      [amoCRM Pipeline]  ───────────────────────┘
                         ├── Lead stage tracking
                         ├── Manager assignment (from call)
                         └── Deal value → Roistat revenue attribution

[Calltouch Speech Analytics (optional)]
   └── Keyword extraction from recordings
       → "цена", "скидка", "конкурент" tags
       → Automatic lead scoring
```

### Monthly Cost Estimate
₽30,000–₽80,000/мес (~$330–$880/mo) (2026) — Calltouch ₽8,000–₽25,000 (по номерам), Roistat ₽8,000–₽20,000, amoCRM ₽4,000–₽7,000, Метрика бесплатно

### Pros
- 100% attribution coverage: every call, form, and chat linked to exact ad source and keyword
- Calltouch SmartTag reduces manual call classification — saves SDR time
- Speech analytics layer identifies high-intent keywords in recordings → feeds lead scoring
- Roistat closes the ROI loop: ad spend vs. revenue by campaign including offline deals
- ФЗ-152 fully compliant — all data in RU infrastructure
- amoCRM automation: missed call → automatic callback task created for manager

### Cons
- Number substitution pool costs scale with traffic — high-traffic sites need large pools (cost spikes)
- Call recording storage adds to Calltouch cost at high call volume
- Speech analytics in Russian is expensive; quality varies on accents and background noise
- No product analytics — purely a marketing attribution / lead attribution system
- Manual lead qualification still required despite SmartTag (it reduces, not eliminates, review work)
- Not useful for digital-only products with zero phone-based sales

### Who It's NOT For
- Pure digital/SaaS products with no phone sales motion
- Global market companies (Calltouch has no international call routing)
- Companies where all conversions happen online (overkill)

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 5 | Best possible offline+online attribution for RU market |
| Cost | 3 | Higher than web-only; justified at >₽500K ad spend |
| Time-to-Deploy | 3 | 2–5 days setup; number pool procurement takes time |
| Scalability | 3 | Works to ₽10M/mo; above needs warehouse + SQL layer |
| Vendor Lock-in | 2 | Calltouch + Roistat = high dependency; CSV export only |
| Privacy/Compliance | 5 | ФЗ-152 + call recording consent built into Calltouch |

---

## Variant 10 — AI-Augmented Modern Data Stack

**Tagline:** "When your data team wants anomaly detection that doesn't require a ticket to engineering."

### Best For
- Data-mature companies with 2+ data engineers
- Analytics teams experimenting with LLM-augmented reporting
- Budget: $3,000–$8,000/mo
- Series B/C companies or analytics-as-a-service vendors
- Geo: Global

### Stack

| Layer | Tool |
|---|---|
| Event collection | Segment (or Rudderstack) |
| Data warehouse | Snowflake (or BigQuery) |
| Transformation | dbt Cloud |
| Notebook / exploration | Hex (collaborative notebooks, $500/mo) |
| Anomaly detection | Custom: Claude 4.6/4.7 API via Anthropic + dbt exposures |
| BI / dashboards | Hex + Looker (or Superset) |
| Data observability | Elementary OSS + Soda (data quality alerts) |
| LLM orchestration | n8n (self-hosted) or LangGraph for alert routing |
| Alerting | Slack + PagerDuty (for SLA violations) |
| Reverse ETL | Hightouch |

### Data-Flow Diagram

```
[Web / App / Server]
         │
         ▼
[Segment → Snowflake Raw Layer]
   ├── events.tracks
   ├── events.identifies
   └── events.pages
         │
         ▼
[dbt Cloud — Transform Layer]
   ├── stg_* (staging models)
   ├── dim_users (identity graph)
   ├── fct_conversions (attributed)
   └── mart_channel_performance
         │
         ├─────────────────────────────────────────────────┐
         ▼                                                 ▼
[Elementary OSS]                                  [Hex Notebooks]
   ├── Schema drift alerts                          ├── Analyst-run explorations
   ├── Volume anomaly detection                     ├── Shared notebooks (stakeholders)
   └── Freshness SLA checks                        └── Scheduled reports → Slack
         │
         ▼
[n8n Anomaly Workflow]
   ├── Daily: query Snowflake for metric deltas
   ├── If delta > 2σ: call Anthropic API
   │     └── Claude 4.7 prompt:
   │           "Conversion rate dropped 18% week-over-week.
   │            Available context: [campaign changes, deploy log, channel mix].
   │            Diagnose top 3 hypotheses with confidence."
   ├── Format output → Slack #analytics-alerts
   └── Create Linear ticket if hypothesis confirmed

[Hightouch — Reverse ETL]
   ├── Snowflake → HubSpot (enriched contacts)
   ├── Snowflake → Google Ads (audience sync)
   └── Snowflake → Intercom (behavioral segments)

[Looker / Hex — Executive Layer]
   ├── Real-time metric board (Looker)
   └── AI-generated weekly narrative (Claude 4.7 via Hex compute)
```

### Monthly Cost Estimate
~$3,500–$8,000/mo (2026) — Snowflake ~$500–$1,500, Segment ~$1,200, dbt ~$100, Hex ~$500, Hightouch ~$300, Claude API ~$50–$200 (anomaly calls only), n8n self-hosted ~$30

### Pros
- LLM anomaly diagnosis (Claude 4.7) explains metric drops in natural language — no analyst ticket required
- dbt + Elementary provides automated data quality monitoring with lineage context
- Hex notebooks let analysts share live SQL explorations with stakeholders without building dashboards
- Claude API calls for anomaly detection are targeted and cheap — not a blanket LLM layer
- n8n orchestration is self-hosted — no vendor dependency for the AI routing layer
- Full data lineage from raw event to executive dashboard — auditability at every layer

### Cons
- Highest-cost variant in this document — not viable below $5M ARR
- Claude API anomaly detection requires prompt engineering investment to avoid false positives
- LLM-generated hypotheses must be validated by humans — cannot auto-act on AI suggestions without guardrails
- Hex is a niche tool; stakeholder adoption outside data teams is limited
- n8n maintenance adds to DevOps load; workflow DAGs can become complex
- Snowflake compute costs are unpredictable without query governance policies

### Who It's NOT For
- Companies without a data engineering team
- Pre-product-market-fit startups
- Teams that want off-the-shelf BI without custom development

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 5 | Warehouse-native + dbt tested + anomaly detection |
| Cost | 1 | $3,500–$8,000/mo; enterprise-only |
| Time-to-Deploy | 1 | 2–4 months to full production deployment |
| Scalability | 5 | Snowflake + dbt scales to any data volume |
| Vendor Lock-in | 3 | Snowflake lock-in; but LLM layer is swappable |
| Privacy/Compliance | 4 | GDPR/CCPA with Snowflake EU region + DLP policies |

---

## Variant 11 — Startup Ultra-Lean

**Tagline:** "Ship it Tuesday. Know if it works by Friday. Spend $50."

### Best For
- Pre-revenue startups, indie hackers, solo founders
- Budget: $0–$80/mo hard cap
- No dedicated data team
- Geo: Global (any non-RU market)
- Speed > sophistication

### Stack

| Layer | Tool |
|---|---|
| Product analytics | PostHog Cloud (free up to 1M events/mo) |
| Web traffic | Plausible Analytics ($9/mo, GDPR-exempt simple tracking) |
| Payment analytics | Stripe Dashboard (free with Stripe) |
| A/B testing | PostHog Feature Flags (free tier included) |
| Session replay | PostHog Session Recordings (free tier included) |
| Error tracking | Sentry (free tier, 5K errors/mo) |
| Customer messaging | Crisp (free tier, basic chat + analytics) |
| BI | PostHog Insights + Stripe Revenue dashboard |

### Data-Flow Diagram

```
[User Browser / App]
         │
         ▼
[PostHog JS SDK (< 15KB)]
   ├── Autocapture events (clicks, forms, page views)
   ├── Custom track() calls (signup, activation, conversion)
   ├── Session recordings (full replay)
   └── Feature flag evaluation (A/B split)
         │
         ├───────────────────────────────────────────────┐
         ▼                                               ▼
[PostHog Cloud — EU region]                    [Plausible Analytics]
   ├── Funnel: Landing → Signup → Activation     └── Traffic source breakdown
   ├── Retention cohorts (W1/W4/W12)                  (UTM, referrer, geo)
   ├── Experiment results (control vs variant)
   └── Feature flag → user segment

[Stripe Dashboard]
   ├── MRR / ARR
   ├── Churn rate
   ├── Revenue by plan
   └── Stripe Radar (fraud detection free)

[Sentry]
   └── Errors → correlate with PostHog session replay
       (link Sentry event_id → PostHog recording)
```

### Monthly Cost Estimate
~$9–$80/mo (2026) — Plausible $9/mo; PostHog free up to 1M events (then $0.00031/event); Sentry free; Stripe 0 platform fee

### Pros
- PostHog free tier is genuinely generous — 1M events + 5K recordings + unlimited feature flags
- Plausible $9/mo is GDPR-exempt (no cookies, no consent banner needed)
- Sentry + PostHog session link lets you see exactly what the user did before the crash
- Feature flags in PostHog enable full A/B testing with zero additional cost
- Entire stack requires < 1 day to implement from scratch
- No sales calls, no contracts, no credit card required to start

### Cons
- No attribution analytics (no UTM → conversion tracking beyond Plausible's basic UTM breakdown)
- No CRM integration — customer data stays in PostHog islands, disconnected from sales pipeline
- PostHog free tier starts billing when you exceed 1M events — can surprise growth-stage startups
- No call tracking, no offline conversion attribution
- No warehouse layer — all analysis is limited to PostHog's built-in charts
- Not suitable above 2–5M monthly events (costs scale and alternatives become cheaper)

### Who It's NOT For
- Companies with any paid performance marketing (no CAPI, no attribution)
- Russian market (no YM, no Roistat, no ФЗ-152)
- Companies that need CRM or revenue attribution

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 3 | Autocapture is noisy; no attribution; good product signal |
| Cost | 5 | $9–$80/mo is the lowest viable analytics cost |
| Time-to-Deploy | 5 | < 1 day; script tag + PostHog init |
| Scalability | 2 | Hits ceiling fast; needs migration at Series A |
| Vendor Lock-in | 3 | PostHog is open-source; can self-host to escape cloud |
| Privacy/Compliance | 5 | Plausible GDPR-exempt; PostHog EU hosting |

---

## Variant 12 — Multi-Region (🇷🇺+🇪🇺+🇺🇸) Data Residency-Aware

**Tagline:** "One product, three regulatory regimes, zero compliance shortcuts."

### Best For
- Companies with material traffic in Russia, EU, and US simultaneously
- SaaS, marketplaces, fintech, media with multi-jurisdictional user base
- Budget: $1,500–$5,000/mo
- Legal requirement: ФЗ-152 (RU) + GDPR (EU) + CCPA (US)
- Team: 3–8 people; 1 dedicated analytics person + 1 engineer

### Stack

| Layer | Tool |
|---|---|
| Web analytics (RU users) | Яндекс.Метрика (RU data center; ФЗ-152 safe) |
| Web analytics (EU users) | Matomo self-hosted on Hetzner EU (GDPR-exempt) |
| Web analytics (US users) | GA4 (standard; CCPA CMP required) |
| Event collection (global) | Snowplow (self-hosted; data routed by geo) |
| Data warehouses | Yandex Cloud DataLens + CH (RU data) / Snowflake EU (EU+US data) |
| Tag management | GTM with geo-conditional trigger rules |
| BI | Grafana (unified cross-region dashboards) |
| CDP | RudderStack self-hosted (routes events by user geo to correct warehouse) |
| Consent management | Usercentrics (EU GDPR) + CookieFirst (US CCPA) |
| Call tracking (RU) | Calltouch (RU only) |

### Data-Flow Diagram

```
[User Browser]
   └── GTM Container (loads based on geo IP detection)
         │
         ├── [RU User] → YM counter + Snowplow RU endpoint
         │                     │
         │                     ▼
         │           [Snowplow RU Collector]
         │            (Yandex Cloud, Moscow)
         │                     │
         │                     ▼
         │           [Yandex Cloud ClickHouse]
         │            ├── RU-only events
         │            └── ФЗ-152 compliant
         │
         ├── [EU User] → Matomo EU + Snowplow EU endpoint
         │                     │
         │                     ▼
         │           [Snowplow EU Collector]
         │            (Hetzner Frankfurt)
         │                     │
         │                     ▼
         │           [Snowflake EU (Frankfurt)]
         │            ├── EU-only events
         │            └── GDPR: data never leaves EU
         │
         └── [US User] → GA4 + Snowplow US endpoint
                               │
                               ▼
                     [Snowflake US (us-east-1)]
                      ├── US events
                      └── CCPA: deletion API configured

[RudderStack Self-Hosted — orchestration layer]
   ├── Reads user geo at event time
   ├── Routes identify/track/page to correct Snowplow endpoint
   └── Prevents cross-region PII leakage

[Grafana — unified metrics (NON-PII only)]
   ├── Cross-region traffic aggregates
   ├── Conversion funnel by region (anonymized)
   └── Regional performance comparison (no user-level data)
```

### Monthly Cost Estimate
~$1,800–$4,500/mo (2026) — Snowflake EU+US ~$400–$1,000, Yandex Cloud CH ~₽5,000–₽12,000, Snowplow self-hosted infra ~$200–$400, Hetzner ~$80, RudderStack self-hosted ~$80, Usercentrics ~$100–$200, Grafana Cloud free–$50

### Pros
- Each user's data stays in their regulatory jurisdiction — ФЗ-152 + GDPR + CCPA all satisfied simultaneously
- RudderStack geo-routing prevents PII leakage across regions — important for GDPR Schrems II compliance
- Unified Grafana layer allows cross-region aggregate analysis without moving personal data
- Snowplow is fully open-source and self-hosted — no vendor holds your multi-region event stream
- Yandex Метрика for RU users provides full session recording and webvisor at zero cost
- Single GTM container with geo-conditional rules reduces implementation complexity

### Cons
- Most complex architecture in this list — requires multi-cloud DevOps expertise
- Three data silos (RU/EU/US) — any cross-region user analysis is blocked by design (that's intentional, but limiting)
- Snowplow self-hosted requires dedicated DevOps; Kubernetes or Docker Swarm recommended
- Legal review required to determine exactly which events are "personal data" under each regime
- RudderStack geo IP detection is not 100% reliable — VPN users may route to wrong region
- Total cost and complexity make it impractical below $2M ARR

### Who It's NOT For
- Single-market companies (massive overkill)
- Teams without multi-cloud DevOps capacity
- Pre-revenue startups (cost and complexity are unjustifiable)

### Scoring

| Axis | Score (1–5) | Justification |
|---|---|---|
| Data Quality | 4 | Full event stream per region; cross-region aggregates only |
| Cost | 2 | $1,800–$4,500/mo; justified only for multi-jurisdictional business |
| Time-to-Deploy | 1 | 4–8 weeks minimum; legal review adds time |
| Scalability | 5 | Each region scales independently |
| Vendor Lock-in | 4 | Open-source (Snowplow + RudderStack + Matomo) dominant |
| Privacy/Compliance | 5 | Best-in-class multi-jurisdiction compliance |

---

## Comparison Table

| # | Name | Stack Summary | ~Cost/mo | Geo | Best For |
|---|---|---|---|---|---|
| 1 | GA4-Only Minimalist | GA4 + GTM + Looker Studio | $0–$30 (2026) | Global | Solo founders, pre-PMF |
| 2 | Dual-Stack RU+Global | YM + GA4 + DataLens + CoMagic | $0–$120 (2026) | RU + Global | RU companies with international traffic |
| 3 | Warehouse-First Enterprise | Segment + BigQuery + dbt + Looker | $2,200–$5,500 (2026) | Global | Series A/B data teams |
| 4 | Server-Side-First | sGTM + GA4 MP + Meta CAPI + Segment | $150–$600 (2026) | Global | Performance marketers, DTC |
| 5 | Roistat Pure-RU | Roistat + YM + amoCRM + Calltouch | ₽18K–₽55K (2026) | Russia/CIS | RU performance agencies |
| 6 | B2B Full-Funnel | HubSpot + Segment + Amplitude | $1,500–$3,500 (2026) | US/EU | B2B SaaS |
| 7 | E-commerce Shopify | Elevar/Segment + Klaviyo + CAPI + Triple Whale | $400–$1,200 (2026) | Global | Shopify DTC brands |
| 8 | Self-Hosted Privacy-First | Matomo + PostHog OSS + Plausible + Hetzner | $60–$280 (2026) | EU | GDPR-strict companies |
| 9 | Call-Tracking-Centric | Calltouch + Roistat + amoCRM + YM | ₽30K–₽80K (2026) | Russia/CIS | Offline-heavy B2B (auto, medical, legal) |
| 10 | AI-Augmented MDS | Segment + Snowflake + dbt + Hex + Claude 4.7 | $3,500–$8,000 (2026) | Global | Data-mature analytics teams |
| 11 | Startup Ultra-Lean | PostHog + Plausible + Stripe + Sentry | $9–$80 (2026) | Global | Pre-revenue startups |
| 12 | Multi-Region RU+EU+US | Snowplow + YM + Matomo + Snowflake | $1,800–$4,500 (2026) | RU+EU+US | Multi-jurisdiction products |

---

## Selection Guide

```
START: What is your primary market?
│
├── RUSSIA (>50% traffic from RU)
│     │
│     ├── Do you have significant phone-based sales (calls = >30% of leads)?
│     │     ├── YES → [Variant 9 — Call-Tracking Centric]
│     │     └── NO
│     │           ├── Do you also serve EU or US markets significantly?
│     │           │     ├── YES → [Variant 2 — Dual-Stack] or [Variant 12 — Multi-Region]
│     │           │     └── NO (Russia-only)
│     │           │           ├── Monthly ad spend > ₽300K?
│     │           │           │     ├── YES → [Variant 5 — Roistat Pure-RU]
│     │           │           │     └── NO → [Variant 2 — Dual-Stack minimal]
│     │
└── GLOBAL (US/EU/APAC primary)
      │
      ├── Are you a Shopify e-commerce brand?
      │     ├── YES → [Variant 7 — Shopify Stack]
      │     └── NO
      │           ├── Are you a B2B SaaS with HubSpot CRM?
      │           │     ├── YES → [Variant 6 — B2B Full-Funnel]
      │           │     └── NO
      │           │           ├── Do you have >$20K/mo paid ad spend with Meta?
      │           │           │     ├── YES → [Variant 4 — Server-Side-First]
      │           │           │     └── NO
      │           │           │           ├── Are you GDPR-strict (healthcare/fintech/legal EU)?
      │           │           │           │     ├── YES → [Variant 8 — Self-Hosted Privacy-First]
      │           │           │           │     └── NO
      │           │           │           │           ├── Do you have a data engineering team (2+ engineers)?
      │           │           │           │           │     ├── YES, with AI ambitions → [Variant 10 — AI-Augmented MDS]
      │           │           │           │           │     ├── YES, warehouse-focused → [Variant 3 — Warehouse-First]
      │           │           │           │           │     └── NO (small team / startup)
      │           │           │           │           │           ├── Budget < $80/mo? → [Variant 11 — Ultra-Lean]
      │           │           │           │           │           └── Budget $30–$150? → [Variant 1 — GA4 Minimalist]
      │
      └── Do you have users in RU + EU + US simultaneously with legal obligations in all three?
            └── YES → [Variant 12 — Multi-Region]
```

---

## 🇷🇺 Russian-Market Deep Picks

### Top 3 Variants for Russian Teams

---

### #1 Pick: Variant 5 — Roistat Pure-RU
**Best for:** Performance agencies, e-commerce, lead-gen businesses with ₽200K+ monthly ad spend

**ФЗ-152 Status:** Full compliance — Roistat, amoCRM, and Calltouch all store data on Russian servers. No cross-border data transfer.

**Яндекс Integration Depth:** Deep. Roistat pulls Яндекс.Директ cost data via API at keyword level. YM goals sync bidirectionally with Roistat conversion events. Директ smart bidding can be configured to optimize for Roistat-verified revenue events (not just YM goals).

**Why it wins for RU:** The Roistat "Cost per Lead → Cost per Deal → ROI" report is the industry standard for performance marketing presentations in Russia. Any serious RU performance agency already uses this stack. The closed-loop from Директ click to amoCRM deal is unmatched in the Russian market.

**Annotation:** As of 2026, Roistat has added AI-assisted budget allocation recommendations (beta). Not production-ready, but worth monitoring.

---

### #2 Pick: Variant 9 — Call-Tracking Centric
**Best for:** Auto dealers, medical clinics, real estate agencies, legal firms — any offline-heavy B2B in Russia

**ФЗ-152 Status:** Full compliance — Calltouch call recordings stored in RU. amoCRM RU hosting. Call consent recorded in Calltouch.

**Яндекс Integration Depth:** Calltouch integrates with Яндекс.Метрика via counter goals — calls are sent as Метрика goals, enabling Директ bid optimization on phone lead quality. Calltouch also reads `yclid` tags from Яндекс.Директ URLs for session attribution.

**Why it wins for RU offline business:** In industries like auto dealerships and medical clinics, 50–70% of conversions happen via phone. Without Calltouch, these conversions are invisible to digital attribution. Variant 9 makes the phone a first-class analytics event.

**Annotation:** Calltouch Speech Analytics (русскоязычная транскрипция) improved significantly in 2025–2026 — accuracy on conversational Russian is now reliable enough for automated lead classification.

---

### #3 Pick: Variant 2 — Dual-Stack RU+Global
**Best for:** Russian SaaS, media, marketplaces targeting both RU and CIS/international audiences

**ФЗ-152 Status:** Partial — YM is fully compliant for RU users. GA4 requires a separate DPA with Google for RU user data; the workaround is to exclude RU user PII from GA4 (use anonymized session data only). Strict ФЗ-152 interpretation may require routing RU users exclusively through YM.

**Яндекс Integration Depth:** Full — YM + Директ closed-loop attribution for RU traffic. DataLens native connectors to YM and Директ. GA4 covers non-RU traffic with parallel measurement.

**Why it wins for hybrid companies:** Zero additional cost beyond optional call tracking. Gives YM's unlimited sampling + webvisor for RU users, and GA4's ecosystem compatibility for global reporting. The cost of NOT having YM for RU traffic is invisible attribution gaps in Директ optimization.

---

## 🌍 Global-Market Deep Picks

### Top 3 Variants for US/EU/MENA Teams

---

### #1 Pick: Variant 4 — Server-Side-First Post-iOS14
**Best for:** Any global performance marketer spending $20K+/mo on Meta or Google with significant iOS traffic

**Why it wins globally:** The post-iOS14 attribution crisis is a permanent feature of the global digital ad ecosystem, not a temporary bug. Meta's own data shows that accounts using CAPI alongside pixel achieve 15–30% higher reported conversions than pixel-only. At $100K/mo ad spend, that attribution recovery translates to dramatically better optimization signals and lower effective CPA.

**2026 note:** TikTok Events API, Pinterest API for Conversions, and Snapchat Conversions API all follow the same server-side relay pattern — once sGTM is deployed, adding additional channels is a 1-day integration per platform.

---

### #2 Pick: Variant 7 — E-commerce Shopify Stack
**Best for:** DTC brands on Shopify with $50K–$5M/mo GMV

**Why it wins for global e-com:** Shopify's 2025 Web Pixels API + Elevar's server-side webhooks provide the most reliable purchase event stream available for Shopify stores — more reliable than any custom GTM implementation. Combined with Klaviyo's 40–50% open rates (vs. industry average 20%) and behavioral triggers, this stack drives measurable revenue from retained customers.

**2026 note:** Shopify's native analytics (Shopify Analytics 2.0) improved significantly but still lacks the granularity needed for ad attribution. Elevar / Segment layer remains essential for multi-channel attribution beyond Shopify's own reports.

---

### #3 Pick: Variant 3 — Warehouse-First Enterprise
**Best for:** Series A/B global companies with data teams that need the analytics foundation to last 5+ years

**Why it wins for enterprise:** The warehouse-first pattern is the only architecture that survives organizational scaling. Product analytics, marketing attribution, finance reporting, and customer success can all query the same dbt-modeled data without reconciliation arguments. The Segment → BigQuery → dbt → Looker stack is the industry-standard for companies preparing for a Series B narrative.

**2026 note:** dbt's Semantic Layer (MetricFlow) has matured significantly — it enables business users to query metrics directly from the semantic layer without writing SQL, reducing the gap between analysts and stakeholders.

---

*Last updated: April 2026 | Category: 01-analytics-tracking | Wave 05*
