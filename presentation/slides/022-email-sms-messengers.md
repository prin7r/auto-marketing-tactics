---
title: "Email, SMS & Messengers — Geo-Routed Multi-Platform Dispatcher"
subtitle: "Customer.io + Unisender + Mindbox. Gmail/Yahoo 2024 compliance. ERID suffix."
kicker: 022 / 029
---

## Platform Triad

**Customer.io** — global / EU / APAC. Transactional + broadcast. API-driven; no CSV upload. Source: `09-email-sms-messengers/implementations/impl-2/src/clients/customerio.ts`

**Unisender** (RU/CIS email + SMS) — legacy domestic market leader. REST API v3; supports Cyrillic sender names. Source: `09-email-sms-messengers/implementations/impl-2/src/clients/unisender.ts`

**Mindbox** (RU retail/loyalty) — ROPO (online/offline merge), loyalty segments, push notifications. Source: `09-email-sms-messengers/implementations/impl-2/src/clients/mindbox.ts`

## Broadcast Dispatcher

- `concurrency = 20` (parallel platform workers)
- `queue TTL = 24h` (retry window before dead-letter)
- `retry: 3× exponential backoff` — 1 min / 5 min / 15 min
- `geo_market` routing key selects platform at queue level
- Source: `09-email-sms-messengers/implementations/impl-2/src/workers/broadcast-dispatcher.worker.ts`

## Gmail / Yahoo February 2024

Postmaster tools checklist (mandatory for >5,000 recipients):

- SPF + DKIM + DMARC on sending domain
- One-click unsubscribe in every transactional email
- List-Unsubscribe + List-Unsubscribe-Post headers
- Spam complaints target: <0.1%

Source: `09-email-sms-messengers/implementations/impl-2/src/handlers/email-compliance.handler.ts`

## Russian Compliance

**ФЗ-152** — consent_events table: every opt-in logged with timestamp + source + preference_id. Opt-out processed within 1 minute. Source: `09-email-sms-messengers/implementations/impl-2/migrations/002_consent.sql`

**ERID suffix** — paid campaign emails get `?erid=[ID]` query param on all tracked links (required for ФЗ-38 reporting). Source: `09-email-sms-messengers/implementations/impl-2/src/lib/erid-suffix.ts`
