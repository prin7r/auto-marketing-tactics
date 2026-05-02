# ABM / EBM / Personalization — Architecture Variants (Wave 05)

**Date:** April 2026
**Context:** B2B marketing analytics company (analytics, tactical/strategic services, reports)
**Markets:** Russia (primary, RU-specific stack noted), Global (secondary)
**Based on research:** files 01–04 (tools, platforms, APIs, methodologies)

> **Google Optimize sunset note:** Google Optimize was shut down on September 30, 2023. Any stack that referenced it must migrate to Statsig, GrowthBook, VWO, or Optimizely. This document uses only current (2025–2026) successors.

---

## Overview

ABM/EBM personalization stacks sit at the intersection of three capability axes:

1. **Account identification & intent** — knowing *who* is on your site and *why* (6sense, Demandbase, Clearbit, Mindbox)
2. **Experimentation engine** — running statistically valid A/B or multivariate tests (Statsig, GrowthBook, Optimizely, VWO, Eppo)
3. **Personalization layer** — serving the right variant to the right segment (Mutiny, Dynamic Yield, Bloomreach, Adobe Target, HubSpot Smart Content)

These three axes plug into a **data backbone** (CDP + CRM + warehouse) that unifies the identity graph and powers downstream activation.

This document maps 12 archetypal stacks across the full complexity spectrum — from a two-tool lightweight setup to a full enterprise data mesh — with honest cost, scoring, and fit guidance for 2026 operating conditions.

---

## Decision Matrix

| # | Name | Monthly Cost (2026) | Setup Time | ABM Maturity Required | Statistical Rigor | Best Market |
|---|------|-------------------|------------|----------------------|------------------|-------------|
| 1 | 6sense + Optimizely Enterprise | $18,000–45,000 | 3–6 mo | High | Very High | Global Enterprise |
| 2 | Statsig-First Product-Led | $500–3,500 | 1–3 wk | Low–Med | Very High | Global PLG/SaaS |
| 3 | GrowthBook OSS + Hightouch | $300–1,500 | 2–4 wk | Low | High | Global Mid-Market |
| 4 | HubSpot ABM Mid-Market | $1,500–4,000 | 1–2 wk | Medium | Medium | Global SMB/MM |
| 5 | Adobe Experience Enterprise | $25,000–80,000 | 6–12 mo | Very High | High | Global Enterprise |
| 6 | Mindbox + Retail Rocket (RU) | ₽120,000–350,000 ($1,300–3,800) | 2–6 wk | Medium | Medium | Russia/CIS |
| 7 | Bloomreach E-com | $3,000–12,000 | 3–8 wk | Medium | Medium–High | Global E-commerce |
| 8 | Dynamic Yield Full-Funnel | $8,000–25,000 | 4–8 wk | Medium–High | High | Global Retail/SaaS |
| 9 | LaunchDarkly Feature-Flag First | $1,000–6,000 | 1–2 wk | Low | High | Global Engineering-Led |
| 10 | Lightweight Mutiny + Clearbit | $800–2,500 | 1–2 wk | Low | Low | Global SMB/Startup |
| 11 | Terminus + Drift Conversational ABM | $4,000–14,000 | 2–4 wk | Medium–High | Medium | Global B2B Enterprise |
| 12 | Open-Source Experimentation | $200–800 | 3–6 wk | Low | Very High | Global Cost-Sensitive |

---

## Variant 1: 6sense + Optimizely Enterprise

### Best For
Large B2B enterprises (500+ employees, $50M+ ARR) with a dedicated marketing ops team. Ideal for companies selling complex products to multi-stakeholder buying committees where account-level intent data drives pipeline.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│                     INTENT & IDENTIFICATION LAYER                    │
│  ┌───────────────┐   ┌────────────────┐   ┌──────────────────────┐   │
│  │  6sense       │   │  Demandbase    │   │  G2 / TrustRadius    │   │
│  │  Revenue AI   │   │  One (ABM)     │   │  (buyer intent)      │   │
│  │  (predictive  │   │  (ad targeting │   │                      │   │
│  │   stage model)│   │  + web person.)│   │                      │   │
│  └──────┬────────┘   └───────┬────────┘   └──────────┬───────────┘   │
│         └────────────────────┴──────────────────────── │              │
│                              ▼                                        │
│                  ┌─────────────────────┐                              │
│                  │  Segment CDP        │  ← unified account profile   │
│                  │  (identity stitching│                              │
│                  │   + trait forwarding│                              │
│                  └──────────┬──────────┘                              │
└─────────────────────────────┬────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                  EXPERIMENTATION LAYER                               │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Optimizely Feature Experimentation (SDK + Full Stack)         │  │
│  │  — server-side experiments on account segments                 │  │
│  │  — sequential testing + CUPED variance reduction               │  │
│  │  — Opal AI (auto-insights, winner detection, anomaly alerts)   │  │
│  └────────────────────┬───────────────────────────────────────────┘  │
│                       │                                              │
│  ┌────────────────────▼───────────────────────────────────────────┐  │
│  │  Mutiny (ABM website personalization)                          │  │
│  │  — account-level page swaps (hero, CTA, proof points)          │  │
│  │  — playbooks by 6sense segment (Awareness / Consideration /    │  │
│  │    Decision / Purchase)                                         │  │
│  └────────────────────┬───────────────────────────────────────────┘  │
└─────────────────────────────┬────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                  CRM + ACTIVATION LAYER                              │
│  ┌──────────────┐   ┌───────────────┐   ┌────────────────────────┐   │
│  │  Salesforce  │   │  Marketo      │   │  6sense Ads (DSP)      │   │
│  │  (account    │   │  Engage       │   │  — programmatic ABM    │   │
│  │   scoring,   │   │  (nurture     │   │    display/LinkedIn    │   │
│  │   pipeline)  │   │   sequences)  │   │                        │   │
│  └──────────────┘   └───────────────┘   └────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                  DATA WAREHOUSE (Analytics)                          │
│  Snowflake + dbt + Looker — experiment results, pipeline attribution │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. 6sense de-anonymizes site visitors; assigns buying-stage predictions per account
2. Account traits flow into Segment CDP → enriched unified profiles
3. Segment forwards account segment membership to Optimizely audiences
4. Optimizely runs server-side experiments bucketed by account segment
5. Mutiny reads 6sense stage in real time; swaps website content per account
6. Engagement events flow back to Segment → Snowflake for warehouse-level attribution
7. Salesforce updates account scores; Marketo triggers stage-appropriate sequences
8. 6sense DSP runs retargeting ads to "in-market" accounts not yet engaging

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| 6sense Revenue AI (team tier) | $8,000–18,000 |
| Optimizely Feature Experimentation (enterprise) | $4,000–10,000 |
| Mutiny (growth tier) | $1,500–4,000 |
| Segment CDP (business) | $1,200–3,000 |
| Salesforce + Marketo (existing, add-on ABM) | $2,500–6,000 |
| Snowflake + dbt Cloud | $800–2,000 |
| Demandbase One (optional add-on) | $3,000–8,000 |
| **Total** | **$18,000–45,000/mo** |

### Pros
- Best-in-class predictive intent; 6sense stage model is the industry gold standard
- Optimizely CUPED + sequential testing produces fastest statistically valid results
- Mutiny + 6sense integration is native; zero custom code for account personalization
- Full-funnel attribution: ad → web → email → CRM closed-loop

### Cons
- Extremely expensive; ROI requires $5M+ annual pipeline influence to justify
- 3–6 month onboarding before full intent model calibration
- Requires dedicated marketing ops + data engineer
- Overkill for companies with <5,000 target accounts

### Not For
Startups, SMBs, or companies without a Salesforce + Marketo backbone already in place.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 10 | 6sense AI buying stage is market-leading |
| Cost | 2 | One of the most expensive stacks available |
| Statistical Rigor | 9 | Optimizely CUPED + sequential testing |
| Personalization Depth | 9 | Full account-level content swaps across channels |
| Integration Breadth | 9 | Native connectors to every major enterprise tool |
| Time-to-Insight | 7 | Calibration lag; but once running, near real-time |

---

## Variant 2: Statsig-First Product-Led

### Best For
PLG SaaS companies (10–500 employees) that ship features rapidly and need high-velocity experimentation with light ABM overlay. Engineering team already owns the stack; marketing plugs in via Segment.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│               IDENTIFICATION / CDP LAYER                             │
│  ┌──────────────────────────────────────────────────────────────┐    │
│  │  Segment (Twilio) — event collection + identity resolution   │    │
│  │  — identify() calls on signup/login/upgrade                  │    │
│  │  — company_id trait forwarded to Statsig                     │    │
│  └──────────────────────┬─────────────────────────────────────── │    │
└─────────────────────────┬────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────────────┐
│               EXPERIMENTATION LAYER (Statsig)                        │
│  ┌──────────────────────────────────────────────────────────────┐    │
│  │  Statsig Experiments + Feature Gates                         │    │
│  │  — company_id as experimental unit (account-level rollout)   │    │
│  │  — sequential testing (SPRT) built in                        │    │
│  │  — Pulse: auto-computed metric guardrails                    │    │
│  │  — Warehouse Native: results flow to Snowflake/BigQuery      │    │
│  └──────────────────────┬─────────────────────────────────────── │    │
└─────────────────────────┬────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────────────┐
│               ANALYTICS + PRODUCT OBSERVABILITY                      │
│  ┌──────────────────┐    ┌───────────────────────────────────────┐   │
│  │  PostHog         │    │  Statsig Metrics Layer                │   │
│  │  (funnels,       │    │  (CUPED variance reduction,           │   │
│  │   session replay,│    │   meta-analysis across experiments)   │   │
│  │   feature flags) │    │                                       │   │
│  └──────────────────┘    └───────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────────────┐
│               CRM + LIGHT ABM LAYER                                  │
│  ┌──────────────────┐    ┌───────────────────────────────────────┐   │
│  │  HubSpot CRM     │    │  Clearbit (company enrichment)        │   │
│  │  (deal tracking, │    │  — industry, size, tech stack         │   │
│  │   Statsig events │    │  — forwarded as Statsig custom        │   │
│  │   via Segment)   │    │    experiment dimensions              │   │
│  └──────────────────┘    └───────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Users sign up; Segment fires `identify` with `company_id`, plan, and enriched traits from Clearbit
2. Statsig receives company traits; gates and experiments use `company_id` as the stable unit
3. Experiments run at company level (preventing within-account contamination)
4. PostHog captures funnel events; Statsig Pulse auto-computes primary + guardrail metrics
5. Warehouse Native pushes experiment assignments + results to Snowflake/BigQuery
6. HubSpot receives conversion events via Segment; sales team sees experiment context in contact timeline

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| Statsig (Pro, up to 5M events/day) | $300–1,200 |
| Segment (team tier) | $120–600 |
| PostHog (cloud, self-serve) | $50–400 |
| Clearbit Enrichment (pay-per-reveal) | $100–800 |
| HubSpot CRM (starter/pro) | $50–450 |
| **Total** | **$620–3,450/mo** |

### Pros
- Fastest experimentation velocity of any stack (Statsig ships 2-click experiments)
- SPRT sequential testing means you can stop experiments early without p-hacking
- company_id unit prevents network effects / spillover within accounts
- PostHog + Statsig together replace Google Optimize + Google Analytics (both sunsetted/neutered)
- OSS-friendly: PostHog is fully self-hostable

### Cons
- Light ABM: no deep intent data (no 6sense/Demandbase)
- Personalization is feature-flag driven, not content-swap driven
- Not suited for website personalization without additional Mutiny or VWO layer

### Not For
Companies needing display ad ABM, rich content personalization (landing page swaps), or enterprise account-based advertising.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 5 | Company trait–based segmentation only; no predictive intent |
| Cost | 9 | Excellent value; scales gracefully |
| Statistical Rigor | 10 | SPRT + CUPED; best in class for SaaS velocity |
| Personalization Depth | 5 | Flag-based; no content swap |
| Integration Breadth | 7 | Segment connects to 300+ destinations |
| Time-to-Insight | 9 | Statsig Pulse delivers results within hours of significance |

---

## Variant 3: GrowthBook OSS + Hightouch

### Best For
Mid-market SaaS or e-commerce companies with a data warehouse already in place (Snowflake/BigQuery/Redshift) that want warehouse-native experimentation without vendor lock-in. Engineering-friendly; marketing ops team comfortable with SQL.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│               DATA WAREHOUSE (Source of Truth)                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Snowflake / BigQuery / Redshift                               │  │
│  │  ← event streams from product (Segment / Rudderstack / raw)   │  │
│  │  ← dbt models: user_experiment_assignments, conversion_events  │  │
│  └────────────────────────┬───────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────────┘
                             │
              ┌──────────────┴──────────────┐
              ▼                             ▼
┌─────────────────────┐        ┌────────────────────────────┐
│  GrowthBook         │        │  dbt (transformation)      │
│  (self-hosted OSS   │        │  — experiment assignment   │
│   or cloud $0–$500) │        │    models                  │
│  — warehouse-native │        │  — metric definitions      │
│    experiment       │        │  — exposure deduplication  │
│    analysis         │        └────────────────────────────┘
│  — Bayesian +       │
│    frequentist modes│
│  — feature flags    │
└──────────┬──────────┘
           │  experiment results
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│               ACTIVATION: Hightouch Reverse ETL                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Hightouch — syncs warehouse segments to:                      │  │
│  │    → Mutiny (account-level content personalization)            │  │
│  │    → HubSpot (contact/company traits + list membership)        │  │
│  │    → LinkedIn Campaign Manager (matched audiences)             │  │
│  │    → Intercom (user segment attributes)                        │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PERSONALIZATION OUTPUT                                              │
│  Mutiny — website personalization driven by warehouse segments       │
│  HubSpot Smart Content — email personalization by company segment    │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Product events land in warehouse; dbt models compute experiment exposures and conversions
2. GrowthBook connects directly to warehouse; runs Bayesian analysis on dbt-computed tables
3. Hightouch reverse-ETL syncs winning-variant cohorts and segment memberships to downstream tools
4. Mutiny receives company segments from Hightouch; runs personalized landing pages
5. HubSpot receives enriched company traits; smart content tokens swap in emails
6. LinkedIn gets matched audiences from warehouse cohorts via Hightouch

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| GrowthBook Cloud (free tier → Pro) | $0–500 |
| dbt Cloud (developer → team) | $0–300 |
| Snowflake (compute, existing) | $200–800 |
| Hightouch (free → business tier) | $0–1,200 |
| Mutiny (starter) | $1,000–2,000 |
| **Total** | **$1,200–4,800/mo** (lower if Snowflake already paid) |

### Pros
- No vendor lock-in; GrowthBook is fully open-source (MIT license)
- Warehouse-native means experiments run on the same data that powers all other BI
- dbt models are auditable; no black-box metric computation
- Hightouch → Mutiny pattern is a battle-tested reverse-ETL personalization loop
- Google Optimize direct successor path: GrowthBook replaces Optimize's A/B and redirect tests

### Cons
- Higher engineering overhead than SaaS-only stacks
- GrowthBook UI less polished than Statsig/Optimizely
- Hightouch sync latency (15–60 min) means personalization is not real-time
- No built-in intent data; account identification still requires Clearbit or IP reveal layer

### Not For
Companies without a data warehouse or dbt setup. Teams that want real-time content personalization (latency is too high).

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 6 | Warehouse segments; good but no predictive intent |
| Cost | 8 | OSS core dramatically reduces licensing cost |
| Statistical Rigor | 8 | Bayesian mode with dbt-computed exposures |
| Personalization Depth | 7 | Mutiny handles content swaps; not real-time |
| Integration Breadth | 8 | Hightouch connects 150+ destinations |
| Time-to-Insight | 6 | dbt + warehouse latency; not sub-minute |

---

## Variant 4: HubSpot ABM Mid-Market

### Best For
B2B companies (20–300 employees) already on HubSpot Professional or Enterprise that want ABM and website personalization without adding new vendors. Marketing team is non-technical; needs a single platform.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  IDENTIFICATION / INTENT                                             │
│  HubSpot ABM Tools (built-in):                                       │
│  — Company Scoring (tier 1/2/3 ICP definition)                       │
│  — Buying Role properties (Decision Maker, Influencer, Champion)     │
│  — LinkedIn Ads sync (matched company audiences)                     │
│  — Clearbit integration (company enrichment, firmographics)          │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  EXPERIMENTATION LAYER                                               │
│  VWO (Visual Website Optimizer):                                     │
│  — A/B and multivariate tests on HubSpot CMS pages                  │
│  — Segment tests by company tier (via HubSpot → VWO audience sync)  │
│  — Heatmaps + session recordings for qualitative signal             │
│  — Bayesian engine (reach significance faster on low-traffic sites) │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PERSONALIZATION LAYER                                               │
│  HubSpot Smart Content:                                              │
│  — Landing page / CTA / email token swap by: country, device,       │
│    lifecycle stage, list membership, company tier                    │
│  — Adaptive testing (HubSpot auto-optimizes CTA variants)           │
│  HubSpot CMS Personalization:                                        │
│  — Website pages swap hero, proof points by company tier            │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CRM + ACTIVATION                                                    │
│  HubSpot Sales Hub (deals, sequences, account-level tasks)           │
│  HubSpot Marketing Hub (email, ads, social)                          │
│  LinkedIn Ads (ABM display + sponsored content)                      │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Clearbit enriches inbound form fills with company firmographics
2. HubSpot ABM scoring assigns tier (1/2/3) to each company record
3. VWO reads HubSpot contact properties via JS API; buckets visitors into experiments by tier
4. Smart Content reads list membership and lifecycle stage; swaps page sections in CMS
5. Winning VWO variants get hardcoded into HubSpot CMS pages
6. Sales Hub alerts sales rep when tier-1 account reaches "decision" lifecycle stage

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| HubSpot Marketing Hub Pro | $890 |
| HubSpot Sales Hub Pro | $500 |
| VWO Business (up to 10K sessions) | $199–499 |
| Clearbit Enrichment (mid-market) | $200–500 |
| LinkedIn Ads (ABM budget) | $500–2,000 |
| **Total** | **$2,300–4,400/mo** |

### Pros
- Single-platform simplicity: 80% of capabilities live in HubSpot
- Non-technical marketers can build ABM workflows with no code
- VWO replaces Google Optimize cleanly with better Bayesian engine
- Native LinkedIn ABM audience sync
- HubSpot Smart Content is genuinely usable for company-level personalization

### Cons
- Smart Content personalization depth is limited vs. Mutiny or Dynamic Yield
- VWO–HubSpot audience sync is indirect; requires manual list export or Zapier
- No predictive intent data; scoring is rule-based, not AI-driven
- HubSpot ABM features (buying roles, account overview) are Enterprise-tier only above basic

### Not For
Companies with more than 10,000 target accounts, or those needing real-time ML-driven personalization.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 6 | Tier/scoring based; no predictive stage model |
| Cost | 7 | Good value if already on HubSpot |
| Statistical Rigor | 6 | VWO Bayesian is decent; low traffic sites struggle |
| Personalization Depth | 6 | Smart Content covers basics; not account-level swap |
| Integration Breadth | 7 | HubSpot ecosystem is large but HubSpot-centric |
| Time-to-Insight | 7 | VWO results are fast; HubSpot reports are same-day |

---

## Variant 5: Adobe Experience Enterprise

### Best For
Enterprise companies (1,000+ employees) already invested in Adobe Experience Cloud — typically large e-commerce, financial services, or media companies with dedicated marketing technology teams.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  IDENTITY + AUDIENCE LAYER                                           │
│  Adobe Experience Platform (AEP):                                    │
│  — Real-Time Customer Profile (RTCP) — unified identity graph        │
│  — Adobe Audience Manager (AAM) — 3rd-party data onboarding         │
│  — Adobe Customer Journey Analytics (CJA) — cross-channel BI        │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  EXPERIMENTATION LAYER                                               │
│  Adobe Target (A4T — Analytics for Target):                          │
│  — Server-side + client-side experiments                             │
│  — Auto-Allocate (MAB traffic allocation)                            │
│  — Auto-Target (ML-personalized experiences)                         │
│  — Reports powered by Adobe Analytics (A4T integration)             │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PERSONALIZATION + CONTENT LAYER                                     │
│  Adobe Experience Manager (AEM) Personalization:                     │
│  — Context Hub (audience traits → content fragments)                 │
│  — Experience Fragments (atomic content units per audience)          │
│  Marketo Engage:                                                     │
│  — Email + nurture personalization via AEP audience segments         │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CRM + SALES LAYER                                                   │
│  Salesforce Sales Cloud (Marketo → SFDC native sync)                 │
│  Adobe Workfront (creative + campaign orchestration)                 │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. AEP ingests web, mobile, offline, and 3rd-party data into Real-Time Customer Profile
2. Audience Manager segments are onboarded and merged with first-party AEP profiles
3. Adobe Target reads RTCP segments; runs A/B + Auto-Target personalization server-side
4. A4T pushes experiment results into Adobe Analytics for unified attribution reporting
5. AEM Context Hub reads audience membership; swaps Experience Fragments on CMS pages
6. Marketo sends segment-targeted emails using AEP audience exports
7. CJA produces cross-channel journey analysis for optimization decisions

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| Adobe Experience Platform (AEP) | $8,000–20,000 |
| Adobe Target Premium | $5,000–15,000 |
| Adobe Audience Manager | $4,000–12,000 |
| AEM (Sites + Assets) | $6,000–20,000 |
| Marketo Engage (enterprise) | $5,000–15,000 |
| Adobe Analytics (if not bundled) | $2,000–8,000 |
| **Total** | **$30,000–90,000/mo** (often negotiated as bundle) |

### Pros
- Deepest first-party data integration of any stack; AEP RTCP is true unified profile
- Auto-Target's ML personalization scales to millions of profiles without manual segmentation
- A4T removes the classic "experiment results don't match analytics" discrepancy
- AEM Experience Fragments enable component-level personalization at enterprise CMS scale
- Compliance-first: Adobe's data governance + consent management is industry-leading

### Cons
- Highest total cost of ownership of any stack in this document
- Extremely slow to implement; 6–12 months minimum before full activation
- Requires dedicated Adobe platform architects; general marketing ops is insufficient
- Complex licensing: pricing is opaque; discounts require negotiation
- Audience Manager is showing age (2026 replacement path is AEP Data Distiller)

### Not For
Any company without an existing Adobe investment, a dedicated marketing tech team, and a 2-year roadmap commitment.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 8 | RTCP is best-in-class for known user profiles |
| Cost | 1 | Most expensive stack in this analysis |
| Statistical Rigor | 8 | A4T + Auto-Allocate; solid but not frequentist-pure |
| Personalization Depth | 10 | AEM Experience Fragments + Auto-Target = deepest available |
| Integration Breadth | 9 | Adobe ecosystem spans every enterprise channel |
| Time-to-Insight | 5 | Complex setup; CJA queries are slow on large datasets |

---

## Variant 6: Mindbox + Retail Rocket — Russian Market Stack

### Best For
Russian and CIS e-commerce, retail, or B2C SaaS companies that need a full CDP + personalization + experimentation stack operating entirely within Russian legal and infrastructure constraints. Primary compliance: 152-ФЗ (personal data localization).

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  CDP + COMMUNICATIONS LAYER (Mindbox)                                │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Mindbox Customer Data Platform                                │  │
│  │  — unified customer profile (web + mobile + offline + POS)    │  │
│  │  — email / push / SMS / in-app / pop-up automation            │  │
│  │  — built-in A/B testing for communications (email subject,    │  │
│  │    send time, content blocks)                                  │  │
│  │  — segmentation engine (RFM, lifecycle, cohort)               │  │
│  │  — Russian data centers (152-ФЗ compliant)                    │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  E-COMMERCE PERSONALIZATION (Retail Rocket)                          │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Retail Rocket — on-site product recommendations               │  │
│  │  — collaborative filtering + content-based hybrid model       │  │
│  │  — widget positions: homepage, PDP, cart, checkout            │  │
│  │  — email trigger personalization (abandoned cart, browse)     │  │
│  │  — Яндекс.Метрика events sync for Mindbox segments            │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  VIRAL + LOYALTY LAYER (Flocktory)                                   │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Flocktory — post-purchase personalization + referral          │  │
│  │  — Exchange platform (partnerships between Russian brands)     │  │
│  │  — Engage module (on-site nudges, exit intent)                 │  │
│  │  — Mindbox audience export for retargeting                    │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  ANALYTICS + EXPERIMENTATION (Яндекс.Метрика Эксперименты)           │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Яндекс.Метрика Эксперименты (formerly Яндекс.Optimize)        │  │
│  │  — URL redirect and element change tests                      │  │
│  │  — Яндекс-native audience segments for test assignment        │  │
│  │  — Mindbox conversion events as custom Метрика goals          │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CRM / LOYALTY SYSTEM                                                │
│  1С:CRM или RetailCRM — order integration with Mindbox              │
│  Payments: ЮKassa / Tinkoff (Mindbox native integrations)           │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Mindbox JS SDK fires on all user actions (view, add-to-cart, purchase, registration)
2. Retail Rocket receives product catalog feed + real-time events via API; builds recommendation model
3. Flocktory Engage monitors exit intent; Mindbox segments determine which offer fires
4. Яндекс.Метрика Эксперименты uses Яндекс ClientID as experiment unit; assigns variants via JS flag
5. Mindbox goals (purchase, activation) fire as custom Метрика goals for experiment analysis
6. RetailCRM / 1С receives confirmed orders; syncs loyalty points back to Mindbox

### Cost Estimate (2026)

| Component | Monthly Cost (RUB / USD, 2026) |
|-----------|-------------------------------|
| Mindbox (базовый тариф, до 100K профилей) | ₽50,000–120,000 (~$550–1,300) |
| Retail Rocket (средний интернет-магазин) | ₽30,000–80,000 (~$330–880) |
| Flocktory Engage | ₽20,000–60,000 (~$220–660) |
| Яндекс.Метрика (базовый — бесплатно) | ₽0 |
| RetailCRM | ₽8,000–25,000 (~$90–275) |
| **Total** | **₽108,000–285,000/mo (~$1,190–3,135)** |

### Pros
- All components are fully 152-ФЗ compliant with Russian data centers
- Mindbox is the most mature CDP in the Russian market; deep 1С and RetailCRM integrations
- Retail Rocket recommendation quality is competitive with global alternatives for RU catalogs
- Яндекс.Метрика Эксперименты is free and natively integrates with Яндекс advertising ecosystem
- Flocktory Exchange enables cross-brand post-purchase offers (unique to RU market)
- All payment methods: ЮKassa, Тинькофф, СБП — natively supported

### Cons
- Яндекс.Метрика Эксперименты is significantly less capable than Statsig/Optimizely (no CUPED, no sequential testing)
- Mindbox A/B testing is limited to communication tests; not full web experimentation
- Limited English documentation and no global support
- Flocktory's Exchange network is Russia-only; no international expansion path
- Stack not usable outside Russia/CIS

### Not For
Global companies, or Russian companies planning international expansion.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 6 | RFM + lifecycle segments; no predictive intent |
| Cost | 8 | Very competitive for Russian market scale |
| Statistical Rigor | 4 | Яндекс.Метрика Эксперименты lacks CUPED/sequential |
| Personalization Depth | 7 | Retail Rocket recommendations + Mindbox comms |
| Integration Breadth | 7 | Deep RU ecosystem; zero global reach |
| Time-to-Insight | 6 | Метрика reports are fast; Mindbox analytics lag 24h |

---

## Variant 7: Bloomreach E-com

### Best For
Mid-to-large e-commerce companies (Shopify Plus, Magento, BigCommerce) that need unified search + merchandising + personalization + customer engagement in a single platform. Particularly strong for catalog-heavy retailers.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  SHOPIFY / MAGENTO / BIGCOMMERCE STOREFRONT                          │
│  ← Bloomreach pixel + JS SDK (events: view, search, cart, purchase) │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  BLOOMREACH DISCOVERY (Search + Merchandising)                       │
│  — Semantic search with intent-based ranking                         │
│  — A/B testing for search result rankings + category pages           │
│  — Pathways: manually curated rules for key queries                  │
│  — Bloomreach AI Merchandising (automated slot optimization)         │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  BLOOMREACH ENGAGEMENT (CDP + Personalization + Campaigns)           │
│  — Unified customer profile across all touchpoints                   │
│  — Scenarios (automated journeys: cart abandon, browse abandon)      │
│  — Experiments: A/B test email content, SMS, push, web pop-ups      │
│  — Predictions (next purchase, churn, LTV — built-in ML)            │
│  — Recommendations widget (cross-sell, upsell, bundle)              │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  EXTERNAL INTEGRATIONS                                               │
│  Shopify (bidirectional order + product sync)                        │
│  Klaviyo (email fallback for segments Bloomreach can't cover)        │
│  Google Ads + Meta (audience sync from Bloomreach segments)          │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Bloomreach pixel fires on every storefront event; builds real-time customer profile
2. Discovery module learns query-to-product relevance from behavioral signals
3. Engagement module runs automated scenarios; Predictions model triggers pre-churn offers
4. Experiments run within Engagement (email + on-site widgets); results in Bloomreach Analytics
5. Shopify order webhooks sync fulfillment status back to Bloomreach profile
6. High-LTV segments exported to Google Ads / Meta for lookalike + retargeting

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| Bloomreach Discovery (mid-market) | $1,500–5,000 |
| Bloomreach Engagement (CDP + automation) | $1,500–7,000 |
| Klaviyo (supplementary, if needed) | $0–500 |
| Shopify Plus (if applicable) | $2,300 |
| **Total** | **$5,300–14,800/mo** (Shopify Plus included) |

### Pros
- Unified search + personalization + CDP in one platform eliminates data fragmentation
- Bloomreach Predictions are production-ready ML (churn, LTV, next-purchase)
- Built-in experimentation for both Discovery (search ranking) and Engagement (comms)
- Shopify Plus native integration is best-in-class
- Bloomreach is the default recommendation for e-commerce companies replacing legacy ESP + search tools

### Cons
- Expensive for small catalogs or low-traffic stores
- Not a B2B ABM tool; designed for B2C e-commerce patterns
- Experimentation is communication-focused; no server-side product experiment support
- Setup requires catalog feed integration + pixel instrumentation; 3–6 weeks minimum

### Not For
B2B companies, service businesses without a product catalog, or companies needing full server-side feature experimentation.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 4 | B2C individual-level, not account-level ABM |
| Cost | 5 | Mid-range for e-commerce; steep for small stores |
| Statistical Rigor | 6 | Built-in A/B is adequate; not CUPED-level rigor |
| Personalization Depth | 9 | Discovery + Engagement + Recommendations = best-in-class for e-com |
| Integration Breadth | 7 | Strong Shopify/Magento ecosystem; narrower outside e-com |
| Time-to-Insight | 7 | Bloomreach Analytics is same-session; 24h lag on ML predictions |

---

## Variant 8: Dynamic Yield Full-Funnel

### Best For
Retail, financial services, and SaaS companies needing ML-driven personalization across web, email, app, and kiosk — with full-funnel A/B testing. Dynamic Yield (Mastercard, 2021) is particularly strong for financial services after its SFMC + Personalization integration.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  DYNAMIC YIELD EXPERIENCE OS                                         │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  — Affinity Profiling (real-time interest vector per user)     │  │
│  │  — Personalization Engine (A/B + MV + AI recommendations)     │  │
│  │  — Audiences (static + dynamic + predictive segments)          │  │
│  │  — Content Management (in-platform creative editor)           │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ events + traits
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  DATA LAYER                                                          │
│  Segment CDP → Dynamic Yield audience sync                           │
│  Snowflake ← Dynamic Yield raw event export                          │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CRM + MARKETING AUTOMATION                                          │
│  HubSpot CRM (B2B accounts + deal tracking)                          │
│  Klaviyo (email channel for e-commerce triggers)                     │
│  Dynamic Yield Email Personalization (open-time rendering)           │
└──────────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CHANNELS                                                            │
│  Web (JS tag) → Mobile App (SDK) → Email (ESP API) → Kiosk (REST)  │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Dynamic Yield JS tag fires on every page; builds Affinity Profile (interest vectors) in real time
2. Segment forwards CRM traits (plan, industry, account stage) as Dynamic Yield user attributes
3. Personalization rules evaluate: affinity vector + user attributes + real-time context (device, geo, referrer)
4. A/B tests run at experience level; Dynamic Yield reports lift vs. control
5. Snowflake receives raw event export; dbt computes attributed revenue by personalization strategy
6. Klaviyo + Dynamic Yield Email API deliver personalized content rendered at open time

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| Dynamic Yield (mid-market tier) | $6,000–18,000 |
| Segment CDP (team) | $500–1,500 |
| HubSpot (existing) | $500–1,000 |
| Klaviyo (email volume) | $200–600 |
| Snowflake (incremental) | $200–600 |
| **Total** | **$7,400–21,700/mo** |

### Pros
- Affinity Profiling is genuinely real-time; no batch latency
- Open-time email rendering is rare and highly effective for e-commerce
- Financial services compliance: Dynamic Yield (Mastercard) has enterprise-grade data governance
- Cross-channel consistency: web + app + email + kiosk served from single decision engine
- AI Recommendations outperform manual rules at catalog scale

### Cons
- High cost; pricing is usage-based and can spike with traffic spikes
- Experimentation is client-side heavy; server-side requires SDK integration
- Not purpose-built for B2B ABM; account-level targeting requires custom setup
- Mastercard acquisition created some product uncertainty in 2024–2025 (stabilizing in 2026)

### Not For
Pure B2B companies without a consumer-facing product surface. Also not for companies wanting warehouse-native experiment analysis.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 5 | Good for individual-level; limited ABM account patterns |
| Cost | 4 | Premium pricing; justifiable only at scale |
| Statistical Rigor | 7 | A/B engine is solid; not CUPED but acceptable |
| Personalization Depth | 10 | Affinity Profiling is one of the deepest real-time signals available |
| Integration Breadth | 7 | Good API coverage; less connected than Segment-native stacks |
| Time-to-Insight | 8 | Real-time Affinity; reports near-instant |

---

## Variant 9: LaunchDarkly Feature-Flag First

### Best For
Engineering-led companies (SaaS, developer tools, fintech) where feature flags are the primary go-to-market lever. Marketing works downstream of engineering; personalization = feature availability + pricing tier.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  FEATURE FLAG LAYER (LaunchDarkly)                                   │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  LaunchDarkly Platform                                         │  │
│  │  — Feature flags (boolean, multivariate, JSON)                 │  │
│  │  — Contexts (user + company + device + session)                │  │
│  │  — Experiments (A/B + MAB with Statsig statistical engine)     │  │
│  │  — Segments (rule-based + list upload + real-time evaluation)  │  │
│  │  — Approvals workflow (SOC2/enterprise flag change governance) │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ flag evaluation events
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  METRICS + OBSERVABILITY                                             │
│  Statsig (standalone metric layer — complements LD experiments)      │
│  Sentry (error rate as experiment guardrail metric)                  │
│  DataDog / Grafana (infra metrics as experiment safety rails)        │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CRM + ABM LIGHT LAYER                                               │
│  HubSpot CRM — receives flag_state + experiment_variant via segment  │
│  LaunchDarkly → HubSpot Segment destination (experiment context)     │
│  Clearbit — company enrichment for LD targeting rules                │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. LaunchDarkly SDK evaluates flags on every request using company_key as context
2. Companies in specific ICP tiers get different feature sets via targeting rules
3. Experiments in LaunchDarkly use Statsig as the statistical engine (native integration)
4. Sentry error rates and DataDog p95 latency act as automatic guardrail metrics
5. Flag assignment events flow to Segment → HubSpot; sales sees which features each account has enabled
6. Clearbit enriches company attributes; LD targeting rules fire based on industry + size

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| LaunchDarkly (starter → pro, 1M MAU) | $500–3,000 |
| Statsig (supplementary) | $200–800 |
| Sentry (team) | $80–300 |
| HubSpot (existing) | $500–1,000 |
| Clearbit (enrichment) | $100–500 |
| **Total** | **$1,380–5,600/mo** |

### Pros
- Flag-based personalization is zero-latency (server-side evaluation)
- LaunchDarkly Approvals makes enterprise flag governance auditable
- Statsig integration provides SPRT sequential testing with LaunchDarkly as assignment layer
- Best progressive delivery pattern: canary → ring → GA without separate tooling
- Engineering teams already familiar with LD; zero change management friction

### Cons
- Not a content personalization tool; cannot swap landing page text without code deployment
- ABM depth is shallow; no intent data, no predictive stage model
- Requires code instrumentation for every personalization point
- Not suitable for marketing-owned A/B tests (requires engineering for every experiment)

### Not For
Marketing teams needing no-code personalization. Companies with less than $2M ARR (LD cost/benefit turns negative).

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 6 | Good for known company_key; no intent prediction |
| Cost | 7 | Reasonable for engineering-led orgs; scales well |
| Statistical Rigor | 9 | Statsig engine + LD assignment = production-grade rigor |
| Personalization Depth | 4 | Feature availability only; no content-level personalization |
| Integration Breadth | 7 | SDK-first; integrations require engineering |
| Time-to-Insight | 9 | Server-side evaluation is sub-millisecond |

---

## Variant 10: Lightweight Mutiny + Clearbit

### Best For
B2B SaaS startups ($1M–$20M ARR) that want account-level website personalization without a full ABM suite. Marketing team is 1–3 people; they need results in one week, not one quarter.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  IDENTIFICATION LAYER                                                │
│  Clearbit Reveal:                                                    │
│  — IP-to-company resolution (real-time JavaScript)                   │
│  — Returns: company name, industry, size, tech stack, location       │
│  — Fires company traits as Segment identify() events                 │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ company traits
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PERSONALIZATION LAYER (Mutiny)                                      │
│  — No-code audience builder (reads Clearbit traits natively)         │
│  — Page sections: swap hero headline, subheadline, CTA, social proof │
│  — Playbook library: industry, company size, tech stack, lifecycle   │
│  — Built-in A/B testing (Mutiny Experiments — basic frequentist)     │
│  — Revenue attribution: Mutiny tracks CRM won deals by variant       │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CRM + EMAIL LAYER                                                   │
│  HubSpot CRM — form fills enriched with Clearbit traits              │
│  Segment — event bus connecting Clearbit → Mutiny → HubSpot          │
│  HubSpot Sequences — personalized outreach triggered by Mutiny visit │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Visitor lands on site; Clearbit Reveal fires async → company identity resolved in <500ms
2. Mutiny reads Clearbit payload; evaluates audience rules (e.g., "fintech, 200–500 employees")
3. Matching audience swaps: hero text → "We help fintech ops teams…"; proof → fintech logos
4. Form fill sends company traits to HubSpot; sales rep sees company intel before first call
5. Segment routes Mutiny engagement events to HubSpot contact timeline
6. HubSpot Sequences fire for contacts from target accounts that visited key pages

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| Mutiny (starter, up to 5K visitors/mo) | $1,500 |
| Clearbit Reveal (pay-per-reveal) | $200–600 |
| Segment (free → team) | $0–120 |
| HubSpot (existing or starter) | $50–500 |
| **Total** | **$1,750–2,720/mo** |

### Pros
- Fastest time-to-live of any B2B personalization stack; live in 1–2 days
- Mutiny's playbook library has 50+ pre-built ABM personalization templates
- Clearbit native integration means zero custom code for company identification
- Revenue attribution is direct: Mutiny links CRM opportunities to personalization variants
- Excellent for early ABM: proves concept before investing in 6sense/Demandbase

### Cons
- Mutiny's A/B testing is basic (frequentist, no CUPED, no sequential)
- No intent data; only identifies accounts currently on site (no "in-market" signals)
- Clearbit Reveal match rate is 40–60%; 40%+ of visitors remain anonymous
- Mutiny pricing scales steeply with traffic; becomes expensive at 50K+ monthly visitors
- No email personalization, ad targeting, or multi-channel coordination

### Not For
Companies with >20,000 target accounts, high-traffic sites, or those needing ad-side ABM.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 5 | Clearbit reveal only; no predictive stage |
| Cost | 8 | Best cost entry point for ABM personalization |
| Statistical Rigor | 4 | Basic frequentist; small sample sizes are a problem |
| Personalization Depth | 7 | Headline + CTA + social proof swaps; solid for the price |
| Integration Breadth | 6 | HubSpot + Segment covers the basics |
| Time-to-Insight | 7 | Mutiny revenue attribution is same-week for fast-converting funnels |

---

## Variant 11: Terminus + Drift Conversational ABM

### Best For
B2B enterprise companies with long sales cycles (6–18 months) that need advertising + website + conversational channels coordinated around the same target account list. Terminus handles the ad layer; Drift (now Salesloft) handles the real-time conversation.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  ACCOUNT LIST MANAGEMENT (Terminus)                                  │
│  — ICP account list management (CSV + CRM sync + Bombora intent)    │
│  — ABM Tier assignment (Tier 1 / 2 / 3)                             │
│  — Engage: display + LinkedIn + connected TV ABM ad serving          │
│  — Web Personalization: homepage swap by account tier                │
│  — Account Hub: unified account engagement score                     │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ account engagement signal
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CONVERSATIONAL LAYER (Drift / Salesloft Conversations)              │
│  — Playbooks: context-aware chatbot by Terminus account tier         │
│  — Live Chat routing: Tier-1 accounts → AE, Tier-2 → BDR            │
│  — Drift Intel: company firmographic in conversation context         │
│  — Meeting Booking: direct AE calendar in Tier-1 bot flow           │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  CRM + ORCHESTRATION                                                 │
│  Salesforce — account scoring + opportunity attribution              │
│  Salesloft Cadences — multi-step sequence triggered by tier + signal │
│  Intercom — fallback chat for non-ABM segments                       │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. Terminus ingests target account list from Salesforce; assigns tiers via ICP scoring rules
2. Bombora intent data flags accounts showing topic surges; Terminus elevates to Tier 1
3. Terminus Engage serves display ads to all contacts at Tier 1–2 accounts across DSPs
4. Website visitor from target account → Terminus swaps homepage section + triggers Drift playbook
5. Drift playbook routes based on account tier: Tier 1 → live AE; Tier 2 → meeting bot
6. Conversation outcomes sync to Salesforce opportunity; Salesloft cadence pauses during active chat
7. Account Hub aggregates: ad impressions + web visits + chat sessions → account engagement score

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| Terminus ABM Platform (growth) | $2,000–5,000 |
| Bombora intent data (company surges) | $1,500–3,000 |
| Drift / Salesloft Conversations | $1,500–4,000 |
| Intercom (non-ABM segment) | $300–800 |
| Ad spend (Terminus DSP, Tier 1+2) | $2,000–8,000 |
| **Total** | **$7,300–20,800/mo** (including ad spend) |

### Pros
- Only stack in this list that natively unifies paid advertising + website + conversation
- Drift's account-aware chat playbooks eliminate the "ignored chat widget" problem
- Terminus Account Hub provides sales the full pre-meeting engagement history
- Bombora intent data identifies accounts not yet on the site
- Works well with existing Salesforce + Salesloft infrastructure

### Cons
- Drift acquisition by Salesloft created product roadmap uncertainty in 2024–2025
- Terminus ABM ads have lower match rates than LinkedIn's own ABM targeting
- No built-in statistical experimentation; A/B tests require external tool (VWO/Statsig)
- Expensive when ad spend is included; ROI requires $1M+ ACV pipeline influence
- Personalization depth on web is limited vs. Mutiny

### Not For
PLG companies, e-commerce, B2C, or companies without a sales team to handle Tier-1 chat routing.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 8 | Bombora intent + Terminus tier = strong ABM signal |
| Cost | 3 | High; ad spend multiplies total cost quickly |
| Statistical Rigor | 3 | No native experimentation engine |
| Personalization Depth | 6 | Web section swaps + chat playbooks; not ML-driven |
| Integration Breadth | 8 | Native Salesforce + Salesloft + LinkedIn ecosystem |
| Time-to-Insight | 6 | Account Hub is good; experiment analysis requires external tool |

---

## Variant 12: Open-Source Experimentation — Eppo + GrowthBook + PostHog + dbt

### Best For
Data-forward engineering teams (50–500 employees) who want world-class statistical rigor at minimal licensing cost. Warehouse already in place; team comfortable with SQL and Python. Google Optimize replacement path.

### Stack

```
┌──────────────────────────────────────────────────────────────────────┐
│  DATA WAREHOUSE (Snowflake / BigQuery / Redshift)                   │
│  dbt models:                                                         │
│  — stg_experiment_exposures (deduplicated assignment events)         │
│  — stg_conversion_events (business outcome metrics)                  │
│  — fct_experiment_results (pre-aggregated for Eppo)                 │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                    ┌──────────┴──────────┐
                    ▼                     ▼
┌─────────────────────────┐  ┌───────────────────────────────────────┐
│  Eppo                   │  │  GrowthBook OSS                       │
│  — warehouse-native     │  │  — feature flag layer (SDK)           │
│    statistical engine   │  │  — Bayesian A/B (pre-warehouse)       │
│  — CUPED variance       │  │  — self-hosted, free license          │
│    reduction            │  │  — GrowthBook → warehouse export      │
│  — sequential testing   │  │                                       │
│    (mSPRT)              │  │                                       │
│  — metric catalog       │  │                                       │
│    (dbt-linked)         │  │                                       │
└─────────────────────────┘  └───────────────────────────────────────┘
                    │                     │
                    └──────────┬──────────┘
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PRODUCT ANALYTICS                                                   │
│  PostHog (self-hosted or cloud):                                     │
│  — Session replay (qualitative signal for experiment hypotheses)     │
│  — Funnels + retention analysis                                      │
│  — Feature flags (PostHog ↔ GrowthBook flag sync optional)          │
│  — Heatmaps                                                          │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  ACTIVATION LAYER                                                    │
│  Hightouch (reverse ETL) — winning cohorts → HubSpot / Intercom      │
│  Metabase / Superset (democratized experiment result dashboards)      │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. GrowthBook SDK assigns users to experiments at request time; events flow to warehouse via Segment/Rudderstack
2. dbt models compute clean exposure and conversion tables with deduplication logic
3. Eppo connects to warehouse; reads dbt-computed tables; runs CUPED + mSPRT analysis
4. PostHog captures sessions; analysts use heatmaps and funnels to generate experiment hypotheses
5. Hightouch syncs winning variant cohorts to HubSpot (light ABM activation)
6. Metabase dashboard exposes experiment results to non-technical stakeholders

### Cost Estimate (2026)

| Component | Monthly Cost (USD, 2026) |
|-----------|--------------------------|
| GrowthBook OSS (self-hosted) | $0 |
| Eppo (starter → growth) | $500–2,000 |
| PostHog (cloud, self-serve) | $50–400 |
| dbt Cloud (developer → team) | $0–300 |
| Snowflake (existing) | $200–800 |
| Hightouch (free → team) | $0–500 |
| Metabase (OSS self-hosted) | $0 |
| **Total** | **$750–4,000/mo** |

### Pros
- CUPED + mSPRT (Eppo) is the most statistically rigorous approach available in 2026
- Near-zero licensing cost if warehouse and dbt already exist
- Google Optimize sunset: this stack is the correct long-term replacement path
- PostHog self-hosted means zero data sharing with third-party analytics vendors
- Full auditability: every experiment assignment and metric is a SQL query
- dbt-linked metrics catalog means business stakeholders and data team agree on definitions

### Cons
- Highest engineering setup cost (3–6 weeks for warehouse-native wiring)
- Eppo is not free; CUPED implementation without Eppo requires custom Python/dbt macros
- No built-in personalization layer; requires Mutiny or Hightouch for activation
- No intent data; ABM targeting is segment-only, no predictive model
- Real-time personalization is impossible (warehouse latency floor is 15–60 minutes)

### Not For
Companies without a data warehouse or dbt setup. Teams that want point-and-click experiments with zero engineering.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Precision (account targeting) | 5 | Segment-based; no intent signal |
| Cost | 9 | Best cost/rigor ratio in this document |
| Statistical Rigor | 10 | CUPED + mSPRT via Eppo = gold standard |
| Personalization Depth | 4 | Flag-based or batch-latency reverse ETL |
| Integration Breadth | 7 | Warehouse-first; connects via Hightouch to 150+ |
| Time-to-Insight | 6 | dbt latency; but Eppo dashboards are fast once computed |

---

## Comparison Table

| # | Variant | Precision | Cost | Stat Rigor | Person. Depth | Integration | Time-to-Insight | Avg |
|---|---------|-----------|------|-----------|--------------|-------------|----------------|-----|
| 1 | 6sense + Optimizely | 10 | 2 | 9 | 9 | 9 | 7 | **7.7** |
| 2 | Statsig-First PLG | 5 | 9 | 10 | 5 | 7 | 9 | **7.5** |
| 3 | GrowthBook + Hightouch | 6 | 8 | 8 | 7 | 8 | 6 | **7.2** |
| 4 | HubSpot ABM Mid-Market | 6 | 7 | 6 | 6 | 7 | 7 | **6.5** |
| 5 | Adobe Experience Enterprise | 8 | 1 | 8 | 10 | 9 | 5 | **6.8** |
| 6 | Mindbox + Retail Rocket (RU) | 6 | 8 | 4 | 7 | 7 | 6 | **6.3** |
| 7 | Bloomreach E-com | 4 | 5 | 6 | 9 | 7 | 7 | **6.3** |
| 8 | Dynamic Yield Full-Funnel | 5 | 4 | 7 | 10 | 7 | 8 | **6.8** |
| 9 | LaunchDarkly Feature-Flag | 6 | 7 | 9 | 4 | 7 | 9 | **7.0** |
| 10 | Lightweight Mutiny + Clearbit | 5 | 8 | 4 | 7 | 6 | 7 | **6.2** |
| 11 | Terminus + Drift Conversational | 8 | 3 | 3 | 6 | 8 | 6 | **5.7** |
| 12 | Open-Source Eppo + GrowthBook | 5 | 9 | 10 | 4 | 7 | 6 | **6.8** |

> Scores are 1–10 per axis; Avg = unweighted mean across 6 axes.

---

## Selection Guide

### By company stage

| Stage | Recommended Variant | Rationale |
|-------|-------------------|-----------|
| Pre-PMF / Seed | 10 (Mutiny + Clearbit) or 2 (Statsig) | Fast setup, proves personalization concept |
| Series A / early growth | 3 (GrowthBook + Hightouch) or 9 (LaunchDarkly) | Warehouse-native rigor without enterprise cost |
| Series B / growth | 4 (HubSpot ABM) or 11 (Terminus + Drift) | Multi-channel ABM with sales coordination |
| Series C+ / scale | 1 (6sense + Optimizely) or 8 (Dynamic Yield) | Full-funnel intelligence + ML personalization |
| Enterprise / public co. | 5 (Adobe Experience) | Compliance, scale, single-vendor support |

### By primary use case

| Use Case | Best Variants |
|----------|--------------|
| B2B SaaS website ABM personalization | 1, 10, 4 |
| Product-led growth experimentation | 2, 9, 12 |
| E-commerce personalization | 7 (Bloomreach), 8 (Dynamic Yield) |
| Russia / CIS compliance-first | 6 (Mindbox + Retail Rocket) |
| Warehouse-native statistical rigor | 3, 12 |
| Conversational ABM (sales-assisted) | 11 (Terminus + Drift) |
| Feature flag–driven personalization | 9 (LaunchDarkly) |
| Google Optimize replacement | 2 (Statsig), 12 (Eppo + GrowthBook) |

### By budget

| Monthly Budget | Best Fit |
|----------------|----------|
| <$1,000 | 12 (OSS stack, if warehouse exists) |
| $1,000–$5,000 | 2 (Statsig), 3 (GrowthBook + Hightouch), 10 (Mutiny + Clearbit) |
| $5,000–$15,000 | 4 (HubSpot ABM), 7 (Bloomreach), 9 (LaunchDarkly) |
| $15,000–$50,000 | 1 (6sense + Optimizely), 8 (Dynamic Yield), 11 (Terminus + Drift) |
| >$50,000 | 5 (Adobe Experience) |

---

## Russian-Market Deep Picks (RU ABM gap acknowledged)

### Why Russian ABM has a gap

The global ABM toolkit (6sense, Demandbase, Terminus, Bombora) does not operate in Russia. Bombora intent data has zero Russian publisher coverage. LinkedIn Campaign Manager ABM targeting has severely restricted Russian B2B reach since 2022. This leaves a significant **intent data vacuum** in the Russian market that no local vendor has fully filled.

### Current RU-market best options

**Tier 1: Production-ready**

**Mindbox (Variant 6)** is the only enterprise-grade CDP in Russia with genuine personalization depth. Its A/B testing is limited to communications (not website), but the segment-based personalization across email + SMS + push is production-grade for B2C and is increasingly used in B2B SaaS.

**Retail Rocket** is the best RU recommendation engine for e-commerce. Its collaborative filtering model is trained on Russian catalog and behavioral patterns and outperforms generic global recommenders for RU users.

**Яндекс.Метрика Эксперименты** is the only viable web experimentation tool for Russian-origin traffic analysis. Its integration with Яндекс.Директ enables audience-matched ad experiments — unique in the Russian market. Statistical rigor is weak (no CUPED, no sequential testing), but it is free and legally compliant.

**Tier 2: Partial coverage**

**Контур.Компас + ручная ABM логика** — Контур's B2B firmographic data (OKVED, revenue, employee count, financial health) is the closest Russian equivalent to Bombora/ZoomInfo for account targeting. A manual tier-assignment process (spreadsheet → Mindbox segment) can replicate basic ABM without a dedicated ABM platform.

**AmoCRM + Segmentify** — AmoCRM's pipeline data combined with Segmentify's on-site personalization (which has Russian hosting options) covers the CRM + basic web personalization quadrant.

**Gap acknowledged:** There is no Russian equivalent to 6sense, Demandbase, or Bombora. Predictive AI buying stage models, intent data networks, and display ABM ad DSPs operating within Russian legal constraints do not exist as commercial products in 2026. Any Russian company needing this capability must build a custom intent proxy from: Яндекс.Метрика behavioral events + Контур.Компас financial health signals + CRM engagement scores.

---

## Global-Market Deep Picks

### For B2B SaaS (Series A–C)

The **Statsig-First PLG** stack (Variant 2) is the highest-ROI starting point for most B2B SaaS companies in 2026. It combines the best post-Optimize experimentation engine with a lightweight CDP and is operationally manageable by a 2-person growth team. The Statsig + Segment + PostHog combination replaces Google Analytics 4 + Google Optimize + Firebase cleanly with better statistical guarantees and lower total cost.

For companies with an existing warehouse (Snowflake/BigQuery), the **GrowthBook + Hightouch** stack (Variant 3) adds warehouse-native rigor with near-zero additional licensing cost. This is the recommended architecture for teams that already have dbt and want to own their experiment data.

### For Enterprise B2B

**6sense + Optimizely** (Variant 1) is the market-leader stack for enterprise ABM. 6sense's buying stage model is the best predictor of pipeline readiness currently available. The only valid reason to consider alternatives is cost: at $18K–45K/month, the bar for ROI justification is $5M+ annual pipeline influence.

**Terminus + Drift** (Variant 11) is the right choice when the sales team is the primary go-to-market motion and conversational capture (not website personalization) is the primary ABM output. Its weakness — no statistical experimentation — means it should be paired with Statsig or VWO for landing page tests.

### For E-commerce

**Bloomreach** (Variant 7) is the default for mid-to-large e-commerce in 2026, particularly on Shopify Plus. Its unification of search + recommendations + CDP + campaigns eliminates the fragmented "ESP + separate search + separate CDP" architecture that most e-commerce teams inherit.

**Dynamic Yield** (Variant 8) wins on personalization depth (Affinity Profiling) but at higher cost. It is the right choice for retailers with high-value catalog items where real-time affinity signals materially improve conversion and AOV.

### Google Optimize Sunset — Migration Matrix

| Former Optimize Use Case | 2026 Successor |
|--------------------------|----------------|
| Simple A/B tests (non-personalized) | Statsig / GrowthBook |
| Redirect tests | GrowthBook (redirect experiment feature) |
| Personalization rules by audience | Mutiny / HubSpot Smart Content |
| MVT (multivariate) | Optimizely / VWO |
| GA4-integrated analysis | Statsig (warehouse native) / Eppo |
| Free, low-traffic experiment | PostHog Experiments (self-hosted) |
