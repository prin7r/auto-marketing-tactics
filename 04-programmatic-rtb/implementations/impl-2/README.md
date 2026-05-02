# Programmatic RTB — impl-2: Performance-Programmatic Hybrid V12 (Go)

**Blueprint:** V12 Performance-Programmatic Hybrid — DV360 + MyTarget + TheTradeDesk  
**Tier:** Mid-market — $5 000–$50 000/month media  
**Why Go over impl-1 (n8n):** RTB workloads are latency-sensitive and concurrent. Go provides:
- Sub-millisecond bid-log ingestion via goroutines (n8n workflows have ~200ms scheduling overhead)
- `asynq` Redis-backed job queue with retries, deduplication, and priority lanes
- `pgx/v5` for connection pooling and batch upserts at 10k+ rows/second
- Native Prometheus metrics — no external plugin required
- Single compiled binary, ~15 MB Docker image (n8n image: ~800 MB)
- HTTP server with graceful shutdown and health-check endpoints

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     cmd/api  (chi HTTP server)                       │
│   POST /lineitems         GET /pacing/daily                          │
│   POST /creatives/upload  POST /creatives/approve                    │
│   POST /creatives/erid    GET /health   GET /metrics                 │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ enqueues jobs
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     Redis  (asynq queue)                             │
│   queue:dv360_sync    queue:mytarget_sync    queue:ttd_sync          │
│   queue:pacing_monitor  queue:fraud_guard                            │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ dequeues jobs
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  cmd/worker  (asynq worker pool)                     │
│   dv360_sync      → pulls LineItem/IO reports via google API v3      │
│   mytarget_sync   → polls statistics/day endpoint                    │
│   ttd_sync        → ReportTemplate → generate → download CSV         │
│   pacing_monitor  → checks pace every 15 min; pauses overdelivered   │
│   fraud_guard     → IAS/DV/Moat fraud rate check per campaign        │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
          PostgreSQL 16            Prometheus
          (line_items,             /metrics
           creatives,
           bids_daily partitioned,
           pacing_events,
           fraud_flags)
```

---

## Trade-offs vs impl-1 (n8n)

| Dimension | impl-1 (n8n) | impl-2 (Go) |
|-----------|-------------|-------------|
| Latency | ~200ms job scheduling | <5ms HTTP + goroutine |
| Throughput | ~500 workflow runs/hour | 50k+ API calls/hour |
| Bid-log ingestion | ClickHouse + n8n | pgx batch upserts to `bids_daily` (partitioned) |
| Observability | Grafana manual import | Native Prometheus + auto-scraped |
| Docker image | ~800 MB | ~15 MB |
| Deploy | n8n credential UI | `.env` + `docker compose up` |
| Code review | JSON workflow blobs | Typed Go — PR-friendly |
| Horizontal scale | n8n replicas (license cost) | Stateless Go replicas (free) |
| Cold start | ~30s | ~200ms |

---

## OpenRTB 2.5 Note

DV360 and TheTradeDesk wire protocols follow **OpenRTB 2.5 / 3.0**. This service is an *above-the-exchange* orchestration layer: it calls DSP management APIs (DV360 Display Video v3, TTD v3), not the real-time bid endpoints. Bid-stream logs (SSP impression feeds) would be loaded into `bids_daily` via a separate ingestion pipeline (Kafka → pgx COPY). The `bids_daily` table is partitioned by `bid_date` for efficient weekly rollup queries.

---

## ФЗ-38 ERID (Russian RF Creatives)

Russian Federal Law 38-FZ requires each advertising creative distributed in the Russian Federation to carry an **ERID** (electronic registration identifier) issued by Roskomnadzor via the ОРД (Operator of Digital Advertising) registry. This implementation:

1. Exposes `POST /creatives/erid` to register creative metadata with the ОРД API and receive an ERID token.
2. Stores ERID alongside creative records in `creatives.erid_token`.
3. The `creatives/approve` endpoint rejects MyTarget-bound creatives without a valid ERID.
4. Audit trail in `pacing_events` with `event_type = 'erid_registered'`.

---

## 2026 Pricing

### DSP Floor Spend

| DSP | Minimum / Month | Notes |
|-----|----------------|-------|
| DV360 | $500/line item | Via Google partner or agency seat (~$500+/mo seat fee) |
| MyTarget (VK Ads) | ₽3 000 (~$33) | Self-serve deposit minimum; no formal floor |
| TheTradeDesk | $10 000 recommended | Below threshold = no dedicated account manager |

### Infrastructure (monthly)

| Item | Cost |
|------|------|
| VPS (4 vCPU, 8 GB) for Go binary | $20–40 |
| PostgreSQL 16 managed (Supabase/Render) | $25–50 |
| Redis managed (Upstash) | $0–20 |
| Prometheus + Grafana Cloud | $0–30 |
| **Total tooling** | **$45–140/month** |

vs impl-1: n8n Cloud Business $50/mo + ClickHouse $150–400/mo + Redis $30 = $230–480/mo

---

## Quick Start

```bash
cp .env.example .env
# fill in credentials

docker compose up -d

# run migrations
docker compose exec app ./api migrate

# API
curl http://localhost:8080/health
curl http://localhost:8080/metrics
curl -X POST http://localhost:8080/lineitems \
  -H 'Content-Type: application/json' \
  -d '{"name":"Q2-Brand","dsps":["dv360","mytarget"],"budget_usd":5000,"start_date":"2026-05-01","end_date":"2026-05-31"}'
```

---

## Deploy (Production)

```bash
# Build
docker build -t rtb-api:latest .

# Kubernetes / Coolify / Fly.io
# Set env vars from .env.example
# Expose :8080 (API) and :9090 (Prometheus) internally

# Worker runs as separate deployment
docker run -e ... rtb-api:latest ./worker
```

---

## Directory Layout

```
impl-2/
├── README.md
├── go.mod
├── go.sum
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── cmd/
│   ├── api/main.go              # chi HTTP server + graceful shutdown
│   └── worker/main.go           # asynq worker pool
├── internal/
│   ├── config/config.go         # env parsing via envconfig
│   ├── http/
│   │   ├── routes.go            # chi route registration
│   │   └── handlers/
│   │       ├── lineitems.go     # POST /lineitems, GET /lineitems/:id
│   │       ├── pacing.go        # GET /pacing/daily
│   │       ├── creatives.go     # POST /creatives/upload|approve|erid
│   │       └── health.go        # GET /health
│   ├── workers/
│   │   ├── dv360_sync.go        # DV360 LineItem/IO report puller
│   │   ├── mytarget_sync.go     # MyTarget stats poller
│   │   ├── ttd_sync.go          # TTD ReportTemplate pipeline
│   │   ├── pacing_monitor.go    # 15-min pacing enforcer
│   │   └── fraud_guard.go       # IAS/DV/Moat fraud checker
│   ├── clients/
│   │   ├── dv360/client.go      # OAuth2 + displayvideo/v3
│   │   ├── mytarget/client.go   # REST bearer token wrapper
│   │   └── ttd/client.go        # TTD API v3 client
│   ├── db/
│   │   ├── db.go                # pgx pool init
│   │   └── migrate.go           # embed + golang-migrate
│   └── metrics/metrics.go       # Prometheus counters/histograms
├── migrations/
│   ├── 001_schema.up.sql
│   ├── 001_schema.down.sql
│   └── 002_views.up.sql
└── tests/
    ├── dv360_client_test.go
    ├── pacing_test.go
    └── ttd_report_test.go
```
