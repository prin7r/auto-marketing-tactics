---
title: "CRM, Orchestration & BI — Snowflake Warehouse-First"
subtitle: "Snowflake raw → staging → dbt mart. Hightouch Reverse ETL. Churn predictor."
kicker: 024 / 029
---

## Warehouse Architecture

Snowflake chosen over PostgreSQL for BI/analytics workloads (cat11). Schema layers:

| Layer | Description | Tool |
|---|---|---|
| `RAW` | Ingest from all channels — minimal transforms | Snowpipe / Fivetran |
| `STAGING` | Cleansed + typed — deduped, nulls handled | dbt (staging models) |
| `MART` | Business entities — ready for BI | dbt (marts) |

Source: `11-crm-orchestration-bi/implementations/impl-2/src/` and `dbt/` project.

## Dual-Write CRM Sync

Simultaneous write to three CRM platforms:

- **HubSpot** — international / global accounts
- **amoCRM** — RU/CIS sales teams
- **Bitrix24** — RU retail segments

Conflict resolution: `source_updated_at` wins. Writes are idempotent (upsert by external_id). Source: `11-crm-orchestration-bi/implementations/impl-2/src/services/crm-sync.service.ts`

## dbt Orchestrator

`impl-2/dbt/` project: raw → staging → mart. Incremental materializations for high-volume tables. Tests: not null, uniqueness, referential integrity per model.

## Hightouch Reverse ETL

Enriched segments from Snowflake mart → push to CRM. Use cases: ICP tier labels, intent scores, lifecycle stage. Sync frequency: per-segment configurable (hourly/daily). Source: `11-crm-orchestration-bi/implementations/impl-2/src/workers/hightouch-sync.worker.ts`

## Churn Predictor

- Model input: cat11 ANALYTICS.CHURN_SCORES table (ML-generated probability per account)
- Output feeds: cat16 ABM personalization (high-churn → retention offers) + HubSpot contact property
- DDM field masking: Azure Russia Central — ФЗ-152 data residency compliance
- Source: `11-crm-orchestration-bi/implementations/impl-2/src/services/churn-predictor.service.ts`

## BI Dashboards

**Metabase** connected to Snowflake mart layer. Dashboards: pipeline health, channel attribution, churn cohort, campaign ROI. Row-level security by geo_market.
