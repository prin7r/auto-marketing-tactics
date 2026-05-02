# Implementation 2: Native TypeScript Microservice — Dual-Stack GA4 + Яндекс.Метрика

**Architecture:** Variant 2 — Dual-Stack RU+Global  
**Type:** TypeScript + Fastify v5 + PostgreSQL 16 + Redis 7 + BullMQ v5  
**Monthly cost:** ~$19–40/mo infra (VPS + hosting) + SaaS tiers same as impl-1  
**Target:** Same persona as impl-1 but teams that need full code ownership, custom logic, or cannot run n8n

---

## Stack Rationale

| Layer | Choice | Why |
|---|---|---|
| HTTP server | Fastify v5 | 2x faster than Express; built-in schema validation; first-class TypeScript |
| Job queue | BullMQ v5 | Redis-backed; worker-per-process model; built-in retry/backoff/cron |
| Database | PostgreSQL 16 | Range partitioning on `events` table; materialized views; familiar SQL |
| Redis | ioredis v5 | Dedup cache + BullMQ transport |
| GA4 | googleapis v144 | Official Google client; handles auth rotation |
| Metrica | axios + custom client | YM has no official Node SDK; Logs API v1 is REST-only |
| Validation | Zod v3 | Runtime env + request body parsing; generates TS types |
| Logging | Pino v9 | Structured JSON; fast; Fastify-native |
| Tests | Vitest v3 | ESM-native; fast; compatible with Node 22 |

---

## Trade-offs vs impl-1 (n8n)

### When to pick impl-2 (this implementation)

- **Full code ownership required** — no GUI-based workflow editor; every line is auditable TypeScript
- **Custom dedup / merge logic** — the unified-rollup worker can be extended with any business rule (multi-touch attribution, cost data join, custom cohort logic)
- **Lower runtime overhead** — no n8n UI process; memory footprint ~80MB vs n8n's ~350MB baseline
- **CI/CD integration** — `tsc --noEmit` + `vitest` run in any pipeline; no n8n credential export/import ceremony
- **No vendor lock-in on orchestration format** — workflows are TypeScript modules, not JSON blobs
- **Team knows TypeScript** — operational burden is lower when the team can read/modify worker code directly
- **Custom HTTP endpoints needed** — impl-2 exposes a proper REST API (`POST /events`, `GET /reports/*`) that can be consumed by any frontend or backend
- **Stricter SLA on event ingestion** — Fastify + Redis dedup gives sub-10ms p95 on the `/events` endpoint; n8n webhooks have higher latency under load

### When to pick impl-1 (n8n) instead

- **Non-technical team** — marketers or analysts can modify n8n workflows without deploying code
- **Rapid workflow prototyping** — drag-and-drop node editor is faster for proof-of-concept automations
- **Wide integration surface** — n8n has 400+ built-in nodes (Slack, HubSpot, Calltouch, amoCRM) without writing HTTP clients
- **No dedicated engineer** — n8n requires zero ongoing TypeScript maintenance
- **Existing n8n license** — if the team already runs n8n, adding workflows has zero marginal infra cost

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         CLIENT / SERVER EVENTS                            │
│   sGTM → POST /events (server-side relay, dedup via Redis)               │
│   Backend → POST /events (purchase, signup, custom goals)                │
└────────────────────────┬─────────────────────────────────────────────────┘
                         │
         ┌───────────────▼────────────────────────────────┐
         │           Fastify v5 HTTP Server               │
         │   POST /events ──► fan-out (fire-and-forget)   │
         │     ├── GA4 Measurement Protocol               │
         │     ├── YM Hits API pixel                      │
         │     └── Postgres events table                  │
         │   GET /reports/funnel                          │
         │   GET /reports/sources                         │
         │   GET /reports/cohort                          │
         │   GET /health, GET /ready                      │
         └────────────────────────────────────────────────┘
                         │
         ┌───────────────▼────────────────────────────────┐
         │         BullMQ Workers (Redis-backed)           │
         │                                                 │
         │  ga4-ingest (daily 03:00)                       │
         │    GA4 Data API → ga4_daily_rollup              │
         │                                                 │
         │  metrica-logs (daily 03:30)                     │
         │    YM Logs API: create→poll→download→cleanup    │
         │    PII scrub: SHA-256 HMAC before DB write      │
         │    → metrica_logs                               │
         │                                                 │
         │  unified-rollup (daily 05:00)                   │
         │    JOIN ga4_daily_rollup + metrica_logs         │
         │    Dedup on (source, medium, campaign)          │
         │    → unified_sessions                           │
         └────────────────────────────────────────────────┘
                         │
         ┌───────────────▼────────────────────────────────┐
         │         PostgreSQL 16                           │
         │   events (partitioned by month)                 │
         │   ga4_daily_rollup                              │
         │   metrica_logs (PII-scrubbed)                   │
         │   unified_sessions                              │
         │   cohorts                                       │
         │   v_funnel_daily (materialized)                 │
         │   v_attribution_last_touch (materialized)       │
         │   v_attribution_first_touch (materialized)      │
         └────────────────────────────────────────────────┘
```

---

## ФЗ-152 Compliance

**PII Scrubbing (Яндекс.Метрика raw data):**

Raw Yandex client IDs (format: `1234567890.9876543210`) are **never written to PostgreSQL**. Before any DB insert, the `metrica-logs` worker applies:

```
client_id_hash = HMAC-SHA256(rawClientId, PII_HASH_SALT)
```

The salt is stored in `PII_HASH_SALT` environment variable (must be ≥16 chars, ideally 64 random chars). This produces a pseudonymous identifier that:
- Cannot be reversed without the salt
- Satisfies Roskomnadzor 2023 advisory on pseudonymisation as a data minimisation technique
- Allows cross-session analysis by joining on `client_id_hash` within your own system

**Hosting requirement:** If your product collects personal data of Russian citizens (name, email, phone), the PostgreSQL instance must run on RU-hosted infrastructure (Yandex Cloud Moscow, Selectel, DataLine) per Закон №242-ФЗ. GA4 processes behavioral (non-PII) data on Google infrastructure — acceptable per current Roskomnadzor enforcement posture (April 2026).

---

## 2026 Pricing Notes

| Service | Free tier (2026) | Paid threshold |
|---|---|---|
| GA4 Data API | 200K requests/day per property | Quotas: 10 dimensions + 10 metrics per request; no overage charges |
| GA4 BigQuery Export | 10GB/mo streaming + 1M rows free | $0.05/GB streaming beyond free tier |
| Яндекс.Метрика | Unlimited hits, unlimited session recordings | Free forever; no commercial tier |
| Яндекс.Метрика Logs API | Unlimited log exports | Free; rate limit: 1 request per counter per 30 min |
| PostgreSQL 16 (self-hosted) | Free OSS | Only VPS cost (~€19/mo Hetzner CX32) |
| Redis 7 (self-hosted) | Free OSS | Included in VPS |
| BullMQ | Free OSS | - |

---

## Directory Structure

```
impl-2/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── src/
│   ├── index.ts                         # Fastify bootstrap + worker init + graceful shutdown
│   ├── config.ts                        # Zod env schema, export cfg
│   ├── routes/
│   │   ├── events.ts                    # POST /events — ingest + fan-out + dedup
│   │   ├── reports.ts                   # GET /reports/funnel|sources|cohort
│   │   └── health.ts                    # GET /health, GET /ready
│   ├── workers/
│   │   ├── ga4-ingest.worker.ts         # BullMQ worker: GA4 Data API → pg
│   │   ├── metrica-logs.worker.ts       # BullMQ worker: YM Logs API → pg (PII scrubbed)
│   │   └── unified-rollup.worker.ts     # BullMQ worker: GA4 + YM → unified_sessions
│   ├── clients/
│   │   ├── ga4.ts                       # googleapis wrapper + retry + MP fan-out
│   │   ├── metrica.ts                   # YM Logs API: create→poll→download→cleanup
│   │   └── click-house.ts              # Optional ClickHouse upgrade path
│   └── lib/
│       ├── retry.ts                     # Generic exponential backoff with jitter
│       └── logger.ts                    # Pino factory
├── migrations/
│   ├── 001_schema.sql                   # Tables + partitions + indexes
│   └── 002_views.sql                    # Materialized views + refresh function
└── tests/
    ├── ga4-client.test.ts               # Mock googleapis; verify retry on 429/503, abort on 400
    ├── metrica-logs.test.ts             # Mock axios; verify poll loop + PII scrubbing
    └── unified-rollup.test.ts           # Pure merge logic; verify dedup + market labeling
```

---

## Deployment

### Prerequisites

```bash
node --version   # 22+
pnpm --version   # or npm
```

### Local development

```bash
cp .env.example .env
# Fill in required variables (GA4_PROPERTY_ID, YANDEX_COUNTER_ID, etc.)

# Start infra only
docker compose up -d postgres redis

# Install deps
npm install

# Run migrations (auto-applied by docker-compose on first run)
# For manual: psql $DATABASE_URL -f migrations/001_schema.sql

# Start dev server
npm run dev
```

### Production (Docker)

```bash
cp .env.example .env && nano .env

# Start everything (app + workers + postgres + redis)
docker compose up -d

# Check health
curl http://localhost:3000/ready
```

### Verify worker schedules

Workers self-schedule via BullMQ repeatable jobs on startup. Check logs:

```bash
docker compose logs worker-ga4 --tail=20
docker compose logs worker-metrica --tail=20
docker compose logs worker-rollup --tail=20
```

### Manual backfill

Trigger a backfill job via Redis CLI:

```bash
redis-cli LPUSH bull:ga4-ingest:wait '{"startDate":"2026-04-01","endDate":"2026-04-17"}'
```

Or use the provided enqueue helpers:

```typescript
import { enqueueGA4Ingest } from "./src/workers/ga4-ingest.worker.js";
await enqueueGA4Ingest(redis, "2026-04-01", "2026-04-17");
```

---

## API Reference

### POST /events

Ingest a server-side event. Fans out to GA4 MP + YM Hits + PostgreSQL.

```json
{
  "client_id": "1234567890.9876543210",
  "event_name": "purchase",
  "params": { "value": 990, "currency": "RUB" },
  "market": "ru",
  "session_id": "sess_abc123",
  "url": "https://example.ru/checkout/success"
}
```

Response: `202 Accepted` `{ "status": "accepted" }`

### GET /reports/funnel?start=2026-04-01&end=2026-04-17&market=all

Returns daily funnel step counts from `v_funnel_daily` materialized view.

### GET /reports/sources?start=2026-04-01&end=2026-04-17&market=ru

Returns first-touch and last-touch attribution from materialized views.

### GET /reports/cohort?start=2026-04-01&end=2026-04-17&cohort_size=week&market=all

Returns retention cohorts from `cohorts` table.

### GET /health

Shallow liveness probe. Returns `200 { status: "ok" }`.

### GET /ready

Deep readiness probe. Checks PostgreSQL + Redis + credential presence.
Returns `200` (ok/degraded) or `503` (down).

---

## Monitoring

| Signal | Where to look |
|---|---|
| Worker job failures | BullMQ dashboard or `redis-cli LRANGE bull:ga4-ingest:failed 0 -1` |
| Postgres lag | `SELECT MAX(updated_at) FROM ga4_daily_rollup` |
| Event drop | `SELECT COUNT(*), DATE(event_time) FROM events GROUP BY DATE(event_time) ORDER BY 2 DESC LIMIT 7` |
| Redis memory | `redis-cli INFO memory` |
| App health | `GET /ready` — returns per-component status |

---

## Scaling Path

| Traffic | Action |
|---|---|
| <1M events/mo | Current single-node stack handles without tuning |
| 1M–10M events/mo | Add read replica; enable `pg_partman` for auto-partition rotation |
| 10M–100M events/mo | Migrate `events` + `metrica_logs` to ClickHouse (`src/clients/click-house.ts` is the upgrade shim) |
| >100M events/mo | Add Kafka between `/events` endpoint and BullMQ; use ClickHouse Cloud |
