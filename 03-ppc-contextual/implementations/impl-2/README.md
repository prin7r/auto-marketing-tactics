# Implementation 2: Dual-Stack Yandex+Google — Custom TypeScript Microservice

**Architecture:** Variant 2 — Dual-Stack Yandex+Google RU+СНГ
**Type:** Custom TypeScript + Fastify + PostgreSQL + Redis + BullMQ
**Monthly tooling cost:** ~$10–20 (2026) — VPS only, all APIs are free
**Target persona:** RU/СНГ growth teams needing full platform control, audit trail, and ФЗ-38 compliance automation
**Ad spend tier:** $3K–$80K/month combined

**vs. impl-1 (n8n):** No SaaS dependency, no eLama fee, full code ownership, type-safe API surface, automated ERID compliance gate, testable business logic, horizontal scaling via BullMQ workers.

---

## What This Implementation Does

A production-grade dual-market PPC automation microservice:

1. **ERID compliance gate** — every campaign creation is blocked without a valid ERID token; `POST /api/v1/erid/register` calls ОРД-медиатор (OZON free tier) and returns token + marker string; ФЗ-38 audit log in `erid_registrations` table
2. **Unified campaign API** — `POST /api/v1/campaigns` creates a cross-platform campaign record; `GET /api/v1/campaigns/:id` returns merged Google + Yandex live status
3. **Bid optimization** — rule-based engine (CPA/ROAS/CTR conditions), hourly BullMQ worker, safety clamps (cap_multiplier, min/max bid), full audit log in `bid_audit_log`
4. **Daily sync workers** — Google Ads via GAQL (campaigns, keywords, performance), Yandex.Direct via async reports.json v5 (create → poll → TSV parse)
5. **Performance Max asset rotation** — weekly CTR-based asset group fatigue detection, logs candidates for human review before mutating
6. **Negative keyword sync** — `POST /api/v1/negatives/sync` propagates across Google Ads campaign + Yandex.Direct shared set with deduplication
7. **Unified performance API** — `GET /api/v1/performance/daily` merges Google + Yandex + Microsoft rows; grouping by date/platform/campaign; wasted spend keywords (>100 imp, 0 conv)
8. **Microsoft Ads** — optional bolt-on via `MICROSOFT_ADS_*` env vars; omitted gracefully if unconfigured

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│  Fastify REST API (:3000)                                           │
│  GET/POST /api/v1/campaigns  GET/POST /api/v1/erid                  │
│  POST /api/v1/bidding/rules  POST /api/v1/negatives/sync            │
│  GET  /api/v1/performance/daily                                     │
└────────────────────┬────────────────────────────────────────────────┘
                     │
         ┌───────────▼───────────┐
         │  PostgreSQL (pg 16)   │
         │  partitioned monthly  │
         │  performance_daily    │
         │  erid_registrations   │
         │  bid_audit_log        │
         └───────────┬───────────┘
                     │
┌────────────────────▼────────────────────────────────────────────────┐
│  BullMQ Workers (Redis-backed)                                      │
│                                                                     │
│  google-ads-sync (03:00 UTC daily)                                  │
│    GAQL: campaigns → keywords → performance_daily                   │
│                                                                     │
│  yandex-direct-sync (04:30 UTC daily)                               │
│    reports.json v5: async report → poll → TSV parse → upsert        │
│                                                                     │
│  bid-optimizer (every hour :30)                                     │
│    rule eval → CPA/ROAS/CTR conditions → bid mutate → audit log     │
│                                                                     │
│  pmax-asset-rotator (Sunday 06:00 UTC)                              │
│    asset group CTR vs account avg → flag low performers             │
└────────────────────┬──────────────────────┬─────────────────────────┘
                     │                      │
          ┌──────────▼──────┐    ┌──────────▼──────────┐
          │ Google Ads API  │    │ Яндекс.Директ API v5 │
          │ v16 (GAQL +     │    │ campaigns, bids,     │
          │ mutate)         │    │ reports.json         │
          │ 15k ops/day     │    │ operator-units track │
          └─────────────────┘    └─────────────────────┘
                                          │
                              ┌───────────▼───────────┐
                              │ ОРД-медиатор (ERID)   │
                              │ OZON / MTS / VK / MN  │
                              │ ФЗ-38 compliance      │
                              └───────────────────────┘
```

---

## 2026 Pricing

| Component | Cost |
|-----------|------|
| Google Ads API | Free (Basic Access: 15k ops/day) |
| Яндекс.Директ API v5 | Free |
| Microsoft Ads API | Free |
| OZON ОРД (ERID) | Free tier available |
| MTS ОРД | Free for small volume |
| VPS (Hetzner CX21 or Coolify) | $6–10/month |
| PostgreSQL + Redis (same VPS) | Included |
| **Total tooling** | **~$10–20/month** |

Savings vs impl-1: ~$30–100/month (no eLama base fee), no % of ad spend.

---

## Quick Start

```bash
# 1. Clone / copy this directory
cp .env.example .env
# Fill in all required values in .env

# 2. Start infrastructure
docker compose up -d

# Wait for postgres + redis to be healthy, then:
# Schema auto-runs via docker-entrypoint-initdb.d/

# 3. Verify
curl http://localhost:3000/health/detailed

# 4. Register a creative (ERID — required before campaign creation)
curl -X POST http://localhost:3000/api/v1/erid/register \
  -H "Content-Type: application/json" \
  -d '{
    "internal_id": "creative-001",
    "advertiser_name": "Acme LLC",
    "advertiser_inn": "7707083893",
    "platform": "google",
    "creative_text": "Купите наш продукт! erid: <TOKEN>",
    "target_url": "https://example.com/product",
    "format": "text",
    "start_date": "2026-05-01",
    "end_date": "2026-05-31"
  }'

# 5. Create campaign (use erid_token from step 4)
curl -X POST http://localhost:3000/api/v1/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Spring Sale RU",
    "platforms": ["google", "yandex"],
    "budget_daily_rub": 5000,
    "erid_token": "<TOKEN_FROM_STEP_4>",
    "objective": "conversions",
    "start_date": "2026-05-01"
  }'

# 6. Check performance
curl "http://localhost:3000/api/v1/performance/daily?platform=all&group_by=date%2Bplatform"
```

---

## API Reference

### ERID / ФЗ-38

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/erid/register` | Register creative with ОРД, receive ERID token |
| GET | `/api/v1/erid/:id/status` | Check registration status |
| GET | `/api/v1/erid` | List all registrations |

### Campaigns

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/campaigns` | Create unified campaign (ERID required) |
| GET | `/api/v1/campaigns/:id` | Unified status + live platform data |
| GET | `/api/v1/campaigns` | List with pagination |

### Bidding

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/bidding/rules` | Create bid adjustment rule |
| GET | `/api/v1/bidding/rules` | List all rules |
| POST | `/api/v1/bidding/apply` | Apply bids (dry_run supported) |

### Performance

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/performance/daily` | Merged daily rows (Google+Yandex+MS) |
| GET | `/api/v1/performance/summary` | 30d KPI summary by platform |

### Negative Keywords

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/negatives/sync` | Propagate negatives cross-platform |
| GET | `/api/v1/negatives` | List all negative keywords |

---

## Key Design Decisions

1. **No eLama/SaaS dependency** — all bid logic is in-process TypeScript; modifiable without vendor lock-in
2. **ФЗ-38 as hard gate** — campaign creation returns `422` if ERID is missing/invalid; no "soft warning"
3. **BullMQ + Redis** — reliable job scheduling with retries, failed job history, no cron daemon needed
4. **Monthly partitioned `performance_daily`** — efficient time-range scans; EXPLAIN ANALYZE shows index-only scans per partition
5. **Yandex async report flow** — full polling loop implemented (201→202→200) with configurable backoff; reports are named/cached by YD for repeat calls
6. **Rate-limit tracking** — Google Ads daily op counter resets at 24h; warns at 90% threshold; Yandex operator-units parsed from every response header
7. **Separate ERID client** — `erid-ord.ts` normalizes payload for 4 providers (OZON, VK, MTS, Medianation) with a shared schema
8. **GAQL compound keys** — keyword IDs stored as `{adGroupId}~{criterionId}` to match Google Ads API mutation format directly

---

## ФЗ-38 Compliance Notes

- **Scope:** Every digital ad creative distributed in Russia requires ERID token from a registered ОРД operator
- **Free tier:** OZON ОРД (`https://api.ozon.ru/v1/ord`) has a free tier for small-volume advertisers (2026)
- **Workflow:** `POST /erid/register` → receive `erid_token` → include `erid: <TOKEN>` visibly in ad text → `POST /campaigns` with `erid_token`
- **Violation fine:** Up to ₽500,000 per occurrence
- **Audit trail:** All registrations (including failures) persisted in `erid_registrations` table; `v_erid_compliance` view shows gaps
- **Rejection handling:** If ОРД returns error, campaign creation is blocked and error detail is returned; do not launch without valid ERID

---

## Google Ads API Requirements (2026)

- **Basic Access token** required for production accounts: apply at https://ads.google.com → Tools → API Center → Apply for Basic Access
- **Daily ops limit:** 15,000 operations (Basic). This service tracks and warns at 90%
- **Standard Access** (100k+ ops/day): upgrade after $50K+ API spend; needed for agencies
- **OAuth2:** Create credentials at Google Cloud Console → enable Google Ads API → Desktop app credentials

## Яндекс.Директ API Requirements (2026)

- Register app at https://oauth.yandex.ru/ → "Создать приложение"
- Permissions: `direct:api` (required), `metrika:read` (optional)
- Token lifetime: 1 year; set a calendar reminder to refresh
- Sandbox: set `YANDEX_DIRECT_SANDBOX=true` for testing

---

## Running Tests

```bash
npm install
npm test
# Expected: 3 test files, ~35 tests, all pass
```

Tests cover: GAQL query structure, Yandex async report TSV parsing + polling, ERID token format validation, ФЗ-38 compliance gate logic.

---

## Deployment (Production)

```bash
# Build image
docker build -t ppc-impl2:latest .

# On Hetzner/Coolify/VPS:
docker compose -f docker-compose.yml up -d

# Verify all workers started
curl http://your-server:3000/health/detailed
```

Environment variables are loaded from `.env` (copy `.env.example` and fill values). All sensitive credentials are read at startup and validated via Zod — the process exits immediately if any required variable is missing.
