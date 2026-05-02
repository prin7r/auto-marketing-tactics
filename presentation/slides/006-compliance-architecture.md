---
title: Compliance Architecture
subtitle: "ФЗ-38 ERID · ФЗ-152 PII · Gmail/Yahoo 2024 · GDPR/CCPA"
kicker: 006 / 029
---

## ФЗ-38 ERID Gates (Russian Advertising Law)

ERID (Electronic Resource Identifier) — обязательный идентификатор рекламы в РФ (152-ФЗ + 347-ФЗ). ERID gates активированы для категорий:

| Категория | Файл | Gate trigger |
|---|---|---|
| cat03 PPC/Contextual | `03-ppc-contextual/implementations/impl-2/src/` | все paid search события |
| cat05 Social Targeting | `05-social-targeting/implementations/impl-2/src/` | все target-события |
| cat10 PR/Media | `10-pr-media/implementations/impl-2/src/` | sponsored content |
| cat14 Affiliate/Referral | `14-affiliate-referral/implementations/impl-2/src/` | affiliate link clicks |

ERID записывается в `events.erid` и передаётся в GA4/YM как custom dimension.

## ФЗ-152 PII Hashing

Все персональные данные российских пользователей (email, phone, client_id) **никогда не записываются в raw-виде** в PostgreSQL.

`metrica-logs` worker: `client_id_hash = HMAC-SHA256(rawClientId, PII_HASH_SALT)`. Salt — env var `PII_HASH_SALT` (≥16 chars, ideally 64). Source: `01-analytics-tracking/implementations/impl-2/src/workers/metrica-logs.worker.ts`

Хостинг: RU-серверы (Yandex Cloud Moscow / Selectel / DataLine) для PostgreSQL + ClickHouse, где хранятся данные российских пользователей.

GA4 процессу behavioral data (не-PII) на инфраструктуре Google — приемлемо по текущей позиции Роскомнадзора (апрель 2026).

## Gmail/Yahoo February 2024

Требования к массовым рассылкам (актуально для cat09 Email/SMS/Messengers):

- SPF + DKIM + DMARC на домене отправителя
- Working one-click unsubscribe во всех письмах
- List-unsubscribe header
- Target: &lt;0.1% spam complaints rate
- Двухфакторный process для postmaster tools

Source: `09-email-sms-messengers/implementations/impl-2/` — email delivery compliance checks.

## GDPR / CCPA

- **GDPR**: GA4 Consent Mode v2 + CMP (Cookiebot или OneTrust) для EU users. Не отправлять hashed PII в GA4 Measurement Protocol без explicit consent.
- **CCPA**: Калифорнийские пользователи — возможность opt-out из sale данных. Соответствующие webhook endpoints.
- **Data export**: `scripts/gdpr-152fz-export.sh` (impl-1) — JSON-экспорт всех событий по user_id из ClickHouse + PostgreSQL.

## ERID + PII: Shared Architecture

```
ФЗ-38 ERID gate (cat03,05,10,14)
  └─→ events.erid column
  └─→ GA4 custom dimension: customEvent:erid

ФЗ-152 PII scrubbing (all cats)
  └─→ HMAC-SHA256(rawClientId, PII_HASH_SALT)
  └─→ metrica_logs (scrubbed only, no raw client_id)
  └─→ RU hosting: Selectel Moscow / Yandex Cloud

GDPR/CCPA
  └─→ Consent Mode v2 + CMP
  └─→ scripts/gdpr-152fz-export.sh
```
