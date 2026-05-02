---
title: "impl-2 — Native Microservices"
subtitle: "TypeScript + Fastify + BullMQ. Docker compose. Workers pattern."
kicker: 004 / 029
---

## Source: cat01 Analytics Tracking impl-2

Все данные взяты из `01-analytics-tracking/implementations/impl-2/`.

## src/index.ts — Fastify Bootstrap

Starts HTTP server on `PORT`, starts 3 BullMQ workers, handles graceful shutdown on `SIGTERM`/`SIGINT`. Full source: `impl-2/src/index.ts`

```typescript
const app = Fastify({ logger: false, trustProxy: true });
// ...
const workers: Worker[] = [
  startGA4IngestWorker(db, redis),
  startMetricaLogsWorker(db, redis),
  startUnifiedRollupWorker(db, redis),
];
// Graceful shutdown: close app → close workers → quit redis → end db pool
```

## 3 BullMQ Workers

### ga4-ingest Worker (daily 03:00)
GA4 Data API → `ga4_daily_rollup` table. Source: `impl-2/src/workers/ga4-ingest.worker.ts`

### metrica-logs Worker (daily 03:30)
YM Logs API: create export → poll → download → cleanup. PII scrub: `SHA-256 HMAC` before DB write → `metrica_logs` (no raw client_id). Source: `impl-2/src/workers/metrica-logs.worker.ts`

### unified-rollup Worker (daily 05:00)
JOIN `ga4_daily_rollup` + `metrica_logs`. Dedup on `(source, medium, campaign)`. → `unified_sessions`. Source: `impl-2/src/workers/unified-rollup.worker.ts`

## REST API (Fastify routes)

- `POST /events` — ingest + fan-out (GA4 MP + YM Hits + PG) + Redis dedup
- `GET /reports/funnel` — from `v_funnel_daily` materialized view
- `GET /reports/sources` — first/last-touch attribution
- `GET /reports/cohort` — from `cohorts` table
- `GET /health` — shallow liveness
- `GET /ready` — deep readiness (PG + Redis + credentials)

## Docker Compose Architecture

Single `docker-compose.yml` для всех 15 TS-категорий. PostgreSQL 16 + Redis 7 + app + workers.

Источник: `01-analytics-tracking/implementations/impl-2/docker-compose.yml` · `impl-2/Dockerfile` · `impl-2/package.json` · `impl-2/tsconfig.json`

## Unit Tests

3+ теста на категорию. Source: `impl-2/tests/ga4-client.test.ts` · `impl-2/tests/metrica-logs.test.ts` · `impl-2/tests/unified-rollup.test.ts`

## Scaling Path

| Traffic | Action |
|---|---|
| &lt;1M events/mo | single-node (current) |
| 1M–10M | read replica + `pg_partman` |
| 10M–100M | ClickHouse upgrade path (`src/clients/click-house.ts`) |
| &gt;100M | Kafka + ClickHouse Cloud |
