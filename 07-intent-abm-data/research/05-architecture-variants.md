# Intent Data / ABM — Architecture Variants (Wave 05)

**Category:** 07 — Intent Data / ABM
**Context:** B2B marketing analytics, Russia-primary + Global
**Date:** April 2026
**Research basis:** Reports 01–04 (tools, platforms, libraries, guides)

---

## Overview

ABM architecture is not a product choice — it is an outcome of three constraints: **average contract value (ACV)**, **account universe size**, and **sales team headcount**. A $200K ACV / 200-account TAL justifies 6sense Enterprise + Sendoso + full Salesforce wiring. A $10K ACV / 2,000-account TAL collapses under that cost and needs a leaner HubSpot-native or Clearbit-Reveal stack. Every variant below is sized to a specific intersection of those three axes, so the selection guide at the end is a mechanical match, not a preference.

The Russian B2B market has a structural gap: no domestic ABM platform exists that combines intent signal capture, account scoring, and ad activation in a unified product. Western platforms (6sense, Demandbase, Terminus) are contractually unavailable or practically inaccessible post-2022 for most Russian entities. The substitute stack — Kontur.Fokus + amoCRM + manual LinkedIn via VPN + cold email — covers 60–70% of the use cases but requires significantly more human labor and lacks closed-loop ad activation entirely. This gap is acknowledged explicitly in each relevant variant and in the RU deep-picks section.

---

## Decision Matrix

| Axis | Low | Medium | High |
|------|-----|--------|------|
| ACV | < $15K | $15K–$80K | > $80K |
| Account universe | > 5,000 | 500–5,000 | < 500 |
| Sales headcount | 1–3 AEs | 4–15 AEs | 15+ AEs |
| Intent budget/mo | < $500 | $500–$3,000 | > $3,000 |
| Compliance risk | Low | Medium (GDPR) | High (RU 152-FZ / GDPR) |

**Resulting variant recommendations:**

| ACV × Universe | Recommended Variants |
|---------------|---------------------|
| Low ACV + large universe | #5 Clearbit Scrappy, #6 Open-Source, #8 Cognism+Apollo |
| Mid ACV + mid universe | #2 Demandbase+RollWorks, #3 Terminus+Drift, #4 HubSpot-Native |
| High ACV + small universe | #1 6sense Enterprise, #9 Direct Mail VIP, #12 Command Center |
| Enterprise + clean-room compliance | #10 Data-Clean-Room |
| Partner-led revenue | #11 Channel Partner Intent |
| Russia-primary | #7 Russian B2B Substitute |

---

## Variant 1: 6sense Revenue AI Enterprise

**Best for:** Enterprise SaaS, ACV > $100K, TAL < 500 accounts, 15+ AE team, full US/EU market

### Stack

| Layer | Tool |
|-------|------|
| Intent data | 6sense AI intent (first + third-party, dark funnel) |
| Visitor ID | 6sense Reveal (IP → account, anonymous deanonymization) |
| Enrichment | 6sense account data + Salesforce Data Cloud |
| ABM orchestration | 6sense Segments → Outreach sequences |
| CRM | Salesforce Enterprise |
| Direct mail | Sendoso (API-triggered by 6sense buying stage) |
| Ad activation | 6sense Advertising (LinkedIn, display, G2) |
| Reverse-ETL | 6sense → Salesforce (native sync) + Hightouch → data warehouse |

### Data Flow

```
Anonymous Buyer Behavior (web + review sites + research intent)
         │
         ▼
  6sense AI Prediction Engine
  ├── Buying stage: Awareness / Consideration / Decision / Purchase
  ├── Account fit score (ICP match)
  ├── Engagement score (recency × depth)
  └── 6QA: Qualified Account flag
         │
         ▼
  Segment Builder (6sense)
  ├── Segment A: Decision stage + ICP tier 1 → SDR priority queue
  ├── Segment B: Consideration stage → nurture ads + Outreach sequence
  └── Segment C: Awareness stage → LinkedIn display retargeting only
         │
    ┌────┴─────────────────────────────────────────────┐
    │                                                   │
    ▼                                                   ▼
Outreach Sequences                           6sense Ad Campaigns
(AI-personalized by buying stage)            (LinkedIn + programmatic)
    │                                                   │
    ▼                                                   │
Sendoso Trigger (Decision stage only)                   │
Gift: $50 Starbucks → VP meeting                       │
    │                                                   │
    ▼                                                   ▼
Salesforce Opportunity Created ◀────────────── Attribution sync
    │
    ▼
Hightouch → Snowflake (revenue attribution model)
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| 6sense Revenue AI Enterprise | $6,500–$12,000 (seats + data volume) |
| Salesforce Enterprise | $1,500–$3,000 |
| Outreach | $800–$1,500 |
| Sendoso | $1,000–$2,500 (credits + platform) |
| Hightouch | $400–$800 |
| LinkedIn Campaign Manager | $3,000–$8,000 (ad spend) |
| **Total** | **~$13,000–$27,800/mo (2026)** |

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Signal Coverage | 9 | Dark funnel + first + third-party; best-in-class |
| Cost | 3 | Highest cost tier; CFO approval required |
| Time-to-Deploy | 4 | 60–90 days full integration; Salesforce wiring complex |
| Account Quality | 10 | AI prediction proven to reduce bad-fit pipeline by 40% |
| Orchestration Depth | 10 | Full buying-stage automation end-to-end |
| Compliance | 6 | GDPR-compliant (EU DPA signed); no RU 152-FZ path |

### Pros
- Unmatched dark funnel coverage — 6sense sees intent on G2, review sites, research platforms before prospect ever fills a form
- Buying-stage prediction reduces SDR wasted calls by 30–50%
- Single platform for intent + ads + orchestration reduces toolchain complexity
- Native Salesforce sync — no reverse-ETL custom code

### Cons
- Annual contract, $75K+ minimum commitment; no monthly option
- 60–90 day onboarding; dedicated CSM required
- Overkill for teams < 10 AEs or ACV < $50K
- Vendor lock-in: difficult to migrate account history and signals if you leave

### Not For
- Startups < $2M ARR
- Russian-market primary teams (platform unavailable, payment blocked)
- Teams without Salesforce (HubSpot integration is shallow)
- TAL > 5,000 accounts (cost scales with accounts touched)

---

## Variant 2: Demandbase ABX + RollWorks Mid-Market

**Best for:** Mid-market SaaS, ACV $20K–$80K, TAL 500–3,000 accounts, HubSpot-native teams

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Demandbase intent + Bombora (B2B intent topics) |
| Visitor ID | Demandbase Identify (IP → account) |
| Enrichment | Demandbase account intelligence + Clearbit (contact-level) |
| ABM orchestration | Demandbase Journey Stages → HubSpot workflows |
| CRM | HubSpot CRM (Sales Hub Pro/Enterprise) |
| Direct mail | Postal.io (mid-market tier) |
| Ad activation | RollWorks (LinkedIn + retargeting) |
| Reverse-ETL | Census → HubSpot (from Snowflake/BigQuery) |

### Data Flow

```
Demandbase Intent Topics
(Bombora co-op + Demandbase proprietary)
         │
         ▼
  Account Journey Stage Engine
  ├── Stage 1: Aware (topic interest detected)
  ├── Stage 2: Engaged (website visits + content consumption)
  ├── Stage 3: Opportunity (demo request / pricing visit)
  └── Stage 4: Customer / Expansion
         │
         ▼
  HubSpot Company Record Update
  (Demandbase → HubSpot via native integration)
         │
    ┌────┴──────────────────────────┐
    │                               │
    ▼                               ▼
HubSpot Workflows               RollWorks Campaigns
├── Stage 2 → assign SDR        ├── Aware: Brand awareness ads
├── Stage 2 → enroll sequence   ├── Engaged: Feature-specific retargeting
└── Stage 3 → alert AE          └── Opportunity: ROI calculator ads
         │
         ▼
Postal.io Gift (Stage 3 only)
$30 coffee → book a call
         │
         ▼
HubSpot Deal Created
→ Census → Snowflake attribution
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| Demandbase One (Essentials) | $2,500–$4,500 |
| RollWorks Account-Based | $1,000–$2,500 |
| HubSpot Sales Hub Pro | $500–$1,200 |
| Postal.io | $300–$700 |
| Clearbit Enrichment | $300–$600 |
| Census Reverse-ETL | $200–$400 |
| **Total** | **~$4,800–$9,900/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 7 | Good intent coverage; weaker dark funnel than 6sense |
| Cost | 6 | Mid-tier pricing; HubSpot reduces net cost if already licensed |
| Time-to-Deploy | 6 | 30–45 days; HubSpot native integration speeds setup |
| Account Quality | 7 | Journey stage prediction solid for B2B SaaS |
| Orchestration Depth | 7 | HubSpot workflows cover most automation needs |
| Compliance | 7 | GDPR certified; HubSpot EU data residency available |

### Pros
- HubSpot-native: no Salesforce required, lower total cost of ownership
- Demandbase + RollWorks both offer self-serve onboarding — faster than 6sense
- Bombora intent data covers 5,000+ B2B topics — broad industry coverage
- RollWorks LinkedIn integration outperforms manual LinkedIn Campaign Manager for ABM targeting

### Cons
- Intent signal accuracy lower than 6sense at account-prediction level
- No dark funnel; relies on declared topic interest, not behavioral prediction
- RollWorks and Demandbase sometimes overlap on LinkedIn targeting causing budget waste
- HubSpot workflow logic has limits vs. Salesforce Flows for complex routing

### Not For
- Enterprise teams needing buying-stage AI prediction
- RU market (blocked)
- Teams > 20 AEs needing territory management at scale

---

## Variant 3: Terminus + Drift Conversational ABM

**Best for:** Mid-market, ACV $30K–$120K, high-velocity demo pipeline, conversational-first GTM teams

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Terminus intent (G2, TechTarget co-op) |
| Visitor ID | Terminus Visitor ID |
| Enrichment | Terminus + Clearbit Enrichment API |
| ABM orchestration | Terminus Account Hub → Salesforce |
| CRM | Salesforce (Sales Cloud) |
| Direct mail | Alyce (AI gifting, personalized offers) |
| Ad activation | Terminus Advertising (LinkedIn, display, retargeting) |
| Reverse-ETL | Fivetran → Snowflake + Salesforce Reports |

### Data Flow

```
Target Account List (Salesforce)
         │
         ▼
Terminus Account Hub
├── Engagement Score (email + web + ad + chat)
├── Intent spike detection
└── Ad suppression (current customers, lost deals)
         │
    ┌────┴────────────────────────────────┐
    │                                     │
    ▼                                     ▼
Terminus Ad Campaigns               Drift Playbooks
(LinkedIn + programmatic display)   (conversational chat + email)
    │                                     │
    │                         ┌───────────┴──────────┐
    │                         │                      │
    │                    High-fit visitor         Low-fit visitor
    │                    → Drift bot routes       → generic bot
    │                      to AE calendar           response
    │                         │
    ▼                         ▼
Alyce Gift Trigger         Salesforce Meeting Logged
(top-tier accounts,        (automatic from Drift)
 Terminus score > 85)
    │
    ▼
Salesforce Opportunity + Attribution
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| Terminus (Platform + Ads) | $1,800–$4,000 |
| Drift (Conversational) | $1,500–$3,500 |
| Salesforce Sales Cloud Pro | $1,000–$2,500 |
| Alyce Gifting | $500–$1,500 |
| Clearbit | $300–$600 |
| Fivetran | $200–$400 |
| **Total** | **~$5,300–$12,500/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 7 | Intent from G2 + TechTarget + web behavior |
| Cost | 5 | Drift alone is expensive for what it provides post-Salesloft acquisition |
| Time-to-Deploy | 5 | Drift + Terminus integration requires 45–60 days; Salesforce routing complexity |
| Account Quality | 7 | Conversational qualification improves meeting quality substantially |
| Orchestration Depth | 8 | Drift conversational layer adds dimension most ABM stacks lack |
| Compliance | 7 | GDPR compliant; cookie consent required for Drift chat |

### Pros
- Conversational ABM is differentiating: personalized chat routing by account tier removes friction from demo booking
- Alyce's AI gifting selects context-relevant gifts (not generic Amazon cards) — higher acceptance rates
- Terminus ad suppression prevents wasted spend on customers and cold accounts
- Strong for product-led-growth adjacencies: SDR-free demo booking for qualified accounts

### Cons
- Drift has lost momentum post-acquisition; product investment uncertain
- Two platform fees (Terminus + Drift) for what could be one product
- Alyce cost-per-meeting can reach $150–$300 for high-value accounts — requires CAC modeling
- Over-engineered for teams that don't have high inbound web traffic to activate

### Not For
- RU market (all three platforms blocked)
- Teams without SDRs or AEs to follow up on chat leads
- Low ACV products where gifting economics break

---

## Variant 4: HubSpot-Native ABM (Lightweight)

**Best for:** SMB/mid-market SaaS, ACV $5K–$30K, HubSpot-first teams, < 5 AEs, TAL 200–2,000

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Bombora intent (HubSpot integration) |
| Visitor ID | HubSpot Pixel + Clearbit Reveal |
| Enrichment | HubSpot Enrichment (built-in) + Clearbit |
| ABM orchestration | HubSpot ABM tools (Ideal Customer Profile, Target Accounts) |
| CRM | HubSpot CRM (all-in-one) |
| Direct mail | Sendoso Essentials (HubSpot-native trigger) |
| Ad activation | LinkedIn Campaign Manager (HubSpot audience sync) |
| Reverse-ETL | HubSpot Reports + Google Looker Studio |

### Data Flow

```
Define ICP in HubSpot (firmographic filters)
         │
         ▼
HubSpot Target Accounts List
(manual + Bombora intent enrichment)
         │
         ▼
Clearbit Reveal: website visitor → HubSpot Company
         │
    ┌────┴────────────────────────────────┐
    │                                     │
    ▼                                     ▼
HubSpot Workflows                  LinkedIn Audience Sync
(Bombora intent spike →            (Target accounts → LinkedIn
 enroll in sequence)                matched audience)
    │                                     │
    ▼                                     ▼
Sendoso Trigger                    LinkedIn Ads (sponsored content
(deal stage = "ABM Priority")       personalized by ICP tier)
$20–$40 gift card                       │
    │                                    │
    └───────────────┬────────────────────┘
                    ▼
             HubSpot Deal + Attribution
             (LinkedIn Ads attribution + email sequence)
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| HubSpot Marketing Hub Pro | $900–$3,200 (contact tier) |
| HubSpot Sales Hub Pro | $500–$1,200 |
| Bombora Intent (HubSpot add-on) | $800–$1,500 |
| Clearbit Reveal | $200–$500 |
| Sendoso Essentials | $500–$1,000 |
| LinkedIn ad spend | $1,000–$3,000 |
| **Total** | **~$3,900–$10,400/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 6 | Bombora intent good; no dark funnel; no anonymous visitor resolution at scale |
| Cost | 7 | Lowest enterprise-grade stack; HubSpot bundles many tools |
| Time-to-Deploy | 9 | 1–2 weeks if HubSpot already in use; fastest path to working ABM |
| Account Quality | 6 | Bombora intent scoring is coarser than 6sense AI prediction |
| Orchestration Depth | 6 | HubSpot workflows lack conditional branching depth of Salesforce Flows |
| Compliance | 8 | HubSpot GDPR tools built-in; EU data residency; consent management native |

### Pros
- If you already pay for HubSpot, marginal cost to add ABM is low ($800–$1,500 for Bombora)
- Zero new tools to learn — AEs and SDRs already in HubSpot
- LinkedIn audience sync is direct and reliable — no third-party connector needed
- Fastest time-to-first-ABM-campaign (1–2 weeks)

### Cons
- Bombora intent data has 1–2 week lag; not real-time signal detection
- No predictive buying-stage model; relies on firmographics + intent topic, not behavioral AI
- Sendoso HubSpot trigger is basic; no conditional gifting logic without Zapier
- LinkedIn ad costs eat into budget fast for SMB companies; ROI harder to prove

### Not For
- Enterprise teams with complex sales routing
- Teams needing buying-stage prediction AI
- RU market (Bombora, Sendoso, LinkedIn Ads all restricted)

---

## Variant 5: Clearbit Reveal + Segment Scrappy

**Best for:** Product-led-growth SaaS, developer tools, < $500/mo budget, technical founders, self-serve motion with ABM layer

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Clearbit Reveal (IP → company, first-party website signals) |
| Visitor ID | Clearbit Reveal + Segment Analytics.js |
| Enrichment | Clearbit Enrichment API |
| ABM orchestration | Segment Personas → HubSpot (or custom webhook) |
| CRM | HubSpot Free/Starter or Pipedrive |
| Direct mail | None (replaced by hyper-targeted LinkedIn InMail) |
| Ad activation | Meta Custom Audience (via Segment destination) + LinkedIn |
| Reverse-ETL | Segment → Meta, LinkedIn, HubSpot (native destinations) |

### Data Flow

```
Website Visitor
         │
         ▼
Segment Analytics.js (1 tracking snippet)
   ├── Identify call (email/userId from form/login)
   ├── Track call (page views, feature usage)
   └── Group call (company-level aggregation)
         │
         ▼
Clearbit Reveal middleware (Segment function or webhook)
   IP → Company name, domain, size, industry, Alexa rank
         │
         ▼
Clearbit Enrichment (on identify event with email)
   Email → Full contact profile (title, LinkedIn, phone)
         │
         ▼
Segment Personas
   ├── Audience: "Target Account + Pricing Page + 3+ sessions"
   └── Audience: "ICP company + Signed up but no activation"
         │
    ┌────┴────────────────────────────────┐
    │                                     │
    ▼                                     ▼
Meta Custom Audience               LinkedIn Matched Audience
(Facebook retargeting to           (Company list + job title
 company employees)                 targeting for named accounts)
         │                               │
         └───────────────┬───────────────┘
                         ▼
                  HubSpot Contact Update
                  (Persona membership → deal stage)
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| Clearbit Reveal | $100–$300 (API calls, 1K–10K lookups) |
| Segment Team | $120–$800 (MTU tier) |
| HubSpot Starter | $50–$200 |
| Meta ad spend | $500–$2,000 |
| LinkedIn ad spend | $500–$1,500 |
| **Total** | **~$1,270–$4,800/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 5 | First-party only; no intent co-op; no third-party signals |
| Cost | 9 | Cheapest real ABM-adjacent stack; Segment + Clearbit < $500/mo for startups |
| Time-to-Deploy | 8 | 3–7 days if Segment already installed; Meta/LinkedIn audience sync immediate |
| Account Quality | 5 | Only know who visited; no buying-stage prediction |
| Orchestration Depth | 4 | Limited to audience sync and basic HubSpot workflows; no multi-touch ABM |
| Compliance | 7 | GDPR: Clearbit processes only IP (no PII without consent); Meta CAPI needed for cookies |

### Pros
- Segment is already the customer data infrastructure for most SaaS products — zero marginal cost for the data layer
- Meta Custom Audience works surprisingly well for B2B: target employees at named accounts by employer
- Clearbit Reveal is pay-per-lookup — no commitment; scales with traffic
- Valid for bootstrapped or early-stage teams before they can afford 6sense

### Cons
- No intent signal beyond your own website — can't detect accounts researching competitors
- Meta ad performance for B2B has declined post-iOS 17; LinkedIn audiences stay stronger
- No orchestration logic; human judgment required for follow-up sequencing
- Clearbit acquired by HubSpot (2023) — some API features being deprecated; monitor roadmap

### Not For
- Enterprise with named accounts requiring dark funnel
- Teams without existing Segment implementation (cost to add analytics engineering)
- RU market (Meta advertising banned in Russia; LinkedIn partially restricted)

---

## Variant 6: Open-Source Intent Stack

**Best for:** Technical teams (engineering-led GTM), < $400/mo budget, full data ownership, GDPR-maximum compliance

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Server-side events (own website) + custom RSS/news scrapers |
| Visitor ID | IP geolocation (ip-api.com free tier) + email-based identity |
| Enrichment | Hunter.io API + Apollo.io API (pay-per-lookup) |
| ABM orchestration | n8n (self-hosted) + custom Postgres scoring model |
| CRM | HubSpot Free or self-hosted CRM (Twenty CRM) |
| Direct mail | None |
| Ad activation | LinkedIn Campaign Manager (manual list upload) |
| Reverse-ETL | Custom SQL → HubSpot API / CSV upload |

### Data Flow

```
Server-Side Event Capture (no client JS)
   ├── Nginx access logs → structured events
   ├── Application events (login, feature use, plan upgrade)
   └── RSS scraper: news about target accounts (funding, hiring)
         │
         ▼
   PostgreSQL events table
   (account_id, event_type, timestamp, metadata)
         │
         ▼
   n8n Scoring Workflow (nightly job)
   ├── Page_score: /pricing × 3 → +30 pts
   ├── Recency: visited in 7 days → +20 pts
   ├── Firmographic_score: ICP match → +25 pts
   ├── News_score: hiring for relevant role → +15 pts
   └── Total score → segment assignment
         │
         ▼
   Segment Assignment
   ├── Score > 80: HOT → Slack alert + auto-enrich + email
   ├── Score 50–80: WARM → SDR Slack digest + LinkedIn ad list
   └── Score < 50: COLD → weekly nurture
         │
    ┌────┴────────────────────────────────┐
    │                                     │
    ▼                                     ▼
Hunter.io enrichment              LinkedIn Company list upload
(email verification, $0.01/lookup)  (manual, weekly cadence)
         │
         ▼
n8n → HubSpot Contact API
(create/update contact with score + segment)
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| n8n self-hosted (VPS $5–10/mo) | $5–$10 |
| PostgreSQL (same VPS or Supabase free) | $0–$25 |
| Hunter.io (API lookups) | $50–$150 |
| Apollo.io (enrichment, pay-per-lookup) | $50–$200 |
| ip-api.com (free tier: 45 req/min) | $0 |
| LinkedIn ad spend | $500–$1,500 |
| **Total** | **~$605–$1,885/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 4 | First-party + scraped news only; no co-op intent |
| Cost | 10 | Lowest possible cost; nearly infrastructure-only pricing |
| Time-to-Deploy | 3 | Requires engineering: event schema, scoring model, n8n wiring; 2–4 weeks minimum |
| Account Quality | 4 | Coarse scoring without behavioral AI; high false-positive rate |
| Orchestration Depth | 6 | n8n can handle complex logic but requires manual maintenance |
| Compliance | 9 | Maximum control — no third-party processors; server-side only; GDPR by design |

### Pros
- Zero vendor lock-in; all data stays in your infrastructure
- Maximum GDPR compliance — server-side event capture, no third-party tracking pixels
- Can be extended with any data source (Crunchbase API, Google News RSS, LinkedIn scraper)
- Excellent for EU-market companies under GDPR pressure or for Russian companies under 152-FZ

### Cons
- Requires engineering resources — not a marketer-self-serve tool
- No third-party intent signal co-op; signals limited to your own surface area
- Model accuracy degrades quickly without regular tuning
- LinkedIn list upload is manual and weekly — not real-time activation

### Not For
- Marketing teams without engineering support
- Large enterprises needing real-time buying-stage prediction
- Teams without existing analytics event tracking

---

## Variant 7: Russian B2B Substitute Stack

**Best for:** Russia-primary B2B companies, ACV $10K–$100K RUB equivalent, amoCRM-native teams

> **Structural Gap Acknowledgment:** No domestic Russian platform combines intent data collection, account scoring, and programmatic ad activation in a unified product. The "stack" described here is an assembly of independent tools that approximates 40–60% of what 6sense or Demandbase delivers — without the signal richness, without dark funnel, and without closed-loop ad activation. Teams operating RU-primary must account for significantly higher manual labor per account.

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Kontur.Fokus (company financial signals, legal events) + manual news monitoring |
| Visitor ID | Roistat (Russian session analytics) + Calltouch (call tracking) |
| Enrichment | Kontur.Kontragent API + SPARK Interfax (company registry data) |
| ABM orchestration | amoCRM + amoCRM Automation (triggers + workflows) |
| CRM | amoCRM or Bitrix24 |
| Direct mail | CDEK Business (courier) + Яндекс Доставка |
| Ad activation | Яндекс Директ (company targeting) + ВКонтакте Ads (B2B segments) |
| Reverse-ETL | Roistat → amoCRM (native) + manual Google Sheets export |

### Data Flow

```
Target Account Research
   ├── Kontur.Fokus: filter by revenue, growth rate, legal form
   ├── SPARK Interfax: ownership structure, beneficial owner
   └── hh.ru / LinkedIn (VPN): hiring signals for decision-maker roles
         │
         ▼
Manual Account List (Google Sheets)
   Columns: INN, company, contact, signal type, score, owner
         │
         ▼
amoCRM Import
   Tags: Signal_Type, ICP_Tier, Intent_Score (manual 1–10)
         │
    ┌────┴─────────────────────────────────────────┐
    │                                              │
    ▼                                              ▼
amoCRM Automation                        Яндекс Директ
├── Tag: ICP_Tier1 + Intent≥7             (company targeting by domain list)
│   → Assign senior AE                    Ограниченный таргетинг по ИНН
│   → Send personalized email             через Яндекс Аудитории
├── Tag: ICP_Tier2 + Intent 4-6          ВКонтакте Ads (job title targeting)
│   → SDR cold call script                B2B segments limited but usable
└── Tag: Cold                                     │
    → Nurture newsletter                          │
         │                                        │
         ▼                                        │
CDEK Business Direct Mail                         │
(Tier 1 accounts: physical letter                 │
 + branded gift to decision-maker)                │
         │                                        │
         └──────────────────┬─────────────────────┘
                            ▼
                     amoCRM Deal Created
                     Roistat Attribution
                     (UTM + call tracking)
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| Kontur.Fokus (Фокус) | ₽4,000–₽12,000 |
| SPARK Interfax (лицензия) | ₽8,000–₽25,000 |
| amoCRM (Professional) | ₽3,000–₽8,000 |
| Roistat | ₽5,000–₽15,000 |
| Яндекс Директ (ad spend) | ₽30,000–₽100,000 |
| ВКонтакте Ads (ad spend) | ₽15,000–₽40,000 |
| CDEK Business (direct mail, selective) | ₽5,000–₽20,000 |
| **Total** | **~₽70,000–₽220,000/mo (~$750–$2,400 USD equiv.) (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 4 | Financial/legal signals (Kontur) are unique but behavioral intent is absent |
| Cost | 7 | Affordable in RUB terms; no Western platform fees |
| Time-to-Deploy | 7 | amoCRM + Kontur integration can be live in 1–2 weeks |
| Account Quality | 5 | Manual scoring is slow; ICP match relies on analyst judgment not AI |
| Orchestration Depth | 4 | amoCRM automation is basic; no multi-channel ABM coordination |
| Compliance | 9 | Full 152-FZ compliance; all data stored in Russia |

### Gap Analysis (explicit)

| ABM Capability | Western Stack | RU Substitute | Gap Severity |
|----------------|--------------|--------------|-------------|
| Dark funnel intent | 6sense AI (review sites, research) | Not available | **Critical** |
| Real-time behavioral scoring | 6sense / Demandbase | Manual / Roistat session | **High** |
| Programmatic ad ABM targeting | LinkedIn / 6sense Ads | Яндекс Директ (limited account targeting) | **High** |
| Buying-stage prediction | 6sense AI prediction | Manual score (1–10 by analyst) | **High** |
| Direct mail integration | Sendoso API | CDEK manual | **Medium** |
| CRM intent sync | Native Salesforce sync | amoCRM API + manual | **Medium** |
| G2 / TechTarget intent co-op | Available | Not available | **Critical** |

### Pros
- Only compliant option for Russian entities under 152-FZ (data localization)
- Kontur.Fokus financial signals are genuinely predictive for Russian B2B (legal events, credit changes, ownership changes are buying signals Western tools can't see)
- amoCRM has the largest Russian B2B CRM install base — AEs already know it
- CDEK Business direct mail works domestically and is cost-effective

### Cons
- No intent co-op — you cannot see accounts researching your category on third-party sites
- LinkedIn access requires VPN; officially restricted post-2016 ban; corporate use is gray area
- Яндекс Директ account targeting is coarser than LinkedIn Matched Audiences
- High manual labor: 4–8 hours/week analyst time to maintain account scores

### Not For
- Companies needing EU/US market ABM (complement with a separate global stack)
- Teams without a dedicated analyst or SDR to maintain manual scoring
- Products with no Russian-language website (Roistat session data loses value)

---

## Variant 8: Cognism + Apollo Enrichment-First

**Best for:** Mid-market B2B, outbound-led motion, ACV $15K–$60K, European and global market, GDPR-priority teams, 3–10 AEs

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Cognism Intent (Bombora partnership) + LinkedIn Sales Navigator signals |
| Visitor ID | Apollo.io Visitor Intelligence (add-on) |
| Enrichment | Cognism (mobile + direct email, GDPR-verified) + Apollo (company + tech stack) |
| ABM orchestration | Outreach Sequences triggered by Cognism intent spikes |
| CRM | HubSpot or Salesforce |
| Direct mail | Sendoso (triggered by Outreach milestone) |
| Ad activation | LinkedIn Campaign Manager (Sales Navigator audience export) |
| Reverse-ETL | Outreach → CRM (native) + Census for data warehouse |

### Data Flow

```
Cognism Intent Spike Detected
(Bombora co-op: account researching relevant topic)
         │
         ▼
Cognism Account Record
   ├── Intent topic + spike date
   ├── GDPR-verified mobile + direct email
   └── Company firmographics (size, industry, tech stack from Apollo)
         │
         ▼
Apollo Contact Enrichment (complementary)
   ├── Tech stack detection (what tools they use)
   └── Organizational chart (reporting lines)
         │
         ▼
Outreach Sequence Enrollment (auto-trigger)
   ├── Day 1: Personalized email (intent topic referenced)
   ├── Day 3: LinkedIn connection request
   ├── Day 7: Follow-up with case study (same industry)
   └── Day 14: Final call attempt
         │
         ▼
LinkedIn Sales Navigator Alert
(job change, company growth, posted content)
         │
    ┌────┴────────────────────────────────┐
    │                                     │
    ▼                                     ▼
Sendoso Gift (after reply              LinkedIn Sponsored Content
 or meeting booked)                    (matched to Cognism account list)
         │                                     │
         └───────────────┬─────────────────────┘
                         ▼
                  CRM Deal + Attribution
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| Cognism (Platinum, with Intent) | $1,500–$3,500 |
| Apollo.io (Professional) | $100–$300 |
| Outreach | $800–$1,500 |
| LinkedIn Sales Navigator (Team) | $150–$400 per seat |
| Sendoso | $500–$1,500 |
| **Total** | **~$3,050–$7,200/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 7 | Bombora co-op + LinkedIn signals; strong for EU market |
| Cost | 7 | Cognism is pricey per seat but GDPR data quality justifies EU premium |
| Time-to-Deploy | 7 | Cognism → Outreach integration is well-documented; 2–3 weeks |
| Account Quality | 7 | GDPR-verified contacts reduce bounce and compliance risk significantly |
| Orchestration Depth | 7 | Outreach sequence logic covers most mid-market needs |
| Compliance | 9 | Cognism is the gold standard for GDPR-compliant B2B data in Europe |

### Pros
- Best GDPR compliance in market: Cognism maintains a do-not-call list and verifies phone numbers against TPS/CTPS (UK)
- Cognism + Apollo complement each other: Cognism wins on GDPR verification; Apollo wins on tech stack data and contact breadth
- Works without Salesforce — HubSpot native integration available
- Bombora intent data identifies accounts in buying cycles before they contact you

### Cons
- Cognism pricing is seat-based and non-transparent — negotiation required; list prices frequently discounted 30–40%
- Apollo's contact data quality lower than Cognism for European contacts; use for enrichment only
- No dark funnel; intent is topic-based co-op, not behavioral prediction
- Outreach becoming expensive (post-Salesloft merge pricing pressure)

### Not For
- RU market (Cognism has minimal RU company coverage; Outreach unavailable)
- Very small teams (< 3 AEs; Cognism per-seat model doesn't amortize well)
- Ultra-low ACV where contact enrichment cost exceeds deal value

---

## Variant 9: Direct Mail-Heavy VIP ABM

**Best for:** Enterprise SaaS, ACV > $150K, < 100 target accounts, strategic named-account plays, high-touch sales cycles

### Stack

| Layer | Tool |
|-------|------|
| Intent data | 6sense or LinkedIn Sales Navigator (signals trigger gift timing) |
| Visitor ID | 6sense Reveal (for timing intelligence) |
| Enrichment | LinkedIn Sales Navigator + ZoomInfo (org chart depth) |
| ABM orchestration | Salesforce + manual AE coordination (white-glove) |
| CRM | Salesforce Enterprise |
| Direct mail | Sendoso (branded box) + Postal.io (experience gifting) + Alyce (AI gifting) |
| Ad activation | LinkedIn Sponsored InMail (personalized per account) |
| Reverse-ETL | Salesforce Reports → Sendoso dashboard |

### Data Flow

```
Named Account List (< 100 accounts, manually curated by AE + marketing)
         │
         ▼
Account Research Phase (2–3 hours per account)
   ├── LinkedIn Sales Navigator: org chart, recent posts, job changes
   ├── ZoomInfo: tech stack, headcount, initiatives
   └── 6sense: buying stage, engagement score
         │
         ▼
Account Tier Assignment
   ├── Tier 1 (< 20 accounts): Full orchestration suite
   ├── Tier 2 (20–60 accounts): Sendoso + LinkedIn Sponsored
   └── Tier 3 (60–100 accounts): LinkedIn only
         │
         ▼
Tier 1 Play (per account):
   ├── Week 1: AE LinkedIn post engagement (like/comment target's content)
   ├── Week 2: Alyce AI gift → contextual offer (e.g., book on topic they write about)
   ├── Week 3: Personalized video (Vidyard) from CEO/AE
   ├── Week 4: Sendoso branded box (company-branded swag + handwritten note)
   └── Week 6: Executive dinner invitation (Postal.io Experience)
         │
         ▼
Meeting booked → Salesforce Opportunity
Sendoso attribution → ROI report
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| Sendoso (Platform + credits) | $2,000–$5,000 |
| Postal.io (Experience tier) | $1,000–$3,000 |
| Alyce (AI gifting) | $800–$2,000 |
| LinkedIn Sales Navigator (Team) | $300–$800 |
| 6sense (intent signal only) | $2,000–$4,000 |
| ZoomInfo (org chart) | $1,000–$2,500 |
| Vidyard (video) | $150–$400 |
| **Total** | **~$7,250–$17,700/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 7 | 6sense buying stage + LinkedIn signals; sufficient for 100-account plays |
| Cost | 2 | Highest cost per account — only justified at ACV > $150K |
| Time-to-Deploy | 5 | 3–4 weeks to configure all gift workflows + CRM triggers |
| Account Quality | 9 | Human-curated + AI-scored = highest quality account selection possible |
| Orchestration Depth | 9 | Multi-touch, multi-channel, multi-week white-glove orchestration |
| Compliance | 7 | Gift compliance varies by vertical (financial services prohibits gifts > $25) |

### Pros
- Pipeline influence rate among highest in market: physical gifts break through digital fatigue
- Alyce AI gifting personalizes at scale — chooses gifts based on LinkedIn profile, published content, company news
- Memorable brand moments at every touchpoint — differentiates in commoditized SaaS categories
- Executive dinners (Postal.io) are pipeline generators that no digital channel replicates

### Cons
- Only viable for ACV > $100–$150K — gifting economics must pencil out
- Gift compliance is a legal minefield in financial services, government, healthcare
- Requires AE investment of 3–5 hours per Tier 1 account — not scalable
- Direct mail logistics complex internationally (customs, GDPR for sending PII to gift vendors)

### Not For
- SMB or mid-market SaaS
- Teams without enterprise AEs who can do white-glove follow-up
- RU market (Sendoso, Postal, Alyce all blocked; CDEK alternative in Variant 7)

---

## Variant 10: Data-Clean-Room + Clean Intent

**Best for:** Enterprise with strict data privacy requirements, financial services, healthcare, regulated industries, ACV > $200K, multi-DSP media buying

### Stack

| Layer | Tool |
|-------|------|
| Intent data | LiveRamp Authenticated Traffic Solution + 6sense (clean-room ingest) |
| Visitor ID | LiveRamp RampID (cookieless identity resolution) |
| Enrichment | AWS Entity Resolution + LiveRamp data marketplace |
| ABM orchestration | AWS Clean Rooms → activation via The Trade Desk or DV360 |
| CRM | Salesforce Data Cloud (clean room node) |
| Direct mail | Sendoso (Salesforce-triggered, compliance-gated) |
| Ad activation | The Trade Desk (programmatic) + LinkedIn (via LiveRamp audiences) |
| Reverse-ETL | AWS Clean Rooms → Snowflake → Salesforce (Hightouch) |

### Data Flow

```
Publisher Intent Data (consent-based)
+
First-Party CRM Data (Salesforce Data Cloud)
+
Third-Party Intent (6sense via LiveRamp)
         │
         ▼
  AWS Clean Rooms
  (data never leaves clean room — only aggregated insights)
   ├── Overlap analysis: which ICP accounts are researching category
   ├── Frequency capping: how many ad touches per account
   └── Attribution: which touchpoints influenced pipeline
         │
         ▼
  Activation Layer (no raw PII exported)
   ├── The Trade Desk: programmatic display targeting (RampID-based)
   ├── LinkedIn: matched audience (hashed email via LiveRamp)
   └── DV360: YouTube pre-roll to decision-makers at target accounts
         │
         ▼
  Measurement Clean Room
  (The Trade Desk × Salesforce overlap)
   Privacy-safe attribution without user-level data sharing
         │
         ▼
  Snowflake: aggregated campaign → pipeline model
  Hightouch: propensity scores → Salesforce Account fields
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| AWS Clean Rooms | $500–$2,000 (query costs) |
| LiveRamp ATS + RampID | $3,000–$8,000 |
| 6sense (clean room connector) | $5,000–$10,000 |
| The Trade Desk (platform + spend) | $5,000–$20,000 |
| Salesforce Data Cloud | $3,000–$8,000 |
| Hightouch | $400–$800 |
| Snowflake | $500–$2,000 |
| **Total** | **~$17,400–$50,800/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 9 | Multi-publisher intent; cookieless; authenticated traffic only |
| Cost | 1 | Most expensive variant; Fortune 500 / large enterprise only |
| Time-to-Deploy | 2 | 3–6 months full implementation; requires data engineering team |
| Account Quality | 8 | Authenticated intent + ICP overlap = high quality; slower to activate |
| Orchestration Depth | 8 | Clean room logic enables sophisticated attribution and suppression |
| Compliance | 10 | Maximum privacy compliance; GDPR Article 25 (privacy by design) |

### Pros
- Only viable path for healthcare, fintech, and government-adjacent B2B with strict data handling requirements
- Cookieless: survives post-cookie deprecation; uses authenticated identity (RampID)
- Multi-DSP activation at scale — reach ICP accounts across all programmatic inventory
- Clean room attribution is the most defensible CFO conversation in marketing

### Cons
- Requires 2–3 data engineers plus a marketing ops lead; not self-serve
- 3–6 month implementation; not tactical
- $17K–$50K/mo base cost before results
- Overkill for companies < $50M ARR

### Not For
- Any company not in regulated industry or without multi-million marketing budget
- Startups or mid-market
- RU market (AWS Clean Rooms, LiveRamp, The Trade Desk all require Western legal entities)

---

## Variant 11: Channel Partner Intent Stack

**Best for:** Partner-led revenue motion, SaaS with resellers/SI partners, co-sell programs, ACV $20K–$100K, 2–4 partner managers

### Stack

| Layer | Tool |
|-------|------|
| Intent data | Crossbeam (partner account overlap) + Reveal.co (partner signal sharing) |
| Visitor ID | PartnerStack (partner-referred traffic tracking) |
| Enrichment | Crossbeam account overlap data + Apollo (contact-level) |
| ABM orchestration | Salesforce Partner Community + PartnerStack workflows |
| CRM | Salesforce (Partner Community module) |
| Direct mail | Sendoso (co-branded with partner) |
| Ad activation | LinkedIn (co-branded ads with partner) |
| Reverse-ETL | Crossbeam → Salesforce (native) + PartnerStack → HubSpot |

### Data Flow

```
Your CRM accounts           Partner CRM accounts
         │                          │
         └──────────┬───────────────┘
                    ▼
            Crossbeam Overlap Analysis
            (privacy-safe: shows overlap, not raw data)
            ├── Green: both you and partner have same account
            ├── Proprietary: your account, partner doesn't know
            └── Partner-sourced: partner has account you don't
                    │
                    ▼
            Partner Signal Layer (Reveal.co)
            ├── Partner account viewing your pricing page
            ├── Partner's customer churned → your opportunity
            └── Joint prospect engaged with partner content
                    │
                    ▼
            PartnerStack Workflow
            ├── Green overlap → notify partner + co-sell sequence
            ├── Partner-sourced lead → pass to partner with context
            └── Proprietary account at risk → alert CSM
                    │
               ┌────┴──────────────────────────────┐
               │                                   │
               ▼                                   ▼
       Salesforce Partner Community         Sendoso Co-Branded Gift
       ├── Create co-sell opportunity        (joint logo on packaging)
       ├── Partner AE assigned               (coordinated with partner)
       └── Revenue split tracked                   │
               │                                   │
               └──────────────┬────────────────────┘
                              ▼
                     LinkedIn Co-Branded Ad
                     (your company + partner logo)
                     Targeted to overlap accounts
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| Crossbeam (Business) | $500–$1,500 |
| Reveal.co | $300–$800 |
| PartnerStack | $500–$1,500 |
| Salesforce Partner Community | $1,000–$2,000 |
| Sendoso (co-branded) | $500–$1,500 |
| LinkedIn ad spend | $1,000–$3,000 |
| **Total** | **~$3,800–$10,300/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 6 | Unique partner-overlap signals not available in any other variant |
| Cost | 6 | Mid-cost; value depends entirely on partner ecosystem size |
| Time-to-Deploy | 6 | 3–4 weeks; partner onboarding adds variable time |
| Account Quality | 8 | Co-sell accounts convert 2–3× faster than direct-only outreach |
| Orchestration Depth | 6 | Dependent on partner's CRM hygiene; shared data quality varies |
| Compliance | 7 | Crossbeam privacy-safe overlap; GDPR compliant |

### Pros
- Partner overlap data is unique intelligence unavailable to direct-sales-only competitors
- Crossbeam/Reveal.co signals identify accounts being influenced by your ecosystem before they reach you
- Co-sell deals have higher win rates (partner credibility + combined solution)
- PartnerStack tracks partner-referred pipeline with attribution accuracy

### Cons
- Dependent on partner quality: weak partners produce low-value overlap
- Requires dedicated Partner Manager to maintain relationships and co-sell cadences
- CRM data hygiene on both sides must be maintained for overlap to be accurate
- Low value if you have fewer than 3–5 active partners

### Not For
- Direct-only GTM motions (no channel partners)
- RU market (all platforms require Western entities; Russian partner ecosystem thin for SaaS)
- Early-stage companies without established partner program

---

## Variant 12: Tier-1 Account Command Center

**Best for:** Enterprise SaaS, ACV > $250K, strategic named accounts (Fortune 500 / FTSE 100 targets), coordinated CEO + AE + marketing plays, 5–15 named accounts per AE

### Stack

| Layer | Tool |
|-------|------|
| Intent data | 6sense + Demandbase (dual intelligence, cross-validate signals) |
| Visitor ID | 6sense Reveal + Clearbit (redundancy) |
| Enrichment | LinkedIn Sales Navigator (Team/Enterprise) + ZoomInfo (org chart) |
| ABM orchestration | Demandbase ABX Cloud → Salesforce (account-level command dashboard) |
| CRM | Salesforce Enterprise + Salesforce Inbox (email intelligence) |
| Direct mail | Sendoso (Strategic) + Postal.io (Executive Experience) |
| Ad activation | LinkedIn Sponsored (AE-personalized creative per account) + 6sense Advertising |
| Reverse-ETL | Hightouch → Snowflake + Salesforce (bi-directional intent sync) |

### Data Flow

```
Named Account Command Center (per AE: 5–15 accounts)
         │
         ▼
Account Intelligence Aggregation
   ├── 6sense: buying stage + dark funnel intent
   ├── Demandbase: journey stage + engagement score
   ├── LinkedIn Sales Nav: org chart + recent activity + alerts
   └── ZoomInfo: tech stack + headcount trend + exec moves
         │
         ▼
Weekly Account Review (AE + Marketing)
   ├── Heat map: which accounts showing signal this week
   ├── Play selection: which play to run per account
   └── Coordination: who touches what this week
         │
         ▼
Play Execution (coordinated, not automated):
   AWARENESS PLAY (account just appeared on 6sense radar):
   ├── LinkedIn: AE follows + engages with exec content
   └── 6sense Ad: brand campaign to VP+ personas at account

   ENGAGEMENT PLAY (Demandbase stage 2–3):
   ├── Personalized outreach email (referencing specific signal)
   ├── Sendoso gift (Alyce AI-selected contextual gift)
   └── LinkedIn InMail from AE (hand-crafted, not template)

   CONSIDERATION PLAY (6QA or Demandbase stage 3+):
   ├── Executive sponsor intro (CEO email to CEO)
   ├── Postal.io experience (private dinner / exclusive event)
   └── ROI workshop invitation (AE + Solutions Engineer)
         │
         ▼
Salesforce Command Dashboard
   ├── Account heat score (6sense + Demandbase normalized)
   ├── Play history (every touch logged)
   ├── Next play recommended (based on signal + history)
   └── Pipeline influence attribution
```

### Cost (2026)

| Component | Cost/mo |
|-----------|---------|
| 6sense Revenue AI Enterprise | $6,000–$12,000 |
| Demandbase ABX Cloud | $3,000–$6,000 |
| LinkedIn Sales Navigator Enterprise | $500–$1,200 per seat |
| ZoomInfo Enterprise | $2,000–$5,000 |
| Sendoso Strategic | $3,000–$7,000 |
| Postal.io Executive Experience | $2,000–$5,000 |
| Hightouch | $400–$800 |
| **Total** | **~$16,900–$37,000/mo (2026)** |

### 6-Axis Scoring

| Axis | Score | Notes |
|------|-------|-------|
| Signal Coverage | 10 | Dual intelligence (6sense + Demandbase) cross-validation eliminates false signals |
| Cost | 1 | Second most expensive variant; requires $300K+ ACV to justify |
| Time-to-Deploy | 3 | 90–120 days for full integration; dual-platform sync is complex |
| Account Quality | 10 | Highest signal density per account of any variant |
| Orchestration Depth | 10 | Coordinated multi-stakeholder plays across every channel |
| Compliance | 6 | GDPR compliant; financial services gift limits apply |

### Pros
- Dual ABM intelligence eliminates false positives: if 6sense and Demandbase both flag an account, confidence is near-certain
- Command center model (AE owns account, marketing supports) aligns incentives — no more "marketing handed off warm leads to AEs who ignored them"
- Postal.io executive experiences generate senior relationships no digital channel creates
- Hightouch bi-directional sync keeps both platforms updated — single source of truth

### Cons
- Prohibitively expensive for all but the largest enterprise marketing teams
- Dual-platform duplication requires a dedicated marketing ops engineer to maintain sync
- Human coordination overhead: weekly account reviews require AE discipline
- Risk: over-engineering for accounts that need a simple intro call, not a 6-week orchestrated play

### Not For
- ACV < $100K (ROI breaks)
- Teams without enterprise AEs and executive sponsorship
- RU market (all platforms blocked)
- Companies without at least 3 years of CRM history to train intent models on

---

## Comparison Table

| # | Variant | ACV Range | Mo Cost (2026) | Deploy Time | Signal Coverage | Compliance | RU Ready |
|---|---------|-----------|----------------|-------------|-----------------|------------|---------|
| 1 | 6sense Enterprise | > $100K | $13K–$28K | 60–90d | ★★★★★ | GDPR ✓ | ✗ |
| 2 | Demandbase + RollWorks | $20K–$80K | $4.8K–$9.9K | 30–45d | ★★★★☆ | GDPR ✓ | ✗ |
| 3 | Terminus + Drift | $30K–$120K | $5.3K–$12.5K | 45–60d | ★★★★☆ | GDPR ✓ | ✗ |
| 4 | HubSpot-Native | $5K–$30K | $3.9K–$10.4K | 7–14d | ★★★☆☆ | GDPR ✓ | ✗ |
| 5 | Clearbit + Segment | < $15K | $1.3K–$4.8K | 3–7d | ★★☆☆☆ | GDPR ~ | Partial |
| 6 | Open-Source Stack | < $10K | $0.6K–$1.9K | 14–28d | ★★☆☆☆ | Max ✓ | ✓ |
| 7 | Russian B2B Substitute | ₽10K–₽100K+ | ₽70K–₽220K | 7–14d | ★★☆☆☆ | 152-FZ ✓ | ✓ |
| 8 | Cognism + Apollo | $15K–$60K | $3K–$7.2K | 14–21d | ★★★★☆ | GDPR ★★★★★ | ✗ |
| 9 | Direct Mail VIP | > $150K | $7.3K–$17.7K | 21–28d | ★★★☆☆ | GDPR ✓ | ✗ |
| 10 | Data Clean Room | > $200K | $17.4K–$50.8K | 90–180d | ★★★★★ | Max ✓ | ✗ |
| 11 | Channel Partner | $20K–$100K | $3.8K–$10.3K | 21–28d | ★★★☆☆ | GDPR ✓ | ✗ |
| 12 | Command Center | > $250K | $16.9K–$37K | 90–120d | ★★★★★ | GDPR ✓ | ✗ |

---

## Selection Guide

### Step 1: ACV Filter

```
ACV < $15K  → Variants: 5, 6, 7(RU)
ACV $15–30K → Variants: 4, 5, 8
ACV $30–80K → Variants: 2, 3, 8, 11
ACV $80–150K → Variants: 1, 2, 9, 11
ACV > $150K → Variants: 1, 9, 10, 12
```

### Step 2: Market Filter

```
Russia-primary → Variant 7 (only viable option)
EU GDPR-sensitive → Variants 6, 8, 10
US-primary → Any variant
Global / multi-market → Variants 1, 2, 8, 10
```

### Step 3: Sales Motion Filter

```
Product-led growth → Variant 5, 6
Outbound-led → Variants 8, 1, 2
Inbound-led → Variants 4, 3
Partner-led → Variant 11
Named account / enterprise → Variants 9, 12, 10
```

### Step 4: Budget + Speed

```
Need results in < 2 weeks → Variants 4, 5, 7
Have 1–3 months to deploy → Variants 2, 3, 8, 11
Have 3–6 months + eng team → Variants 1, 10, 12
```

### Recommended combos

| Scenario | Primary | Secondary |
|----------|---------|-----------|
| European mid-market SaaS | #8 Cognism+Apollo | #2 Demandbase |
| US enterprise SaaS | #1 6sense Enterprise | #9 Direct Mail VIP |
| Bootstrapped technical team | #6 Open-Source | #5 Clearbit Scrappy |
| Partner-led revenue | #11 Channel Partner | #2 Demandbase |
| Russian B2B primary | #7 Russian Substitute | #6 Open-Source (supplement) |
| Regulated industry (fintech/health) | #10 Clean Room | #9 Direct Mail |

---

## Russian-Market Deep Picks

### Acknowledged Gap

The Russian B2B ABM market has a **critical structural gap** with no current solution path:

1. **No intent co-op exists.** Bombora, G2 intent, TechTarget — all Western, all inaccessible. There is no Russian equivalent of a B2B content site network that aggregates purchase-intent signals at the category level.

2. **No programmatic ABM ad platform.** LinkedIn Ads (account-targeting), 6sense Advertising, Demandbase Ads, RollWorks — all require Western legal entities or are outright blocked. Яндекс Директ offers rudimentary domain-list targeting but no journey-stage segmentation or buying-intent activation.

3. **No dark funnel.** In Western stacks, 60–70% of the pipeline attribution comes from anonymous account behavior before any form fill. In the RU market, this layer simply does not exist as a purchasable signal.

4. **LinkedIn restriction.** LinkedIn has been officially blocked in Russia since 2016. Corporate use via VPN is widespread but legally gray. The contact-finding and org-chart intelligence that LinkedIn provides globally is approximated in Russia by HeadHunter.ru (hh.ru) organizational data, but hh.ru has no CRM integration and limited API access.

**Consequence:** Russian ABM teams doing equivalent work to a Western 6sense deployment spend 3–5× more analyst and SDR hours per opportunity, have 50–70% worse signal accuracy, and cannot close the attribution loop on digital ad spend.

### Best Available RU Options (Ranked)

**1. Kontur.Fokus + amoCRM (Variant 7 core)**
- Kontur.Fokus is genuinely unique: it surfaces legal events (court cases, tax liens, ownership changes, revenue decline) that predict procurement freezes or buying urgency. No Western tool has this Russian-specific signal layer.
- Best for: risk-aware B2B sales (banks, legal, compliance tools)
- Limitation: signals are lagging (court data delays of 2–4 weeks); not behavioral intent

**2. SPARK Interfax + Bitrix24**
- SPARK offers deeper financial intelligence than Kontur but at higher cost
- Bitrix24 has broader Russian enterprise adoption than amoCRM; better for large team coordination
- Best for: enterprise-facing RU B2B (manufacturing, government-adjacent)

**3. hh.ru Hiring Signal Monitoring (manual)**
- Track target accounts' job postings for roles that signal your product category need
- Example: target account posts 3 "Data Engineer" roles → likely evaluating data tools
- Best for: technical SaaS targeting Russian tech companies
- Limitation: 1–2 person manual effort; no automation API

**4. Open-Source Stack (Variant 6) adapted for RU**
- Replace Western APIs with RU equivalents: Kontur API instead of Clearbit, hh.ru scraper instead of LinkedIn, ВКонтакте Ads instead of LinkedIn Ads
- Maximum 152-FZ compliance
- Best for: technical RU teams with engineering resources

**RU Recommendation:** Run Variant 7 as primary, supplement with Variant 6 (open-source layer) for automation, and accept the signal coverage gap explicitly in your ABM program metrics. Track "accounts worked per SDR hour" rather than "accounts in buying stage" since buying stage prediction is unavailable.

---

## Global-Market Deep Picks

### Best Value Pick: Variant 8 (Cognism + Apollo)

For companies selling into Europe, Cognism is the only GDPR-verified data source with mobile phone numbers that hold up to legal scrutiny. Apollo fills the gap on US and APAC coverage and tech stack data. Combined cost ~$3K–$7K/mo with the strongest compliance profile outside clean-room architecture.

**Recommended for:** Any EU-targeting mid-market company that needs to call prospects in Germany, France, UK, or Nordics without GDPR legal risk.

### Best Growth Pick: Variant 2 (Demandbase + RollWorks)

Demandbase's HubSpot integration is the most mature in market (as of 2026). For HubSpot-native teams, the marginal cost of adding ABM intent data to an existing platform is $2.5K–$4.5K/mo — dramatically less than a Salesforce migration to adopt 6sense.

**Recommended for:** Seed-to-Series B SaaS companies that standardized on HubSpot early and want to add intent without platform migration.

### Best Enterprise Pick: Variant 1 (6sense Revenue AI Enterprise)

6sense's buying stage prediction model, trained on 500M+ anonymous buying signals, is the best-in-class signal for enterprise B2B. If your ACV is > $100K and you have 15+ AEs, the cost justifies the deployment complexity. The dark funnel coverage (accounts researching on G2, TechTarget, Capterra before ever visiting your site) is genuinely transformative for enterprise pipeline.

**Recommended for:** Series C+ SaaS companies with Salesforce, $10M+ marketing budget, targeting Fortune 1000.

### Best Compliance Pick: Variant 10 (Data Clean Room)

For financial services, healthcare, and government-adjacent B2B where standard ABM vendors can't process personal data, the clean room architecture is the only viable path to ABM-style targeting. LiveRamp's RampID is the industry standard for cookieless identity resolution.

**Recommended for:** Fintech, healthtech, govtech selling to regulated institutions.

### Best Scrappy Pick: Variant 5 (Clearbit + Segment)

If you already have Segment installed (most SaaS products do), Clearbit Reveal is a $100–$300/mo addition that turns anonymous website traffic into named account intelligence. Meta Custom Audience + LinkedIn Matched Audience from your first-party data is the cheapest ABM-adjacent motion that actually works.

**Recommended for:** Bootstrapped SaaS, PLG companies, < $1K/mo total ABM budget.
