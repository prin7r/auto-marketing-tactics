# impl-1: AI-Augmented PR Stack — B2B Tech Dual-Market

**Blueprint:** V12 AI-Augmented PR (score 6.77/10, #1 overall) + V11 RU Influencer ERID layer  
**Slot:** impl-1 (n8n-first)  
**Tier:** $500–5,000/mo  
**Persona:** B2B tech mid-market, dual-market (Russia primary, global secondary), 2–5 person PR team  
**Stack cost (2026):** $820–2,580/mo depending on influencer program scope  

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        MONITORING LAYER                                     │
│  Brand24 ($99–399/mo)          Awario ($49/mo)         Mention ($29–99/mo)  │
│  VK + Telegram + news          Niche forums            Twitter + Reddit     │
│  1-hr latency, RU+global       RSS + social            Real-time alerts     │
│  Pressfeed (₽3,900/mo)                                                      │
│  Russian journalist DB                                                       │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │ webhooks
                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        n8n AUTOMATION HUB (self-hosted)                     │
│  workflow-1: Mention Triage → Sentiment (Claude Haiku 4.5) → CRM/PagerDuty │
│  workflow-2: Influencer Campaign → ОРД ERID → VK/Telegram post → tracking  │
│  workflow-3: Weekly PR KPI Digest → Notion + Slack                          │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
              ┌────────────────┴──────────────────┐
              ▼                                   ▼
┌─────────────────────────┐        ┌──────────────────────────────────────────┐
│  Claude AI Layer         │        │  INFLUENCER / ERID LAYER (🇷🇺)           │
│  claude-haiku-4-5:       │        │  HypeAuditor (creator discovery)         │
│   sentiment classify     │        │  LiveDune (₽1,990/mo) — RU analytics     │
│   urgency triage         │        │  TrendHERO (₽3,900/mo) — fake-follower   │
│                          │        │  ОРД-А (ord.vk.com) — free ERID tokens   │
│  claude-sonnet-4-6:      │        │  МТС ОРД (ord.mts.ru) — universal ОРД   │
│   pitch personalization  │        │  Яндекс ОРД (ord.yandex.ru) — Yandex    │
│   press release drafting │        └──────────────────────────────────────────┘
│   bilingual RU/EN        │
└─────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  DISTRIBUTION LAYER                                                         │
│  Muck Rack ($299–499/mo) — journalist DB 300K+ profiles                    │
│  HARO / Connectively (free) — inbound journalist queries                   │
│  PR Newswire (per release $350–800) — wire distribution                    │
│  Pressfeed.ru (₽3,900/mo) — Russian journalist query-response              │
│  VK API + Telegram Bot API — direct social publishing                      │
└─────────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  REPORTING LAYER                                                            │
│  PostgreSQL (metrics store)   Grafana (dashboards)   Notion (PR digest)    │
│  Share of Voice · Sentiment trend · ERID compliance rate · Pitch open rate │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Cost Breakdown (2026)

| Component | Monthly (USD) | Notes |
|-----------|--------------|-------|
| Brand24 Pro | $99 | VK + Telegram + news; 1-hr latency |
| Awario Pro | $49 | Forum/niche monitoring |
| Muck Rack Solo | $299 | Journalist DB; ~300K profiles |
| Pressfeed.ru | ~$43 (₽3,900) | Russian journalist queries |
| Claude API (Haiku + Sonnet) | $15–40 | ~50K mention classifies + 200 pitches |
| HypeAuditor (discovery) | $149 | Creator vetting; audit 50 profiles |
| LiveDune | ~$22 (₽1,990) | RU influencer post analytics |
| TrendHERO | ~$43 (₽3,900) | Fake-follower detection |
| n8n cloud OR self-hosted VPS | $0–20 | Hetzner €9/mo if self-hosted |
| PostgreSQL (Supabase free tier) | $0 | Upgrade at >500MB |
| Grafana Cloud free tier | $0 | 3 dashboards free |
| PR Newswire (per release) | $350–800 | Per release, not monthly |
| **TOTAL (without wire)** | **$719–965/mo** | |
| **TOTAL (2 releases/mo)** | **$1,419–2,565/mo** | |

**Budget alternative (open-source, <$200/mo):**
- Replace Brand24 → HARO/Connectively (free) + Google Alerts (free) + Feedly Pro ($8/mo)
- Replace Muck Rack → manual Pressfeed.ru + LinkedIn search
- Replace HypeAuditor → TikTok Creator Marketplace (free) + manual Instagram audit

---

## ERID / ФЗ-38 Compliance (MANDATORY for Russian market)

> **Fine exposure:** ₽100,000–500,000 per unmarked paid post. A 10-post campaign = ₽1M–5M fine.  
> **Enforced by:** Роскомнадзор since 01.09.2023.

### Required for every paid influencer placement in Russia:

1. Register advertiser once at **ord.mts.ru** (free, 1 business day)
2. Register each ad creative (text + image) → receive ERID token (instant–24h)
3. Influencer must include in post: `Реклама. Erid: [TOKEN]. [Ваша юридическая компания]`
4. File campaign report in **ЕРИР** (erir.fed.ru) within 30 days of campaign end

### ОРД Options

| ОРД | Best For | API? |
|-----|---------|------|
| ОРД-А (ord.vk.com) | VK, OK, Telegram | Yes |
| МТС ОРД (ord.mts.ru) | All platforms (recommended) | Yes |
| Яндекс ОРД (ord.yandex.ru) | Yandex network + all | Yes |
| Ozon ОРД (ord.ozon.ru) | Ozon marketplace campaigns | Yes |

This stack automates ERID registration via `ai-scripts/erid-register.ts` + `n8n-workflows/workflow-2-influencer-erid-campaign.json`.

---

## Deployment

### Prerequisites

- Docker + Docker Compose installed
- Domain/IP for n8n webhook endpoints (or ngrok for local dev)
- API keys in `.env` (copy from `.env.example`)
- ОРД account registered at ord.mts.ru (free, 1 business day)

### Quick Start

```bash
git clone <this-repo>
cd impl-1

# 1. Configure secrets
cp .env.example .env
# Edit .env — fill all required API keys

# 2. Start services
./scripts/setup.sh

# 3. Import n8n workflows
# Open http://localhost:5678 → Settings → Import from file
# Import: n8n-workflows/workflow-1-mention-triage.json
# Import: n8n-workflows/workflow-2-influencer-erid-campaign.json
# Import: n8n-workflows/workflow-3-weekly-digest.json

# 4. Run schema migrations
docker compose exec postgres psql -U pr_user -d pr_db -f /sql/001-schema.sql
docker compose exec postgres psql -U pr_user -d pr_db -f /sql/002-views.sql

# 5. Health check
./scripts/health-check.sh

# 6. ERID bulk sync (if existing campaigns)
./scripts/erid-bulk-sync.sh
```

---

## File Map

```
impl-1/
├── README.md                              ← this file
├── docker-compose.yml                     ← n8n + postgres + redis + chrome + grafana
├── .env.example                           ← all API keys template
├── n8n-workflows/
│   ├── workflow-1-mention-triage.json     ← mention feed → sentiment → CRM/pager
│   ├── workflow-2-influencer-erid-campaign.json  ← ERID registration + publish
│   └── workflow-3-weekly-digest.json      ← weekly KPI rollup → Notion + Slack
├── ai-scripts/
│   ├── sentiment-classifier.ts            ← Claude Haiku 4.5 sentiment + topic
│   ├── pitch-personalizer.ts              ← Claude Sonnet 4.6 + Muck Rack data
│   └── erid-register.ts                   ← VK ОРД / MTS ОРД API wrapper
├── scripts/
│   ├── setup.sh                           ← first-run bootstrapper
│   ├── health-check.sh                    ← service + API liveness checks
│   └── erid-bulk-sync.sh                  ← sync past campaigns to ОРД
└── sql/
    ├── 001-schema.sql                     ← mentions, influencers, campaigns, erid_tokens, pitches
    └── 002-views.sql                      ← share of voice, sentiment trend, ERID compliance
```

---

## Workflow Descriptions

### workflow-1: Mention Triage
- **Trigger:** Brand24/Awario/Mention webhook (real-time)
- **Steps:** parse payload → Claude Haiku 4.5 classify (sentiment + topic + urgency) → route: negative/crisis → HubSpot ticket + PagerDuty alert; positive → log; neutral → discard
- **SLA:** negative mention → CRM ticket in <2 minutes of publication

### workflow-2: Influencer ERID Campaign
- **Trigger:** Manual or CRM campaign launch signal
- **Steps:** creator brief → approve → register creative in ОРД (МТС) → receive ERID token → send to influencer → track publication → verify ERID in post → record reach/engagement → ЕРИР report prep
- **Compliance:** Zero-tolerance — campaign halts if ERID registration fails

### workflow-3: Weekly Digest
- **Trigger:** Every Monday 09:00 (configurable)
- **Steps:** query PostgreSQL (mentions, SoV, sentiment trend, top influencers, ERID compliance rate) → Claude Sonnet 4.6 executive summary (RU + EN) → Notion page + Slack report

---

## KPI Targets

| KPI | Target | Tool |
|-----|--------|------|
| Brand mention detection latency | <60 min | Brand24 webhook |
| Negative mention → CRM ticket | <2 min | workflow-1 |
| Weekly pitch volume | 50+ | pitch-personalizer.ts |
| Pitch response rate | >8% | Muck Rack tracking |
| ERID compliance rate | 100% | workflow-2 + erid-register.ts |
| Share of Voice (RU market) | tracked weekly | sql/002-views.sql |
| Influencer EMV | tracked per campaign | workflow-2 |

---

## Open-Source Budget Alternative

If Muck Rack/HypeAuditor are out of budget, this stack works at ~$150/mo:

| Paid tool | Free/cheap alternative |
|-----------|----------------------|
| Brand24 | Google Alerts (free) + Feedly Pro ($8/mo) |
| Muck Rack | Pressfeed.ru (₽3,900) + LinkedIn manual |
| HypeAuditor | TikTok Creator Marketplace (free) + manual |
| PR Newswire | Pressfeed.ru (included) + EIN Presswire ($99/release) |
| Awario | HARO/Connectively (free) |

ERID/ОРД registration remains free regardless of which monitoring stack is used.

---

## Upgrade Triggers

| Signal | Action |
|--------|--------|
| Mentions >5,000/mo | Upgrade Brand24 → Медиалогия (add TV/radio monitoring) |
| First media crisis | Add Signal AI overlay ($3,000/mo) |
| Influencer campaigns >20 posts/mo | Upfluence Pro with native ОРД integration |
| Revenue >$5M ARR | Evaluate V3 Медиалогия+Крибрум full stack |
