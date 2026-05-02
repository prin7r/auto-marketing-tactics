---
title: System Overview
subtitle: 16 категорий. 3 волны имплементации. 544 файла.
kicker: 001 / 029
---

## Что это

Технический отчёт по имплементации Auto-Marketing-Tactics — программы из 16 тактических маркетинговых категорий.

## 3 волны

| Волна | Стек | Категорий | Статус |
|---|---|---|---|
| **Wave 1** | n8n workflows + AI scripts + SQL | 16 / 16 | реализовано |
| **Wave 2** | TypeScript + Fastify + BullMQ | 15 / 16 | реализовано |
| **Wave 3** | Hybrid (native + n8n) | future | в планах |

## 16 категорий

`cat01` Analytics Tracking · `cat02` SEO · `cat03` PPC/Contextual · `cat04` Programmatic/RTB · `cat05` Social Targeting · `cat06` Retargeting/Performance · `cat07` Intent/ABM Data · `cat08` Content Marketing · `cat09` Email/SMS/Messengers · `cat10` PR/Media · `cat11` CRM/Orchestration/BI · `cat12` Thought Leadership · `cat13` SMM · `cat14` Affiliate/Referral · `cat15` Reputation/Reviews · `cat16` ABM/EBM/Personalization

## 544 файла: расклад

- `impl-1/` — 3 n8n workflow JSON + AI scripts + SQL: `01-analytics-tracking/implementations/impl-1/{n8n-workflows/*.json,ai-scripts/*.ts,sql/*.sql}`
- `impl-2/` — TypeScript: `*/implementations/impl-2/src/workers/*.worker.ts` (3 BullMQ воркера) + routes + clients + lib + migrations + tests
- `impl-2 Go` — cat04 Programmatic/RTB: Go + chi + asynq (real-time bid stream, low-latency требования)

## Данные

PostgreSQL 16 partitioning: `events`, `insights`, `clicks`, `bids_daily` — by month/quarter/week. BullMQ (ioredis) job queues. Snowflake для cat11 (warehouse-first).

## Compliance

ФЗ-38 ERID gates (cats 03,05,10,14) · ФЗ-152 PII hashing (all cats) · Gmail/Yahoo Feb 2024 (cat09) · GDPR/CCPA
