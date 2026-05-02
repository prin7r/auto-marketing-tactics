---
title: "Channel Roles & Dependencies"
subtitle: "16 каналов: бизнес-роль, KPI, upstream и downstream связи"
kicker: "012 / 029"
---

## Content

| Category | Role | Key KPI | Upstream → Downstream |
|----------|------|---------|----------------------|
| cat02 | Paid search (context) | CTR, CPC | cat01 → cat03 |
| cat10 | SEO / organic | DA, rankings | — → cat12 |
| cat13 | SMM | engagement rate | cat08 → cat15 |
| cat01 | Analytics hub | events/sec | all → cat11 |
| cat07 | Intent / ABM | MQL rate | — → cat09/cat05 |
| cat08 | Content factory | output volume | — → cat12/cat13/cat09/cat15 |
| cat03 | Google Ads | ROAS | cat01 → cat11 |
| cat04 | DV360 RTB | CPM | cat11 → — |
| cat05 | LinkedIn / Meta | CPL | cat07 → cat11 |
| cat06 | Programmatic display | CPA | cat01 → cat11 |
| cat09 | Email / deliverability | open rate | cat07/cat08 → cat11 |
| cat11 | CRM / BI (Snowflake) | dbt model freshness | cat01/cat05/cat06/cat09 → all |
| cat12 | Thought leadership | shares, backlinks | cat08 → — |
| cat14 | Affiliate | commission % | — → cat11 |
| cat15 | Reputation | NPS, review count | cat08/cat13 → — |
| cat16 | Personalization | CVR lift | cat07 → cat06 |

Pipeline stages: **Awareness** (cat02/10/13) → **Consideration** (cat01/07/08) → **Conversion** (cat03/04/05/06/09/11/12/14/15/16) → **Loyalty** (cat15).

---

## Notes

- cat11 (Snowflake) is both a consumer of cat01/05/06/09 events and a producer feeding back to cat03/04/05/06.
- cat16 (personalization) feeds cat06 (programmatic) which closes the loop to cat11 attribution.
- ERID gate (ФЗ-38) applies to cats 03, 05, 10, 12, 14, 15.
