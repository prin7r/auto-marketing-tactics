---
title: "Data Flow Architecture"
subtitle: "Аналитика → интеллект → активация → атрибуция"
kicker: "008 / 029"
---

## Content

**Hub:** cat01 — analytics events as universal ingestion bus.
**Brain:** cat11 Snowflake — raw → dbt mart → ROAS/ROMI per channel.
**Intelligence layer:** cat07 — intent signals + ABM firmographics.

**4 architectural patterns:**

1. **Analytics fan-out** — cat01 broadcasts to cat06, cat04, cat05, cat11.
2. **Enrichment pipeline** — cat07 enriches intent → cat11 Snowflake mart.
3. **Content factory** — cat08 generates content → distributes to cat12, cat13, cat09, cat15.
4. **Attribution loop** — cat11 ROAS feeds back to cat03, cat04, cat05, cat06 bid/CPA engines.

---

## Notes

- cat01 uses PostgreSQL partitioned tables (events/insights/clicks/bids_daily by month/quarter/week).
- cat11 is Snowflake warehouse-first — not PostgreSQL — chosen for its dbt + SQL-native analytics.
- BullMQ workers run 3+ per category, graceful shutdown, Redis-backed.
