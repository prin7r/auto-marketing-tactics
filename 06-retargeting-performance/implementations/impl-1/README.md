# Implementation 1: n8n Dynamic Catalog + Dual-Market Retargeting

**Architecture:** Variant 9 — Dynamic Catalog 1000+ SKUs extended with Яндекс.Директ ретаргетинг + Admitad RU affiliate track  
**Score:** 7.08 (TOP-1 Growth tier, dual-market persona)  
**Type:** n8n self-hosted + Postgres + Redis + ClickHouse + Grafana  
**Monthly infra cost:** ~$180–320/mo (2026) | **SaaS overhead:** ~$900–1,800/mo (2026) | Ad spend separate  
**Markets:** Global (Meta, Google) + Russia (Яндекс.Директ, Admitad, VK Реклама)

---

## What This Implementation Does

A fully automated D2C dual-market retargeting pipeline that:

1. **Syncs product catalog** from Shopify → Meta Commerce Manager (DPA) → Google Merchant Center → Яндекс.Маркет YML — single source of truth, hourly sync
2. **Fires abandoned-cart cascade** — Shopify webhook → Klaviyo email sequence → Meta Dynamic Ads retargeting pixel → Яндекс.Директ аудиторный ретаргетинг
3. **Tracks CPA affiliate conversions** via Admitad (RU) + Impact.com (Global) with server-side postback, IP/UA fraud filter, and delayed payout gate
4. **Enforces cross-platform frequency caps** — Meta + Google + Яндекс frequency events unified via ClickHouse; Claude 4.5 Haiku flags oversaturation
5. **Classifies affiliate fraud** — rule-based IP reputation + Claude 4.5 Haiku pattern detector on suspicious postback clusters
6. **Monitors ROAS by source** in Grafana — ClickHouse click/impression log → deduplicated conversions view

All orchestration in n8n (self-hosted via Docker). No proprietary black boxes.

---

## Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────┐
│  Shopify Storefront  (primary data source)                             │
│  — product catalog, cart events, order confirmations, customer emails  │
└──────────────┬─────────────────────────────────────────────────────────┘
               │
    ┌──────────▼──────────────────────────────────────────────────────────┐
    │  n8n (self-hosted)                                                   │
    │                                                                      │
    │  Workflow 1: Dynamic Catalog Sync (hourly)                           │
    │  Shopify Products API → normalize → push to:                         │
    │    Meta Product Catalog API (v19+)                                   │
    │    Google Merchant Center Content API v2.1                           │
    │    Яндекс.Маркет YML generator (ai-scripts/yml-builder.ts)          │
    │                                                                      │
    │  Workflow 2: Abandoned Cart Cascade (webhook, realtime)              │
    │  Shopify cart.abandoned → Klaviyo email → Meta CAPI retargeting →   │
    │  Яндекс.Аудитории upload → Директ ретаргетинговые кампании          │
    │                                                                      │
    │  Workflow 3: CPA Fraud Filter (postback webhook)                     │
    │  Admitad/Impact postback → IP + UA + velocity check →               │
    │  approve: fire conversion pixel | flag: hold + alert                 │
    └──────────┬──────────────────────────────────────────────────────────┘
               │
    ┌──────────▼─────────────┐    ┌────────────────────────┐
    │  PostgreSQL             │    │  ClickHouse             │
    │  catalog_products       │    │  clicks (event log)     │
    │  retargeting_audiences  │    │  impressions (log)      │
    │  conversions            │    │  (sub-second ROAS query │
    │  postbacks              │    │   at 10M events/day)    │
    │  fraud_flags            │    └──────────┬─────────────┘
    │  audit_log              │               │
    └──────────┬──────────────┘    ┌──────────▼─────────────┐
               │                   │  Grafana                │
               └───────────────────►  ROAS by source         │
                                   │  Fraud rate dashboard   │
                                   │  Audience health        │
                                   └────────────────────────┘
```

---

## Post-Cookie Identity Strategy (2026)

Chrome deprecated third-party cookies Q1 2025. Safari ITP has blocked them since 2017. This stack is built post-cookie-native:

| Signal | Implementation |
|--------|---------------|
| Meta CAPI | Server-side via n8n HTTP node → `graph.facebook.com/v19.0/{pixel_id}/events` with hashed email + phone (SHA-256) on every checkout event |
| Google Enhanced Conversions | Hashed email sent via Google Ads API `ConversionUploadService` on purchase confirmation |
| Яндекс.Аудитории | CRM audience via hashed email/phone upload — `https://api.direct.yandex.com/json/v5/audiences` — weekly refresh |
| Admitad S2S postback | Server-to-server postback on confirmed order — no browser pixel dependency |
| Klaviyo Customer Match | Weekly Shopify customer list sync via Klaviyo → Meta Custom Audiences (hashed email) |

**iOS ATT impact:** Meta event match quality degrades to ~40% without CAPI. With CAPI + hashed email at checkout, quality scores typically reach 7–9/10. Always pass `em` (hashed email), `ph` (hashed phone), `fn`, `ln`, `ct`, `zp`, `country` fields.

**Gmail Feb 2024 sender rules:** All transactional/marketing emails must have DKIM + DMARC + SPF. One-click unsubscribe header mandatory for bulk senders (>5K/day). Klaviyo handles this automatically; verify DMARC policy is `p=quarantine` minimum before launch.

---

## Prerequisites

### Required Accounts & API Keys

| Service | Purpose | Cost (2026) | Get it at |
|---------|---------|-------------|-----------|
| Meta Marketing API | DPA catalog + CAPI | Free (spend-based) | developers.facebook.com |
| Google Merchant Center | Shopping feed + Enhanced Conversions | Free | merchants.google.com |
| Google Ads API | ROAS data + audience upload | Free | ads.google.com/api |
| Яндекс.Директ API v5 | Ретаргетинг кампании | Free (spend-based) | direct.yandex.ru |
| Яндекс.Аудитории API | CRM audience upload | Free | audience.yandex.ru |
| Admitad Publisher/Advertiser API | RU affiliate CPA | Revenue share (3–8% of order) | admitad.com |
| Impact.com | Global affiliate CPA | $500–1,500/mo platform fee | impact.com |
| Klaviyo | Email + audience sync | $150–400/mo (10K contacts) | klaviyo.com |
| ClickCease | Google Ads click fraud | $69–149/mo | clickcease.com |
| Shopify (store) | Product catalog + orders | existing | shopify.com |
| Hetzner VPS | n8n + Postgres + ClickHouse | €40–80/mo (CX31-CX41) | hetzner.com |
| Anthropic API | Claude 4.5 Haiku (fraud classifier) | ~$10–30/mo | console.anthropic.com |
| IPQS (IPQualityScore) | IP reputation at postback | $0.001/request (~$20–50/mo) | ipqualityscore.com |

**Total infra + SaaS overhead: ~$900–1,800/mo (2026) excluding ad spend and Admitad revenue share**

---

## Directory Structure

```
impl-1/
├── README.md                                     # This file
├── .env.example                                  # All environment variables
├── docker-compose.yml                            # n8n, postgres, redis, voluum-like tracker, clickhouse, grafana
├── n8n-workflows/
│   ├── workflow-1-dynamic-catalog-sync.json      # Shopify → Meta + Google Merchant + Яндекс.Маркет YML
│   ├── workflow-2-abandoned-cart-cascade.json    # Cart abandon → Klaviyo → Meta DPA → Яндекс.Директ
│   └── workflow-3-cpa-fraud-filter.json          # Admitad/Impact postback → fraud gate → approve/flag
├── ai-scripts/
│   ├── yml-builder.ts                            # Яндекс.Маркет YML generator
│   ├── frequency-cap.ts                          # Cross-platform frequency cap logic
│   └── fraud-classifier.ts                      # Rule-based + Claude 4.5 Haiku pattern detector
├── scripts/
│   ├── setup.sh                                  # Full infrastructure setup
│   ├── health-check.sh                           # System health verification
│   └── reconcile-postbacks.sh                    # Daily postback reconciliation
└── sql/
    ├── 001-schema.sql                             # Postgres + ClickHouse schema
    └── 002-views.sql                             # Dedup views, ROAS by source
```

---

## Setup Instructions

### Step 1: Configure Environment

```bash
cp .env.example .env
# Edit .env — fill in all REPLACE_ME values
nano .env
```

### Step 2: Start Infrastructure

```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
# OR manually:
docker compose up -d
```

### Step 3: Initialize Database

```bash
# PostgreSQL schema
docker exec -i retargeting-postgres psql -U postgres -d retargetdb < sql/001-schema.sql
# Views
docker exec -i retargeting-postgres psql -U postgres -d retargetdb < sql/002-views.sql
# ClickHouse schema (section at end of 001-schema.sql)
docker exec -i retargeting-clickhouse clickhouse-client --query "$(grep -A 200 '-- CLICKHOUSE' sql/001-schema.sql)"
```

### Step 4: Import n8n Workflows

1. Open n8n at `http://localhost:5678`
2. **Workflows → Import from file**
3. Import in order: `workflow-1-dynamic-catalog-sync.json`, `workflow-2-abandoned-cart-cascade.json`, `workflow-3-cpa-fraud-filter.json`
4. Open each workflow and update credentials (Postgres URL, API keys from `.env`)
5. Activate all three workflows

### Step 5: Configure Shopify Webhooks

In Shopify Admin → Settings → Notifications → Webhooks:
- `carts/update` → `https://YOUR_N8N_URL/webhook/cart-abandoned`
- `orders/paid` → `https://YOUR_N8N_URL/webhook/order-confirmed`
- `products/update` → `https://YOUR_N8N_URL/webhook/product-updated`

### Step 6: Set Up Admitad Postback

In Admitad Advertiser Dashboard → Offer Settings → Postback URL:
```
https://YOUR_N8N_URL/webhook/admitad-postback?click_id={click_id}&order_id={order_id}&amount={amount}&currency={currency}
```

### Step 7: Verify Health

```bash
./scripts/health-check.sh
```

---

## Cost Breakdown (2026)

### Infrastructure (self-hosted)

| Service | Cost/mo |
|---------|---------|
| Hetzner CX31 (4 CPU, 8GB RAM) | €15/mo |
| Hetzner Volume 100GB | €5/mo |
| ClickHouse (same server) | included |
| Redis (same server) | included |
| **Infra total** | **~€20/mo (~$22)** |

### SaaS Tools

| Service | Cost/mo (2026) |
|---------|----------------|
| Klaviyo (10K contacts) | $150 |
| Impact.com platform | $500–1,500 |
| ClickCease | $69–149 |
| IPQS fraud scoring | $20–50 |
| Anthropic API (Haiku 4.5) | $10–30 |
| **SaaS total** | **$749–1,879** |

### Variable (per order)
- Admitad: 3–8% of order value (revenue share — not fixed SaaS)
- Meta + Google + Яндекс: ad spend (budget-dependent, separate)

---

## Monitoring & Alerts

- **Grafana** at `:3000` — ROAS by channel, fraud rate, audience sizes, click/impression log
- **n8n Executions** — all workflow runs with full node trace at `:5678`
- **PostgreSQL** — `audit_log` table captures every API call result
- **ClickHouse** — raw click/impression stream for custom attribution queries

---

## Troubleshooting

| Problem | Solution |
|---------|---------|
| Meta CAPI event match quality < 6 | Add more hashed fields: `fbc` (click ID cookie), `fbp` (browser ID), `client_ip_address`; verify SHA-256 lowercase normalization |
| Google Merchant feed rejected | Check price format (ISO 4217), availability values (`in stock` / `out of stock`), GTIN/MPN required for branded items |
| Яндекс.Маркет YML validation error | Run `ai-scripts/yml-builder.ts --validate` — common issues: missing `<categoryId>`, price 0, encoding not UTF-8 |
| Admitad postback not firing | Verify `click_id` macro in your tracking URL; test with `scripts/reconcile-postbacks.sh --dry-run` |
| ClickHouse disk full | Set TTL on `clicks` table (default 90 days in schema); run `OPTIMIZE TABLE clicks FINAL` |
| High fraud rate (>10%) | Review `fraud_flags` table; tighten IP velocity threshold in `ai-scripts/fraud-classifier.ts` |
