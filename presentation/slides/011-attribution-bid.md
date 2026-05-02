---
title: "Attribution & Bid Optimization"
subtitle: "ROAS/ROMI из Snowflake → корректировка ставок в реальном времени"
kicker: "011 / 029"
---

## Content

**Pipeline:** cat01 events → cat11 Snowflake (raw → dbt mart) → ROAS/ROMI per channel → bid引擎.

**4 optimization feeds:**

| Channel | Cat | Metric | Engine |
|---------|-----|--------|--------|
| Google Ads / Yandex.Direct | cat03 | ROAS | bid optimizer |
| DV360 (programmatic) | cat04 | CPM pacing | pacing controller |
| LinkedIn / Meta | cat05 | budget allocation | daily reallocator |
| Programmatic display | cat06 | CPA | CPA bid setter |

**Schedule:** Daily at 05:00 UTC — BullMQ scheduled job pulls ROAS from cat11 Snowflake mart and pushes delta to each bid engine.

---

## Notes

- cat04 uses Go + chi + asynq (low-latency bid stream); all others use TypeScript + BullMQ.
- cat11 Snowflake dbt mart is the single source of truth for ROAS/ROMI calculations.
- All bid corrections are logged to cat01 event stream for auditability.
