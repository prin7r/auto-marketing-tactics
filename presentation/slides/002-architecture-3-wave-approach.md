---
title: "Architecture: 3-Wave Approach"
subtitle: Эволюция имплементации от n8n к native-микросервисам
kicker: 002 / 029
---

## Зачем 3 волны

Не все категории одинаковы. Programmatic/RTB (cat04) требует sub-10ms latency; cat11 — warehouse-first Snowflake. Подход wave-by-wave позволяет выбрать правильный стек под каждую категорию без переписывания всего.

## Wave 1: n8n Orchestration

**Когда выбирать:** нетехническая команда, быстрый прототип, 400+ встроенных интеграций.

**Ограничения:** JSON-воркфлоу не версионируются как код; GUI-оркестрация хуже масштабируется; нет typed API.

Структура: `*/implementations/impl-1/{n8n-workflows/*.json,ai-scripts/*.ts,sql/*.sql,scripts/*}`

## Wave 2: Native Microservices

**Когда выбирать:** полный code ownership, custom dedup/merge, CI/CD, TypeScript-команда.

**Две реализации:**
- 15 cats: TypeScript + Fastify v5 + BullMQ v5 + PostgreSQL 16
- cat04 (Programmatic/RTB): Go + chi + asynq — выбран из-за low-latency bid stream

Структура: `*/implementations/impl-2/{src/{workers,routes,clients,lib},migrations/,tests/}`

## Wave 3: Hybrid (future)

Лучшее из обоих миров: native workers для высоконагруженных pipeline; n8n для визуальной оркестрации non-technical ops. Shared BullMQ / asynq Redis transport layer.

## Файловая эволюция

| | impl-1 (n8n) | impl-2 (TS) | impl-2 (Go) |
|---|---|---|---|
| Orchestration | JSON workflow files | TypeScript modules | Go packages |
| Workers | n8n workflow nodes | BullMQ v5 (ioredis) | asynq (Redis) |
| HTTP | n8n webhooks | Fastify v5 | chi router |
| DB | ClickHouse + PostgreSQL | PostgreSQL 16 | PostgreSQL 16 |
| Config | `.env` + n8n credentials | Zod env schema | Viper |
| Tests | manual | Vitest v3 | testing package |
