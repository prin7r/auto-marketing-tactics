# Programmatic / RTB — Architecture Variants (Wave 05)

**Date:** April 2026
**Context:** B2B marketing analytics company (marketing analytics, tactical/strategic services, reports)
**Markets:** Russia (primary), Global (secondary)
**Based on research:** files 01–04 (platforms, APIs, automation templates, methodologies)

---

## Overview

The programmatic advertising landscape of 2026 is defined by three tectonic shifts. First, the post-cookie identity crisis: Chrome's Privacy Sandbox (Topics API, Protected Audience) has reached production scale, while Safari/Firefox ITP has been enforced for years. Unified ID 2.0 and RampID now carry authenticated-user identity across the open web, but coverage remains ~40–55% of impressions in mature markets and far lower in Russia. This forces every stack to maintain parallel ID graphs: deterministic (hashed email, phone) for known users and probabilistic (IP + device signals + cohort) for anonymous inventory.

Second, CTV and DOOH have matured from experimental to mainstream allocation targets. Connected TV in the US and Western Europe now commands 15–25% of programmatic budgets, and Digital Out-of-Home has unified into SSP-tradeable inventory via Hivestack, Vistar, and Broadsign. These channels require different creative pipelines (VAST 4.2 for CTV, VMAP, dynamic content for DOOH), different attribution logic (tune-in + store visit + footfall), and real-time audience sync from ACR data providers (Inscape, Samba TV). Third, data clean rooms — Amazon Marketing Cloud, Google Ads Data Hub, Snowflake Data Clean Room — have become mandatory infrastructure for any advertiser running multi-channel attribution, because privacy-safe SQL-on-hashed-joins is now the only legal path to cross-publisher measurement in GDPR/CCPA jurisdictions. The twelve stacks below span entry-level self-serve to enterprise-grade identity-resilient architectures across both global and Russian markets.

---

## Decision Matrix

| # | Name | Best For | Monthly Cost (2026) | Setup Time | Post-Cookie Readiness | Russian Market | Global |
|---|------|----------|---------------------|------------|----------------------|----------------|--------|
| 1 | DV360 + Segment Enterprise | Brand + upper funnel, Fortune 500 | $15K–80K (2026) | 4–8 weeks | ★★★★★ | Partial | ★★★★★ |
| 2 | Trade Desk UID 2.0 Post-Cookie | Premium open web, data-rich buyers | $8K–40K (2026) | 3–6 weeks | ★★★★★ | Partial | ★★★★★ |
| 3 | StackAdapt SMB Self-Serve | B2B SMB, intent-driven, $2–20K budgets | $2K–8K (2026) | 1–3 days | ★★★☆☆ | No | ★★★★☆ |
| 4 | MyTarget Russia In-House | Russia-only, VK ecosystem | ₽50K–300K (2026) | 1–2 weeks | N/A (RU) | ★★★★★ | No |
| 5 | Criteo Commerce Growth | E-commerce retargeting + retail media | $5K–30K (2026) | 1–2 weeks | ★★★★☆ | Limited | ★★★★★ |
| 6 | Amazon DSP Retail Media | Amazon sellers + brand awareness | $10K–50K (2026) | 1–2 weeks | ★★★★★ | No | ★★★★☆ |
| 7 | Prebid Header Bidding OSS | Publisher-side / in-house buying | $500–3K (2026) | 2–4 weeks | ★★★★☆ | Limited | ★★★★★ |
| 8 | CTV/DOOH Cross-Screen | Video + OOH, brand awareness | $20K–100K (2026) | 3–5 weeks | ★★★★☆ | No | ★★★★★ |
| 9 | AdForm European GDPR-First | EU-only, consent-driven, B2B EU | €3K–20K (2026) | 2–4 weeks | ★★★★★ | No | ★★★★☆ |
| 10 | Russia-Only DSP Stack Post-2022 | Russia-only, fully sanctions-resilient | ₽80K–400K (2026) | 2–3 weeks | N/A (RU) | ★★★★★ | No |
| 11 | Data Clean Room Enterprise | Multi-channel measurement, walled gardens | $20K–120K (2026) | 6–12 weeks | ★★★★★ | Limited | ★★★★★ |
| 12 | Performance-Programmatic Hybrid | Performance + brand, mid-market | $5K–25K (2026) | 2–3 weeks | ★★★★☆ | Limited | ★★★★★ |

---

## Variant 1: DV360 + Segment Enterprise Global

### Name
**DV360 + Segment Enterprise — Google Ecosystem Full Stack**

### Best For
Fortune 500 and large mid-market brands running multi-market always-on programmatic. Ideal when: (a) the advertiser already uses Google Analytics 4 + BigQuery, (b) brand safety and verification compliance are non-negotiable (regulated industry, public company), and (c) the team has 2+ dedicated programmatic traders. Not suitable for budgets under $15K/month or teams without a DSP-certified trader.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP | Google Display & Video 360 (DV360) |
| DMP / CDP | Twilio Segment (Enterprise tier) |
| Data Warehouse | Google BigQuery |
| Identity | LiveRamp RampID + Google PPID |
| Verification | DoubleVerify (DV360 native integration) |
| Brand Safety | DoubleVerify Authentic Brand Suitability + GARM tiers |
| MMP | Adjust or AppsFlyer (for mobile) + GA4 (web) |
| Creative Optimization | DV360 Studio + Celtra for DCO |
| Attribution | Google Attribution (data-driven, GA4) + Meridian MMM |
| Clean Room | Google Ads Data Hub (ADH) |
| Post-Cookie Identity | Google PPID + Topics API + Privacy Sandbox Protected Audience |

### Data Flow

```
1st-party data (CRM, web, app)
        │
        ▼
Segment CDP (Personas)
  ├── Unify + identity resolution
  ├── Audience builder (traits + events)
  └── Destinations ──► BigQuery (raw events)
                  └──► Google Ads / DV360 (PAIR / Customer Match / RampID)
                                │
                                ▼
                       DV360 Campaign Manager
                  ┌─────────────────────────────────┐
                  │  Audience activation            │
                  │  ┌──────────────────────────┐   │
                  │  │ Prospecting (Topics API) │   │
                  │  │ Retargeting (PAIR match) │   │
                  │  │ Lookalike (RampID graph) │   │
                  │  └──────────────────────────┘   │
                  │  Inventory:                     │
                  │  Google Display + YouTube +     │
                  │  Authorized Buyers (3P supply)  │
                  └─────────────┬───────────────────┘
                                │
                  DoubleVerify (pre-bid + post-bid)
                  ├── Invalid Traffic (IVT) filtering
                  ├── Brand Suitability GARM tiers
                  └── Viewability thresholds
                                │
                                ▼
                  Impression served → DV360 CM360 tracking
                                │
                                ▼
                  GA4 Conversion tracking
                                │
                                ▼
                  BigQuery ──► Looker Studio dashboards
                           └──► Google Ads Data Hub (cross-channel SQL queries)
                           └──► Meridian MMM (budget allocation model)
```

### Post-Cookie Considerations
- PAIR (Publisher Advertiser Identity Reconciliation) allows clean-room encrypted email matching with publishers without exposing PII — Google's alternative to third-party cookie sync
- Topics API: DV360 reads cohort topics for anonymous prospecting (replaces contextual + behavioral third-party segments)
- Protected Audience API: retargeting via browser-held interest groups (server-side bidding via BYOS — Bring Your Own Server — for large advertisers)
- LiveRamp RampID persists across Safari/Firefox where cookies are blocked

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| DV360 platform fee (% of media) | 2–5% of media spend |
| Segment Enterprise CDP | $25,000–$120,000/year |
| DoubleVerify | $0.04–0.08 CPM on measured impressions |
| LiveRamp data access | $5,000–$30,000/year |
| BigQuery storage + queries | $500–2,000/month |
| Celtra / DV360 Studio DCO | $3,000–8,000/month |
| Adjust / AppsFlyer MMP | $1,500–5,000/month |
| **Total platform (excl. media)** | **$15,000–$80,000/month (2026)** |

### Pros
- Deepest integration with Google's publisher ecosystem (YouTube, GDN, DV360 exclusive supply)
- PAIR + Protected Audience = strongest post-cookie identity strategy within walled garden
- DoubleVerify integration is native — no tag management gymnastics
- BigQuery + ADH = privacy-safe cross-campaign SQL queries without raw data exposure
- Segment unifies online + offline data before it reaches DV360

### Cons
- Google-vendor lock-in: entire measurement stack depends on Google infra
- Segment Enterprise pricing ($25K+/year) overkill for under $500K/year media spend
- DV360 requires Google-certified traders; steep learning curve
- ADH requires engineering resources for SQL query writing
- No Russian-market inventory access (sanctioned ecosystem incompatibility)
- Meridian MMM is open-source but requires data science team to operationalize

### Not For
- Budgets under $15K/month
- Russia-only or heavy CIS exposure
- Teams without dedicated DSP trader + data analyst
- Performance-only (ROAS/CPA) without brand component
- Heavily regulated EU contexts needing non-Google measurement independence

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 9 | Google ecosystem = broadest global reach |
| Cost | 4 | Premium platform + CDP fees |
| Data Quality | 9 | 1st-party + BigQuery + PAIR |
| Brand Safety | 10 | DV360 + DoubleVerify + GARM native |
| Latency | 8 | Google edge network, sub-100ms bidding |
| Identity Resilience | 9 | PAIR + Topics + Protected Audience |

---

## Variant 2: Trade Desk Unified ID 2.0 Post-Cookie

### Name
**The Trade Desk (TTD) + Unified ID 2.0 — Open Internet Identity Leader**

### Best For
Premium open web buyers who want independence from Google's walled garden. Best for: advertisers with strong 1st-party email/phone data who can seed UID 2.0, premium publisher direct deals, and buyers willing to invest in Snowflake-based data infrastructure. Particularly strong for B2B buyers using LinkedIn-enriched data, publishing/media brands, and travel/finance verticals.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP | The Trade Desk (TTD) |
| Identity | Unified ID 2.0 (UID 2.0) + OpenPass |
| Data Warehouse | Snowflake |
| CDP | mParticle or LiveRamp Data Marketplace |
| Verification | Integral Ad Science (IAS) — TTD Marketplace native |
| Brand Safety | IAS Brand Safety + TTD Quality Index |
| MMP | Kochava or Adjust (UID 2.0-compatible) |
| Creative Optimization | TTD Koa AI (built-in) + Flashtalking for DCO |
| Attribution | TTD Attribution (last-touch + data-driven) + iSpot for CTV |
| Clean Room | Snowflake Data Clean Room (TTD connector) |
| Post-Cookie Identity | UID 2.0 + RampID + probabilistic fingerprint fallback |

### Data Flow

```
CRM / CDP (mParticle)
  │
  ├── Hash PII (SHA-256 email/phone)
  │         │
  │         ▼
  │   UID 2.0 Operator (encrypted token generation)
  │         │
  │         ▼
  │   TTD First-Party Data Hub
  │   (1P segments available across TTD inventory)
  │
  ├── Raw events ──► Snowflake (raw event tables)
                       │
               Snowflake Data Clean Room
               ├── Publisher match (Condé Nast, NYT, WSJ)
               ├── Cross-channel attribution joins
               └── Audience overlap analysis
                       │
                       ▼
              TTD Platform
         ┌─────────────────────────────────┐
         │  Audience targeting:            │
         │  ├── UID 2.0 matched (auth'd)   │
         │  ├── TTD Koa AI lookalike       │
         │  ├── LiveRamp 3P segments       │
         │  └── Contextual (Topics / IAB)  │
         │                                │
         │  Supply: OpenX, Magnite, Index  │
         │  Exchange, PubMatic, SpotX,     │
         │  Freewheel (CTV)                │
         └───────────────┬─────────────────┘
                         │
              IAS pre-bid filtering
              (viewability + IVT + brand safety)
                         │
                         ▼
              Kochava MMP attribution
                         │
                         ▼
              Snowflake reporting layer
              └──► Tableau / Looker dashboards
```

### Post-Cookie Considerations
- UID 2.0 is the leading open-standard alternative to third-party cookies: hashed+salted email/phone, rotatable tokens, user opt-out supported
- ~55% of TTD inventory now carries UID 2.0 signal (US, CA, AU, UK — EU lower due to GDPR friction)
- For unauthenticated inventory: TTD Koa AI uses contextual + cohort signals (Topics API, seller-defined audiences) as fallback
- Snowflake clean room enables publisher-side match without cookie sync — survives all browser restrictions
- OpenPass: TTD's publisher login SDK to grow authenticated inventory pool

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| TTD platform fee | 15–21% of media spend (self-serve) |
| Snowflake (compute + storage) | $2,000–8,000/month |
| mParticle / CDP | $1,500–6,000/month |
| IAS verification | $0.03–0.07 CPM |
| Flashtalking DCO | $2,000–5,000/month |
| Kochava MMP | $500–2,000/month |
| **Total platform (excl. media)** | **$8,000–$40,000/month (2026)** |

### Pros
- UID 2.0 is the best identity solution for post-cookie open web (cross-DSP, cross-publisher standard)
- No Google dependency — full open internet access
- TTD Koa AI is among the best in-platform ML optimization
- Snowflake clean rooms work with any publisher (not Google-locked like ADH)
- Strong CTV supply (Freewheel, SpotX integration)
- IAS integration in marketplace = no tag-side verification complexity

### Cons
- UID 2.0 coverage gaps in EU/GDPR jurisdictions (~25% max authenticated reach)
- No Russian market access
- TTD self-serve fee (15–21%) is high vs. managed service alternatives
- Snowflake setup requires data engineering (2–4 weeks onboarding)
- No native retail media capabilities (Amazon DSP needed for that)
- Less YouTube/GDN access than DV360

### Not For
- Russian/CIS market
- Small budgets (under $8K/month all-in)
- Teams without data engineering for Snowflake
- Heavy retail media / Amazon-centric strategies

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 8 | Open internet leader, no walled gardens |
| Cost | 5 | Moderate platform + Snowflake fees |
| Data Quality | 9 | UID 2.0 + Snowflake clean rooms |
| Brand Safety | 8 | IAS native + TTD Quality Index |
| Latency | 9 | TTD edge infra, ~80ms avg bid |
| Identity Resilience | 10 | UID 2.0 = best post-cookie standard |

---

## Variant 3: StackAdapt SMB Self-Serve

### Name
**StackAdapt SMB Self-Serve — B2B Intent-Driven Programmatic**

### Best For
B2B companies with $2,000–$20,000/month programmatic budgets who need professional DSP capabilities without a dedicated trading desk. Especially strong for SaaS, professional services, and marketing analytics companies (the target context here). Bombora intent data integration is a key differentiator — activating in-market signals on display, native, video, and connected TV.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP | StackAdapt (self-serve) |
| Intent Data | Bombora Company Surge (B2B intent) |
| CDP / Audience | Segment (Growth tier) → StackAdapt API push |
| Verification | DoubleVerify or IAS (StackAdapt marketplace) |
| Brand Safety | StackAdapt built-in IVT + brand safety tiers |
| MMP / Attribution | StackAdapt pixel + UTM → Google Analytics 4 |
| Creative | StackAdapt native ad builder + static HTML5 |
| Post-Cookie | UID 2.0 support (partial), contextual fallback |

### Data Flow

```
Bombora Surge Data (topic surging companies)
  │
  ├── Company-level intent signals (150+ B2B topics)
  ├── Weekly data refresh
  └── Push to StackAdapt via audience sync API
                    │
                    ▼
Segment CDP (Growth)
  ├── CRM contacts (HubSpot / Salesforce sync)
  ├── Website visitor segments (visited /pricing, /demo)
  └── Push to StackAdapt via connector
                    │
                    ▼
              StackAdapt Platform
  ┌───────────────────────────────────────────────┐
  │  Campaigns:                                   │
  │  ├── Prospecting (Bombora intent)             │
  │  ├── Retargeting (Segment 1P audiences)       │
  │  ├── Account-Based (IP targeting + domain)    │
  │  └── Lookalike (StackAdapt ML from converters)│
  │                                               │
  │  Formats: Display | Native | Video | CTV      │
  │  Supply: ~800M+ daily impressions (global)    │
  └───────────────────┬───────────────────────────┘
                      │
           DoubleVerify / IAS pre-bid
                      │
                      ▼
           StackAdapt pixel → UTM tracking
                      │
                      ▼
           GA4 goal tracking → HubSpot deal attribution
```

### Post-Cookie Considerations
- StackAdapt supports UID 2.0 for authenticated inventory but coverage is secondary to Bombora/contextual
- Primary post-cookie strategy: Bombora company-level (IP + domain, not user-level cookies) + contextual targeting
- Account-based targeting via IP ranges survives cookie deprecation entirely (company IP ≠ user cookie)
- Retargeting via Segment 1P pixel remains functional (first-party cookie, same-domain)

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| StackAdapt platform (min commitment) | $2,000/month minimum |
| Bombora Company Surge (150 topics) | $2,000–$5,000/month |
| Segment Growth tier | $120–$500/month |
| DoubleVerify add-on | $0.04–0.06 CPM |
| **Total platform (excl. media)** | **$2,000–$8,000/month (2026)** |

### Pros
- Best B2B intent activation for SMB budgets (Bombora native integration)
- No minimum spend requirement beyond $2K; easy self-serve onboarding (hours, not weeks)
- IP-based + domain targeting bypasses cookie/ID challenges entirely for B2B
- Native, display, video, CTV all in one platform
- Clean UI with transparent CPM reporting

### Cons
- Not suitable for consumer/B2C
- Bombora data adds significant cost at low budgets
- UID 2.0 coverage limited vs. TTD
- Attribution limited to pixel + UTM (no MMP integration for app)
- Audience reach smaller than DV360 or TTD on global open web
- Limited data warehouse integration (no native BigQuery/Snowflake connector)

### Not For
- Consumer brands (B2C)
- Budgets over $30K/month (outgrow platform capabilities)
- Russian/CIS market
- CTV-heavy campaigns (limited CTV supply vs. TTD)

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 6 | Sufficient for B2B, limited for B2C |
| Cost | 8 | Best cost-efficiency for $2–20K range |
| Data Quality | 8 | Bombora intent = high signal B2B data |
| Brand Safety | 7 | Built-in IVT, optional DV/IAS |
| Latency | 8 | Managed infra, no engineering |
| Identity Resilience | 7 | IP/domain targeting survives cookie loss |

---

## Variant 4: MyTarget 🇷🇺 In-House

### Name
**MyTarget + Yandex Ecosystem — Russia In-House Stack**

### Best For
Russia-first advertisers targeting VKontakte users, Odnoklassniki, and Yandex properties. Particularly suited to: retail, e-commerce, consumer brands, B2C services, and any brand requiring Yandex Search retargeting + social display. Full RUB-denominated cost base, all data stored within Russian legal jurisdiction.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP (social) | MyTarget (VK / OK / VK video) |
| DSP (search + YAN) | Yandex Direct + Yandex Advertising Network (YAN) |
| RTB Exchange | Yandex RTB (programmatic open marketplace) |
| DMP / Audiences | Yandex Audiences (CRM upload + lookalike) |
| Verification | Weborama (Russian-legal entity) or AdFox (built-in) |
| MMP | AppsFlyer (RU entity available) or Appmetrica (Yandex, free) |
| Attribution | Yandex Metrica (server-side goals) + AppsFlyer (mobile) |
| Creative Optimization | MyTarget DCO (dynamic creatives from product feed) |
| Data Layer | ClickHouse (self-hosted, Yandex open-source) |
| Post-Cookie | N/A — Yandex ecosystem uses own cookie (y_id, yandexuid) |

### Data Flow

```
CRM / 1P Data (customer emails, phones, VK IDs)
  │
  ├── Upload to Yandex Audiences
  │   ├── Email / phone match (40–60% match rate RU)
  │   ├── Lookalike creation (up to 3M users)
  │   └── Sync to Yandex Direct + MyTarget
  │
  └── Upload to MyTarget
      ├── CRM segments (email/phone hash)
      ├── Retargeting pixel segments
      └── DMP segments from Yandex DMP
                    │
                    ▼
        ┌────────────────────────────────┐
        │       MyTarget Platform        │
        │  ├── VKontakte (feed, stories) │
        │  ├── Odnoklassniki feed        │
        │  ├── VK Video                 │
        │  ├── Youla / Авито (limited)  │
        │  └── MyTarget partner network │
        └────────────────┬───────────────┘
                         │
        ┌────────────────────────────────┐
        │    Yandex RTB Programmatic     │
        │  ├── YAN partner sites         │
        │  ├── Yandex Maps ads           │
        │  ├── Yandex Video (YT equiv.)  │
        │  └── RuTube (partial)          │
        └────────────────┬───────────────┘
                         │
              Appmetrica / AppsFlyer (mobile)
              Yandex Metrica (web goals)
                         │
                         ▼
              ClickHouse (self-hosted analytics)
              └──► Yandex DataLens dashboards
```

### Post-Cookie Considerations
- Yandex operates its own identity graph (yandexuid, y_id cookies, Yandex ID auth)
- Not affected by Chrome Privacy Sandbox — Yandex Browser and Yandex properties use proprietary cookie infra
- VK/MyTarget uses VK social graph IDs — entirely cookie-independent for logged-in users
- Cross-device matching via Yandex auth (30M+ authenticated users) is strong
- No UID 2.0, no LiveRamp — ecosystem is self-contained

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| MyTarget platform (no fee, % of budget) | 0% DSP fee (self-serve) |
| Yandex Direct / YAN | 0% DSP fee (auction) |
| AppsFlyer (mobile MMP) | ₽15,000–50,000/month |
| Appmetrica | Free (Yandex) |
| ClickHouse (self-hosted VPS) | ₽5,000–15,000/month |
| Weborama verification | ₽20,000–80,000/month |
| AdFox (built-in with MyTarget) | Free |
| **Total platform (excl. media)** | **₽50,000–300,000/month (2026)** |

### Pros
- Zero DSP platform fee (MyTarget and Yandex Direct are direct)
- Only full-stack option for VKontakte + Yandex programmatic
- Yandex Audiences match rates high for RU phone numbers (Russian telco data)
- Appmetrica is free and accurate for mobile
- ClickHouse is best-in-class for ad event analytics at scale (Yandex-built)
- All data stays in Russia (152-ФЗ compliance)

### Cons
- No global reach — entirely Russian/CIS market
- Yandex / VK supply has significant brand safety issues (no GARM standards)
- Limited 3P verification options (Weborama is main compliant option)
- Product quality has stagnated since 2022 (reduced investment, fewer updates)
- AppsFlyer RU entity has limited attribution depth vs. global version
- No clean-room infrastructure

### Not For
- Global / Western markets
- Brand safety-critical advertisers (pharma, finance, insurance)
- B2B audiences (poor professional targeting vs. LinkedIn/StackAdapt)
- Budgets over ₽5M/month (need managed service, not self-serve)

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 9 (RU) / 1 (global) | Dominant in Russia, zero elsewhere |
| Cost | 10 | No DSP fee, cheapest RU option |
| Data Quality | 8 | Yandex graph + VK social = strong RU |
| Brand Safety | 4 | No GARM, limited 3P verification |
| Latency | 9 | Yandex edge infra, fast in RU |
| Identity Resilience | 9 (RU) | Own cookie graph, not cookie-dependent |

---

## Variant 5: Criteo Commerce Growth E-comm

### Name
**Criteo Commerce Growth — Retargeting + Retail Media Unified**

### Best For
E-commerce advertisers who want to unify retargeting, prospecting, and retail media in one platform. Best for: Shopify/Magento/BigCommerce merchants, brands selling on Fnac-Darty, Carrefour, and other Criteo Retail Media Network publishers. Also strong for catalog-heavy advertisers (fashion, electronics, travel) needing dynamic product ads across the open web.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP | Criteo DSP (Commerce Growth) |
| Retail Media | Criteo Retail Media (offsite) |
| Product Feed | Criteo Product Feed (Shopify app / direct feed) |
| CDP / Signals | Meta CAPI (Conversions API) + Criteo OneTag |
| Verification | Criteo built-in IVT + optional IAS |
| MMP | Criteo attribution + Shopify attribution (last-click) |
| Creative | Criteo Dynamic Product Ads (DPA) — automatic |
| Attribution | Criteo attribution + Northbeam or Triple Whale (e-comm MMM) |
| Post-Cookie | Criteo ID (hashed email), Unified ID 2.0 integration |
| Data | Criteo Commerce Data (shopper graph, 700M+ shoppers) |

### Data Flow

```
Shopify / e-commerce platform
  ├── Product catalog feed (price, stock, images, categories)
  ├── Order / purchase events (via Criteo OneTag + CAPI)
  └── Customer emails (hashed, via Criteo ID)
                    │
                    ▼
         Criteo Commerce Graph
    (700M shopper profiles, 35B product interactions/day)
                    │
         ┌──────────────────────────────────┐
         │  Criteo Commerce Growth DSP      │
         │                                  │
         │  ├── Retargeting (cart abandon,  │
         │  │   PDP viewers, add-to-cart)   │
         │  │                               │
         │  ├── Prospecting (new audience   │
         │  │   from Commerce Graph ML)     │
         │  │                               │
         │  └── Retail Media offsite        │
         │      (ads on retailer sites)     │
         └───────────────┬──────────────────┘
                         │
         Criteo Retail Media Network
         (Carrefour, Fnac, Leroy Merlin, etc.)
                         │
                         ▼
         Meta CAPI ◄─── conversion events (browser-independent)
                         │
                         ▼
         Criteo attribution dashboard
         └──► Northbeam / Triple Whale MMM
```

### Post-Cookie Considerations
- Criteo ID: email-based deterministic ID collected at checkout — survives cookie loss
- Criteo's post-cookie stack: Unified ID 2.0 integration + contextual bidding as fallback
- Meta CAPI integration ensures conversion signals reach Meta independently of browser
- Commerce Graph (behavioral product affinities) provides probabilistic targeting without cookies

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| Criteo DSP fee | 20–35% of media spend |
| Retail Media (separate bidding) | 30–50% of retail media spend |
| Northbeam MMM | $1,000–$3,000/month |
| IAS add-on | $0.03–0.05 CPM |
| **Total platform (excl. media)** | **$5,000–$30,000/month (2026)** |

### Pros
- Best commerce retargeting on the market (700M shopper graph)
- Dynamic Product Ads auto-generate from feed — minimal creative work
- Retail Media offsite is unique capability not available in DV360/TTD
- Shopify integration is plug-and-play (30-min setup)
- Meta CAPI integration maintains signal quality for cross-platform attribution

### Cons
- Criteo fee (20–35%) is highest of any DSP
- Limited B2B / non-commerce use cases
- Retail Media coverage concentrated in Western Europe (limited in Russia/LATAM)
- Attribution model is Criteo-favorable (view-through default inflates results)
- Limited transparency in bidding / supply chain
- No clean-room capabilities

### Not For
- B2B advertisers
- Brand awareness campaigns (poor upper-funnel)
- Russian market (Retail Media Network weak in CIS)
- Advertisers with < $5K/month budget (fee structure uneconomical)

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 7 | Commerce graph strong, but walled-garden-like |
| Cost | 4 | Highest DSP fee in market |
| Data Quality | 10 | Commerce graph = best in-market intent |
| Brand Safety | 6 | Basic IVT, optional IAS |
| Latency | 8 | Managed infrastructure |
| Identity Resilience | 8 | Criteo ID (email-based) + UID 2.0 |

---

## Variant 6: Amazon DSP Retail Media

### Name
**Amazon DSP + Marketing Cloud — Retail Media + Closed-Loop Attribution**

### Best For
Brands selling on Amazon.com (or Amazon EU/JP) who need to unify onsite sponsored ads with offsite programmatic. Also strong for CPG, consumer electronics, and home goods brands seeking closed-loop purchase attribution (the only DSP that can attribute programmatic exposure directly to Amazon purchases). Amazon Marketing Cloud (AMC) is the most complete clean-room in retail media.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP | Amazon DSP |
| Onsite | Amazon Sponsored Products / Sponsored Display |
| Clean Room | Amazon Marketing Cloud (AMC) |
| Data Layer | Amazon S3 + AWS Glue + Redshift |
| Verification | IAS (Amazon DSP native partnership) |
| Brand Safety | Amazon brand safety tiers (built-in) |
| MMP | Amazon Attribution + Adjust (external traffic) |
| Creative | Amazon Creative Studio (DCO from product listings) |
| Attribution | Amazon Attribution + AMC custom attribution models |
| Post-Cookie | Amazon Signals (own graph, logged-in Amazon users) |

### Data Flow

```
Amazon product listings (ASIN catalog)
  │
  ├── Sponsored Products (onsite PPC) ──────────┐
  ├── Sponsored Brands (onsite search)           │
  └── Sponsored Display (onsite retargeting)     │
                                                 │
Amazon DSP (offsite programmatic)                │
  ├── Amazon Audience (purchase-based segments)  │
  ├── Pixel retargeting (Amazon Pixels)          │
  ├── Lookalike (from purchasers/cart abandoners)│
  └── Streaming TV (Amazon Fire TV / Prime Video)│
                    │                            │
                    ▼                            ▼
         Ad Impressions (Fire TV,      Conversions tracked
         Twitch, news sites,          (add-to-cart, purchase)
         IMDb, Amazon Publisher        closed-loop to ASIN
         Services)                               │
                    │                            │
                    └────────────────────────────┘
                                 │
                    Amazon Marketing Cloud (AMC)
                    ├── SQL query interface
                    ├── Multi-touch attribution
                    ├── Path to purchase analysis
                    ├── Audience overlap (DSP + Sponsored)
                    └── Custom audience creation from AMC signals
                                 │
                                 ▼
                    Redshift / S3 exports
                    └──► QuickSight / Tableau dashboards
```

### Post-Cookie Considerations
- Amazon operates its own authenticated identity graph (200M+ Amazon accounts globally)
- Amazon Signals: logged-in Amazon user data — no third-party cookie dependency at all
- Amazon Attribution tracks offsite traffic to Amazon product pages — survives all cookie changes
- AMC uses privacy-safe SQL on hashed user IDs (no PII export)

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| Amazon DSP (managed service minimum) | $35,000/month minimum (managed) |
| Amazon DSP self-serve | $10,000/month minimum |
| AMC (included with DSP) | Included |
| IAS verification add-on | $0.03–0.05 CPM |
| Adjust external traffic MMP | $1,000–3,000/month |
| AWS infrastructure (Redshift, S3, Glue) | $500–2,000/month |
| **Total platform (excl. media)** | **$10,000–$50,000/month (2026)** |

### Pros
- Only DSP with closed-loop attribution to actual Amazon purchases (ground truth conversion data)
- AMC clean room is the most mature in retail media (launched 2021, now feature-complete)
- Amazon Signals = identity resilience (logged-in users, own graph, no cookie dependency)
- Prime Video + Twitch + Fire TV = unique CTV supply not available elsewhere
- No fee for brand safety (built-in Amazon brand safety)

### Cons
- $35K/month minimum for managed service is prohibitively high for SMB
- Only valuable if brand sells on Amazon or drives traffic there
- No global coverage (Russia: Amazon not operating after 2022)
- Limited transparency in supply chain (Amazon-only or Amazon Publisher Services)
- Audience data is Amazon-only (can't combine with TTD UID 2.0 graph)
- AMC SQL requires data analyst (not marketer-friendly)

### Not For
- Non-Amazon sellers
- Russian market
- B2B / services (no Amazon purchase signals)
- Budgets under $10K/month

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 6 | Amazon-ecosystem supply only |
| Cost | 3 | Highest minimum in market |
| Data Quality | 10 | Purchase data = highest-quality signal |
| Brand Safety | 9 | Amazon brand safety + IAS native |
| Latency | 9 | AWS infrastructure |
| Identity Resilience | 10 | Own auth graph, no cookie dependency |

---

## Variant 7: Prebid Header Bidding OSS (Publisher-Side)

### Name
**Prebid.js / Prebid Server — Open-Source Header Bidding for Publishers**

### Best For
Publishers wanting to monetize inventory at maximum yield through simultaneous multi-SSP auctions. Also relevant for large advertisers who want to understand publisher-side dynamics to better configure their DSP bids, or for media buyers building custom bidding logic with complete transparency. Prebid is the most widely deployed header bidding solution globally (deployed on 70%+ of premium publisher sites).

> Note: This is the publisher-side architecture for completeness. Buy-side integration means understanding how your DSP bids participate in Prebid auctions and how to structure deals (PMPs, preferred deals) to win impression quality.

### Full Stack

| Layer | Tool |
|-------|------|
| Header Bidding | Prebid.js (client-side) + Prebid Server (server-side) |
| SSPs connected | Magnite, PubMatic, Index Exchange, OpenX, Triplelift |
| Price Floor | Price Floor Module (Prebid) + Yieldlift |
| Identity | Prebid ID module (UID 2.0, ID5, LiveRamp, PAIR) |
| Consent | TCF v2.2 CMP (Quantcast / OneTrust) |
| Ad Server | Google Ad Manager (GAM) |
| Analytics | Prebid Analytics Adapter → BigQuery / Grafana |
| Verification | Pixalate + White Ops (for publisher IVT certification) |
| Header Bidding Wrapper | Prebid.js with lazy loading + timeout management |
| DSP Connection | All major DSPs bid via OpenRTB 2.6 through SSPs |

### Data Flow (Publisher-Side)

```
User browser loads page
  │
  ├── Prebid.js initializes (async, non-blocking)
  │   ├── ID modules run: UID 2.0, ID5, LiveRamp
  │   ├── Consent check (TCF 2.2 / CCPA)
  │   └── Bid requests sent to 8–15 SSPs simultaneously
  │
  │   SSPs ──► DSPs (DV360, TTD, Xandr, Criteo, etc.)
  │   DSPs respond with bids (< 300ms timeout)
  │
  ├── Prebid collects all bids
  ├── Price floor check (per-slot, per-domain)
  ├── Best bid selected per ad unit
  └── Winner sent to GAM (as line item price key)
           │
           ▼
      GAM runs its own auction (direct deals, house ads)
           │
      Final winner serves impression
           │
           ▼
      Analytics adapter fires → BigQuery
      └──► Grafana dashboard (fill rate, CPM, timeout analysis)

Buy-side (DSP) participation:
  TTD / DV360 → bid via SSP OpenRTB endpoint
  PMP deals → pre-negotiated with publisher
  Preferred deals → fixed CPM floor with PMP ID
```

### Post-Cookie Considerations
- Prebid ID module supports 12+ identity solutions simultaneously (UID 2.0, ID5, RampID, PPID)
- Seller-Defined Audiences (SDA): publishers define cohorts from 1P data, send in bid request without exposing PII
- Topics API integration: Prebid can read Topics from browser and include in bid request
- Protected Audience API: Prebid Server has a BYOS (Bring Your Own Server) implementation for Fenced Frames

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| Prebid.js | Free (open-source, Apache 2.0) |
| Prebid Server (self-hosted) | $200–1,000/month (server infra) |
| GAM (publisher ad server) | Free up to 90M impressions/month |
| SSP revenue share | 15–25% of publisher revenue |
| Pixalate IVT cert | $500–2,000/month |
| Engineering maintenance | $2,000–5,000/month (1 engineer) |
| **Total (publisher side)** | **$500–$3,000/month (2026) + revenue share** |

### Pros
- Open-source: full transparency into auction mechanics
- Supports all identity solutions simultaneously (no vendor lock-in)
- Highest publisher yield of any monetization method (simultaneous auctions)
- TCF v2.2 + CCPA consent modules built-in
- Most DSPs have Prebid adapters — universal connectivity

### Cons
- Publisher-side tool (buy-side must work through SSPs to participate)
- JavaScript weight: poorly configured Prebid can slow page load 300–600ms
- Requires engineering maintenance (updates, adapter management)
- No built-in brand safety from publisher perspective (buyers bring their own)
- GAM dependency (Google Ad Manager as ad server = some vendor lock-in)

### Not For
- Advertisers (buy-side) without publisher relationships
- Russian publishers (GAM availability limited post-2022)
- Non-technical teams (requires engineering)

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 10 | Prebid = most publisher supply globally |
| Cost | 10 | Near-zero platform fee |
| Data Quality | 7 | Depends on publisher 1P data quality |
| Brand Safety | 6 | No built-in buy-side brand safety |
| Latency | 7 | Timeout management critical (300ms) |
| Identity Resilience | 9 | Multi-ID module support |

---

## Variant 8: CTV/DOOH Cross-Screen

### Name
**The Trade Desk + Hivestack + Vistar + Inscape — CTV & DOOH Cross-Screen Stack**

### Best For
Brand awareness campaigns that need to reach audiences across living-room TV, out-of-home screens, and online display in a single unified campaign. Best for: CPG, QSR, entertainment, automotive, and any brand doing "TV minus digital" media planning. ACR-based audience extension (viewers of a competitor's TV ad) is a unique capability only available in this architecture.

### Full Stack

| Layer | Tool |
|-------|------|
| Primary DSP | The Trade Desk (CTV + DOOH + display unified) |
| CTV Supply | SpotX / Magnite CTV, Freewheel, Amazon Publisher Services |
| DOOH DSP | Hivestack (global DOOH DSP) + Vistar Media |
| DOOH Supply | Lamar, Clear Channel, JCDecaux (via Broadsign) |
| ACR Data | Inscape (Vizio ACR) + Samba TV |
| Identity (CTV) | LiveRamp TV / HouseholdID + UID 2.0 |
| Verification | iSpot.tv (CTV measurement) + Veritonic (audio) |
| Attribution | iSpot Verified Outcomes + TTD attribution + Foursquare (footfall) |
| Creative | VAST 4.2 (CTV) + dynamic DOOH content (temperature/time triggers) |
| Frequency Cap | TTD cross-screen frequency capping (CTV + display unified) |

### Data Flow

```
Campaign brief: brand KPIs (reach, frequency, lift)
  │
  ├── Audience definition
  │   ├── Inscape ACR: "exposed to competitor TV ads in last 30d"
  │   ├── Samba TV: "HH watching sports content"
  │   └── TTD 1P + UID 2.0 segments
  │
  ├── CTV activation (TTD)
  │   ├── VAST 4.2 pre-roll on premium CTV (Hulu, Peacock, Paramount+)
  │   ├── Freewheel for broadcaster inventory (NBC, CBS, Fox apps)
  │   └── Amazon Publisher Services (Fire TV channels)
  │
  ├── DOOH activation
  │   ├── Hivestack: proximity + audience targeting (commuter, shopper)
  │   ├── Vistar: venue-based (airports, gyms, retail malls)
  │   ├── Dynamic creative: weather/time-triggered messages
  │   └── Geo-fence: 500m radius around retail stores
  │
  ├── Display / OLV extension (TTD)
  │   ├── Sequential messaging: saw CTV ad → show display follow-up
  │   └── Cross-screen frequency cap: 3/week CTV + 5/week display
  │
  └── Attribution
      ├── iSpot: TV tune-in + brand lift study
      ├── Foursquare: footfall attribution (DOOH-to-store visit)
      └── TTD: post-exposure conversion tracking (display)
```

### Post-Cookie Considerations
- CTV is largely cookie-free by nature (device ID, IP-based household matching)
- DOOH has no user-level identifiers — audience targeting is probabilistic (footfall + POI data)
- LiveRamp HouseholdID resolves CTV + display across devices without cookies
- ACR data (Inscape) is IP-based, not cookie-based — unaffected by Privacy Sandbox
- Biggest identity challenge: CTV→mobile attribution (requires LiveRamp or IP resolution)

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| TTD platform fee | 15–21% of media spend |
| Hivestack DOOH DSP fee | 15–25% of DOOH media spend |
| Vistar Media fee | 20–30% of DOOH media spend |
| Inscape ACR data | $5,000–$15,000/month |
| iSpot measurement | $10,000–$30,000/month |
| Foursquare footfall | $3,000–$8,000/month |
| CTV CPM (premium inventory) | $25–$65 CPM |
| DOOH CPM | $8–$25 CPM (location-dependent) |
| **Total platform (excl. media)** | **$20,000–$100,000/month (2026)** |

### Pros
- Only architecture supporting true cross-screen unified frequency management
- ACR data (Inscape) provides unique competitive targeting (competitor TV audience extension)
- DOOH programmatic eliminates manual OOH buying — same DSP workflow
- Cookie-free by nature — most identity-resilient of all display architectures
- iSpot closed-loop TV measurement is most accurate in market

### Cons
- Very high cost: CTV CPMs ($25–65) vs. display ($2–8) — budget requirements are large
- Limited Russian/CIS inventory (no Western CTV supply in Russia)
- DOOH creative requirements are complex (multiple aspect ratios, dynamic variables)
- Attribution for CTV→store visit is probabilistic, not deterministic
- iSpot measurement requires 6+ week brand lift studies (not fast)

### Not For
- Performance (ROAS/CPA) campaigns
- Budgets under $20K/month
- Russian/CIS market
- B2B advertisers (TV audiences not B2B-segmentable)
- DR/conversion-focused strategies

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 10 | TV + OOH + digital = maximum reach |
| Cost | 2 | Most expensive stack |
| Data Quality | 7 | ACR is strong; DOOH is probabilistic |
| Brand Safety | 9 | Premium CTV = brand-safe by default |
| Latency | 7 | DOOH has screen playback delay |
| Identity Resilience | 10 | Cookie-free by nature |

---

## Variant 9: AdForm European GDPR-First

### Name
**AdForm + BlueConic + TCF v2.2 + 1plusX — European Consent-Driven Stack**

### Best For
EU-based advertisers in regulated industries (finance, pharma, insurance, B2B SaaS) for whom GDPR and ePrivacy compliance are non-negotiable. AdForm is EU-headquartered with full data residency in Europe, TCF v2.2 compliant by design. Best for: Scandinavian, DACH, Benelux, and French markets. B2B use case strengthened by 1plusX first-party data enrichment.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP | AdForm (EU-headquartered, data residency EU) |
| CDP | BlueConic (Dutch CDP, GDPR-native) |
| Consent | IAB TCF v2.2 (OneTrust or Cookiebot CMP) |
| Identity | 1plusX (1P data enrichment, EU-only) + AdForm 1P cookie |
| Verification | Meetrics (EU-based viewability) + AdForm IVT (built-in) |
| Brand Safety | AdForm contextual categorization + IAS optional |
| MMP | Adjust (EU data region) or AdForm attribution |
| Attribution | AdForm attribution + Adtriba (EU MMM tool) |
| Post-Cookie | AdForm ID (consent-based 1P) + contextual only without consent |
| Data Residency | EU data centers only (Frankfurt + Stockholm) |

### Data Flow

```
User visits site → CMP loads (OneTrust TCF v2.2)
  │
  ├── User grants consent (purpose 1–10, legitimate interest)
  │   │
  │   └── Consent signal sent to BlueConic CDP
  │       ├── Profile enrichment (1plusX audience taxonomy)
  │       ├── Segment creation (contextual + behavioral with consent)
  │       └── AdForm API push (consented segments only)
  │
  ├── User declines consent
  │   └── Contextual-only targeting (no user profiling, no 1P cookie)
  │       └── AdForm contextual API (IAB content categories)
  │
  ▼
AdForm DSP
  ├── Consented audience activation (BlueConic segments)
  ├── 1plusX enriched segments (EU publishers, B2B job titles)
  ├── Deal ID management (private marketplace EU publishers)
  └── Open exchange (Xandr EU, Index Exchange EU, Magnite EU)
           │
           ▼
  Meetrics viewability measurement (GDPR-compliant tag)
           │
           ▼
  AdForm attribution (consent-gated conversions only)
           │
           ▼
  Adtriba MMM (no user-level data, aggregate modeling)
```

### Post-Cookie Considerations
- AdForm ID is fully TCF v2.2 compliant: only set with Purpose 1 consent
- Without consent: pure contextual targeting (IAB taxonomy, semantic analysis)
- 1plusX provides publisher 1P data enrichment via seller-defined audiences (SDA) — no third-party cookie needed
- AdForm has no US-based data processing (critical for EU-US data transfer compliance post-Schrems II)
- Adtriba MMM operates on aggregated data only — GDPR-safe by design

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| AdForm DSP | €2,000–$8,000/month (tech fee) |
| BlueConic CDP | €1,500–$6,000/month |
| 1plusX data enrichment | €1,000–$4,000/month |
| Meetrics viewability | €500–$1,500/month |
| OneTrust CMP | €200–$800/month |
| Adtriba MMM | €1,000–$3,000/month |
| **Total platform (excl. media)** | **€3,000–$20,000/month (2026)** |

### Pros
- Best GDPR / ePrivacy compliance posture — EU data residency, TCF v2.2 by design
- No US data transfer risks (Schrems II compliant)
- 1plusX SDA enables B2B enrichment without cookie dependency
- Adtriba provides privacy-safe MMM without user-level data
- BlueConic is among the most privacy-forward CDPs available

### Cons
- Limited global reach (EU-focused supply only)
- No Russian market
- Consent rates in EU declining: 60–70% of users declining in some markets = large unreachable audience
- AdForm has smaller scale than DV360/TTD
- Meetrics coverage limited outside DACH/Benelux/Nordics
- Setup complexity high (CMP + CDP + TCF signal chain requires specialist)

### Not For
- Non-EU markets
- Performance campaigns requiring large-scale retargeting (consent gaps)
- Russian/CIS market
- Advertisers needing US publisher premium inventory

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 5 | EU supply only, consent gaps |
| Cost | 7 | Moderate for EU market |
| Data Quality | 7 | 1plusX + BlueConic, consent-limited |
| Brand Safety | 9 | EU compliance = high brand safety |
| Latency | 8 | EU-optimized infra |
| Identity Resilience | 8 | TCF + SDA + contextual fallback |

---

## Variant 10: Russia-Only DSP Stack Post-2022

### Name
**Getintent + Hybrid.ai + Between Exchange + AdRiver + MyTarget — Russia Sanctions-Resilient Stack**

### Best For
Russian advertisers who require a fully domestic programmatic stack after the 2022 exit of Google, Meta, and most Western DSPs from Russia. This stack covers the remaining Russian programmatic inventory across news media, video, mobile apps, and VK ecosystem — using only tools with Russian legal entities, RUB billing, and FAS/ФСТЭК compliant data handling.

### Full Stack

| Layer | Tool |
|-------|------|
| Primary DSP | Getintent (programmatic, news/media inventory) |
| Secondary DSP | Hybrid.ai (performance programmatic, mobile) |
| Exchange | Between Exchange (RU exchange, СМИ/медиа inventory) |
| Exchange 2 | Yandex RTB (YAN partner network) |
| Social/Video | MyTarget (VK + OK + VK Video) |
| Ad Server / Tracking | AdRiver (Russian ad server + tracking pixel) |
| Verification | AdFox (Yandex, built-in with YAN) + Weborama RU |
| MMP (mobile) | AppsFlyer RU entity + Appmetrica (Yandex) |
| Attribution | AdRiver attribution + Yandex Metrica goals |
| DMP | Яндекс DMP + АудиоМания segments (B2B) |
| Creative | Custom HTML5 banners + MyTarget DCO |
| Data Residency | 100% Russian servers (152-ФЗ compliant) |

### Data Flow

```
1P Data sources (CRM, site, mobile app)
  │
  ├── Upload to Yandex DMP (hashed email/phone)
  │   └── Activates across YAN + MyTarget
  │
  ├── Upload to Getintent DMP
  │   └── Activates across Getintent exchange
  │
  └── AdRiver tracking pixel (site + landing pages)
            │
            ▼
  ┌─────────────────────────────────────────┐
  │  Campaign structure (3 layers):          │
  │                                         │
  │  Layer 1 — Brand / news inventory       │
  │  Getintent → Between Exchange           │
  │  (РБК, Коммерсантъ, Ведомости,         │
  │   Lenta.ru, Meduza mirrors, Forbes RU) │
  │                                         │
  │  Layer 2 — Social + video              │
  │  MyTarget → VKontakte + OK + VK Video  │
  │                                         │
  │  Layer 3 — Performance + mobile        │
  │  Hybrid.ai → mobile apps + YAN         │
  └─────────────────┬───────────────────────┘
                    │
        AdRiver tracking (clicks + views)
        Weborama RU (optional viewability)
                    │
                    ▼
        Yandex Metrica (web conversions)
        Appmetrica (mobile conversions)
                    │
                    ▼
        ClickHouse / Yandex DataLens reporting
```

### Post-Cookie Considerations
- Russian market operates largely independently of Chrome Privacy Sandbox
- Yandex Browser (~20% RU market share) uses own cookie infrastructure
- MyTarget / VK use social graph IDs (cookie-independent for logged-in users)
- Between Exchange uses standard cookie-based targeting (affected by browser ITP on Safari/Firefox)
- Getintent offers IP-based targeting as cookie alternative

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| Getintent platform fee | 15–20% of media spend |
| Hybrid.ai platform fee | 15–25% of media spend |
| MyTarget | 0% (direct platform) |
| Between Exchange fees | Negotiated per deal |
| AdRiver ad server | ₽15,000–50,000/month |
| Weborama RU verification | ₽20,000–60,000/month |
| AppsFlyer RU MMP | ₽10,000–40,000/month |
| **Total platform (excl. media)** | **₽80,000–400,000/month (2026)** |

### Pros
- 100% Russian legal entities — no sanctions risk, no currency conversion
- Full coverage of Russian programmatic inventory (news, video, social, mobile)
- All data processing within Russian jurisdiction (152-ФЗ)
- Between Exchange has exclusive СМИ inventory not in Yandex
- AdRiver is the only Russian-legal ad server with full tracking capabilities

### Cons
- Technology significantly behind Western counterparts (limited ML optimization)
- No clean-room capabilities
- Brand safety standards far below GARM/Western norms
- Getintent / Hybrid.ai have limited cross-device identity resolution
- Attribution accuracy worse than Western MMPs
- Between Exchange inventory quality is unverified (bot traffic risk higher)
- No access to premium global supply

### Not For
- Global / EU markets
- Brand safety-critical categories (financial services ads in Western markets)
- Advertisers with cross-border measurement requirements
- B2B advertisers (professional targeting weak in Russian DSPs)

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 9 (RU) / 0 (global) | Full RU coverage, no global |
| Cost | 9 | Low absolute costs in RUB |
| Data Quality | 5 | Limited identity graph, basic DMP |
| Brand Safety | 3 | No GARM, basic IVT |
| Latency | 9 | Local infra, fast RU bidding |
| Identity Resilience | 6 | VK graph strong, open exchange weak |

---

## Variant 11: Data Clean Room Enterprise

### Name
**Amazon Marketing Cloud + Google ADH + Snowflake Clean Room — Privacy-Safe Multi-Walled-Garden Attribution**

### Best For
Large advertisers running simultaneous campaigns across Amazon DSP, Google DV360, and open web — who need cross-channel attribution without violating user privacy or violating each publisher's data use restrictions. This is not a media buying stack — it is a measurement and optimization infrastructure layer that sits above media buying tools. Required for any brand spending $1M+/year across multiple walled gardens.

### Full Stack

| Layer | Tool |
|-------|------|
| Clean Room 1 | Amazon Marketing Cloud (AMC) — Amazon data |
| Clean Room 2 | Google Ads Data Hub (ADH) — Google/YouTube data |
| Clean Room 3 | Snowflake Data Clean Room (open internet + publisher data) |
| Data Layer | Snowflake (central hub) + AWS S3 (AMC export) + BigQuery (ADH export) |
| Identity Bridge | LiveRamp Safe Haven (cross-clean-room identity matching) |
| MMP | Adjust + AppsFlyer (both clean-room integrated) |
| Attribution Model | Meridian MMM (Google) + Measured (incrementality testing) |
| Audience Activation | AMC audiences → Amazon DSP; ADH audiences → DV360; Snowflake → TTD |
| Query Layer | SQL (AMC + ADH) + Python notebooks (Snowflake) |
| Orchestration | dbt (transformations) + Apache Airflow (pipeline) |

### Data Flow

```
Media buying (parallel)
  ├── Amazon DSP → impressions/clicks/purchases → AMC
  ├── DV360 / Google Ads → impressions/clicks → ADH  
  ├── TTD / open web → impressions → Snowflake (via log files)
  └── MMP (Adjust) → conversions → Snowflake
                              │
         ┌────────────────────┴─────────────────────┐
         │                                           │
         ▼                                           ▼
    Amazon AMC                               Google ADH
    (SQL queries on                          (SQL queries on
     hashed Amazon IDs)                      hashed Google IDs)
         │                                           │
         └──────────────────┬────────────────────────┘
                            │
                   LiveRamp Safe Haven
              (cross-clean-room ID bridge,
               match AMC + ADH users without PII)
                            │
                            ▼
                   Snowflake (central)
              ├── Deduplicated attribution model
              ├── Path-to-purchase across platforms
              ├── Incrementality test results (Measured)
              ├── MMM coefficients (Meridian input)
              └── Audience creation (new segments back to DSPs)
                            │
                            ▼
                   dbt transformation
                   Airflow pipeline
                            │
                            ▼
                   Looker / Tableau dashboard
                   "True multi-touch attribution"
```

### Post-Cookie Considerations
- Clean rooms are the post-cookie measurement standard — designed for a world without cross-site cookies
- AMC and ADH process only hashed IDs within walled garden boundaries — no PII ever leaves
- LiveRamp Safe Haven enables the only legal method of cross-walled-garden user matching
- Snowflake clean rooms allow publisher data collaboration via differential privacy guarantees
- This stack is future-proof: as cookies disappear, clean room SQL remains the valid attribution path

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| Amazon Marketing Cloud | Included with Amazon DSP (requires $35K/mo DSP) |
| Google Ads Data Hub | Free (requires DV360/Google Ads spend) |
| Snowflake (compute + storage) | $5,000–$20,000/month |
| LiveRamp Safe Haven | $15,000–$50,000/month |
| Measured (incrementality) | $5,000–$20,000/month |
| Meridian MMM (data science team) | $8,000–$25,000/month (team cost) |
| Airflow + dbt (engineering) | $5,000–$15,000/month (team cost) |
| **Total (measurement layer only)** | **$20,000–$120,000/month (2026)** |

### Pros
- Only way to achieve cross-walled-garden attribution legally in 2026
- AMC + ADH SQL gives full path-to-purchase visibility without PII exposure
- Audience creation from clean room insights closes the loop (insight → activation)
- Future-proof: clean room SQL survives all cookie/tracking changes
- Snowflake is vendor-neutral — works with any publisher

### Cons
- Extremely expensive ($20K–$120K/month for measurement alone — before media spend)
- Requires data engineering team (SQL, dbt, Airflow, Python)
- AMC requires Amazon DSP spend; ADH requires DV360 spend — circular dependency
- LiveRamp Safe Haven pricing is opaque and expensive
- 4–12 week setup before first insights
- Not a media buying tool — must be layered on top of existing stacks

### Not For
- Brands with under $1M/year total media spend
- Teams without data engineers
- Russian market
- SMB (wrong scale entirely)
- Time-sensitive campaigns (long setup + query run times)

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | N/A | Measurement layer, not buying |
| Cost | 1 | Most expensive stack in this list |
| Data Quality | 10 | Ground truth from all walled gardens |
| Brand Safety | 9 | Cross-garden signal = better brand safety data |
| Latency | 3 | Query processing: hours to days |
| Identity Resilience | 10 | Designed for post-cookie world |

---

## Variant 12: Performance-Programmatic Hybrid

### Name
**DV360 + Criteo + Revealbot — Automated Performance Programmatic for Mid-Market**

### Best For
Mid-market brands ($5K–$50K/month) who need both brand awareness (DV360 open web) and commerce retargeting (Criteo), automated by a bid management layer (Revealbot). Particularly good for DTC (Direct-to-Consumer), subscription SaaS, and hybrid commerce/brand advertisers. Revealbot automates bidding rules, budget pacing, and creative rotation across both DSPs from a single interface.

### Full Stack

| Layer | Tool |
|-------|------|
| DSP (brand/upper funnel) | Google DV360 (display + YouTube) |
| DSP (performance/retargeting) | Criteo Commerce Growth |
| Automation Layer | Revealbot (bid rules + budget automation) |
| CDP | Segment (Team tier) |
| Product Feed | Google Merchant Center → DV360 Studio (DCO) |
| Attribution | GA4 (web) + Northbeam (cross-channel) |
| Verification | DoubleVerify (DV360) + Criteo built-in IVT |
| Creative | DV360 Studio (responsive display) + Criteo DPA |
| Post-Cookie | Google PPID + Criteo ID + contextual fallback |
| Reporting | Northbeam cross-channel dashboard |

### Data Flow

```
Segment CDP (1P customer data)
  ├── High-value segments → DV360 (PAIR match)
  ├── Cart abandoners → Criteo (email hash)
  └── New customer lookalike → both platforms
                    │
                    ▼
  ┌────────────────────────────────────────────┐
  │             Revealbot Automation           │
  │                                            │
  │  DV360 rules:                              │
  │  ├── Increase budget if CPC < $1.50        │
  │  ├── Pause ad groups if CTR < 0.05%        │
  │  └── Rotate creatives every 7 days         │
  │                                            │
  │  Criteo rules:                             │
  │  ├── Increase ROAS target if cart > $200   │
  │  ├── Exclude converters (24h window)       │
  │  └── Auto-pause low-CTR dynamic ads        │
  └───────────────────┬────────────────────────┘
                      │
          DV360 (brand upper funnel)
          YouTube TrueView + Display Network
          Audience: in-market + lookalike
                      │
          Criteo (retargeting + prospecting)
          Cart abandon + product viewers
          Criteo Commerce Graph prospecting
                      │
                      ▼
          Northbeam attribution
          ├── Cross-channel de-duplication
          ├── MTA model (data-driven)
          └── Incrementality estimates
                      │
                      ▼
          GA4 conversion tracking
          └──► Looker Studio unified dashboard
```

### Post-Cookie Considerations
- DV360 portion: Google PPID + PAIR + Topics API for unauthenticated
- Criteo portion: Criteo ID (email-based) + UID 2.0 integration
- Revealbot automation rules are conversion-signal-agnostic (work regardless of attribution model)
- Northbeam uses probabilistic modeling + first-party data signals — less cookie-dependent than view-through attribution

### Cost Estimate (2026)

| Item | Cost (2026) |
|------|-------------|
| DV360 platform fee | 2–5% of media spend |
| Criteo DSP fee | 20–35% of media spend |
| Revealbot | $99–$499/month |
| Segment (Team) | $500–$2,000/month |
| Northbeam | $1,000–$3,000/month |
| **Total platform (excl. media)** | **$5,000–$25,000/month (2026)** |

### Pros
- Best of both worlds: DV360 for brand awareness + Criteo for commerce retargeting
- Revealbot automation removes manual bid management (significant time savings)
- Northbeam solves cross-platform attribution without expensive clean rooms
- Segment unifies 1P data feeding both platforms
- Moderate setup complexity (1–2 weeks, no engineering needed)

### Cons
- Criteo's high DSP fee (20–35%) makes combined stack expensive on performance side
- Google-dependency for DV360 component (same lock-in as Variant 1, smaller scale)
- Limited Russian market coverage
- Revealbot automation rules require continuous tuning (not set-and-forget)
- Attribution conflict between Northbeam, GA4, and Criteo native (three attribution stories)

### Not For
- Russian/CIS market
- Pure brand awareness (no commerce component)
- Budgets under $5K/month
- B2B without commerce component
- Teams wanting single-platform simplicity

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Reach | 8 | DV360 global reach + Criteo commerce |
| Cost | 5 | Moderate; Criteo fee is high |
| Data Quality | 7 | 1P via Segment + Northbeam |
| Brand Safety | 8 | DV360 + DV native integration |
| Latency | 8 | Revealbot adds minimal overhead |
| Identity Resilience | 7 | PPID + Criteo ID + contextual |

---

## Comparison Table

| # | Variant | Reach | Cost | Data Quality | Brand Safety | Latency | Identity Resilience | Total (avg) |
|---|---------|-------|------|-------------|-------------|---------|---------------------|-------------|
| 1 | DV360 + Segment Enterprise | 9 | 4 | 9 | 10 | 8 | 9 | **8.2** |
| 2 | Trade Desk UID 2.0 | 8 | 5 | 9 | 8 | 9 | 10 | **8.2** |
| 3 | StackAdapt SMB | 6 | 8 | 8 | 7 | 8 | 7 | **7.3** |
| 4 | MyTarget RU In-House | 9 (RU) | 10 | 8 | 4 | 9 | 9 (RU) | **8.2 (RU)** |
| 5 | Criteo Commerce Growth | 7 | 4 | 10 | 6 | 8 | 8 | **7.2** |
| 6 | Amazon DSP Retail Media | 6 | 3 | 10 | 9 | 9 | 10 | **7.8** |
| 7 | Prebid Header Bidding OSS | 10 | 10 | 7 | 6 | 7 | 9 | **8.2** |
| 8 | CTV/DOOH Cross-Screen | 10 | 2 | 7 | 9 | 7 | 10 | **7.5** |
| 9 | AdForm GDPR-First EU | 5 | 7 | 7 | 9 | 8 | 8 | **7.3** |
| 10 | Russia-Only DSP Post-2022 | 9 (RU) | 9 | 5 | 3 | 9 | 6 | **6.8 (RU)** |
| 11 | Data Clean Room Enterprise | N/A | 1 | 10 | 9 | 3 | 10 | **6.6*** |
| 12 | Performance-Programmatic Hybrid | 8 | 5 | 7 | 8 | 8 | 7 | **7.2** |

*Variant 11 is a measurement layer, not a media buying stack — average score not directly comparable.

---

## Selection Guide

### By Budget Level

**Under $5,000/month:**
- StackAdapt SMB (Variant 3) — best B2B self-serve
- MyTarget (Variant 4) — Russia only, no DSP fee
- Russia-Only DSP (Variant 10) — Russia only, maximum reach

**$5,000–$25,000/month:**
- Performance-Programmatic Hybrid (Variant 12) — best mid-market all-rounder
- Trade Desk UID 2.0 (Variant 2) — if post-cookie identity is priority
- AdForm GDPR-First (Variant 9) — if EU compliance is critical
- Criteo Commerce Growth (Variant 5) — if e-commerce retargeting is core

**$25,000–$100,000/month:**
- DV360 + Segment Enterprise (Variant 1) — Google ecosystem lock-in justified
- Amazon DSP (Variant 6) — if selling on Amazon
- CTV/DOOH Cross-Screen (Variant 8) — if brand awareness + TV is the goal

**Over $100,000/month:**
- Data Clean Room Enterprise (Variant 11) — mandatory at this scale for proper attribution
- DV360 + Segment + Data Clean Room layered architecture

### By Market

**Russia only:**
- Variant 4 (MyTarget) — VK/social focus, zero cost
- Variant 10 (Russia DSP post-2022) — full programmatic coverage

**Russia + Limited Global:**
- Variant 4 + Variant 3 run in parallel (separate budgets/platforms)

**Global only:**
- Variants 1, 2, 3, 5, 6, 7, 8, 9, 12

**EU-specific (GDPR-critical):**
- Variant 9 (AdForm) is the only fully compliant choice

### By Use Case

| Use Case | Primary Recommendation | Secondary |
|----------|----------------------|-----------|
| B2B SaaS global | Variant 3 (StackAdapt + Bombora) | Variant 2 (TTD) |
| B2B analytics (our context) | Variant 3 → Variant 2 (scale up) | Variant 12 |
| E-commerce global | Variant 5 (Criteo) + Variant 6 (Amazon) | Variant 12 |
| Brand awareness | Variant 8 (CTV/DOOH) | Variant 1 (DV360) |
| Russia consumer | Variant 4 (MyTarget) | Variant 10 |
| Russia B2B | Variant 4 + Getintent B2B segments | Variant 10 |
| Post-cookie identity leader | Variant 2 (UID 2.0) | Variant 1 (PAIR) |
| Maximum compliance (EU) | Variant 9 (AdForm) | — |
| Cross-channel attribution | Variant 11 (Clean Rooms) | — |
| Publisher monetization | Variant 7 (Prebid) | — |

### Post-Cookie Readiness Ranking

1. **Variant 2** (TTD UID 2.0) — UID 2.0 is the open internet standard
2. **Variant 11** (Clean Rooms) — designed for post-cookie world
3. **Variant 1** (DV360 PAIR) — Google's privacy-safe identity within walled garden
4. **Variant 8** (CTV/DOOH) — inherently cookie-free
5. **Variant 6** (Amazon DSP) — own auth graph
6. **Variant 7** (Prebid) — multi-ID module support
7. **Variant 9** (AdForm) — TCF + SDA + contextual
8. **Variant 12** (Hybrid) — dual identity (PPID + Criteo ID)
9. **Variant 5** (Criteo) — Criteo ID email-based
10. **Variant 3** (StackAdapt) — IP/domain targeting + partial UID 2.0
11. **Variant 4** (MyTarget) — own ecosystem, post-cookie N/A
12. **Variant 10** (Russia DSP) — post-cookie partially relevant (Chrome limited in RU)

---

## Russian-Market Deep Picks

### Primary Stack: MyTarget + Yandex Audiences (Variant 4)

For any Russia-first advertiser, MyTarget + Yandex is the non-negotiable foundation. The VK ecosystem (VKontakte + Odnoklassniki + VK Video) provides the only social targeting in Russia at scale, and Yandex's authenticated user base (Yandex ID, 90M+ MAU) delivers strong identity without third-party cookies.

**Recommended configuration for marketing analytics company:**
- MyTarget: targeting CMOs, marketing directors via job title segments + interest categories (marketing, business, analytics)
- Yandex Direct YAN: remarketing from site visitors + lookalike from lead database
- Budget split: 60% MyTarget (brand + awareness) / 40% YAN (retargeting + intent)
- Attribution: Yandex Metrica (required — MetrikaID integration) + AdRiver cross-platform
- Creative format: MyTarget native ad (works in VK feed, highest CTR), YAN adaptive banner

**Russian B2B-specific capabilities:**
- HeadHunter (hh.ru) professional segments: target by industry + job function (available via Hybrid.ai partnership)
- Yandex Business segments: companies segmented by OKVED via Yandex Business (contractor lead database)
- 2GIS ads: B2B reach for companies with physical offices (accounting, legal, consulting)
- Email remarketing via Yandex Audiences: upload client list (emails/phones) → lookalike reaches similar companies

### Full Russian Stack for B2B Analytics Company (2026)

```
Budget: ₽150,000–500,000/month total programmatic

Channel allocation:
├── MyTarget (VK ecosystem) — ₽60,000–200,000/month
│   ├── VKontakte feed native (CMO/marketing director targeting)
│   ├── Lookalike from existing client emails
│   └── B2B interest categories: marketing, analytics, business development
│
├── Yandex Direct (YAN + Search retargeting) — ₽50,000–150,000/month
│   ├── YAN display: site visitors (7d) + lookalike
│   ├── Search: remarketing from non-converting site visitors
│   └── Brand search protection
│
├── Getintent (news/media inventory) — ₽20,000–80,000/month
│   ├── Contextual: marketing industry news (RBK, Ведомости, Forbes RU)
│   └── B2B interest segments from Getintent DMP
│
└── Between Exchange (premium RU СМИ) — ₽20,000–70,000/month
    └── Direct deal: тематические блоки в маркетинговых разделах РБК/Forbes
```

**Typical CPM benchmarks Russia B2B (2026):**
- MyTarget B2B targeting: ₽120–280 CPM
- YAN (contextual): ₽80–150 CPM
- Between Exchange (premium placement): ₽400–1,200 CPM
- Getintent B2B segments: ₽150–350 CPM

**Data & Measurement:**
- Yandex Metrica: server-side goal tracking (bounce rate, form fills, demo requests)
- Appmetrica: if mobile app exists
- ClickHouse (self-hosted): raw event log from AdRiver pixels → business-level reporting
- CRM sync: AmoCRM or Bitrix24 → Yandex Audiences for lead lookalike

**Compliance (Russian law):**
- 152-ФЗ: all data processed on Russian servers (MyTarget, Yandex, AdRiver — all compliant)
- Закон о рекламе: all creatives marked "Реклама" + advertiser disclosure
- Роскомнадзор: no data transfer to sanctioned US entities (Meta, Google Analytics Universal = avoid)

---

## Global-Market Deep Picks

### Primary Stack: Trade Desk UID 2.0 → Clean Room Scale-Up (Variants 2 + 11)

For global expansion from a marketing analytics company context, the recommended progression is:

**Phase 1 — Entry ($8K–$20K/month):**
Start with StackAdapt + Bombora (Variant 3). Bombora intent data covers your exact category (marketing analytics, B2B SaaS). StackAdapt self-serve enables launch within days. Target B2B audiences by job title (CMO, VP Marketing, Head of Analytics) + intent topics (marketing analytics, attribution, programmatic advertising, marketing mix modeling).

**Phase 2 — Scale ($20K–$60K/month):**
Add The Trade Desk (Variant 2). Build UID 2.0 seed from existing customer emails via mParticle or Segment. Run TTD alongside StackAdapt for incremental reach on premium open web (WSJ, Bloomberg, Adweek — direct PMPs through TTD Marketplace). Snowflake setup begins for cross-channel attribution.

**Phase 3 — Enterprise ($60K+/month):**
Layer Google ADH (requires DV360 activation) + Snowflake clean room for multi-touch attribution. Commission Measured for incrementality testing to optimize budget allocation across Variant 2 (TTD), Variant 3 (StackAdapt), and any paid social. At this stage, clean-room attribution (Variant 11) becomes the measurement standard.

### Recommended Global Stack for Marketing Analytics Company

```
Target audience: CMOs, VP Marketing, Head of Performance Marketing,
                  Analytics Directors at companies 200–5,000 employees

Channel plan:
├── StackAdapt (primary B2B programmatic) — $3,000–8,000/month
│   ├── Bombora topics: Marketing Analytics, Attribution, Programmatic,
│   │   Marketing Mix Modeling, Customer Data Platform
│   ├── IP targeting: known prospect company IPs
│   └── Retargeting: site visitors (pricing page, case studies)
│
├── The Trade Desk (premium open web) — $5,000–15,000/month
│   ├── PMP deals: Adweek, Marketing Week, Digiday, eMarketer
│   ├── UID 2.0 audience: hashed emails from CRM
│   └── CTV: connected TV pre-roll on business/marketing content
│
├── LinkedIn Ads (not programmatic, but essential B2B)
│   — handled separately, feeds UID 2.0 email audiences to TTD
│
└── Measurement
    ├── Northbeam (cross-channel MTA) — $1,000–2,000/month
    ├── Measured (incrementality) — quarterly tests — $5,000 per study
    └── Snowflake (central data warehouse) — $500–2,000/month
```

**Key global B2B programmatic considerations for marketing analytics company:**

1. **Content adjacency targeting:** Bid for adjacency to programmatic/AdTech content on Digiday, Adweek, Marketing Week, eMarketer — the exact context where your buyers consume information. StackAdapt and TTD both support URL-level targeting for PMPs.

2. **Bombora topics to activate (2026 relevance):** Marketing Attribution, Marketing Mix Modeling, Programmatic Advertising, Customer Data Platform, First-Party Data Strategy, Privacy-Safe Measurement, Connected TV Advertising, Retail Media

3. **Post-cookie identity seeding:** Export all customers + qualified leads from CRM → SHA-256 hash → upload to TTD (UID 2.0 seed) + StackAdapt (1P audience). Then build lookalike from this seed. This is the highest-quality prospect targeting possible in post-cookie programmatic.

4. **Frequency management:** Cap at 3 impressions/user/week for awareness, 8/week for retargeting. Use StackAdapt's built-in frequency cap + TTD campaign-level frequency across placements.

5. **Attribution benchmark for this context:**
   - Expected CPM: $15–$35 (B2B premium programmatic)
   - Expected CTR: 0.08%–0.15% (B2B display benchmark)
   - Expected CPC: $10–$40 (B2B programmatic)
   - Expected cost per demo request: $200–$800 (marketing analytics category)
   - UID 2.0 match rate: 45–60% on CRM upload (US), 25–40% (EU)

---

*Last updated: April 2026 | Context: Programmatic / RTB research for marketing analytics company*
*Post-cookie reference: Chrome Privacy Sandbox GA (Topics API v2, Protected Audience v1.2) as of Q1 2026*
*Russia market note: All Russian-market data reflects post-February 2022 sanctions landscape*
