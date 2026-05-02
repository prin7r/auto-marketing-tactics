---
title: "Retargeting & Performance — Cross-Channel Catalog Fan-Out"
subtitle: "catalog-sync → Meta Catalog / Google Merchant / Criteo / Yandex YML / Admitad"
kicker: "019 / 029"
---

## Content

**catalog-sync worker** fans out to 5 platforms:
- Meta Catalog API
- Google Merchant Center
- Criteo MAPI
- Yandex YML feed
- Admitad Product API

**CAPI dispatcher:**
- ФЗ-152 in-memory SHA-256 hashing
- No raw PII sent to Meta Conversions API

**CPA reconciler:**
- HMAC verification on conversion events
- Rejects unverifiable conversions silently

**PostgreSQL partitioning:** `pg_partman` weekly on `product_feed_events`, `conversion_log`

## References

- `cat10-retargeting/implementations/impl-2/src/workers/catalog-sync.ts`
- `cat10-retargeting/implementations/impl-2/src/lib/capi-dispatcher.ts`
- `cat10-retargeting/implementations/impl-2/src/lib/cpa-reconciler.ts`
- `cat10-retargeting/implementations/impl-2/schema/partman-setup.sql`
