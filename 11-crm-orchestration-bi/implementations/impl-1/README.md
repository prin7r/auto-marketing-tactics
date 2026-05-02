# CRM Orchestration + BI — impl-1 (n8n-first, Growth tier)

**Category:** 11-crm-orchestration-bi  
**Blueprint:** RU Full Stack + MDS Warehouse-First hybrid  
**Tier:** Growth — $500–5 000/mo (2026)  
**Persona:** Dual-market B2B SaaS (RU + Global)  
**Stack:** n8n · Postgres · Airbyte OSS · Metabase · HubSpot v3 · amoCRM v4 · Bitrix24

---

## Overview

This implementation wires together:

1. **Lead routing** — webhook/form lead → Clearbit + Kontur.Fokus enrichment → composite score → CRM assignment (HubSpot / amoCRM / Bitrix24) with SLA tracking.
2. **Deduplication** — weekly cross-CRM merge using email + phone + INN normalisation.
3. **Reverse ETL** — Snowflake/Postgres BI model → push enriched attributes back to CRM properties (via Hightouch API stub).
4. **BI layer** — Metabase (global) or Yandex DataLens (RU) on top of dbt-modelled warehouse.
5. **Churn prediction** — feature-engineered signal → logistic regression stub + Claude Haiku 4.5 for unstructured note signals.

---

## Cost Estimate (2026)

| Component | RU option | Global option | $/mo |
|---|---|---|---|
| n8n Cloud Starter | — | n8n.io Starter | $20 |
| amoCRM | amoCRM Professional | — | $30/user |
| HubSpot CRM Pro | — | HubSpot Sales Pro | $90/seat |
| Bitrix24 | Bitrix24 Basic | Bitrix24 Basic | $49 |
| Airbyte OSS (self-hosted) | Selectel VPS 4 vCPU | Hetzner CX21 | $15–25 |
| Metabase OSS | same VPS | same VPS | $0 |
| Yandex DataLens | Yandex Cloud | — | Free tier |
| Snowflake (optional) | — | Snowflake On-Demand | $50–200 |
| Clearbit Enrichment | — | Clearbit | $99/mo |
| Kontur.Fokus API | Kontur.Fokus | — | ₽3 000/mo |
| Hightouch Free | — | Hightouch Free | $0 |
| **Total (RU, no Snowflake)** | | | **~$200–350** |
| **Total (Global, with Snowflake)** | | | **~$400–700** |

All within $500–5 000/mo Growth tier band.

---

## Architecture

```
Inbound (webhook / form / CRM webhook)
          │
          ▼
 n8n Workflow 1 — Lead Routing
   ├─ Clearbit / Kontur.Fokus enrichment
   ├─ Composite score (firmographic × behavioral × intent)
   ├─ Route → HubSpot / amoCRM / Bitrix24 round-robin
   └─ SLA timer + Telegram alert on breach
          │
          ▼ (nightly)
 Airbyte OSS ──▶ Postgres (warehouse)
          │          │
          │          ▼
          │       dbt models
          │    (dim_accounts, fact_events,
          │     mart_pipeline_velocity)
          │          │
          ├──────────┤
          │          ▼
          │   Metabase / DataLens dashboards
          │
          ▼ (weekly)
 n8n Workflow 2 — Cross-CRM Dedup
          │
          ▼ (daily)
 n8n Workflow 3 — Reverse ETL
   (Snowflake model → HubSpot property / amoCRM note)
```

---

## Services

| Service | Port | URL |
|---|---|---|
| n8n | 5678 | http://localhost:5678 |
| Postgres | 5432 | postgres://localhost:5432/crmdb |
| Redis | 6379 | redis://localhost:6379 |
| Metabase | 3000 | http://localhost:3000 |
| Airbyte | 8000 | http://localhost:8000 |

---

## Quick Start

```bash
cp .env.example .env
# Fill in all REPLACE_ME values
./scripts/setup.sh

# Start full stack
docker compose up -d

# Import n8n workflows
docker compose exec n8n n8n import:workflow --input=/workflows

# Run DB schema
docker compose exec postgres psql -U postgres -d crmdb -f /docker-entrypoint-initdb.d/001-schema.sql
docker compose exec postgres psql -U postgres -d crmdb -f /docker-entrypoint-initdb.d/002-views.sql

# Health check
./scripts/health-check.sh
```

---

## CRM Webhook Shapes

### HubSpot v3 Contact Created (inbound)
```json
{
  "objectId": 123456,
  "propertyName": "email",
  "propertyValue": "cto@company.com",
  "changeSource": "FORM",
  "eventId": 1234567890,
  "subscriptionId": 123,
  "portalId": 987654,
  "appId": 111222,
  "occurredAt": 1714000000000,
  "subscriptionType": "contact.creation",
  "attemptNumber": 0
}
```

### amoCRM v4 Lead Created (inbound)
```json
{
  "account": { "id": 12345, "subdomain": "mycompany" },
  "leads": {
    "add": [{
      "id": 54321,
      "name": "CTO Company",
      "status_id": 142,
      "pipeline_id": 100,
      "responsible_user_id": 999,
      "created_at": 1714000000,
      "custom_fields_values": [
        { "field_id": 1001, "values": [{ "value": "cto@company.com" }] },
        { "field_id": 1002, "values": [{ "value": "+79001234567" }] }
      ]
    }]
  }
}
```

### Bitrix24 Incoming Webhook — Lead Add
```json
{
  "event": "ONCRMLEADADD",
  "data": {
    "FIELDS": {
      "ID": "77",
      "TITLE": "Lead from site",
      "NAME": "Иван",
      "LAST_NAME": "Петров",
      "EMAIL": [{ "VALUE": "ivan@company.ru", "VALUE_TYPE": "WORK" }],
      "PHONE": [{ "VALUE": "+79001234567", "VALUE_TYPE": "WORK" }],
      "SOURCE_ID": "WEB",
      "UF_CRM_INN": "7701234567"
    }
  },
  "ts": "1714000000",
  "auth": { "domain": "mycompany.bitrix24.ru" }
}
```

---

## ФЗ-152 Data Residency

Russian personal data (ФЗ-152 «О персональных данных») must be stored and processed **exclusively on servers physically located in the Russian Federation**.

### Compliant Options

#### Option A — Yandex Cloud (managed)
- Region: `ru-central1` (Москва)
- Services: Managed PostgreSQL, Object Storage, DataLens (built-in)
- Certification: ISO 27001, FSTEC tier K2
- Cost: от ₽5 000/мес за prod-кластер
- Setup: deploy Airbyte + n8n on Yandex Cloud Compute; use Managed PG as warehouse

#### Option B — Selectel On-Prem (bare-metal)
- DC: Санкт-Петербург / Москва (ФЗ-152 compliant DCs)
- Deploy: Docker Compose on Selectel VDS/Dedicated
- Certification: FSTEC аттестат, ISO 27001
- Cost: от ₽3 000/мес VDS, от ₽20 000/мес Dedicated

#### Dual-market split architecture
```
RU data:    amoCRM (RU servers) + Postgres on Yandex Cloud ru-central1
Global:     HubSpot + Postgres on Hetzner EU/US
Sync:       Airbyte OSS bridges only non-PD fields cross-border
```

#### Minimum required controls
- [ ] Согласие субъекта (consent) — form checkbox + DB record
- [ ] Уведомление Роскомнадзора об операторе ПДн
- [ ] Журнал доступа к ПДн (access log)
- [ ] Сроки хранения и процедура удаления (`gdpr-152fz-export.sh`)
- [ ] DPA с каждым обработчиком (Clearbit, HubSpot, etc.)

---

## Files Reference

```
impl-1/
├── README.md                          # this file
├── docker-compose.yml                 # full local stack
├── .env.example                       # all env vars
├── n8n-workflows/
│   ├── workflow-1-lead-routing.json   # lead-in → enrich → score → assign
│   ├── workflow-2-dedup.json          # weekly cross-CRM dedup
│   └── workflow-3-reverse-etl.json    # Snowflake → CRM property push
├── ai-scripts/
│   ├── lead-scorer.ts                 # composite scoring engine
│   ├── crm-sync-client.ts             # unified CRM API wrapper
│   └── churn-predictor.ts             # ML + Claude Haiku signal analysis
├── scripts/
│   ├── setup.sh                       # one-command bootstrap
│   ├── health-check.sh                # service + integration health
│   └── gdpr-152fz-export.sh           # ФЗ-152 subject data export/delete
└── sql/
    ├── 001-schema.sql                 # Postgres + dbt stubs
    └── 002-views.sql                  # velocity, conversion, churn cohort
```
