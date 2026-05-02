# Programmatic RTB — impl-1: Performance-Programmatic Hybrid (V12 + DV360 + MyTarget)

**Blueprint variant:** V12 Performance-Programmatic Hybrid (DV360 global lane + MyTarget RU lane, orchestrated via n8n)
**Tier target:** Mid-market — $5 000–$50 000/month media + $500–2 000/month tooling
**Target persona:** Mid-market B2B brand running DV360 OR TTD + retargeting + first-party data layer

---

## Overview

This implementation scaffold delivers a production-ready programmatic RTB automation stack for a
mid-market B2B brand operating in dual markets (Global + Russia). The stack uses n8n as the
orchestration backbone with ClickHouse for bid-log analytics, PostgreSQL for campaign metadata,
and Grafana for operational dashboards.

Architecture principle: buy managed DSP at this budget tier ($5–50K/month), automate the data
layer (audience sync, bid guardrails, attribution rollup), and reserve human trader attention for
creative and bid strategy — not plumbing.

---

## Blueprint Selection Rationale

**Selected: V12 Performance-Programmatic Hybrid** (score 3.59 overall; 4.2/5 for Tier B persona)

| Factor | Reasoning |
|--------|-----------|
| Budget fit | $5K–$50K/month range; no DSP platform minimums beyond media spend |
| Dual-market | Global side: DV360 / TTD; RU side: MyTarget API — both wired into n8n |
| Post-cookie | UID 2.0 available via TTD integration at this tier; hashed CRM upload for DV360 |
| Attribution | Pixel + UTM + Rockerbox MTA → ClickHouse → Looker Studio; clean-room optional |
| Time-to-deploy | 2–3 weeks end-to-end; self-serve DSP setup in 1–3 days |
| Team fit | 1 dedicated media buyer or agency support; no DSP engineer required |

Alternative considered: V2 (Trade Desk UID 2.0) — better post-cookie, higher floor ($10K+/month),
requires Snowflake data engineering. Recommended upgrade path at $25K+/month.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        First-Party Data Layer                        │
│   CRM (HubSpot/AmoCRM)  ──►  Segment CDP  ──►  ClickHouse events    │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │  Segment Personas webhook
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         n8n Orchestration                            │
│                                                                      │
│  Workflow 1: Audience Sync                                           │
│    Segment Personas → DV360 Customer Match + MyTarget Custom Aud.   │
│                                                                      │
│  Workflow 2: Bid Guardrails                                          │
│    DV360 API + MyTarget API → CPM spike detection → pause/alert      │
│                                                                      │
│  Workflow 3: Attribution Rollup                                      │
│    DV360 Reports + Rockerbox → ClickHouse → Looker Studio           │
└──────────┬──────────────────────────────────────────────────────────┘
           │
     ┌─────┴────┐
     ▼          ▼
  DV360       MyTarget
  (Global)    (RU)
     │          │
     └────┬─────┘
          ▼
    ClickHouse
    (bid_requests, impressions,
     conversions, audiences)
          │
          ▼
    Grafana + Looker Studio
    (operational + executive dashboards)
```

---

## Stack Components

| Layer | Tool | Purpose |
|-------|------|---------|
| DSP (Global) | Google DV360 | Display, video, programmatic guaranteed |
| DSP (Alternative) | The Trade Desk | Open web, UID 2.0 identity |
| DSP (Russia) | MyTarget (VK Ads) | VK + Odnoklassniki + Telegram inventory |
| CDP | Twilio Segment | Audience sync, reverse-ETL |
| Orchestration | n8n (self-hosted) | Workflow automation |
| Bid-log store | ClickHouse | Sub-second CPM analytics at scale |
| Campaign metadata | PostgreSQL | Campaigns, placements, alerts, audit |
| Cache / state | Redis | Frequency state, dedup fingerprints |
| Monitoring | Grafana | Real-time CPM, pacing, brand-safety dashboards |
| Attribution | Rockerbox | Multi-touch attribution (pixel + UTM) |
| Verification | DoubleVerify | IVT + viewability pre-bid (DV360 native) |
| Identity (Global) | Unified ID 2.0 | Post-cookie open-web identity (~40–55% coverage) |
| Identity (RU) | VK / MyTarget ID | First-party social identity (cookieless-native) |

---

## Post-Cookie Identity Strategy (2026)

**Critical:** ~55–65% of global browser sessions are cookieless in 2026. Identity setup is
week-1 infrastructure, not a phase-3 optimization.

### Global (DV360 / TTD)

1. **Hashed CRM upload** (week 1, free): Export CRM emails, SHA-256 hash, upload to DV360
   Customer Match + TTD First-Party Data Hub. Minimum 2,000 records for lookalike generation.
2. **Unified ID 2.0** (week 2–4): Implement LiveRamp ATS JavaScript on all high-value landing
   pages. Server-side pixel fires UID 2.0 token on authenticated users. Cost: $3–8K/year.
3. **DV360 PAIR** (month 2+): Publisher Advertiser Identity Reconciliation for encrypted email
   matching with premium publishers without PII exposure.
4. **Topics API fallback** (automatic): DV360 reads Privacy Sandbox cohort topics for anonymous
   prospecting. No configuration required — handled by Chrome + DV360.
5. **RampID** (month 3+): LiveRamp identity graph for cross-device, cross-browser continuity.
   Cost: part of LiveRamp ATS subscription.

### Russia (MyTarget / Yandex)

Russia is effectively pre-cookie-crisis: MyTarget uses VK first-party social identity; Yandex
uses Yandex ID server-side. Cookie deprecation is a Western problem. No special identity
infrastructure needed on the RU side — standard MyTarget CRM upload (email/phone) is sufficient.

**Expected identity coverage at this tier:**
- DV360 authenticated (PAIR + UID 2.0): 35–50% of global impressions
- DV360 Topics API fallback: 30–40% of global impressions
- MyTarget VK identity: 85–95% of RU impressions (first-party)

---

## Cost Section (2026)

### Tooling (monthly)

| Item | Cost/month (2026) |
|------|------------------|
| n8n Cloud Business OR self-hosted on $6/mo VPS | $20–50 |
| ClickHouse Cloud (50GB data, 2 replicas) | $150–400 |
| Grafana Cloud Free → Pro | $0–50 |
| Redis Cloud (100MB) | $0–30 |
| Rockerbox attribution | $500–1500 (mid-market tier) |
| DoubleVerify (DV360 native, per CPM) | $0.04–0.08 CPM on measured imps |
| LiveRamp ATS (identity) | $250–700/month at this tier |
| AppsFlyer MMP (mobile campaigns) | $150–500/month |
| **Total tooling** | **$1 070–3 230/month** |

### DSP Floor Spend

| Channel | Floor | Notes |
|---------|-------|-------|
| DV360 (global display) | $500/month minimum line item | Via Google agency or partner |
| The Trade Desk | $10 000/month recommended | Account management threshold |
| MyTarget (RU) | ₽50 000/month (~$550) | Self-serve, no formal minimum |
| Yandex Advertising Network | ₽30 000/month (~$330) | Self-serve |

**Recommended starting split at $15K/month total:**
- Global (DV360): $8 500 media
- Russia (MyTarget + Yandex): $5 000 media (~₽450K)
- Tooling: $1 500

### Partner-Portal-Only Vendors (flag)

> **Getintent** (RU programmatic DSP): partner-portal only — no direct self-serve. Access via
> Russian digital agency. Sanctioned-entity compliance required.
>
> **Hybrid.ai** (RU DSP): partner-portal only — contact sales@hybrid.ai for access. Russian-
> entity billing required. Not accessible to Western companies directly.

---

## Directory Layout

```
impl-1/
├── README.md                          # this file
├── docker-compose.yml                 # n8n + postgres + clickhouse + redis + grafana
├── .env.example                       # all credentials template
├── n8n-workflows/
│   ├── workflow-1-audience-sync.json       # CDP → DV360 + MyTarget
│   ├── workflow-2-bid-guardrails.json      # CPM spike → pause
│   └── workflow-3-attribution-rollup.json  # DV360 + Rockerbox → ClickHouse
├── ai-scripts/
│   ├── frequency-cap-enforcer.ts      # cross-DSP frequency logic
│   ├── brand-safety-classifier.ts     # Claude Haiku 4.5 site classifier
│   └── openrtb-bid-parser.ts          # OpenRTB 2.6 bid request parser
├── scripts/
│   ├── setup.sh                       # one-command bootstrap
│   ├── health-check.sh                # service health verification
│   └── seat-credentials-rotate.sh    # DSP credential rotation
└── sql/
    ├── 001-schema.sql                 # ClickHouse + PostgreSQL schemas
    └── 002-views.sql                  # CPM distribution, quality scoring, dedup
```

---

## Quick Start

```bash
# 1. Clone / cd into this directory
cd impl-1

# 2. Bootstrap — copies .env.example, starts containers, runs SQL migrations
./scripts/setup.sh

# 3. Verify all services are healthy
./scripts/health-check.sh

# 4. Import n8n workflows
# Open http://localhost:5678 → Settings → Import workflow
# Import all three JSON files from n8n-workflows/

# 5. Activate workflows (set credentials in n8n UI first)
# - DV360: Google OAuth2 credential
# - TTD: API key credential
# - MyTarget: OAuth2 credential
# - Segment: webhook secret
# - Rockerbox: API key credential
```

---

## Attribution Model

**Recommended for B2B mid-market (2026):**
- Do NOT use last-click attribution for programmatic — it systematically undervalues upper-funnel
  channels with 30–90 day B2B buying cycles.
- Use **data-driven attribution in GA4** as the minimum viable model.
- Rockerbox provides multi-touch (linear, U-shape, time-decay) across paid channels.
- Attribution window: 7-day view-through, 30-day click-through for B2B.
- Report programmatic via **assisted conversions** and view-through attribution, not last-click.

---

## Migration Path

**When to upgrade to V2 (Trade Desk UID 2.0):**
- Monthly media spend exceeds $25K
- CPL stagnates despite audience optimization
- Need B2B intent data (Bombora/TechTarget) or Programmatic Guaranteed deals
- Time estimate: 2–4 weeks migration + 30-day parallel run

**When to upgrade to V1 (DV360 + Segment Enterprise):**
- Monthly media spend exceeds $50K
- Need Google Ads Data Hub clean-room attribution
- Running YouTube + Display + Search with unified bidding needed
