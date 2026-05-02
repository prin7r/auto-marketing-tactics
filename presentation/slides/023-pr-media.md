---
title: "PR & Media — Crisis Detection + ERID + AI Pitch Personalization"
subtitle: "Brand24 + YouScan → crisis detector → МТС ОРД → Claude Sonnet 4.6"
kicker: 023 / 029
---

## Monitoring Stack

**Brand24** (global) — social listening, news, blogs. Poll interval: every 5 min. Source: `10-pr-media/implementations/impl-2/src/clients/brand24.ts`

**YouScan** (RU/CIS) — Cyrillic-language media + VK/OK/Telegram monitoring. Same 5-min poll. Source: `10-pr-media/implementations/impl-2/src/clients/youscan.ts`

Both feed into unified `mention_raw` table — normalizes source schema.

## Crisis Detector

Trigger logic: 15-minute rolling window of negative mentions. Three thresholds:

| Level | Condition | Action |
|---|---|---|
| Amber | negative spike ≥ 2× baseline | alert ops team |
| Orange | negative spike ≥ 5× OR key journalist mention | escalate to CMO |
| Red | negative spike ≥ 10× OR sustained >30 min | escalate to CEO + legal |

Source: `10-pr-media/implementations/impl-2/src/services/crisis-detector.service.ts`

## МТС ОРД ERID Registration

Russian advertising law requires ERID on all sponsored content:

1. `registerCreative` — submit creative metadata before launch
2. `submitImpressionReport` — monthly impression counts per ERID

Flow: campaign launch → pre-registration → impression tracking → monthly report. Source: `10-pr-media/implementations/impl-2/src/workers/mts-ord.worker.ts`

## Influencer Fraud Check

**TrendHERO** API integration — checks every influencer before outreach:

| Threshold | Rule |
|---|---|
| Fake followers ≥ 30% | reject |
| Engagement rate < 1% | flag manual review |
| Suspended accounts ≥ 5% | reject |
| Spam ratio ≥ 10% | flag |

Source: `10-pr-media/implementations/impl-2/src/workers/influencer-check.worker.ts`

## AI Pitch Personalizer

Claude Sonnet 4.6 generates personalized journalist/media pitch. Inputs: journalist beat + recent coverage + company announcement. No GPT-4/3.5. Source: `10-pr-media/implementations/impl-2/src/services/pitch-personalizer.service.ts`
