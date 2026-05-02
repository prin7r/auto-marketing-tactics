# Implementation 1: Dual-Stack n8n Analytics — Яндекс.Метрика + GA4 + ClickHouse

**Architecture:** Variant 2 — Dual-Stack RU+Global (Growth-tier extended with n8n orchestration + ClickHouse warehouse)
**Persona B Score:** 3.77 (Top-1 for Growth-Stage + Dual-Market persona)
**Type:** n8n self-hosted + ClickHouse + PostgreSQL + Grafana + Redis
**Monthly cost:** ~$280–520/mo (infra + optional SaaS, see breakdown below)
**Target:** Mid-market SaaS or e-com, 🇷🇺+🌍 audience, $20K–$150K/mo paid media spend

---

## What This Implementation Does

A dual-market analytics pipeline that:

1. **Ingests server-side events** — website fires events to n8n webhook; n8n fans out to GA4 Measurement Protocol AND Яндекс.Метрика Hits API in parallel, de-duplicating with Redis
2. **Warehouses raw data daily** — pulls GA4 Data API + Яндекс.Метрика Logs API → ClickHouse `events` + `sessions` tables
3. **Detects anomalies automatically** — EWMA baseline over 14-day rolling window; Slack + Telegram alert with severity and probable root cause
4. **Enriches call-tracking leads** — Calltouch webhook → Claude Haiku 4.5 sentiment/intent classification → amoCRM push
5. **Exposes dashboards** — Grafana connected to ClickHouse; pre-built cross-market dashboard with RU/Global split

All orchestration runs in n8n. No Segment, no Snowflake, no opaque black boxes.

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                          CLIENT / SERVER EVENTS                         │
│   Website dataLayer.push → n8n Webhook endpoint (server-side relay)   │
│   Backend purchase/signup → n8n Webhook (Measurement Protocol)        │
└───────────────────────────┬────────────────────────────────────────────┘
                            │
            ┌───────────────▼────────────────────┐
            │         WORKFLOW 1: Dual Tracker    │
            │  ┌──────────────┬───────────────┐  │
            │  │  GA4 MP POST │  YM Hits POST │  │  ← parallel fan-out
            │  │  (global)    │  (RU traffic) │  │
            │  └──────────────┴───────────────┘  │
            │         Redis dedup (event_id)      │
            └───────────────┬────────────────────┘
                            │
            ┌───────────────▼────────────────────────────┐
            │        WORKFLOW 2: Warehouse Sync           │
            │  (cron daily 03:00 MSK)                    │
            │  GA4 Data API ──┐                          │
            │                 ▼                          │
            │            ClickHouse                      │
            │  YM Logs API ──▶  events / sessions /      │
            │                   conversions tables        │
            │  Materialized views → Grafana              │
            └───────────────┬────────────────────────────┘
                            │
            ┌───────────────▼───────────────────────────────┐
            │         WORKFLOW 3: Anomaly Alerting          │
            │  (cron every 30 min)                          │
            │  ClickHouse delta query → EWMA baseline →     │
            │  anomaly-detector.ts → Slack + Telegram       │
            └───────────────────────────────────────────────┘
                            │
            ┌───────────────▼──────────────────────────────────────┐
            │   Calltouch Webhook → call-tracking-enrichment.ts    │
            │   → Claude Haiku 4.5 sentiment/intent               │
            │   → amoCRM / HubSpot note + lead stage update       │
            └──────────────────────────────────────────────────────┘
```

---

## Stack

| Layer | Tool | Hosting | Cost (2026) |
|---|---|---|---|
| Workflow orchestration | n8n 1.x self-hosted | Docker on VPS | included in VPS |
| Event warehouse | ClickHouse 24.x | Docker on VPS | included in VPS |
| Job queue / dedup | Redis 7 | Docker on VPS | included in VPS |
| Staging DB / audit | PostgreSQL 16 | Docker on VPS | included in VPS |
| Dashboards | Grafana 11 | Docker on VPS | free OSS |
| RU web analytics | Яндекс.Метрика | Yandex SaaS | free |
| Global web analytics | Google Analytics 4 | Google SaaS | free |
| Server-side relay | n8n webhook + MP/YM Hits | self-hosted | included |
| Call tracking | Calltouch | Calltouch SaaS | ₽3,500–9,000/mo |
| Multi-touch attribution (RU) | Roistat (optional) | Roistat SaaS | ₽6,000–18,000/mo |
| AI call classification | Claude Haiku 4.5 | Anthropic API | ~$2–12/mo |
| Alert routing | Slack + Telegram Bot | free tiers | free |
| CRM | amoCRM (RU) / HubSpot (global) | SaaS | existing |

---

## Prerequisites

### API Keys & Accounts Needed

| Service | Purpose | Cost | URL |
|---|---|---|---|
| GA4 Property + Service Account | Event ingestion + Data API | free | console.cloud.google.com |
| Яндекс.Метрика counter | RU event ingestion + Logs API | free | metrika.yandex.ru |
| Calltouch | Call tracking webhook source | ₽3,500–9,000/mo | calltouch.ru |
| Roistat (optional) | RU multi-touch attribution | ₽6,000–18,000/mo | roistat.com |
| Anthropic API | Claude Haiku 4.5 call classification | ~$2–12/mo | console.anthropic.com |
| Slack | Alert destination | free | slack.com |
| Telegram Bot | Alert destination | free | t.me/BotFather |
| amoCRM | CRM push for RU leads | existing | amocrm.ru |
| HubSpot (optional) | CRM push for global leads | free tier | hubspot.com |
| Hetzner CX32 VPS | Runs entire stack | €19/mo (~$21) | hetzner.com |
| OR Selectel Cloud | ФЗ-152 compliant hosting (Russia) | ₽2,500–4,500/mo | selectel.ru |

---

## Data-Flow: GA4 Measurement Protocol

Events are sent to `https://www.google-analytics.com/mp/collect?measurement_id=G-XXXXXXXX&api_secret=SECRET`

Required fields per hit: `client_id`, `events[].name`, `events[].params`.

---

## Data-Flow: Яндекс.Метрика Hits API

Events sent to `https://mc.yandex.ru/watch/{COUNTER_ID}` with params:
`browser-info=ar:1&et:pageview&t:EventName&...` (GET request, pixel protocol).

For structured goal hits: `https://mc.yandex.ru/watch/{COUNTER_ID}` with POST body.
TODO: verify exact endpoint path for goal reachGoal via server-side Hits API v2.

---

## Directory Structure

```
impl-1/
├── README.md
├── .env.example
├── docker-compose.yml
├── n8n-workflows/
│   ├── workflow-1-dual-tracker.json      # event fan-out: GA4 + YM parallel
│   ├── workflow-2-warehouse-sync.json    # GA4 Data API + YM Logs → ClickHouse
│   └── workflow-3-alerting.json          # EWMA anomaly → Slack + Telegram
├── ai-scripts/
│   ├── anomaly-detector.ts               # EWMA baseline + severity scoring
│   ├── event-schema.ts                   # shared event taxonomy types
│   └── call-tracking-enrichment.ts       # Calltouch → Claude Haiku → CRM
├── scripts/
│   ├── setup.sh                          # one-shot bootstrap
│   ├── health-check.sh                   # hit all /health endpoints
│   └── gdpr-152fz-export.sh              # user data export for compliance
└── sql/
    ├── 001-schema.sql                    # ClickHouse events/sessions + PG jobs/audit
    └── 002-views.sql                     # ClickHouse materialized views
```

---

## Deploy Steps

### 1. Provision VPS

**EU-hosted (GDPR):** Hetzner CX32 (4 vCPU, 8GB RAM, €19/mo) — Helsinki or Nuremberg
**RU-hosted (ФЗ-152):** Selectel Cloud, Москва (2 vCPU, 4GB RAM, ₽2,500/mo) — for RU personal data

> ФЗ-152 Note: If your product collects personal data of Russian citizens (name, phone, email),
> that data must be stored on servers physically located in Russia (Закон №242-ФЗ).
> Options: (a) Yandex Cloud Moscow region, (b) Selectel Moscow, (c) DataLine.
> The ClickHouse + PostgreSQL containers in this stack should run on a RU-hosted VPS when ФЗ-152 applies.
> GA4 processes data on Google's infrastructure (US/EU) — this is acceptable for behavioral analytics
> data (non-personal) but GA4 should NOT receive raw PII (email, phone) from Russian users.

### 2. Configure Environment

```bash
cp .env.example .env
# fill in all REPLACE_ME values
nano .env
```

### 3. Bootstrap

```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

The setup script:
- `docker compose up -d` (all services)
- Waits for PostgreSQL and ClickHouse to be healthy
- Runs `sql/001-schema.sql` on both engines
- Runs `sql/002-views.sql` on ClickHouse
- Prints n8n login URL + default credentials

### 4. Import n8n Workflows

1. Open n8n at `http://<VPS_IP>:5678`
2. **Workflows → Import from file**
3. Import in order:
   - `workflow-1-dual-tracker.json`
   - `workflow-2-warehouse-sync.json`
   - `workflow-3-alerting.json`
4. Update credentials in each workflow (GA4 service account, YM OAuth token, ClickHouse HTTP)
5. Activate workflows 2 and 3 (they run on schedule); workflow 1 is always-on webhook

### 5. Verify Health

```bash
./scripts/health-check.sh
```

### 6. Point Website Events to n8n

Configure your server-side tag manager (sGTM) or backend to POST events to:
`http://<VPS_IP>:5678/webhook/dual-track`

Payload schema: see `ai-scripts/event-schema.ts → DualTrackEvent`.

---

## Environment Variables Reference

See `.env.example` for all variables with inline comments.

Key groups:
- `GA4_*` — Measurement Protocol API secret + property ID + service account JSON
- `YM_*` — Яндекс.Метрика counter ID + OAuth token (for Logs API)
- `CLICKHOUSE_*` — host, port, database, user, password
- `POSTGRES_*` — standard PG connection params
- `CALLTOUCH_*` — API key + webhook secret
- `ROISTAT_*` — project key (optional, for cross-check workflow)
- `ANTHROPIC_API_KEY` — Claude Haiku 4.5 calls
- `SLACK_WEBHOOK_URL` + `TELEGRAM_*` — alert destinations
- `N8N_*` — n8n host, auth, encryption key

---

## Monthly Cost Breakdown (2026)

### Infrastructure

| Item | Provider | Cost (RUB) | Cost (USD) |
|---|---|---|---|
| VPS CX32 (EU hosting) | Hetzner | ~₽1,700/mo | ~$19/mo |
| OR Selectel Cloud 2vCPU/4GB (RU hosting) | Selectel | ₽2,500/mo | ~$28/mo |
| Domain + DNS (optional) | Cloudflare | ~₽360/mo | ~$4/mo |
| **Infra subtotal** | | **~₽2,060–2,860** | **~$23–32** |

### SaaS Tools

| Item | Provider | Cost (RUB) | Cost (USD) | Notes |
|---|---|---|---|---|
| Яндекс.Метрика | Yandex | ₽0 | $0 | free, unlimited hits |
| Google Analytics 4 | Google | ₽0 | $0 | free tier |
| Yandex DataLens | Yandex | ₽0 | $0 | free, native YM connector |
| Calltouch (Growth) | Calltouch | ₽3,500–9,000 | $39–100 | 50–200 number pool |
| Roistat (optional) | Roistat | ₽6,000–18,000 | $67–200 | if >₽200K/mo Директ spend |
| Claude Haiku 4.5 | Anthropic | ~₽180–1,080 | ~$2–12 | call classification |
| Slack | Slack | ₽0 | $0 | free tier |
| Telegram Bot | Telegram | ₽0 | $0 | free |
| **SaaS subtotal (w/o Roistat)** | | **₽3,680–10,260** | **~$41–112** |
| **SaaS subtotal (with Roistat)** | | **₽9,680–28,260** | **~$108–312** |

### Total

| Scenario | RUB/mo | USD/mo |
|---|---|---|
| Minimal (Calltouch only, EU hosting) | ₽5,740–13,120 | $64–144 |
| Full (Calltouch + Roistat, RU hosting) | ₽12,180–31,120 | $136–344 |
| Full + buffer | ₽14,000–35,000 | **~$155–390** |

All figures at April 2026 exchange rate ~₽90/USD.

---

## Monitoring

| Signal | Where to look |
|---|---|
| n8n workflow failures | n8n Executions log → Failed tab |
| ClickHouse ingest lag | Grafana dashboard "Warehouse Health" panel |
| GA4 event drop | Workflow 3 alert → Slack #analytics-alerts |
| YM event drop | Workflow 3 alert → Telegram bot |
| Call tracking gap | Calltouch dashboard → lost calls report |
| Postgres audit log | `SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 50;` |

---

## Roll-Back Plan

1. **n8n workflow broken:** deactivate in n8n UI; events continue to reach GA4/YM directly (fall back to client-side tags)
2. **ClickHouse data loss:** restore from daily `clickhouse-backup` volume snapshot; Postgres `jobs` table tracks last successful sync date for reprocessing
3. **Redis gone:** restart container; dedup window is 1h — at worst 1h of duplicate events during restart; both GA4 and YM deduplicate on their side too
4. **VPS failure:** redeploy via `docker compose up -d` on new VPS; n8n workflows are stored in `n8n_data` volume (back up regularly to S3 / Yandex Object Storage)

---

## Scaling Notes

| Traffic Level | Action |
|---|---|
| <1M events/mo | Current stack handles without tuning |
| 1M–10M events/mo | Add ClickHouse ReplicatedMergeTree; increase n8n worker replicas |
| 10M–100M events/mo | Migrate to Yandex Cloud ClickHouse managed (autoscaling); keep n8n on VPS |
| >100M events/mo | Add Kafka between n8n and ClickHouse; use ClickHouse Cloud or self-hosted cluster |

---

## ФЗ-152 / GDPR Notes

- **ФЗ-152:** Russian citizens' personal data (name, email, phone) must be stored on Russian servers. Use Selectel or Yandex Cloud Moscow region for the PostgreSQL + ClickHouse stack. Yandex Metrica processes and stores RU behavioral data on Yandex infrastructure in Russia — compliant by default.
- **GDPR:** GA4 processes data in EU/US. For EU users, implement Consent Mode v2 + CMP (Cookiebot or OneTrust). Do not send hashed PII to GA4 Measurement Protocol for EU users without explicit consent.
- **Email/Gmail deliverability (Feb 2024 requirements):** Not directly applicable to analytics, but if sending analytics digest emails: ensure SPF/DKIM/DMARC on sending domain; keep unsubscribe link in digest emails.
- **Data export for compliance requests:** Use `scripts/gdpr-152fz-export.sh <user_id>` to generate a JSON export of all events associated with a client_id from ClickHouse + PostgreSQL.
