---
title: "Lead-to-Revenue Process"
subtitle: "От сигнала интента до атрибуции ROAS"
kicker: "009 / 029"
---

## Content

**6-step pipeline:**

1. **Intent signal** — cat07 ABM + intent monitoring (Cognism, Apollo).
2. **ICP scoring + enrichment** — firmographic scoring → qualified leads (Clearbit, Enrichment API).
3. **Multi-channel outbound** — cat09 email (Gmail/Yahoo 2024) + cat05 LinkedIn/Meta.
4. **Landing personalization** — cat16 Statsig / GrowthBook A/B → 1:1 page variant.
5. **Conversion** — cat06 programmatic + cat01 click/lead event capture.
6. **Attribution** — cat11 Snowflake dbt mart → ROAS/ROMI per channel → budget reallocation.

**Feedback loop:** Step 6 routes budget delta back to steps 3 and 4 in real time.

---

## Notes

- cat09 (email) requires Gmail/Yahoo February 2024 compliance: SPF/DKIM/DMARC mandatory.
- cat16 uses feature flags (Statsig) for personalized landing pages per ICP segment.
- Daily attribution refresh at 05:00 UTC via BullMQ scheduled jobs.
