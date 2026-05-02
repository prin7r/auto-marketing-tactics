---
title: "impl-1 — n8n Orchestration"
subtitle: "Workflow JSON + AI scripts + SQL: 16 категорий"
kicker: 003 / 029
---

## Структура impl-1

Каждая категория содержит один и тот же набор файлов:

```
impl-1/
├── n8n-workflows/
│   ├── workflow-1-dual-tracker.json      ← webhook ingest + GA4 + YM parallel fan-out
│   ├── workflow-2-warehouse-sync.json     ← cron daily 03:00 · GA4 Data API + YM Logs → CH
│   └── workflow-3-alerting.json           ← EWMA anomaly → Slack + Telegram
├── ai-scripts/
│   ├── anomaly-detector.ts               ← EWMA baseline 14-day rolling window
│   ├── event-schema.ts                   ← DualTrackEvent type taxonomy
│   └── call-tracking-enrichment.ts       ← Calltouch → Claude Haiku 4.5 → CRM
├── scripts/
│   ├── setup.sh                          ← docker compose + migrations
│   ├── health-check.sh                   ← /health endpoints smoke test
│   └── gdpr-152fz-export.sh              ← user data export для ФЗ-152
└── sql/
    ├── 001-schema.sql                    ← ClickHouse events/sessions + PG jobs/audit
    └── 002-views.sql                     ← ClickHouse materialized views
```

## Workflow 1: Dual Tracker

Webhook endpoint → fan-out to GA4 Measurement Protocol AND YM Hits API in parallel → Redis dedup on `event_id`. Source: `01-analytics-tracking/implementations/impl-1/n8n-workflows/workflow-1-dual-tracker.json`

## Workflow 2: Warehouse Sync

Cron daily 03:00 MSK → pulls GA4 Data API + YM Logs API → ClickHouse `events` + `sessions` tables → materialized views for Grafana. Source: `01-analytics-tracking/implementations/impl-1/n8n-workflows/workflow-2-warehouse-sync.json`

## Workflow 3: Alerting

Cron every 30 min → ClickHouse delta query → EWMA baseline → anomaly severity → Slack + Telegram. Source: `01-analytics-tracking/implementations/impl-1/n8n-workflows/workflow-3-alerting.json`

## AI Script: Call Tracking Enrichment

Calltouch webhook → `call-tracking-enrichment.ts` → Claude Haiku 4.5 sentiment/intent classification → amoCRM note + lead stage update.

## Compliance (impl-1)

- ФЗ-152: Selectel Moscow RU-hosting for PostgreSQL + ClickHouse
- GDPR: GA4 Consent Mode v2 + CMP for EU users
- PII: `gdpr-152fz-export.sh` for user data export on request

## Стоимость (impl-1)

VPS Hetzner CX32 €19/mo · Calltouch ₽3,500–9,000/mo · Claude Haiku ~$2–12/mo · Roistat (optional) ₽6,000–18,000/mo. Source: `01-analytics-tracking/implementations/impl-1/README.md`
