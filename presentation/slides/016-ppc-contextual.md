---
title: "PPC & Contextual — Multi-Platform Ad Stack"
subtitle: "Google Ads + Яндекс.Директ + ERID gate → 4 BullMQ workers"
kicker: "016 / 029"
---

## Content

**Google Ads** — OAuth2 via `googleapis` v144; exponential backoff on 429.

**Яндекс.Директ** — async report polling (create → poll every 60s → download; up to 30 attempts per report).

**ФЗ-38 ERID hard gate** in `routes/erid.ts`:
- Returns HTTP 403 if `utm_medium` is `ppc`, `cpc`, or `paidsearch` and ERID is absent
- Applies to cats 03, 05, 10, 14

**4 BullMQ workers:**
- `ads-sync` — Google Ads + Яндекс.Директ daily delta
- `erid-validator` — `routes/erid.ts` enforcement
- `budget-pacer` — daily spend pacing against cap
- `conversion-uploader` — Enhanced Conversions API upload

## References

- `cat03-ppc/implementations/impl-2/src/routes/erid.ts`
- `cat03-ppc/implementations/impl-2/src/workers/ads-sync.ts`
- `cat03-ppc/implementations/impl-2/src/workers/budget-pacer.ts`
- `cat03-ppc/implementations/impl-2/src/workers/conversion-uploader.ts`
