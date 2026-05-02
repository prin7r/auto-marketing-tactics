---
title: "Analytics & Tracking — Dual-Stack Architecture"
subtitle: "Яндекс.Метрика + GA4 → BullMQ → PostgreSQL partitioned"
kicker: "014 / 029"
---

## Content

**GA4 Measurement Protocol + Яндекс.Метрика dual-stack.**

**3 BullMQ workers:**
- `ga4-ingest` — GA4 Measurement Protocol batch events
- `metrica-logs` — Яндекс.Метрика Logs API stream
- `unified-rollup` — merged hourly rollup into insights

**PostgreSQL partitioned monthly:**
- `events` — raw event stream
- `insights` — aggregated sessions + conversions
- `clicks` — ad click attribution

**Weekly partition:** `bids_daily`

**ФЗ-152 compliance:**
- HMAC-SHA256 on `client_id_hash` before write
- PII never written raw to any table

## References

- `cat01-analytics/implementations/impl-2/src/workers/ga4-ingest.ts`
- `cat01-analytics/implementations/impl-2/src/workers/metrica-logs.ts`
- `cat01-analytics/implementations/impl-2/src/workers/unified-rollup.ts`
- `cat01-analytics/implementations/impl-2/schema/partitioned-events.sql`
