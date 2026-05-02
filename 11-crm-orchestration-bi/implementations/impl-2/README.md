# CRM Orchestration + BI — impl-2 (Warehouse-First, Custom TypeScript)

**Category:** 11-crm-orchestration-bi
**Blueprint:** Wave-05 TOP — MDS Warehouse-First
**Tier:** Growth → Scale — $700–2 500/mo (2026)
**Persona:** Dual-market B2B SaaS (RU + Global)
**Stack:** TypeScript · Fastify · BullMQ · PostgreSQL · Snowflake · HubSpot · amoCRM · Bitrix24 · Hightouch · dbt Cloud · Metabase

---

## Architecture

```
Inbound (API POST / CRM webhooks)
          │
          ▼
 Fastify HTTP API (port 3000)
   /contacts          dual-write: Snowflake stage + HubSpot
   /deals             dual-write: Snowflake stage + HubSpot
   /sync/trigger      manual dbt + Hightouch trigger
   /queries           safe Snowflake SQL runner
   /dashboards/:id    Metabase signed embed URL
   /webhooks/{hs,amo,bx24}  inbound CRM webhooks → BullMQ
          │
          ▼
 BullMQ Workers (Redis-backed)
   crm-ingest         → Snowflake RAW.* staging tables
   snowflake-loader   → batched COPY INTO RAW tables
   dbt-orchestrator   → dbt Cloud job trigger + poll
   hightouch-trigger  → Reverse ETL after dbt success
   churn-predictor    → logistic regression → ANALYTICS.CHURN_SCORES
          │
          ▼
 Snowflake DWH
   RAW.*              raw webhook + API payloads
   STAGING.*          dbt-normalised (stg_contacts, stg_deals, stg_leads)
   MARTS.*            dim_customer, fct_pipeline_daily, fct_revenue
   ANALYTICS.*        churn_scores
          │
          ├──► Hightouch (Reverse ETL)
          │    → pushes MARTS segments back to HubSpot / amoCRM
          │
          └──► Metabase (BI dashboards, signed embed URLs)
```

---

## Why impl-2 vs impl-1

| Dimension | impl-1 (n8n) | impl-2 (this) |
|-----------|-------------|---------------|
| Orchestration | n8n visual workflows | BullMQ workers (code) |
| Warehouse | Optional Snowflake | Snowflake-first (always) |
| Extensibility | New workflow per case | Add a route + worker |
| Latency | n8n node delay | Sub-second queue dispatch |
| Debugging | n8n execution log UI | pino structured logs |
| ФЗ-152 path | Airbyte OSS on-prem | Snowflake Azure Russia region |
| Cost at scale | n8n Cloud = $20/mo flat | No n8n fee; Snowflake variable |

---

## 2026 Pricing

| Component | Tier | $/mo |
|-----------|------|------|
| HubSpot Starter | from $15/user/mo | $15–75 |
| amoCRM | от 499₽/user/mo | ~$25–50 |
| Bitrix24 | Free tier available | $0–60 |
| Snowflake | $0.40/credit; ~100 credits/mo small | $40–400 |
| Hightouch | Starter tier | $450+ |
| Metabase OSS | Self-hosted | $0 |
| dbt Cloud | Team plan | $100+/user/mo |
| Redis (Cloud/self-hosted) | Upstash or self | $0–30 |
| PostgreSQL (local metadata) | Managed or Docker | $0–25 |
| **Total (small team, 5 users)** | | **~$700–1 200/mo** |

---

## ФЗ-152 Compliance

Personal data of Russian citizens must be stored on servers physically located in the Russian Federation per Federal Law No. 152-FZ (as amended 2022–2026). Violations carry fines up to ₽18 000 000.

### Controls implemented in this implementation

1. **Dynamic Data Masking (DDM)** — `snowflake/001_dwh_init.sql` defines three policies:
   - `SECURITY.MASK_EMAIL` — exposes first 3 chars + domain; `a***@example.com`
   - `SECURITY.MASK_PHONE` — exposes first 3 + last 2 digits; `+79****67`
   - `SECURITY.MASK_NAME` — exposes first letter only; `I***`

   Only the `DWH_ANALYST_ROLE` or `SYSADMIN` sees clear-text PII. All other roles (including Hightouch service account) see masked values.

2. **Redaction in application logs** — `pino` is configured to redact `email`, `phone`, `password`, `token`, `access_token`, `refresh_token` at all log levels.

3. **Data residency path** — For ФЗ-152: deploy Snowflake on **Azure Russia Central** region (`SNOWFLAKE_REGION=azure.russiacentral` in `.env`). For self-hosted alternative, replace Snowflake with ClickHouse or PostgreSQL on Selectel / Yandex Cloud.

4. **Consent & access log** — `crm_webhooks` and `contact_queue` PostgreSQL tables serve as the access log. All PII writes carry `created_at` + `source`.

5. **Required additional controls** (operator responsibility):
   - Уведомление Роскомнадзора об операторе ПДн
   - DPA with each processor (HubSpot, amoCRM, Hightouch)
   - Consent checkbox on lead capture forms
   - Subject data export/delete procedure

---

## Quick Start

```bash
cp .env.example .env
# Fill in all REPLACE_ME values

# Start Postgres + Redis locally
docker compose up -d postgres redis

# Run migrations
psql $DATABASE_URL -f migrations/001_schema.sql
psql $DATABASE_URL -f migrations/002_views.sql

# Apply Snowflake DWH schema (requires Snowflake credentials)
# snowsql -c <profile> -f snowflake/001_dwh_init.sql

# Dev mode (tsx watch)
npm install
npm run dev

# Full stack (app + postgres + redis)
docker compose up -d
```

### Verify

```bash
curl http://localhost:3000/health
# → {"status":"ok","uptime":...}

curl -X POST http://localhost:3000/contacts \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","firstname":"Test","source":"api"}'

curl -X POST http://localhost:3000/sync/trigger \
  -H "Content-Type: application/json" \
  -d '{"cause":"manual","syncIdsAfter":[]}'

curl -X POST http://localhost:3000/queries \
  -H "Content-Type: application/json" \
  -d '{"sql":"SELECT CURRENT_TIMESTAMP() AS now"}'
```

---

## Services

| Service | Port | Notes |
|---------|------|-------|
| Fastify API | 3000 | Main entry point |
| PostgreSQL | 5432 | Local metadata |
| Redis | 6379 | BullMQ queues |
| Snowflake | cloud | CRM_DWH database |
| Metabase | 3001 (separate deploy) | BI dashboards |

---

## Test

```bash
npm test
# → runs vitest: hubspot-client, snowflake-loader, metabase-signer
```

---

## Trade-offs

- **Hightouch $450/mo minimum** is the biggest cost gate. Under that budget, replace with custom Fastify route calling HubSpot/amoCRM REST APIs directly from mart queries.
- **dbt Cloud $100/user/mo** — for solo use, replace with dbt Core OSS running in a Docker Compose service on a cron schedule.
- **No built-in Fivetran** — CRM data lands via webhooks + polling workers only. For historical backfills, use Airbyte OSS pointing to Snowflake.
- **Logistic regression churn model** is a placeholder with synthetic coefficients. Replace with a trained model (sklearn export → ONNX → Snowflake ML Functions or a separate Python microservice).

---

## File Layout

```
impl-2/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
├── Dockerfile
├── docker-compose.yml
├── src/
│   ├── index.ts                    API + worker bootstrap
│   ├── config.ts                   zod env validation
│   ├── routes/
│   │   ├── contacts.ts             POST /contacts
│   │   ├── deals.ts                POST /deals, GET /deals/:id
│   │   ├── sync.ts                 POST /sync/trigger
│   │   ├── queries.ts              POST /queries
│   │   ├── dashboards.ts           GET /dashboards/:id
│   │   └── health.ts               GET /health, GET /health/deep
│   ├── workers/
│   │   ├── crm-ingest.worker.ts    webhook + poll → Snowflake raw
│   │   ├── snowflake-loader.worker.ts  batch COPY INTO
│   │   ├── hightouch-trigger.worker.ts Hightouch sync trigger
│   │   ├── dbt-orchestrator.worker.ts  dbt Cloud job + poll
│   │   └── churn-predictor.worker.ts   logistic regression scorer
│   ├── clients/
│   │   ├── hubspot.ts              @hubspot/api-client wrapper
│   │   ├── amocrm.ts               amoCRM v4 REST + OAuth2
│   │   ├── bitrix24.ts             Bitrix24 webhook REST
│   │   ├── snowflake.ts            snowflake-sdk connection pool
│   │   ├── hightouch.ts            Hightouch Syncs API
│   │   ├── metabase.ts             JWT embed URL signer
│   │   └── dbt-cloud.ts            dbt Cloud v2 API
│   └── lib/
│       ├── dwh-schema.ts           Snowflake layer/table constants
│       └── logger.ts               pino with PII redaction
├── migrations/
│   ├── 001_schema.sql              Postgres tables + triggers
│   └── 002_views.sql               v_sync_health, v_webhook_volume
├── snowflake/
│   └── 001_dwh_init.sql            DWH schemas + masking policies
└── tests/
    ├── hubspot-client.test.ts      mock SDK, CRUD
    ├── snowflake-loader.test.ts    COPY INTO builder + buildStageInsert
    └── metabase-signer.test.ts     JWT format validation
```
