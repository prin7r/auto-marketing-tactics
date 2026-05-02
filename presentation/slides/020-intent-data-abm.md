---
title: "Intent Data & ABM — Enrichment-First ICP Scoring"
subtitle: "Bombora + 6sense → Cognism/Apollo → Clearbit → ICP composite"
kicker: 020 / 029
---

## Data Sources

**Bombora Company Surge** — weekly intent signals from 5,000+ publishers. Cron at 02:00 UTC. Topic-level surge scores (topic_id + surge_factor). Source: `06-intent-abm/implementations/impl-2/src/workers/bombora-surge.worker.ts`

**6sense** — 5-stage buying pipeline (Anonymous → Known → Targeted → Engaged → Converted). Account-level intent data + technographic. Licensed per seat; feeds ICP composite.

## ICP Scorer Composite Formula

Five weighted dimensions — all normalized 0–1 before weighting:

| Dimension | Weight | Source fields |
|---|---|---|
| Firmographic | 0.25 | employees, revenue, industry, geo |
| Technographic | 0.25 | tech stack, hosting, CRM/MA tool usage |
| Behavioral | 0.20 | Bombora topics, 6sense stage |
| Financial | 0.15 | funding round, HQ country |
| Intent | 0.15 | Bombora surge × 6sense engagement |

Source: `06-intent-abm/implementations/impl-2/src/services/icp-scorer.service.ts`

## Geo-Routed Enrichment Paths

**Cognism** (GDPR-compliant) — EU/UK/APAC. Scrubbed emails, validated LinkedIn. Source: `06-intent-abm/implementations/impl-2/src/clients/cognism.ts`

**Apollo** (US/RU/CIS) — broader coverage, lower GDPR burden. Company + contact enrichment. Source: `06-intent-abm/implementations/impl-2/src/clients/apollo.ts`

**Clearbit** — IP-based company reveal (reverse WHOIS). Enriches anonymous traffic. Source: `06-intent-abm/implementations/impl-2/src/clients/clearbit.ts`

## Output Feeds

- **cat09 Outbound** — ICP-scored account list → cold email sequences
- **cat05 LinkedIn Matched Audiences** — UTM-filtered → Matched Audiences upload
- **cat16 Personalization** — company、技术 stack → dynamic content variables
