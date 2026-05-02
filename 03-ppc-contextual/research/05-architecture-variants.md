# PPC / Контекстная Реклама — Architecture Variants (Wave 05)

**Category:** 03-ppc-contextual  
**Date:** April 2026  
**Scope:** End-to-end PPC management across Google Ads, Яндекс.Директ, Microsoft Advertising, and supporting tooling layers

---

## Overview

A PPC management architecture is best understood as a **trading desk** — a compound system where every layer (bidding engine, feed quality, attribution pipeline, creative refresh) multiplies or divides the impact of ad spend. Unlike SEO or content, PPC returns degrade the moment any single component drifts: a stale product feed, a broken conversion tag, or a bid strategy starved of offline conversion signals can collapse ROAS by 30-50% overnight with zero warning. The architectural decision therefore is not "which tool is cheapest" but "which stack closes the loop fastest" — from impression to auction signal, from offline deal to bid adjustment, from creative exhaustion to fresh variant deployment. Architectures that close all three loops with high frequency consistently outperform those that optimize only one loop.

The twelve variants below cover the full spectrum from $0/month solo founders to $25K+/month enterprise stacks, and from Russian-market-only setups to global cross-platform configurations. Each variant is evaluated on a **6-axis scoring system**: ROAS Leverage (how much the architecture can amplify raw bid performance), Cost Efficiency (tooling cost relative to value delivered), Time-to-Deploy (weeks from zero to production), Scalability (accounts × campaigns × SKUs it can handle), Automation Depth (percentage of repetitive work eliminated), and Attribution Fidelity (quality of data fed back to bidding algorithms). Scores are 1–10 where 10 is best-in-class.

---

## Decision Matrix

| # | Variant | Best Spend Range | Markets | Automation | Monthly Tooling Cost (2026) | ROAS Score |
|---|---------|-----------------|---------|------------|----------------------------|------------|
| 1 | Google Ads Scripts-Only Minimal | $500–$8K | Global | Medium | $0 | 6 |
| 2 | Dual-Stack Yandex+Google RU+СНГ | $3K–$40K | RU/СНГ | High | $300–$900 (2026) | 8 |
| 3 | Enterprise Marin/Skai/Optmyzr | $50K–$2M+ | Global | Very High | $3K–$15K (2026) | 9 |
| 4 | PMax-First E-commerce | $5K–$200K | Global | Very High | $200–$800 (2026) | 9 |
| 5 | Revealbot Meta+Google Hybrid | $3K–$50K | Global | High | $200–$600 (2026) | 7 |
| 6 | Yandex-Only In-House Pro | $5K–$100K | RU only | High | $500–$2K (2026) | 8 |
| 7 | Microsoft Advertising Bolt-On | $5K–$80K | Global | Medium | $100–$400 (2026) | 6 |
| 8 | AI Copy+Creative Pipeline | $2K–$30K | Global | Very High | $150–$500 (2026) | 7 |
| 9 | Agency Multi-Client Stack | $200K+ managed | Global | Very High | $5K–$25K (2026) | 8 |
| 10 | Ultra-Budget Student SaaS | $200–$2K | Global | Low-Medium | $0 | 5 |
| 11 | B2B LinkedIn+Google Hybrid | $5K–$60K | Global | Medium-High | $500–$2K (2026) | 7 |
| 12 | DSP-Programmatic+PPC Hybrid | $30K–$500K | Global | Very High | $2K–$8K (2026) | 9 |

---

## Variant 1 — Google Ads Scripts-Only Minimal

**Name:** Google Ads Scripts-Only Minimal  
**Best for:** Solo founders, bootstrapped SaaS, freelancers with <$8K/month total spend and zero engineering overhead budget

### Stack

| Layer | Tool |
|-------|------|
| Search/Display | Google Ads (native) |
| Bid Management | Google Smart Bidding + free Scripts library |
| Feed Management | Google Merchant Center (manual upload or Sheets feed) |
| Analytics | Google Analytics 4 (free) |
| Attribution | GA4 → Google Ads conversion import |
| CRM | HubSpot Free or Airtable (manual offline conversion upload) |
| Reporting | Looker Studio (free, connected to GA4 + Google Ads) |
| Yandex | Not included |
| Microsoft | Not included |

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────┐
│  GOOGLE ADS                                                  │
│                                                              │
│  Campaign / Ad Group / Keyword (human or Sheets import)      │
│       │                                                      │
│  Smart Bidding: Target CPA / tROAS / Maximize Conv.          │
│       │                                                      │
│  RSA Assets (10+ headlines, human-written)                   │
│       │                                                      │
│  Google Ads Scripts (scheduled, free):                       │
│    ├── Bid-to-position reporter                              │
│    ├── Search term miner → negative keyword adder            │
│    ├── Budget pacing alert (email on overspend)              │
│    ├── Quality Score tracker (Sheets log)                    │
│    └── Ad variation pauser (CTR < threshold)                 │
│       │                                                      │
│  Google Merchant Center ──► Shopping campaigns               │
│  (manual Sheets feed, refreshed weekly)                      │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
   Google Analytics 4
   (conversion events: purchase, lead form, call)
         │
         ▼
   Conversion Import → Smart Bidding signal
         │
         ▼
   Looker Studio Dashboard (free)
         │
         ▼
   Weekly human review (30–60 min)
   CRM offline conversion CSV upload (manual, monthly)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Google Ads Scripts | $0 (2026) |
| Google Merchant Center | $0 (2026) |
| Google Analytics 4 | $0 (2026) |
| Looker Studio | $0 (2026) |
| HubSpot Free CRM | $0 (2026) |
| **Total tooling** | **$0/month (2026)** |

### Pros
- Zero tooling spend — 100% of budget goes to ad spend
- Scripts run inside Google's infrastructure (no external servers needed)
- Smart Bidding has access to Google's full auction-time signal graph (device, location, query intent, remarketing lists)
- Looker Studio dashboards replace paid BI tools adequately for single-account use
- Quickly up and running: 1–2 weeks to production

### Cons
- No cross-platform management (Yandex, Microsoft absent)
- Scripts are JavaScript, not TypeScript — debugging can be tedious
- No bulk A/B testing framework — creative testing is manual
- Offline conversion import is manual CSV → data arrives stale
- Feed management is fragile (manual Sheets feed breaks on schema changes)
- No anomaly detection beyond email alerts
- Scales poorly past ~50 ad groups / 5 campaigns without custom orchestration

### Not for
Teams managing >$10K/month, multi-platform accounts, e-commerce with large catalogs, or anyone who needs same-day reporting and attribution

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 6/10 | Smart Bidding is good; no cross-platform amplification |
| Cost Efficiency | 10/10 | $0 tooling |
| Time-to-Deploy | 9/10 | 1–2 weeks |
| Scalability | 3/10 | Breaks past ~50 campaigns |
| Automation Depth | 5/10 | Scripts cover basics; reporting/creative/feed are manual |
| Attribution Fidelity | 4/10 | GA4 only; no enhanced conversions; manual offline |

---

## Variant 2 — Dual-Stack Yandex+Google RU+СНГ

**Name:** Dual-Stack Yandex+Google RU+СНГ  
**Best for:** Russian or СНГ-focused businesses needing full coverage of both dominant ad ecosystems simultaneously; e-commerce and lead-gen with $3K–$40K/month combined spend

### Stack

| Layer | Tool |
|-------|------|
| Search (Russia) | Яндекс.Директ |
| Search (Global) | Google Ads |
| Bid Management RU | Marilyn (marilyn.ru) or eLama |
| Bid Management Global | Google Smart Bidding (native) |
| Feed Management | K50:Feed or eLama Feed |
| Attribution | Alytics or OWOX BI |
| CRM | amoCRM or Bitrix24 |
| Reporting | Alytics dashboard or Power BI |
| Call Tracking | CoMagic or Calltouch |

### Data-Flow Diagram

```
┌─────────────────────────┐   ┌──────────────────────────┐
│   ЯНДЕКС.ДИРЕКТ         │   │   GOOGLE ADS              │
│                         │   │                           │
│  RSYа (RTB display)     │   │  Search + PMax            │
│  Поиск (search)         │   │  Display Network          │
│  Smart Bannners         │   │  YouTube                  │
│       │                 │   │        │                  │
│  Marilyn / eLama        │   │  Smart Bidding (native)   │
│  bid rules engine       │   │        │                  │
│  (CPA, ROAS, position)  │   │        │                  │
└─────────────────────────┘   └──────────────────────────┘
         │                              │
         └──────────────┬───────────────┘
                        ▼
               Alytics / OWOX BI
               (cross-platform attribution)
               Multi-touch: first, last, linear,
               time-decay, data-driven models
                        │
                        ▼
               amoCRM / Bitrix24
               (lead pipeline + deal stages)
                        │
            ┌───────────┴───────────┐
            ▼                       ▼
   Offline conversion          CoMagic / Calltouch
   upload → Директ             (call tracking → source attr.)
   auto-strategy                         │
            │                            ▼
            └────────────►  Alytics unified dashboard
                            (ROAS by channel, by day, by segment)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Marilyn (bid mgmt, up to $15K spend) | $200–$400/month (2026) |
| eLama (alternative, $150–350) | $150–$350/month (2026) |
| Alytics (attribution) | $100–$200/month (2026) |
| K50:Feed | $50–$150/month (2026) |
| CoMagic / Calltouch (call tracking) | $80–$200/month (2026) |
| **Total tooling** | **$430–$1,100/month (2026)** |

### Pros
- Full RU+СНГ market coverage: Яндекс typically captures 60-65% of Russian search; Google captures ~25-30%
- Marilyn's rule-based bidding handles Yandex auto-strategies and manual bid rules simultaneously
- Alytics cross-platform attribution reveals true incremental value of each channel
- K50:Feed auto-generates dynamic ads from product catalog (price updates, stock status)
- CoMagic resolves call attribution — critical for Russian B2B where phone leads dominate
- amoCRM + Bitrix24 deeply integrated with Russian business workflows

### Cons
- Requires Russian-language tooling expertise; English-only teams struggle with Marilyn/K50 UI
- Data sovereignty concerns: all platforms store data in Russia (relevant for non-RU companies)
- Alytics setup is complex (~3 weeks to configure accurate cross-platform attribution)
- Google Ads performance in Russia has been degraded since 2022 (limited targeting, reduced audience data)
- Cost stack grows quickly with spend: Marilyn pricing scales with managed spend

### Not for
Non-Russian-market businesses; teams without Russian-language PPC expertise; companies under Western sanctions that restrict Yandex usage

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 8/10 | Full-funnel coverage of RU market |
| Cost Efficiency | 7/10 | Reasonable for RU market dominance achieved |
| Time-to-Deploy | 5/10 | 3–5 weeks for full attribution setup |
| Scalability | 7/10 | Handles mid-market volumes well |
| Automation Depth | 8/10 | Marilyn + K50 cover 80%+ of repetitive tasks |
| Attribution Fidelity | 8/10 | Alytics + CoMagic gives strong cross-channel signal |

---

## Variant 3 — Enterprise Marin/Skai/Optmyzr

**Name:** Enterprise Marin / Skai / Optmyzr Cross-Platform Bid Management  
**Best for:** Enterprises and agencies managing $50K–$2M+/month across Google, Microsoft, Amazon Ads, and Meta with BI reporting requirements and compliance mandates

### Stack

| Layer | Tool |
|-------|------|
| Search (Global) | Google Ads + Microsoft Advertising |
| Social/Display | Meta Ads, LinkedIn Ads |
| Retail Media | Amazon Ads, Criteo |
| Bid Management | Skai (formerly Kenshoo) or Marin Software |
| Supplementary Optimization | Optmyzr (quality score, PPC audit, rule engine) |
| Feed Management | Feedonomics or DataFeedWatch |
| Attribution | Rockerbox or Northbeam (MTA) + GA4 |
| BI / Reporting | BigQuery + Looker (Google Cloud) or Tableau |
| CRM | Salesforce + Salesforce Advertising Studio |
| Tag Management | Google Tag Manager + server-side tagging (GTM SS) |

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│  AD PLATFORMS                                                    │
│                                                                  │
│  Google Ads ──┐                                                  │
│  Microsoft ───┤                                                  │
│  Meta Ads ────┼──► Skai / Marin Software                        │
│  Amazon Ads ──┤    (unified bid management engine)               │
│  LinkedIn ────┘    ├── Portfolio bidding (cross-platform ROAS)   │
│                    ├── Automated budget allocation               │
│                    ├── Algorithmic bid adjustments               │
│                    └── Audience sync (cross-platform lists)      │
└──────────────────────────────────────────────────────────────────┘
         │
         ▼
   Feedonomics / DataFeedWatch
   (product feed: 100K+ SKUs, auto-optimization,
    channel-specific transformations, price/stock sync)
         │
         ▼
   Server-Side GTM (Google Cloud Run)
   (first-party conversion events, cookie-resilient)
         │
         ▼
   Rockerbox / Northbeam
   (multi-touch attribution, incrementality testing,
    media mix modeling with holdout groups)
         │
         ▼
   BigQuery (data warehouse)
   ├── Raw platform API data (hourly pull)
   ├── CRM deal stage data (Salesforce connector)
   ├── Offline conversion data (Salesforce → GCLID match)
   └── Attribution model outputs
         │
         ▼
   Looker / Tableau (BI dashboards)
   (executive ROAS report, channel mix, incremental CPA,
    budget pacing, anomaly detection alerts)
         │
         ▼
   Salesforce CRM
   (revenue attribution by campaign, LTV by source,
    deal-stage → bid signal feedback loop)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Skai platform fee (% of spend, min $3K) | $3,000–$15,000/month (2026) |
| Optmyzr (supplementary) | $500–$2,000/month (2026) |
| Feedonomics (large catalog) | $800–$3,000/month (2026) |
| Rockerbox / Northbeam (attribution) | $1,500–$5,000/month (2026) |
| BigQuery + Looker (GCP) | $500–$2,000/month (2026) |
| Server-side GTM (Cloud Run) | $100–$500/month (2026) |
| **Total tooling** | **$6,400–$27,500/month (2026)** |

### Pros
- True cross-platform portfolio bidding: Skai can shift budgets in real-time between Google, Meta, Amazon based on incremental ROAS signals
- Feedonomics handles 1M+ SKU catalogs with automated price/stock/title optimization per channel
- Server-side tagging eliminates iOS 14.5+ and cookie-blocking attribution losses
- Northbeam incrementality testing reveals true causal impact (not correlation) of each channel
- BigQuery + Looker provides institutional-grade auditability and executive reporting
- Salesforce feedback loop enables revenue-weighted bidding (bid to LTV, not just lead)

### Cons
- Extremely expensive: tooling alone can exceed 5-10% of ad spend at lower spend volumes
- Requires dedicated PPC engineers and BI analysts (3–5 person team minimum)
- Skai/Marin onboarding is 6–12 weeks with professional services engagement
- Platform lock-in: migrating off Skai requires rebuilding all bid algorithms and audience syncs
- Overkill for budgets under $50K/month

### Not for
SMBs, solo founders, single-platform accounts, or teams without dedicated PPC engineering resources

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 9/10 | Portfolio bidding + incrementality testing = best-in-class |
| Cost Efficiency | 4/10 | High absolute cost; good ROI only at $200K+/month spend |
| Time-to-Deploy | 2/10 | 6–12 weeks setup |
| Scalability | 10/10 | Built for enterprise-scale |
| Automation Depth | 9/10 | 90%+ of repetitive work automated |
| Attribution Fidelity | 10/10 | Server-side + MTA + incrementality = best possible |

---

## Variant 4 — PMax-First E-commerce

**Name:** PMax-First E-commerce (Google-Native Full-Funnel)  
**Best for:** E-commerce brands with $5K–$200K/month spend on Google-primary markets; especially effective for fashion, electronics, home goods, and FMCG with structured product catalogs

### Stack

| Layer | Tool |
|-------|------|
| Primary Channel | Google Performance Max (PMax) |
| Feed Management | Google Merchant Center + Feedgen (open source, AI-powered) |
| Feed Optimization | DataFeedWatch or Channable |
| Analytics | Google Analytics 4 (enhanced conversions + server-side) |
| Attribution | GA4 Data-Driven Attribution + Google Ads conversion import |
| Supplementary | Optmyzr (PMax insight scripts, search term harvesting) |
| CRM | Klaviyo (e-commerce) or HubSpot |
| Reporting | Looker Studio + GA4 custom funnels |
| Microsoft | Not primary (optional Merchant Center import) |
| Yandex | Not included |

### Data-Flow Diagram

```
PRODUCT CATALOG (ERP / Shopify / WooCommerce)
         │
         ▼
   DataFeedWatch / Channable
   (title optimization, GTIN enrichment,
    custom labels for margin tiers, seasonal flags)
         │
         ▼
   Google Merchant Center
   (approved feed: title, description, price, stock,
    shipping, ratings, promotions)
         │
         ▼
   Performance Max Campaigns
   ├── Asset groups (image, video, headline, description)
   ├── Audience signals (customer lists, in-market segments)
   ├── tROAS bid strategy (per product group)
   └── Product partitions (by custom label: margin tier)
         │
         ▼
   Google Ads Conversion Tracking
   ├── Enhanced Conversions (email hash matching)
   ├── Server-side conversion API (GA4 → Measurement Protocol)
   └── Offline conversion import (CRM deal stages)
         │
         ▼
   GA4 Data-Driven Attribution
   (Shapley value model across PMax asset groups)
         │
         ▼
   Optmyzr PMax Scripts
   (asset performance reporting, low-performing asset pause,
    search term insight extraction — workaround for PMax opacity)
         │
         ▼
   Looker Studio Dashboard
   (ROAS by product group, by margin tier, by asset group,
    budget pacing, new vs returning customer split)
```

### Monthly Cost

| Item | Cost |
|------|------|
| DataFeedWatch (up to 100K products) | $150–$400/month (2026) |
| Optmyzr (PMax scripts + audit) | $200–$600/month (2026) |
| GA4 (free tier) | $0 (2026) |
| Looker Studio | $0 (2026) |
| Server-side GTM (Cloud Run) | $50–$200/month (2026) |
| **Total tooling** | **$400–$1,200/month (2026)** |

### Pros
- PMax campaigns consistently deliver 15–25% higher conversion volume vs. equivalent standard Shopping spend in 2025–2026 benchmarks
- Google's AI has full access to Search, Shopping, Display, YouTube, Gmail, Maps simultaneously — true full-funnel from single campaign type
- Enhanced conversions close the iOS/Safari attribution gap significantly
- Feedgen (open source, Claude API-powered) auto-generates optimized product titles at $0.002/product vs. $0.05+ for manual
- Margin-tier custom labels enable tROAS stratification: push high-margin SKUs harder, protect low-margin SKUs
- Low management overhead: 3–5 hours/week once feed pipeline is stable

### Cons
- PMax is a black box: Google does not expose keyword-level performance, placement details, or audience split data
- Requires structured product feed — works poorly for service businesses or custom/bespoke products
- Cannot exclude specific placements or search terms within PMax (major brand-safety risk for sensitive categories)
- Optmyzr workarounds for PMax search term insight are partial — Google limits what's extractable
- Heavy dependence on a single platform (Google) creates concentration risk

### Not for
Service businesses without product catalogs; brands with strict brand-safety requirements needing placement exclusions; businesses with low Google Ads market share (Russia, China)

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 9/10 | PMax + tROAS per margin tier = near-optimal |
| Cost Efficiency | 8/10 | Low tooling cost relative to performance gain |
| Time-to-Deploy | 7/10 | 2–3 weeks (feed setup is the bottleneck) |
| Scalability | 8/10 | Handles large catalogs well; diminishing returns past 3–5 campaigns |
| Automation Depth | 9/10 | Google's AI handles bidding, creative, audience, placement |
| Attribution Fidelity | 8/10 | Enhanced conversions + server-side = strong; DDA model is good |

---

## Variant 5 — Revealbot Meta+Google Hybrid

**Name:** Revealbot Meta+Google Hybrid (Performance-First Small Team)  
**Best for:** DTC brands, apps, and subscription SaaS with $3K–$50K/month spend split across Meta and Google; teams of 1–3 marketers who need automation without engineering

### Stack

| Layer | Tool |
|-------|------|
| Search | Google Ads |
| Social/Display | Meta Ads (Facebook + Instagram) |
| Automation Layer | Revealbot (rule engine + bulk operations) |
| Creative Testing | Revealbot A/B + Meta Advantage+ Creative |
| Feed Management | Revealbot catalog sync or Channable |
| Analytics | GA4 + Meta Pixel + Conversions API |
| Attribution | Northbeam Lite or Triple Whale (DTC-focused) |
| CRM | Klaviyo (e-commerce) or HubSpot |
| Reporting | Revealbot reporting + Looker Studio |
| Microsoft | Not included |
| Yandex | Not included |

### Data-Flow Diagram

```
┌─────────────────────────┐   ┌──────────────────────────┐
│   META ADS              │   │   GOOGLE ADS              │
│                         │   │                           │
│  Advantage+ Shopping    │   │  PMax + Search            │
│  Broad targeting        │   │  Branded + Generic        │
│       │                 │   │        │                  │
│       │                 │   │        │                  │
└─────────────────────────┘   └──────────────────────────┘
         │                              │
         └──────────────┬───────────────┘
                        ▼
               Revealbot Rule Engine
               ├── Pause underperforming ads (CTR/CPA threshold)
               ├── Scale winning ad sets (ROAS > X → budget +20%)
               ├── Rotate creative (engagement score decay)
               ├── Dayparting automation (bid/budget by hour)
               └── Anomaly alerts (spend spike, CPA surge)
                        │
                        ▼
               Meta Conversions API
               + GA4 Measurement Protocol
               (server-side events: purchase, add-to-cart,
                lead, subscribe — bypasses ad blockers)
                        │
                        ▼
               Triple Whale / Northbeam Lite
               (blended MER: Meta + Google combined ROAS,
                new customer acquisition cost,
                payback period by cohort)
                        │
                        ▼
               Revealbot Reporting Dashboard
               + Looker Studio (weekly executive view)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Revealbot (up to $30K managed spend) | $200–$500/month (2026) |
| Triple Whale (DTC analytics) | $300–$600/month (2026) |
| Channable (feed, optional) | $100–$250/month (2026) |
| **Total tooling** | **$600–$1,350/month (2026)** |

### Pros
- Revealbot's rule engine covers 90% of routine bid/budget/creative automation without code
- Triple Whale's blended MER (marketing efficiency ratio) solves the Google/Meta attribution war — one number for total performance
- Meta Conversions API + GA4 server events dramatically improve post-iOS 14.5 attribution
- Creative rotation automation prevents ad fatigue without manual monitoring
- Revealbot bulk operations allow 100+ ad set changes in minutes
- Low barrier to entry: non-technical marketers can configure rules via UI

### Cons
- Revealbot rules are reactive (threshold-based), not predictive — Smart Bidding equivalents have higher ceiling
- Triple Whale is DTC-focused; weak for B2B or long-sales-cycle businesses
- No cross-platform budget optimization at the portfolio level (Meta and Google are separately managed)
- Creative fatigue detection is basic compared to dedicated creative analytics tools (Motion, MadKudu)
- No Yandex or Microsoft support

### Not for
B2B lead gen, enterprise accounts, businesses in Russian/СНГ markets, accounts needing keyword-level control

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 7/10 | Good automation; limited cross-platform optimization |
| Cost Efficiency | 7/10 | Reasonable for DTC use case |
| Time-to-Deploy | 8/10 | 1–2 weeks |
| Scalability | 6/10 | Handles mid-market; struggles at agency scale |
| Automation Depth | 7/10 | Rule-based automation is solid but not ML-driven |
| Attribution Fidelity | 7/10 | Triple Whale blended MER is pragmatic; not statistically rigorous |

---

## Variant 6 — Yandex-Only 🇷🇺 "In-House Pro"

**Name:** Yandex-Only In-House Pro (Директ Коммандер + K50 + Marilyn + Smartis)  
**Best for:** Russian businesses with 100% domestic market focus; lead-gen, automotive, real estate, retail, and service businesses spending $5K–$100K/month exclusively in Яндекс экосистема

### Stack

| Layer | Tool |
|-------|------|
| Search | Яндекс.Директ (Поиск + РСЯ) |
| Bulk Editing | Директ Коммандер (desktop app, free) |
| Bid Management | Marilyn (marilyn.ru) |
| Dynamic Ads | K50:Generator (rules-based dynamic ad creation) |
| Feed Optimization | K50:Feed |
| Analytics | Яндекс.Метрика + Яндекс.DataLens |
| Attribution | Smartis (CRM-to-ad attribution) or CoMagic |
| Call Tracking | CoMagic или Calltouch |
| CRM | amoCRM + Bitrix24 |
| Reporting | Яндекс.DataLens (free) |

### Data-Flow Diagram

```
BUSINESS DATA SOURCES
├── amoCRM (leads, deal stages, revenue)
├── Bitrix24 (if used, same signals)
└── CoMagic (call recordings, call-to-lead attribution)
         │
         ▼
   Smartis Attribution Platform
   (cross-channel touchpoint mapping,
    offline conversion attribution,
    LTV cohort analysis by Yandex campaign)
         │
         ▼
┌──────────────────────────────────────────────────────┐
│  ЯНДЕКС.ДИРЕКТ                                       │
│                                                      │
│  Поиск (Search)          РСЯ (Display/RTB)           │
│  ├── Фраз. ключи         ├── Auto-targeting          │
│  ├── ДО-7 / ДО-15        ├── Smart banners (feed)    │
│  └── Ретаргетинг         └── Video ads               │
│                                                      │
│  K50:Generator                                       │
│  (dynamic ads from product catalog:                  │
│   title = {category} + {city} + {price},             │
│   auto-pause on out-of-stock)                        │
│                                                      │
│  Marilyn bid rules:                                  │
│  ├── CPA-based position management                   │
│  ├── Daypart bid multipliers                         │
│  ├── Device bid adjustment (mobile -20%)             │
│  └── Auto-strategy override (manual CPC rules)       │
└──────────────────────────────────────────────────────┘
         │
         ▼
   Директ Коммандер
   (mass keyword upload, ad copy editing,
    negative keyword management at scale)
         │
         ▼
   Яндекс.Метрика
   (session recording, funnel visualization,
    goal completion → Direktt auto-strategy signal)
         │
         ▼
   Яндекс.DataLens (free BI)
   (ROAS by campaign, CPA by keyword group,
    call vs form lead split, geography heatmap)
         │
         ▼
   Smartis → Marilyn feedback loop
   (CRM deal status → bid rule update:
    pause keywords producing only unqualified leads)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Marilyn (bid management) | $200–$600/month (2026) |
| K50 Generator + Feed | $150–$400/month (2026) |
| Smartis (attribution) | $150–$300/month (2026) |
| CoMagic (call tracking) | $80–$200/month (2026) |
| Яндекс.DataLens | $0 (2026) |
| Директ Коммандер | $0 (2026) |
| **Total tooling** | **$580–$1,500/month (2026)** |

### Pros
- Deepest possible integration with Yandex ecosystem — all tools natively speak Яндекс API
- Smartis provides revenue-weighted attribution back to specific Директ campaigns — rare capability in Russian market
- K50:Generator creates dynamic ads from catalogs at a fraction of manual copywriting cost
- CoMagic resolves phone call attribution — essential for Russian B2B and service sectors where 60%+ leads come by phone
- Яндекс.DataLens is a capable free BI tool — eliminates need for external dashboard spend
- Marilyn handles both managed CPC and auto-strategy oversight simultaneously

### Cons
- Zero coverage outside Yandex ecosystem (no Google, no programmatic, no social)
- Marilyn/K50 interfaces are Russian-only — not suitable for international teams
- Yandex has limited international advertiser support for non-Russian businesses
- Data sovereignty: all data stored in Russian jurisdiction
- Яндекс экосистема changes rapidly — tool integrations break on API updates

### Not for
Non-Russian-market businesses; international advertisers; businesses needing Google/Meta/LinkedIn coverage

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 8/10 | Deep Yandex optimization; excellent for RU market |
| Cost Efficiency | 8/10 | Competitive tooling costs for coverage delivered |
| Time-to-Deploy | 6/10 | 3–4 weeks for full Smartis attribution setup |
| Scalability | 7/10 | Handles large Директ accounts well |
| Automation Depth | 8/10 | Marilyn + K50 cover most automation needs |
| Attribution Fidelity | 8/10 | Smartis + CoMagic = strong call+CRM attribution |

---

## Variant 7 — Microsoft Advertising Bolt-On

**Name:** Microsoft Advertising Bolt-On (Google Primary + MSFT Extension)  
**Best for:** B2B SaaS, financial services, and enterprise software targeting decision-makers where Bing/LinkedIn Audience Network users represent disproportionate value; $5K–$80K/month total

### Stack

| Layer | Tool |
|-------|------|
| Primary Channel | Google Ads (Search + PMax) |
| Secondary Channel | Microsoft Advertising (Search + Audience Network) |
| Sync Layer | Microsoft Ads Google Import (free, built-in) |
| Bid Management | Revealbot or Optmyzr (both platforms) |
| Analytics | GA4 + Microsoft Clarity (free heatmaps) |
| Attribution | GA4 + UET (Universal Event Tracking) tag |
| Feed Management | Microsoft Merchant Center (auto-imported from Google MC) |
| CRM | HubSpot or Salesforce |
| Reporting | Looker Studio (MSFT Ads connector) |

### Data-Flow Diagram

```
GOOGLE ADS (Primary)
├── Search campaigns
├── Performance Max
└── Smart Bidding (native)
         │
         ▼
   Microsoft Ads Google Import
   (weekly auto-import: campaigns, ad groups,
    keywords, ads, extensions, negative keywords)
         │
         ▼
MICROSOFT ADVERTISING
├── Search (Bing, Yahoo, DuckDuckGo, AOL)
├── Audience Network (LinkedIn profile targeting)
├── Microsoft Shopping (auto-imported from Google MC)
└── Responsive Search Ads (auto-converted from Google RSA)
         │
         ▼
   Microsoft UET Tag
   (conversion tracking: same events as GA4)
         │
         ▼
   Optmyzr / Revealbot
   (bid rules applied to both platforms,
    quality score monitoring,
    budget pacing alerts)
         │
         ▼
   GA4 + Looker Studio
   (unified reporting: Google vs Microsoft vs
    blended CPA, impression share analysis)
         │
         ▼
   Microsoft Clarity (free)
   (session recording for landing page optimization,
    heatmaps, scroll depth — Microsoft's free Hotjar)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Microsoft Advertising platform | $0 (2026) |
| Microsoft Clarity | $0 (2026) |
| Optmyzr (both platforms) | $200–$500/month (2026) |
| Looker Studio | $0 (2026) |
| **Total tooling** | **$200–$500/month (2026)** |

### Pros
- Microsoft Search Network reaches ~33% of US desktop searches not covered by Google
- LinkedIn profile targeting on Microsoft Audience Network (industry, job title, company) — unavailable elsewhere at search intent cost
- Google Import means near-zero incremental setup effort (~2 hours to activate)
- Microsoft Advertising CPCs are 20–35% lower than Google for same keywords (2026 benchmarks)
- Microsoft Clarity provides free session recording — eliminates need for $50–200/month Hotjar/FullStory
- Microsoft Ads grants free $500 credit for new accounts (2026)

### Cons
- Microsoft volume is 10–20x lower than Google — incremental reach is significant but not dominant
- LinkedIn Audience Network targeting requires separate creative strategy (longer consideration cycle)
- Microsoft API is less mature than Google Ads API — some automation tools have limited Microsoft support
- Import sync creates structural coupling — Google errors propagate to Microsoft
- Attribution between Google and Microsoft requires careful deduplication (same users often appear in both)

### Not for
Consumer DTC brands (Microsoft skews professional/B2B), Russian-market businesses, accounts where Google coverage is already maximized

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 6/10 | Solid incremental reach; not transformative |
| Cost Efficiency | 9/10 | Very low incremental tooling cost |
| Time-to-Deploy | 9/10 | 1–2 hours via Google Import |
| Scalability | 6/10 | Scales with Google, not independently |
| Automation Depth | 6/10 | Limited by Microsoft API maturity |
| Attribution Fidelity | 6/10 | Deduplication is manual; cross-platform MTA needed |

---

## Variant 8 — AI Copy+Creative Pipeline

**Name:** AI Copy+Creative Pipeline (Claude 4.6 + DALL-E 3 + Google Ads A/B Rotation)  
**Best for:** Performance marketers with $2K–$30K/month spend who face creative fatigue as their primary constraint; e-commerce, apps, and content businesses needing high-velocity creative iteration

### Stack

| Layer | Tool |
|-------|------|
| Ad Copywriting | Claude claude-sonnet-4-6 (Anthropic API) |
| Image Generation | DALL-E 3 (OpenAI API) or Midjourney API (via Piapi) |
| Video Generation | RunwayML Gen-3 or Pika 2.1 |
| Creative Orchestration | n8n (self-hosted) or Make.com |
| Ad Platforms | Google Ads + Meta Ads |
| A/B Testing | Google Ads RSA rotation + Meta Advantage+ Creative |
| Analytics | GA4 + Meta Pixel |
| Attribution | GA4 Data-Driven + Triple Whale |
| Feed | Google Merchant Center (standard) |
| CRM | HubSpot |

### Data-Flow Diagram

```
PERFORMANCE DATA LAYER
├── GA4: best-performing headlines by CTR/CVR
├── Meta Ads: winning creative themes by ROAS
└── Search Console: high-intent query clusters
         │
         ▼
   Claude claude-sonnet-4-6 (Anthropic API)
   Input: top performers + brand guidelines + product info
   Output: 20 headline variants, 10 description variants,
           5 long-form ad copy variants per ad group
   Prompt library: stored in Notion / Airtable
         │
         ▼
   DALL-E 3 / Midjourney API
   Input: winning image themes + brand visual language
   Output: 10–20 image variants per creative theme
   (product shots, lifestyle, benefit-focused, text-overlay)
         │
         ▼
   RunwayML Gen-3
   Input: winning static creatives + motion brief
   Output: 6-second video ads for YouTube/Meta Stories
         │
         ▼
   n8n / Make.com Orchestration
   ├── Trigger: weekly creative performance review
   ├── Pull winners from GA4/Meta API
   ├── Generate new variants via Claude+DALL-E APIs
   ├── Upload to Google Ads RSA via Ads API
   ├── Upload to Meta via Marketing API
   └── Pause underperformers (CTR < 1% after 1K impressions)
         │
         ▼
   Google Ads RSA Rotation
   (Google's AI picks best headline combos automatically)
         │
         ▼
   Triple Whale / GA4 Attribution
   (creative ROAS tracking: which AI-generated theme wins)
         │
         ▼
   Weekly Report: human review of creative direction
   (AI generates but human approves themes)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Claude claude-sonnet-4-6 API (Anthropic) | $50–$200/month (2026) |
| DALL-E 3 API (OpenAI) | $30–$100/month (2026) |
| RunwayML Gen-3 | $50–$150/month (2026) |
| n8n (self-hosted) or Make.com | $20–$50/month (2026) |
| Piapi (Midjourney API) | $30–$80/month (2026) |
| **Total tooling** | **$180–$580/month (2026)** |

### Pros
- Creative velocity: generates 100+ ad variants per week at <$5 cost vs. $500+ for human copywriter
- Claude claude-sonnet-4-6 with structured prompts produces on-brand ad copy that respects character limits, emotional triggers, and CTA frameworks
- DALL-E 3 + n8n pipeline eliminates creative bottleneck as the primary scaling constraint
- Automated creative rotation based on performance data closes the feedback loop
- Enables testing creative hypotheses at 10x the speed of manual processes
- Low marginal cost: each new variant costs $0.05–0.20 in API calls

### Cons
- Requires engineering setup: n8n orchestration, API key management, prompt engineering
- AI-generated images require brand consistency guardrails — outputs can drift without strong style prompts
- Google Ads RSA limits (15 headlines, 4 descriptions) cap the ceiling of creative diversity
- Video generation quality from RunwayML is good but not studio-grade — unsuitable for premium brand contexts
- Attribution of creative performance (which AI theme won) requires custom tracking setup
- Human oversight needed for brand-safety review before upload

### Not for
Brands with strict visual identity standards requiring art-director approval; highly regulated industries (pharma, finance) where AI copy needs legal review; accounts where spend is too small to generate statistically significant creative test data

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 7/10 | High creative velocity = faster optimization cycles |
| Cost Efficiency | 9/10 | $200–$600/month for what would cost $5K+ in agency creative fees |
| Time-to-Deploy | 6/10 | 2–3 weeks for n8n pipeline setup |
| Scalability | 8/10 | API-based generation scales linearly |
| Automation Depth | 8/10 | Creative → upload → rotation fully automated |
| Attribution Fidelity | 6/10 | Creative-level attribution requires custom work |

---

## Variant 9 — Agency Multi-Client Stack

**Name:** Agency Multi-Client Stack (Optmyzr + Acquisio + BigQuery + Looker Studio Whitelabel)  
**Best for:** PPC agencies managing 20–200+ client accounts totaling $200K+/month; need client-level isolation, whitelabel reporting, automated QA, and scalable account management

### Stack

| Layer | Tool |
|-------|------|
| Account Management | Optmyzr (PPC audit, rule templates, bulk operations) |
| Bid Management | Acquisio or Optmyzr Smart Bidding |
| Cross-Platform | Google Ads + Microsoft Ads + Meta Ads + Amazon Ads |
| Feed Management | Feedonomics (multi-client, multi-channel) |
| Data Pipeline | Google Ads API + Meta Graph API → BigQuery |
| BI / Reporting | Looker Studio (whitelabel client dashboards) |
| Attribution | GA4 per client + server-side GTM |
| CRM | Agency HubSpot + per-client CRM connector |
| Client Reporting | Optmyzr client report + Looker Studio whitelabel |
| Collaboration | Linear (task tracking) + Notion (SOPs) |

### Data-Flow Diagram

```
PER-CLIENT AD ACCOUNTS (20–200+)
├── Google Ads API
├── Microsoft Ads API
├── Meta Graph API
└── Amazon Ads API
         │
         ▼
   BigQuery Data Warehouse (shared, multi-tenant)
   ├── Table prefix per client: client_001_*, client_002_*
   ├── Hourly API pulls via scheduled Cloud Functions
   ├── Aggregated cross-platform spend, conversions, ROAS
   └── Anomaly detection: CPA spike, budget overrun, CTR drop
         │
         ▼
   Optmyzr
   ├── Account Audit (Quality Score, ad copy freshness,
   │   negative keyword conflicts, structure issues)
   ├── Rule Templates (reusable across all clients:
   │   "pause keywords with >20 clicks and 0 conversions")
   ├── PPC Investigator (root cause: why CPA increased)
   └── Scheduled optimization tasks (per client, per account)
         │
         ▼
   Acquisio (bid management at scale)
   (ML bid algorithms per account, budget optimizer,
    cross-client budget pacing and reallocation)
         │
         ▼
   Feedonomics (feed management, multi-client)
   (channel-specific feed transformations per client,
    price/stock sync, title optimization)
         │
         ▼
   Looker Studio (whitelabel dashboards)
   ├── Client-facing: ROAS, CPA, conversions, spend
   ├── Agency-internal: profitability by account, team workload
   └── Executive: portfolio ROAS, at-risk accounts, growth
         │
         ▼
   Optmyzr Client Report (automated PDF/email)
   (weekly PDF sent to client: performance vs goals,
    actions taken, recommendations, next week plan)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Optmyzr (agency tier, 50+ accounts) | $1,500–$4,000/month (2026) |
| Acquisio (bid mgmt, % of managed spend) | $2,000–$8,000/month (2026) |
| Feedonomics (multi-client) | $800–$3,000/month (2026) |
| BigQuery + Cloud Functions (GCP) | $300–$1,000/month (2026) |
| Looker Studio Pro (whitelabel) | $0–$200/month (2026) |
| **Total tooling** | **$4,600–$16,200/month (2026)** |

### Pros
- Optmyzr's rule template library enables "one rule → all clients" efficiency — new client onboarding in hours not days
- Acquisio's ML bidding is trained on agency-wide signal pool, not just single-account data — better models
- BigQuery multi-tenant architecture gives full data ownership and custom attribution modeling
- Whitelabel Looker Studio reports with client's logo and brand colors — no expensive proprietary reporting tools
- Automated PDF reports eliminate 5–10 hours/week per account manager in manual reporting
- Feedonomics handles 1M+ SKUs across 20+ channels — truly scalable for large e-commerce clients

### Cons
- High fixed cost base: $5K–$16K/month before any ad spend
- Acquisio and Optmyzr have some feature overlap — requires clear division of responsibility
- BigQuery + Cloud Functions setup requires data engineering skills (2–4 week project)
- Feedonomics pricing grows with catalog size — large e-commerce clients are expensive
- Client data isolation in BigQuery requires careful IAM configuration to prevent cross-client data leakage

### Not for
Single-brand in-house teams; SMB accounts with <$5K/month spend; teams without data engineering resources

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 8/10 | Cross-account ML training + portfolio optimization |
| Cost Efficiency | 5/10 | High absolute cost; amortizes well across many clients |
| Time-to-Deploy | 3/10 | 4–8 weeks full setup |
| Scalability | 10/10 | Designed for hundreds of accounts |
| Automation Depth | 9/10 | Automated audits, bids, reports, and alerts |
| Attribution Fidelity | 8/10 | Per-client server-side tagging + BigQuery custom models |

---

## Variant 10 — Ultra-Budget Student SaaS

**Name:** Ultra-Budget Student SaaS ($0 Tooling, Google Ads Editor + Free Scripts + GA4)  
**Best for:** Student projects, pre-revenue SaaS, micro-bootstrappers, and validating-stage startups with $200–$2K/month spend who cannot justify any tooling spend

### Stack

| Layer | Tool |
|-------|------|
| Campaign Management | Google Ads Editor (free desktop app) |
| Bid Management | Google Smart Bidding (native, free) |
| Scripting | Google Ads Scripts library (free, community-maintained) |
| Analytics | Google Analytics 4 (free) |
| Feed | Google Merchant Center (free) + manual Google Sheets feed |
| Attribution | GA4 → Google Ads conversion import |
| Reporting | Looker Studio (free) + GA4 dashboards |
| CRM | HubSpot Free or Notion CRM template |
| A/B Testing | Google Ads RSA rotation (native) |
| Microsoft | Not included |
| Yandex | Not included |

### Data-Flow Diagram

```
HUMAN DECISION LAYER
(solo founder / student: 3–5 hours/week)
         │
         ▼
   Google Ads Editor (free desktop)
   (bulk keyword upload from CSV,
    copy-paste campaign templates,
    offline editing then bulk upload)
         │
         ▼
   Google Ads (live account)
   ├── Smart Bidding: Maximize Conversions
   │   (upgrade to tCPA after 30+ conversions)
   ├── RSA (3–5 headlines, human-written)
   ├── Negative keyword list (shared, manually maintained)
   └── Remarketing lists from GA4 audiences
         │
         ▼
   Free Google Ads Scripts (community library)
   ├── account-anomaly-detector.js (email alert on CPA spike)
   ├── search-query-report.js (weekly search term to Sheets)
   ├── budget-utilization.js (daily pacing report)
   └── quality-score-tracker.js (weekly QS log to Sheets)
         │
         ▼
   Google Analytics 4 (free)
   ├── Goal tracking: sign-up, trial, paid conversion
   ├── Enhanced Measurement (scroll, outbound clicks)
   └── Audience export → Google Ads (remarketing)
         │
         ▼
   GA4 → Google Ads Conversion Import
   (Goals as conversions; no server-side needed)
         │
         ▼
   Looker Studio (free)
   (1-page dashboard: daily spend, CPA, conversions,
    campaign comparison, search term trends)
```

### Monthly Cost

| Item | Cost |
|------|------|
| Google Ads Editor | $0 (2026) |
| Google Ads Smart Bidding | $0 (2026) |
| Google Ads Scripts (community) | $0 (2026) |
| Google Analytics 4 | $0 (2026) |
| Google Merchant Center | $0 (2026) |
| Looker Studio | $0 (2026) |
| HubSpot Free CRM | $0 (2026) |
| **Total tooling** | **$0/month (2026)** |

### Pros
- Absolute zero tooling cost — every dollar goes to ad spend
- Google Ads Editor handles bulk operations that would otherwise require Scripts knowledge
- Smart Bidding algorithms access the same optimization signals as paid bid management tools
- Community Scripts are battle-tested (millions of accounts), regularly updated, free to deploy
- Looker Studio free tier is genuinely capable for single-account reporting
- GA4 free tier handles millions of events without cost

### Cons
- No automation for creative refresh — relies on manual RSA management
- No cross-platform visibility (single-channel only)
- Community Scripts require JavaScript familiarity for customization
- No feed optimization layer — manual Sheets feed breaks easily
- Reporting is manual: search term mining requires weekly script review
- Smart Bidding requires 30–50 conversions/month to function well — insufficient signal at very low spend
- No anomaly resolution automation — only alerts; human must act

### Not for
Growing businesses past $5K/month spend, teams needing cross-platform management, e-commerce with catalogs >500 SKUs, businesses where 2–4 hours/week management time is not available

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 5/10 | Smart Bidding is good; no amplification layer |
| Cost Efficiency | 10/10 | $0 tooling — perfect for validation stage |
| Time-to-Deploy | 10/10 | Hours to live |
| Scalability | 2/10 | Breaks quickly as account grows |
| Automation Depth | 4/10 | Scripts cover monitoring; no creative/feed automation |
| Attribution Fidelity | 4/10 | GA4 only; no offline conversions; no server-side |

---

## Variant 11 — B2B LinkedIn+Google Ads Hybrid

**Name:** B2B LinkedIn + Google Ads Hybrid (LinkedIn Ads API + Google Search for Branded + HubSpot CRM)  
**Best for:** B2B SaaS, professional services, consulting, and enterprise software with $5K–$60K/month targeting ICP by job title / company size / industry where LinkedIn's professional graph is the targeting layer and Google Ads captures intent

### Stack

| Layer | Tool |
|-------|------|
| Intent Capture | Google Ads (Search: branded + competitor + category) |
| Audience Targeting | LinkedIn Ads (Sponsored Content, InMail, Lead Gen Forms) |
| ABM Layer | Demandbase or 6sense (account-based signal enrichment) |
| Bid Management | LinkedIn Campaign Manager (native) + Optmyzr (Google) |
| Attribution | HubSpot multi-touch attribution + LinkedIn Insight Tag |
| Analytics | GA4 + LinkedIn Analytics |
| CRM | HubSpot (native LinkedIn integration) |
| Feed / Content | Content calendar (Notion) + LinkedIn Document Ads |
| Reporting | HubSpot Revenue Attribution Report + Looker Studio |
| Microsoft Ads | LinkedIn Audience Network (extension of LinkedIn targeting) |

### Data-Flow Diagram

```
ICP DEFINITION (Ideal Customer Profile)
├── Job title: VP Marketing, Head of Growth, CTO
├── Company size: 50–5,000 employees
├── Industry: SaaS, FinTech, E-commerce, Professional Services
└── Company list: accounts from HubSpot CRM pipeline
         │
         ▼
┌───────────────────────┐   ┌─────────────────────────┐
│  LINKEDIN ADS         │   │  GOOGLE ADS              │
│                       │   │                          │
│  Sponsored Content    │   │  Brand Search:           │
│  (Thought Leadership, │   │  "[brand] pricing"       │
│   Case Studies)       │   │  "[brand] vs competitor" │
│                       │   │                          │
│  InMail               │   │  Category Search:        │
│  (personalized outreach│   │  "best [category] tool"  │
│   to matched ICP)     │   │  "[use case] software"   │
│                       │   │                          │
│  Lead Gen Forms       │   │  Competitor Search:      │
│  (in-LinkedIn,        │   │  "[competitor] alternative│
│   no landing page)    │   │  "[competitor] pricing"  │
│                       │   │                          │
│  Document Ads         │   │  Remarketing:            │
│  (gated content)      │   │  (LinkedIn visitors +    │
│                       │   │   GA4 audiences)         │
└───────────────────────┘   └─────────────────────────┘
         │                              │
         └──────────────┬───────────────┘
                        ▼
               HubSpot CRM
               ├── LinkedIn Lead Gen Form → contact auto-created
               ├── Google Ads conversion → HubSpot deal
               ├── Multi-touch attribution:
               │   LI Sponsored (awareness) →
               │   Google Search (intent) →
               │   LI InMail (decision) →
               │   LI Lead Form (conversion)
               └── Revenue attribution by channel
                        │
                        ▼
               6sense / Demandbase (ABM layer)
               (account scoring: intent signals,
                technographic match, buying stage prediction)
                        │
                        ▼
               HubSpot Revenue Attribution Report
               + Looker Studio (pipeline by source,
                 CAC by channel, LTV by ICP segment)
```

### Monthly Cost

| Item | Cost |
|------|------|
| LinkedIn Ads (CPL typically $50–$200) | Variable (ad spend) |
| HubSpot Professional | $800–$1,600/month (2026) |
| Optmyzr (Google Ads optimization) | $200–$500/month (2026) |
| 6sense or Demandbase (ABM) | $1,500–$5,000/month (2026) |
| LinkedIn Insight Tag | $0 (2026) |
| **Total tooling** | **$2,500–$7,100/month (2026)** |

### Pros
- LinkedIn's professional graph (job title × company × industry × seniority) enables ICP targeting unavailable on any other platform
- Google Ads branded/competitor search captures high-intent buyers already in consideration — perfect complement to LinkedIn awareness
- HubSpot native LinkedIn integration auto-creates contacts from Lead Gen Forms with zero friction
- Multi-touch attribution in HubSpot reveals the LI→Google pipeline pattern: LinkedIn builds awareness, Google captures intent
- ABM platforms (6sense/Demandbase) score accounts by AI-predicted buying intent — focus spend on in-market accounts
- Document Ads generate qualified leads for gated content at $30–$80 CPL (below industry average)

### Cons
- LinkedIn CPCs are the highest of any ad platform: $8–$25/click for professional audiences
- Requires strong content production capability (thought leadership, case studies, guides)
- ABM platforms (6sense/Demandbase) are expensive — justified only for $5K+ deal sizes
- Long attribution windows (30–90 day cycles) make short-term optimization difficult
- LinkedIn's reporting is less granular than Google Ads — limited keyword-level equivalent

### Not for
DTC / consumer brands; companies with ACV < $5K; markets where LinkedIn penetration is low (Russia, Southeast Asia); businesses without content production resources

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 7/10 | High when ICP targeting is precise; low volume |
| Cost Efficiency | 5/10 | High LinkedIn CPCs; ABM tools are expensive |
| Time-to-Deploy | 6/10 | 2–3 weeks setup |
| Scalability | 6/10 | LinkedIn volume caps quickly per ICP segment |
| Automation Depth | 6/10 | Limited bid automation on LinkedIn; Google is automated |
| Attribution Fidelity | 8/10 | HubSpot multi-touch + ABM scoring = strong B2B attribution |

---

## Variant 12 — DSP-Programmatic + PPC Hybrid

**Name:** DSP-Programmatic + PPC Hybrid (DV360 Upper-Funnel + Google Ads Lower-Funnel)  
**Best for:** Brands with $30K–$500K/month seeking full-funnel measurement from awareness to conversion; retail, travel, finance, and automotive with audience-first marketing strategies

### Stack

| Layer | Tool |
|-------|------|
| Awareness / Upper-Funnel | DV360 (Display & Video 360) — programmatic display, video, CTV |
| Consideration / Mid-Funnel | YouTube Ads (via DV360) + Discovery/Demand Gen (Google Ads) |
| Intent / Lower-Funnel | Google Ads (Search, Shopping, PMax) |
| Microsoft Extension | Microsoft Advertising (search intent capture) |
| Data Layer | Google Audience Center (1P data activation) |
| Feed Management | Feedonomics |
| Attribution | Campaign Manager 360 (CM360) — floodlight tags cross-stack |
| Analytics | GA4 + BigQuery |
| CRM | Salesforce + Salesforce Audience Studio |
| Reporting | Looker (GCP) + CM360 cross-channel reports |
| Bid Management | DV360 (programmatic auction algorithms) + Google Smart Bidding |

### Data-Flow Diagram

```
1P DATA ACTIVATION (First-Party Data Foundation)
├── CRM customer list (email hashed) → Google Audience Center
├── Site visitor segments (GA4 audiences) → DV360
├── Purchase history → lookalike model (Google's Similar Audiences)
└── Suppression lists (existing customers for prospecting)
         │
         ▼
┌──────────────────────────────────────────────────────────────┐
│  DV360 (UPPER + MID FUNNEL)                                  │
│                                                              │
│  Programmatic Display (brand building, reach)                │
│  ├── Private Marketplace deals (premium inventory)           │
│  ├── Open Exchange (broad reach)                             │
│  └── Audience targeting: affinity, in-market, lookalike      │
│                                                              │
│  YouTube (TrueView InStream + Bumper Ads)                    │
│  ├── Non-skippable 15-sec (awareness)                        │
│  ├── Skippable 30-sec (consideration)                        │
│  └── 6-sec bumper (frequency/recall)                         │
│                                                              │
│  Connected TV (CTV) via DV360                                │
│  (streaming platforms, addressable TV)                       │
└──────────────────────────────────────────────────────────────┘
         │
         ▼ (audience signal: users who saw upper-funnel ads)
┌──────────────────────────────────────────────────────────────┐
│  GOOGLE ADS (LOWER FUNNEL)                                   │
│                                                              │
│  Demand Gen (YouTube + Gmail + Discover mid-funnel)          │
│  Search (branded + category + competitor keywords)           │
│  Performance Max (conversion-focused, tROAS)                 │
│  Shopping (product-specific intent capture)                  │
└──────────────────────────────────────────────────────────────┘
         │
         ▼
   Campaign Manager 360 (CM360)
   (cross-stack Floodlight tags: single truth for
    view-through, click-through, cross-device attribution)
   View-through window: 7 days
   Click-through window: 30 days
         │
         ▼
   BigQuery (unified data warehouse)
   ├── DV360 impression logs (user-level, if 1P consent)
   ├── Google Ads conversion data
   ├── CRM revenue data (Salesforce connector)
   └── Media Mix Modeling (Google Meridian, open-source)
         │
         ▼
   Google Meridian (open-source MMM)
   (Bayesian media mix model: true incrementality of
    DV360 upper-funnel vs Google Ads lower-funnel,
    optimal budget split recommendation)
         │
         ▼
   Looker Dashboard
   (full-funnel ROAS: CPM → CPC → CPA → LTV,
    reach/frequency curves, attribution overlap,
    budget allocation recommendations)
```

### Monthly Cost

| Item | Cost |
|------|------|
| DV360 platform fee (% of media, ~5–10%) | $1,500–$10,000/month (2026) |
| Campaign Manager 360 | $500–$2,000/month (2026) |
| Feedonomics | $800–$2,000/month (2026) |
| BigQuery + GCP | $500–$2,000/month (2026) |
| Google Meridian (self-hosted, open-source) | $0–$500/month (2026) |
| Looker (GCP) | $500–$2,000/month (2026) |
| **Total tooling** | **$3,800–$18,500/month (2026)** |

### Pros
- DV360 programmatic + Google Ads creates a true full-funnel architecture — upper-funnel brand building feeds lower-funnel intent capture measurably
- CM360 Floodlight tags provide unified cross-stack attribution — no more Google Ads vs DV360 deduplication disputes
- Google Meridian (open-source MMM released 2024) provides Bayesian budget allocation recommendations at zero license cost
- DV360 private marketplace deals enable premium brand-safe inventory unavailable via Google Ads Display
- CTV inventory through DV360 reaches cord-cutters inaccessible via linear TV or search
- 1P data activation through Google Audience Center maximizes signal fidelity post-cookie

### Cons
- DV360 requires Google Marketing Platform contract — minimum commitment, typically $50K+/year
- CM360 + DV360 integration requires certified GMP partner or significant in-house expertise
- Data pipeline complexity: DV360 impression logs → BigQuery → MMM is a serious engineering project
- Google Meridian MMM requires 2+ years of historical media data and a Python data scientist to run
- Risk of attribution cannibalization: DV360 view-through windows can over-credit upper-funnel at lower-funnel's expense

### Not for
SMBs and mid-market under $30K/month; teams without GMP-certified expertise; businesses without 1P data assets; Russian-market-only advertisers (DV360 has limited Russia inventory)

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| ROAS Leverage | 9/10 | Full-funnel amplification when MMM optimization applied |
| Cost Efficiency | 4/10 | High platform fees; justified only at large scale |
| Time-to-Deploy | 2/10 | 8–16 weeks for full stack setup |
| Scalability | 10/10 | Enterprise-grade infrastructure |
| Automation Depth | 9/10 | Programmatic + Smart Bidding + automated MMM |
| Attribution Fidelity | 10/10 | CM360 + BigQuery + MMM = gold standard |

---

## Comparison Table

| Variant | Best Spend/mo | Deploy Time | Tooling Cost/mo (2026) | ROAS | Cost | Time | Scale | Auto | Attr |
|---------|--------------|-------------|----------------------|------|------|------|-------|------|------|
| 1. Scripts-Only Minimal | $500–$8K | 1–2 weeks | $0 | 6 | 10 | 9 | 3 | 5 | 4 |
| 2. Dual-Stack RU+СНГ | $3K–$40K | 3–5 weeks | $430–$1,100 | 8 | 7 | 5 | 7 | 8 | 8 |
| 3. Enterprise Marin/Skai | $50K–$2M+ | 6–12 weeks | $6,400–$27,500 | 9 | 4 | 2 | 10 | 9 | 10 |
| 4. PMax-First E-com | $5K–$200K | 2–3 weeks | $400–$1,200 | 9 | 8 | 7 | 8 | 9 | 8 |
| 5. Revealbot Hybrid | $3K–$50K | 1–2 weeks | $600–$1,350 | 7 | 7 | 8 | 6 | 7 | 7 |
| 6. Yandex-Only In-House | $5K–$100K | 3–4 weeks | $580–$1,500 | 8 | 8 | 6 | 7 | 8 | 8 |
| 7. Microsoft Bolt-On | $5K–$80K | 1–2 hours | $200–$500 | 6 | 9 | 9 | 6 | 6 | 6 |
| 8. AI Creative Pipeline | $2K–$30K | 2–3 weeks | $180–$580 | 7 | 9 | 6 | 8 | 8 | 6 |
| 9. Agency Multi-Client | $200K+ total | 4–8 weeks | $4,600–$16,200 | 8 | 5 | 3 | 10 | 9 | 8 |
| 10. Ultra-Budget Student | $200–$2K | Hours | $0 | 5 | 10 | 10 | 2 | 4 | 4 |
| 11. B2B LinkedIn+Google | $5K–$60K | 2–3 weeks | $2,500–$7,100 | 7 | 5 | 6 | 6 | 6 | 8 |
| 12. DSP-Programmatic Hybrid | $30K–$500K | 8–16 weeks | $3,800–$18,500 | 9 | 4 | 2 | 10 | 9 | 10 |

**Scoring scale: 1 = worst, 10 = best-in-class for that axis**

---

## Selection Guide

### By Budget Level

**Under $2K/month spend**
→ Variant 10 (Ultra-Budget Student) — $0 tooling, Google native tools only

**$2K–$8K/month spend**
→ Variant 1 (Scripts-Only Minimal) — if Google-only  
→ Variant 8 (AI Creative Pipeline) — if creative velocity is the constraint  
→ Variant 7 (Microsoft Bolt-On) — add as an extension to any Google primary setup

**$5K–$40K/month spend**
→ Variant 4 (PMax-First E-com) — if you have a product catalog  
→ Variant 5 (Revealbot Hybrid) — if Meta + Google combined DTC  
→ Variant 2 (Dual-Stack RU+СНГ) — if Russian/СНГ market  
→ Variant 6 (Yandex-Only) — if Russia-only  
→ Variant 11 (B2B LinkedIn+Google) — if B2B with enterprise ICP

**$30K–$200K/month spend**
→ Variant 3 (Enterprise Marin/Skai) — if multi-platform cross-channel needed  
→ Variant 4 (PMax E-com) + Variant 7 (MSFT Bolt-On) — e-commerce combo  
→ Variant 12 (DSP-Programmatic Hybrid) — if brand building + conversion needed

**Agency managing $200K+/month across clients**
→ Variant 9 (Agency Multi-Client Stack)

### By Market

**Russia / СНГ only:**
→ Variant 6 (Yandex-Only In-House Pro) — pure Direkt  
→ Variant 2 (Dual-Stack RU+СНГ) — if Google coverage needed

**Russia + Global:**
→ Variant 2 base + add Microsoft Bolt-On (Variant 7) for global reach

**Global, no Russia:**
→ Variants 1, 4, 5, 7, 8, 11, or 12 depending on scale and objectives

### By Primary Constraint

**Creative fatigue:** → Variant 8 (AI Creative Pipeline)  
**Feed management at scale:** → Variant 4 (PMax) or Variant 3 (Enterprise)  
**B2B attribution:** → Variant 11 (LinkedIn+Google) + HubSpot multi-touch  
**Call attribution (Russia):** → Variant 6 (Yandex In-House) with CoMagic  
**Multi-platform portfolio bidding:** → Variant 3 (Skai/Marin) or Variant 9 (Agency)  
**Zero budget for tooling:** → Variant 10 (Student) or Variant 1 (Scripts-Only)

### Upgrade Path

```
Student/Solo (Variant 10)
       ↓ when spend > $2K/month
Scripts-Only Minimal (Variant 1)
       ↓ when: feed needed OR creative is bottleneck
PMax-First E-com (Variant 4)   AI Creative Pipeline (Variant 8)
       ↓ when: Microsoft reach needed               ↓ combine
Add Microsoft Bolt-On (Variant 7)
       ↓ when: multi-platform BI and portfolio bidding needed
Enterprise Marin/Skai (Variant 3)   OR   Agency Stack (Variant 9)
       ↓ when: full-funnel programmatic needed
DSP-Programmatic Hybrid (Variant 12)
```

---

## 🇷🇺 Russian-Market Deep Picks

### Primary Recommendation: Variant 6 — Yandex-Only In-House Pro

For businesses with 90%+ of their traffic/customers in Russia, Variant 6 is the optimal choice. The Yandex ecosystem (Директ + Метрика + DataLens + РСЯ) is deeply integrated, and the combination of Marilyn for bid management, K50 for dynamic ad generation, and Smartis for CRM attribution creates a closed-loop system that is genuinely best-in-class for Russian market conditions.

**Key Russian market considerations:**

- **Search share:** Яндекс holds ~63% of Russian search market (2026); Google ~25%; remaining is specialized or mobile-only
- **Call-heavy market:** Russian B2B has 60-70% of leads coming via phone — CoMagic/Calltouch call tracking is mandatory, not optional
- **Yandex Smart Banners (RSYа):** Dynamic banners auto-generated from product feed perform exceptionally well in Russian e-commerce — equivalent to Google's Dynamic Remarketing but native to Яндекс
- **amoCRM dominance:** Russian SMB CRM market is dominated by amoCRM and Bitrix24 — both have deep native Директ integrations that Google Ads/HubSpot cannot match
- **K50 competitive advantage:** K50 Generator is Russian-market-only but is genuinely best-in-class for high-volume dynamic ad generation from Директ product catalogs
- **DataLens advantage:** Яндекс.DataLens is a free, capable BI tool with native Директ/Метрика connectors — eliminates $500+/month BI tooling cost

**Smartis integration note:** Smartis attribution platform is the most reliable solution for connecting amoCRM deal stages back to specific Директ campaigns. Setup takes 2–3 weeks but produces revenue-weighted ROAS per keyword cluster — rare in Russian PPC tooling ecosystem.

### Secondary Recommendation: Variant 2 — Dual-Stack RU+СНГ (for cross-market businesses)

If the business serves both Russia and СНГ countries where Google has stronger presence (Kazakhstan, Ukraine pre-2022, Georgia, Armenia, Azerbaijan), the Dual-Stack approach with Marilyn managing both platforms under unified bid rules and Alytics providing cross-platform attribution is the right call. The marginal cost of managing Google Ads alongside Директ through Marilyn is low once the platform is set up.

---

## 🌍 Global-Market Deep Picks

### Primary Recommendation for E-commerce: Variant 4 — PMax-First E-commerce

For global e-commerce businesses without Russian market exposure, PMax-First with proper feed hygiene is consistently the highest-ROAS architecture per dollar of tooling spend. The combination of DataFeedWatch for title/custom-label optimization, enhanced conversions for post-iOS attribution recovery, and Optmyzr's PMax Scripts for insight extraction covers all critical gaps in Google's native tooling without excessive complexity.

**Implementation priorities for PMax success:**
1. Feed quality is the single biggest lever: spend disproportionate time on title optimization (product type + key attributes + brand) and custom labels (margin tier, seasonality, stock level)
2. tROAS stratification by margin tier is the highest-leverage bid configuration: set higher tROAS targets for high-margin SKUs, lower for low-margin
3. Strong asset quality (4+ image aspect ratios, 2+ video assets) prevents PMax from defaulting to text-only ads which underperform by 30-40%
4. Audience signals from customer purchase lists and website visitors accelerate the learning phase by 2–3 weeks

### Primary Recommendation for B2B SaaS: Variant 11 — B2B LinkedIn+Google Hybrid

For global B2B SaaS targeting enterprise/mid-market buyers, the LinkedIn+Google pairing is architecturally superior because it matches targeting capability to buyer behavior: LinkedIn reaches the ICP by professional identity, Google captures the ICP when they have buying intent. HubSpot as the attribution backbone with native LinkedIn integration is the practical optimum for deal sizes above $5K ACV.

**6sense recommendation:** If ACV exceeds $20K and the TAM is well-defined (specific job titles at companies above a size threshold), the $2K–$5K/month spend on 6sense ABM scoring is ROI-positive — it concentrates LinkedIn and Google spend on the 10–15% of the TAM that is currently in-market, reducing wasted impressions and accelerating pipeline velocity.

### Best ROAS/Cost Ratio for Global (Mid-Market): Variant 4 + Variant 7 Combination

The highest-efficiency combination for global mid-market e-commerce or lead-gen ($10K–$80K/month) is running PMax-First (Variant 4) as the primary stack and adding Microsoft Bolt-On (Variant 7) as a near-zero-effort extension. The Microsoft import takes 2 hours, incremental CPC is 20–35% lower than Google, and the Bing/Edge/DuckDuckGo audience skews to higher income and professional demographics that convert better in many B2C and B2B verticals.

**Architecture summary for this combination:**
- DataFeedWatch for feed optimization (applies to both Google MC and Microsoft MC via auto-import)
- Enhanced conversions activated in Google Ads (auto-imported to Microsoft Ads)
- Optmyzr managing quality score and bid rules for both platforms simultaneously
- Looker Studio unified dashboard with Google Ads + Microsoft Ads connector side-by-side

Total tooling: $350–$1,100/month (2026) for a stack that covers 60–70% of global search volume.
