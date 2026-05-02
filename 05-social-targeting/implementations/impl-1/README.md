# Implementation 1: Dual-Market Social Targeting — Meta (Global) + VK + Telegram (RU)

**Blueprint:** Variant 1 (Meta-Only SMB E-commerce) extended with VK Реклама + Telegram Ads for RU audiences — "Meta-SMB + RU Dual-Market D2C Stack"
**Growth Score:** 4.09 (Meta-Only) × 3.77 (VK+Telegram) — combined dual-market Growth persona
**Type:** n8n self-hosted + PostgreSQL + Redis + Grafana + Playwright (Telegram ad-ops)
**Monthly tooling cost:** ~$480–1 200 USD/mo + ₽15 000–28 000 RUB/mo (2026) — ad spend separate
**Target persona:** D2C e-commerce brand running Meta globally + VK + Telegram for Russian audiences

---

## Meta RF Ban — Critical Context

> **Meta (Facebook, Instagram) has been blocked in Russia since March 2022.**
> Meta was declared an extremist organisation by a Russian court; operating Meta ad campaigns
> targeting Russian users from inside Russia carries legal/political risk.
>
> **This stack handles two legally separate contexts:**
> - **Global campaigns** (US/EU/APAC/non-RF): Meta Marketing API, Meta CAPI, standard GDPR compliance.
>   Use a non-RF legal entity and non-RF ad account for all Meta spend.
> - **RU campaigns**: VK Реклама + Telegram Ads only. Meta is not used for any RU audience.
>   All RU ad materials MUST carry ERID token under ФЗ-38 (Закон о рекламе).
>
> If your brand operates a Russia-facing entity: engage a local legal counsel before any paid social
> spend. The stack enforces geo separation at the workflow level — there is no shared ad account
> between global and RU contexts.

---

## ERID / ОРД Compliance — RU Legal Requirement

Since **1 September 2023** all paid advertising materials targeting Russian audiences (regardless of
platform, including Telegram channel placements and VK Реклама ads) must carry an **ERID token**
from an accredited ОРД (Оператор Рекламных Данных).

**Supported ОРД operators integrated in this stack:**
- VK ОРД (`ord.vk.com/api`) — default for VK Реклама creatives
- Яндекс ОРД — supported via `erid-batch-register.sh`
- МТС ОРД — fallback

**Required ad label format:** `Реклама. Erid: 2SDnjXXXXXXX`
Fine for non-compliance: up to ₽500 000 per material.

**ERID flow in this stack:**
1. Creative brief approved → n8n Workflow 3 auto-triggers ОРД registration
2. ОРД API returns ERID token → stored in `erid_tokens` table
3. Token injected into creative copy footer before upload to VK/Telegram
4. Monthly impression report submitted to ОРД via `erid-batch-register.sh`

---

## What This Implementation Does

A dual-market paid social stack that:

1. **Creative A/B testing on Meta** — spins up 10 creatives per adset, evaluates CPA after minimum
   spend threshold, auto-pauses losers, scales winners via Meta Marketing API v19+
2. **Server-side event tracking** — Meta CAPI + VK Events reverse-ETL from Shopify webhooks;
   target EMQ score ≥ 7.5; deduplication via Redis event_id store
3. **ERID compliance automation** — every RU creative gets auto-registered with VK ОРД; token
   stored and injected before publishing; monthly reporting batch included
4. **VK audience building** — TargetHunter parser integration extracts competitor community members;
   uploads to VK Ads custom audiences via VK API 5.x
5. **Telegram Ads budget monitoring** — balance alerts + Tgstat channel selector for channel
   placements with ER/CPP scoring
6. **Grafana dashboards** — creative fatigue view, audience saturation, CAPI EMQ score, ERID
   compliance status

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         GLOBAL TRACK (non-RF)                               │
│  Shopify webhooks (orders/paid, checkout_create, cart events)               │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
        ┌──────────────────────▼─────────────────────────┐
        │     WORKFLOW 2: Meta CAPI + Server-Side Events  │
        │  Shopify → n8n → SHA-256 hash PII              │
        │  → Meta Events API (CAPI) + dedup Redis        │
        │  → VK Events API (for RU shoppers)             │
        │  → PostgreSQL capi_events audit log            │
        └──────────────────────┬─────────────────────────┘
                               │
        ┌──────────────────────▼─────────────────────────┐
        │     WORKFLOW 1: Creative A/B Test (Meta)        │
        │  Schedule daily → Meta Ads API insights        │
        │  → rank 10 creatives by CPA                    │
        │  → pause losers (CPA > 2× median)              │
        │  → scale winners (budget +20%)                 │
        │  → Claude claude-sonnet-4-6 fatigue analysis   │
        └─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                         RU TRACK (VK + Telegram)                            │
│  TargetHunter API → VK audience parser → VK Ads custom audiences           │
│  Tgstat API → channel selector for Telegram placements                      │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
        ┌──────────────────────▼─────────────────────────┐
        │     WORKFLOW 3: ERID Compliance (ОРД)          │
        │  New RU creative → VK ОРД registration         │
        │  → ERID token → inject into creative copy      │
        │  → store in erid_tokens table                  │
        │  → monthly impression report to ОРД            │
        └─────────────────────────────────────────────────┘
                               │
        ┌──────────────────────▼─────────────────────────┐
        │     Playwright container (Telegram ad ops)     │
        │  Balance check → alert if < threshold          │
        │  Channel list scraping from Tgstat             │
        └─────────────────────────────────────────────────┘
                               │
        ┌──────────────────────▼─────────────────────────┐
        │     Grafana dashboards (port 3000)             │
        │  Creative fatigue · Audience saturation        │
        │  CAPI EMQ · ERID compliance · Budget pacing    │
        └─────────────────────────────────────────────────┘
```

---

## Stack

| Layer | Tool | Version | Cost (2026) |
|---|---|---|---|
| Workflow orchestration | n8n self-hosted | 1.x | ~$20/mo VPS-shared |
| Primary DB | PostgreSQL | 16 | included in VPS |
| Dedup / cache | Redis | 7 | included in VPS |
| Dashboards | Grafana | 11 | free OSS |
| Browser automation | Playwright (Docker) | 1.x | included in VPS |
| Meta ad platform | Meta Ads (Graph API v19+) | v19 | ad spend separate |
| Meta server tracking | Meta CAPI (Conversions API) | latest | free |
| RU ad platform | VK Реклама (VK Ads API 5.x) | 5.x | ad spend separate |
| RU Telegram | Telegram Ads (promote.telegram.org) | latest | ad spend separate |
| RU audience parser | TargetHunter | API | ₽2 500–6 000/mo (2026) |
| Telegram analytics | Tgstat + Telemetr | API | ₽4 000–10 000/mo (2026) |
| RU compliance | VK ОРД / Яндекс ОРД | API | free base ops |
| VPS | Hetzner CX21 or equiv | - | $10–30/mo (2026) |

**Total monthly tooling cost (excluding ad spend):**
- Global: ~$130–500 USD/mo (n8n VPS + Grafana + TargetHunter share)
- RU tools: ~₽15 000–28 000 RUB/mo (TargetHunter + Tgstat + Telemetr)
- Total at Growth tier: ~$480–1 200 USD/mo equivalent (2026)

---

## Files

```
impl-1/
├── README.md                              # this file
├── docker-compose.yml                     # n8n + postgres + redis + playwright + grafana
├── .env.example                           # all required credentials
├── n8n-workflows/
│   ├── workflow-1-creative-test.json      # Meta A/B creative test → pause/scale
│   ├── workflow-2-capi-events.json        # Meta CAPI + VK Events reverse-ETL
│   └── workflow-3-erid-compliance.json    # RU ОРД registration + ERID injection
├── ai-scripts/
│   ├── meta-capi-client.ts               # server-side CAPI sender with dedup + EMQ
│   ├── vk-audience-builder.ts            # VK API + TargetHunter parser integration
│   └── telegram-ads-budget.ts            # Telegram balance monitor + Tgstat selector
├── scripts/
│   ├── setup.sh                          # one-command stack bootstrap
│   ├── health-check.sh                   # service + pixel health verification
│   └── erid-batch-register.sh           # batch ERID registration for monthly reporting
└── sql/
    ├── 001-schema.sql                    # core tables
    └── 002-views.sql                     # creative fatigue + audience saturation views
```

---

## Quick Start

```bash
# 1. Clone / navigate to impl-1
cd 05-social-targeting/implementations/impl-1

# 2. Copy env template and fill credentials
cp .env.example .env
# Edit .env — Meta app, VK app, TargetHunter, ОРД credentials

# 3. Bootstrap stack
chmod +x scripts/setup.sh && ./scripts/setup.sh

# 4. Import n8n workflows
# Visit http://localhost:5678 → Settings → Import from file
# Import all three workflow JSONs from n8n-workflows/

# 5. Apply DB schema
docker compose exec postgres psql -U cosmos -d social_targeting -f /sql/001-schema.sql
docker compose exec postgres psql -U cosmos -d social_targeting -f /sql/002-views.sql

# 6. Health check
chmod +x scripts/health-check.sh && ./scripts/health-check.sh
```

---

## API Versions & Endpoint Notes

| Platform | API Version | Key Endpoint | TODO |
|---|---|---|---|
| Meta Graph API | v19.0 (2025) | `graph.facebook.com/v19.0/` | `TODO: verify v20 availability` |
| Meta CAPI | v19.0 | `/v19.0/{pixel_id}/events` | Target EMQ ≥ 7.5 |
| VK Ads API | 5.x | `api.vk.com/method/ads.*` | `TODO: verify exact 5.x minor` |
| VK ОРД API | v1 | `ord.vk.com/api/v1/` | `TODO: verify endpoint path from docs` |
| LinkedIn Marketing | v2 | `api.linkedin.com/v2/` | v2 stable 2025 |
| Telegram Ads | promote.telegram.org | `promote.telegram.org/api` | limited API coverage |
| TargetHunter | REST | `api.targethunter.ru/` | requires paid plan |
| Tgstat | v1 | `api.tgstat.ru/` | token auth |
| Telemetr | v1 | `telemetr.io/api/v1/` | `TODO: verify telemetr.io vs telemetr.me` |

---

## Cost Breakdown (2026)

| Component | Type | Cost/mo (2026) |
|---|---|---|
| VPS (Hetzner CX21 or equiv) | Infrastructure | $15–30 USD |
| n8n Cloud alternative | SaaS option | $24–100 USD |
| TargetHunter Pro | RU audience tool | ₽2 500–6 000 RUB |
| Tgstat Pro | Telegram analytics | ₽3 000–7 000 RUB |
| Telemetr Pro | Telegram analytics | ₽1 000–3 000 RUB |
| VK ОРД | ERID compliance | free (base ops) |
| Claude API (creative analysis) | AI | $10–50 USD |
| **Meta ad spend** | **NOT included** | **separate budget** |
| **VK Реклама ad spend** | **NOT included** | **separate budget** |
| **Telegram Ads ad spend** | **NOT included** | **separate budget** |
| **Tooling total** | | **~$480–1 200 USD/mo equiv** |

---

## Compliance Notes

- **GDPR / global:** Meta CAPI sends only SHA-256 hashed PII (email, phone). No raw PII stored in
  PostgreSQL. Consent events checked before CAPI fire.
- **RF 152-ФЗ (Personal Data Law):** TargetHunter audience uploads contain VK user IDs, not names.
  Ensure your TargetHunter agreement covers data processing under 152-ФЗ.
- **ERID / ФЗ-38:** Every RU creative registered via `workflow-3-erid-compliance.json` before
  publication. `erid_tokens` table tracks status. `erid-batch-register.sh` handles monthly
  impression reporting to ОРД.
- **Meta RF ban:** No Meta ad account should target Russian geo (`RU`) in any campaign. Enforce
  this via geo exclusion in every Meta campaign — the stack does not enforce this automatically
  at the API level.
