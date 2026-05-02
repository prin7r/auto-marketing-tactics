---
title: "impl-2 Tech Stack"
subtitle: "TS/Fastify/BullMQ vs Go/chi/asynq. PostgreSQL partitioning. Redis queues."
kicker: 005 / 029
---

## 15 cats: TypeScript stack

| Layer | Choice | Why | Source |
|---|---|---|---|
| HTTP server | Fastify v5 | 2× faster than Express; built-in schema validation; first-class TS | `impl-2/README.md` |
| Job queue | BullMQ v5 | Redis-backed; worker-per-process; built-in retry/backoff/cron | `impl-2/src/index.ts` |
| Redis client | ioredis v5 | `maxRetriesPerRequest: null` for BullMQ compat | `impl-2/src/index.ts` |
| Database | PostgreSQL 16 | Range partitioning; materialized views; familiar SQL | `impl-2/README.md` |
| GA4 client | googleapis v144 | Official Google client; handles auth rotation | `impl-2/src/clients/ga4.ts` |
| YM client | axios + custom REST | No official Node SDK for YM Logs API v1 | `impl-2/src/clients/metrica.ts` |
| Validation | Zod v3 | Runtime env + body parsing; generates TS types | `impl-2/src/config.ts` |
| Logging | Pino v9 | Structured JSON; Fastify-native | `impl-2/src/lib/logger.ts` |
| Tests | Vitest v3 | ESM-native; fast; compatible with Node 22 | `impl-2/tests/*.test.ts` |

## 1 cat: Go stack (cat04 Programmatic/RTB)

Go + chi (HTTP router) + asynq (Redis-backed job queue). Chosen for low-latency bid stream requirements.

Source: `PLAN.md` · `PROGRESS.md` · `BRIEF.md`

## PostgreSQL Partitioning

PostgreSQL 16 range partitioning on 4 tables. Source: `impl-2/migrations/001_schema.sql`

| Table | Partition key | Rationale |
|---|---|---|
| `events` | by month | High insert volume; fast time-range queries |
| `insights` | by month | Rollup data; monthly refresh cycle |
| `clicks` | by month | Ad click log; time-series access pattern |
| `bids_daily` | by week | Programmatic bid data; week-level aggregation |

## BullMQ Job Queue (Redis)

- Transport: Redis 7 (`ioredis`)
- 3 named queues per category: `ga4-ingest`, `metrica-logs`, `unified-rollup`
- Self-schedule via repeatable jobs on worker startup
- Backoff: exponential + jitter (see `impl-2/src/lib/retry.ts`)
- Failed jobs: `redis-cli LRANGE bull:ga4-ingest:failed 0 -1`

## AI Routing

Claude Sonnet 4.6 in cats 08, 10, 12, 13, 15. No GPT-4, GPT-3.5, or gpt-4-turbo per project policy.

## Scaling Path

`impl-2/src/clients/click-house.ts` provides ClickHouse upgrade shim for 10M–100M events/mo tier.
