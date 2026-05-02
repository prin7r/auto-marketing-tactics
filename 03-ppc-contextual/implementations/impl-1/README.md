# Implementation 1: Dual-Stack Yandex+Google n8n-First Automation

**Architecture:** Variant 2 — Dual-Stack Yandex+Google RU+СНГ  
**Blueprint score:** 3.80 (Growth persona, Wave 06 matrix — TOP-1 for dual-market)  
**Type:** n8n self-hosted + eLama SaaS + Google Ads Scripts (in-engine) + Claude Haiku 4.5  
**Monthly tooling cost:** $300–$900 (2026) — eLama ~₽3k base + % of spend; Marilyn optional ₽15–40k  
**Target persona:** Growth e-com or B2B running Google Ads + Яндекс.Директ (dual RU+global)  
**Ad spend tier:** $3K–$40K/month combined

---

## What This Implementation Does

A fully automated dual-market PPC management stack that:

1. **Bid rules (hourly)** — ROAS-based bid adjustments across Google Ads (API v16) and Яндекс.Директ API v5; safety caps prevent runaway spend
2. **Feed management** — generates and refreshes YML feeds for Яндекс.Директ + Google Merchant Center from a product catalog; auto-triggers on price/stock changes
3. **Search query mining (weekly)** — pulls Search Query Reports from both platforms, classifies via Claude Haiku 4.5, harvests negative keywords, writes them back via API
4. **AI ad copy** — Claude Sonnet 4.6 RSA headline + description generation with char limits and pinning support
5. **Bid math library** — ROAS-based bid adjustment functions with daily budget clamps and multiplier caps
6. **YML feed builder** — TypeScript catalog → valid Яндекс.Маркет YML XML
7. **Native Google Ads Script** — in-engine negative keyword harvester, zero infra overhead

All orchestration runs in n8n (self-hosted Docker). eLama SaaS layer handles Яндекс.Директ automation rules (bid strategy sync, budget reconciliation). Grafana provides unified ROAS/spend dashboards across both platforms.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│  DATA SOURCES                                                           │
│                                                                         │
│  Product Catalog DB ──────────────────────────────────────┐            │
│  Google Ads API v16 (Search + Shopping) ──────────────────┤            │
│  Яндекс.Директ API v5 (Campaigns + Stats) ────────────────┤            │
│  GA4 Data API ────────────────────────────────────────────┘            │
└─────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  n8n (self-hosted)                                                      │
│                                                                         │
│  Workflow 1: Bid Rules (hourly)                                         │
│  Fetch ROAS 7d → bid-math.ts → cap check → GAds mutate + YD bids.set  │
│                                                                         │
│  Workflow 2: Feed Management (on change / daily)                        │
│  Catalog pull → yml-feed-builder.ts → YML upload → MC products.update  │
│                                                                         │
│  Workflow 3: Search Query Miner (weekly)                                │
│  GAds GAQL + YD Reports → batch → Claude Haiku 4.5 classify →          │
│  negative keywords → GAds API + YD API write → PostgreSQL audit log     │
└─────────────────────────────────────────────────────────────────────────┘
         │                          │
         ▼                          ▼
┌──────────────────┐     ┌──────────────────────────────────┐
│  eLama SaaS      │     │  PostgreSQL                      │
│  (Яндекс auto-   │     │  campaigns, ad_groups, keywords  │
│  bidding rules)  │     │  bid_rules, daily_spend,         │
│  Marilyn optional│     │  audit_log                       │
└──────────────────┘     └──────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────────────────────────────────┐
│  Grafana + Postgres data source → ROAS / CTR / Spend dashboards  │
│  Telegram alerts (bid changes, anomalies, negative KW harvests)  │
└──────────────────────────────────────────────────────────────────┘
```

---

## Directory Layout

```
impl-1/
├── README.md                           # this file
├── docker-compose.yml                  # n8n + postgres + redis + grafana
├── .env.example                        # all secrets (copy to .env)
├── n8n-workflows/
│   ├── workflow-1-bid-rules.json       # hourly ROAS-based bid adjustments
│   ├── workflow-2-feed-management.json # YML + Merchant Center feed sync
│   └── workflow-3-search-query-miner.json  # SQR → Claude → negatives
├── ai-scripts/
│   ├── bid-math.ts                     # ROAS bid adjustment math library
│   ├── ad-copy-generator.ts            # Claude Sonnet 4.6 RSA copy generator
│   └── yml-feed-builder.ts             # catalog → YML XML for Яндекс.Маркет
├── google-ads-scripts/
│   └── negative-keyword-harvester.js   # native Google Ads Scripts DSL
├── scripts/
│   ├── setup.sh                        # first-run provisioning
│   ├── health-check.sh                 # services + API connectivity check
│   └── credential-rotate.sh           # OAuth token refresh helper
└── sql/
    ├── 001-schema.sql                  # full Postgres schema
    └── 002-views.sql                   # ROAS views, CTR decay, fatigue detection
```

---

## Prerequisites

### Google Ads
- **Developer token** — required for API access. Three tiers in 2026:
  - **Test Account token** — free, unlimited use against test accounts only; apply at https://developers.google.com/google-ads/api/docs/first-call/dev-token
  - **Basic Access** — approved after submitting an application; required for real accounts; 15,000 operations/day
  - **Standard Access** — upgrade after spending $50K+ through API; 100,000+ operations/day; required for large-scale automation
  - Apply via https://ads.google.com → Tools → API Center → Apply for Basic Access (takes 1–5 business days)
- **OAuth 2.0 client** — create at Google Cloud Console; enable Google Ads API; use Desktop or Web app credentials
- **Manager account (MCC)** — recommended for managing multiple client accounts from one API credential

### Яндекс.Директ OAuth
1. Register app at https://oauth.yandex.ru/ → "Создать приложение"
2. Permissions: `direct:api` (required), `metrika:read` (for attribution)
3. Get `client_id` and `client_secret`
4. Authorization URL: `https://oauth.yandex.ru/authorize?response_type=code&client_id=YOUR_CLIENT_ID`
5. Exchange code for token: `POST https://oauth.yandex.ru/token` — returns `access_token` + `refresh_token`
6. Token lifetime: 1 year; auto-refresh with `refresh_token` (workflow-1 handles this via n8n credential rotation)
7. API endpoint: `https://api.direct.yandex.com/json/v5/`
- **Rate limits:** 5 requests/second per API token; 1,000 campaigns per request for lists operations

### eLama Setup
- Sign up at https://elama.ru
- Base plan: ~₽3,000/month (2026) + 1–2% of ad spend above ₽50k/month
- Create API token at eLama cabinet → Настройки → API
- Connect Google Ads and Яндекс.Директ accounts in eLama console
- Optional: Marilyn (https://marilyn.wiki) ₽15,000–40,000/month for more advanced multi-channel bid management

### ERID Marking Note
If running promotional creatives in Russia under Federal Law 38-FZ on advertising (effective 2023+, enforcement ongoing in 2026): all digital ads require ERID token issued by ОРД (Operator Register of Digital Ads). Register at https://erir.grfc.ru. Failure to mark = fines up to ₽500,000/violation. This stack does not automate ERID issuance — mark all ad copy manually via your ОРД operator before deployment.

---

## Monthly Cost Breakdown (2026)

| Component | Cost |
|-----------|------|
| n8n self-hosted (VPS, e.g. Hetzner CX21) | $6–10/month |
| PostgreSQL (same VPS) | included |
| Grafana (same VPS) | $0 (OSS) |
| Redis (same VPS) | $0 (OSS) |
| eLama base subscription | ~₽3,000/month (~$33) |
| eLama % of spend (>₽50k/month) | 1–2% of spend |
| Marilyn (optional, advanced bidding) | ₽15,000–40,000/month |
| K50 (optional, portfolio bidding) | custom pricing |
| Claude Haiku 4.5 API (SQR mining) | ~$2–8/month |
| Claude Sonnet 4.6 API (copy generation) | ~$5–20/month |
| **Total infra + SaaS (eLama only)** | **~$50–120/month** |
| **Total with Marilyn** | **~$200–600/month** |

Note: ad spend ($3K–$40K/month) is separate and not included above.

---

## Quick Start

```bash
# 1. Copy environment template
cp .env.example .env
# Edit .env with your credentials

# 2. Run setup (creates DB schema, validates credentials)
chmod +x scripts/setup.sh && ./scripts/setup.sh

# 3. Start all services
docker compose up -d

# 4. Verify health
./scripts/health-check.sh

# 5. Import n8n workflows
# Open http://localhost:5678 → Import workflow for each JSON in n8n-workflows/

# 6. Activate workflows (set to Active in n8n UI)
# Workflow 1: runs hourly automatically
# Workflow 2: runs daily + on webhook trigger
# Workflow 3: runs weekly Sunday 06:00
```

---

## Google Ads API Notes (v16, 2025+)

- Base URL: `https://googleads.googleapis.com/v16/`
- GAQL search endpoint: `POST /customers/{customerId}/googleAds:search`
- Campaign mutate: `POST /customers/{customerId}/campaigns:mutate`
- Keyword bid mutate: `POST /customers/{customerId}/adGroupCriteria:mutate`
- Conversion upload: `POST /customers/{customerId}/conversionAdjustments:upload`
- All requests require `developer-token` header + `Authorization: Bearer {access_token}`

## Яндекс.Директ API Notes (v5, 2025+)

- Base URL: `https://api.direct.yandex.com/json/v5/`
- Services: `campaigns`, `adgroups`, `ads`, `keywords`, `bids`, `reports`, `changes`
- Auth header: `Authorization: Bearer {access_token}` + `Client-Login: {login}` (for agency tokens)
- All requests: `Content-Type: application/json; charset=utf-8`
- Reports service uses async pattern: POST → get `requestId` → poll until `processed`

---

## Anti-Patterns to Avoid

1. Do NOT activate bid automation before 30+ conversions/month (Smart Bidding exploration mode)
2. Do NOT apply manual bid adjustments on top of automated bidding
3. Do NOT skip attribution validation — run 2-week GA4 vs. platform vs. CRM audit before activating bid workflows
4. Do NOT ignore Яндекс.Директ negative keyword hygiene — broad matching eats 30–50% of budget in 60 days without weekly SQR processing
5. Do NOT deploy without PostgreSQL audit log — every automated bid write must be traceable
