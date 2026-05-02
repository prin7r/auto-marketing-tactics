---
title: "Shared Infrastructure"
subtitle: "4 кросс-категорийных модуля: ERID, PII, sentiment, fraud"
kicker: "013 / 029"
---

## Content

**DRY principle:** One shared module, not replicated per category.

| Module | Law / Standard | Categories | Tech |
|--------|----------------|------------|------|
| ERID gate | ФЗ-38 ОРД | cats 03, 05, 10, 12, 14, 15 | registration check + token injection |
| PII hasher | ФЗ-152 / GDPR / CCPA | all touching email/phone/IP | HMAC-SHA256, keyed per tenant |
| Sentiment classifier | — | cats 10, 13, 15 | RU + EN dual-model classifier |
| Fraud scorer | — | cat14 + adaptable cat03 | 8-signal heuristic engine |

**ERID gate:** Intercepts all outbound ad creative and tracking URLs; injects ФЗ-38 ERID token only after ОРД registration is confirmed in the registry.

**PII hasher:** Module-level `hashPII(value, tenantKey)` — replaces raw PII at ingestion; downstream cats never see email/phone/IP in plaintext.

**Sentiment:** Trained on RU + EN review and social data; outputs `positive / neutral / negative` per item; feeds cat15 reputation dashboard.

**Fraud scorer:** 8 heuristic signals (IP velocity, device fingerprint, click-to-conversion gap, etc.); score 0–100 fed to cat14 affiliate payouts and cat03 bid decisions.

---

## Notes

- All 4 shared modules are implemented once in `core/shared/` and imported by each category — zero replication.
- PII hasher uses per-tenant HMAC keys resolved from the SecretStore API.
- Fraud scorer is configurable per category: cat14 uses full payout blocking; cat03 uses score as bid adjustment signal.
