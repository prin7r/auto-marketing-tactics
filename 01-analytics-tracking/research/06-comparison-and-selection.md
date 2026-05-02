# Аналитика и Трекинг — Comparison & Selection Matrix (Wave 06)

**Date:** April 2026
**Category:** `01-analytics-tracking` | Wave 06 — weighted scoring matrix and selection guide
**Based on:** Wave 05 architecture variants (12 variants) + research files 01–05
**Markets:** Russia (primary), Global (secondary)

---

## Overview

This document is the decision layer on top of Wave 05's twelve architecture variants. Where Wave 05 described each variant as an isolated blueprint, Wave 06 forces a direct comparison: every variant is scored against the same ten criteria, weighted differently for three organizational personas (Startup, Growth-Stage, Enterprise), and collapsed into concrete recommendations by budget tier and geographic priority. The intended user is a decision-maker who has read the variant descriptions and now needs to pick one — not explore all twelve indefinitely.

Three distinct questions are answered here. First: given a fixed budget and team size, which variant delivers the best return on analytics investment? Second: given a geographic constraint (Russia-first, Global-first, or Dual-market), which variant handles the regulatory and tooling requirements of that market without compromise? Third: are there scenarios where none of the twelve pre-built variants is the right answer, and the team should build a custom data pipeline instead? The Buy vs Build section provides a five-scenario framework for that edge case. Anti-patterns and migration paths complete the picture — knowing what not to build is as important as knowing what to build.

---

## Scoring Criteria

Ten criteria are used. Each is scored 1–5 per variant (5 = best).

| # | Criterion | Definition |
|---|---|---|
| C1 | **Data Quality** | Fidelity, completeness, and accuracy of event data. Considers sampling, server-side coverage, identity resolution, and cross-session stitching. Score 5 = warehouse-native, dbt-tested, server-side events with identity graph. Score 1 = sampling, heavy cookie degradation, no identity stitching. |
| C2 | **Cost ($/mo)** | Total monthly cost of ownership in 2026, including SaaS subscriptions, infrastructure, and tooling. Score 5 = $0–$80/mo. Score 4 = $80–$300/mo. Score 3 = $300–$800/mo. Score 2 = $800–$2,500/mo. Score 1 = $2,500+/mo. |
| C3 | **Time-to-Deploy** | Elapsed calendar time from decision to production-grade tracking live. Score 5 = same day / < 1 business day. Score 4 = 2–3 days. Score 3 = 1–2 weeks. Score 2 = 2–6 weeks. Score 1 = 6+ weeks. |
| C4 | **Scalability** | Ability to handle 10× traffic, event volume, or team growth without architectural migration. Score 5 = warehouse-native, scales to IPO. Score 1 = hits ceiling within 12 months. |
| C5 | **Vendor Lock-in** | Degree to which the architecture traps data in proprietary platforms with no export path. Score 5 = fully open-source, self-hosted, no proprietary dependency. Score 1 = all data in closed SaaS silos with CSV-only export. |
| C6 | **Privacy/Compliance** | Readiness for GDPR (EU), ФЗ-152 (Russia), and CCPA (US). Score 5 = all three regimes covered simultaneously. Score 1 = no compliance preparation. |
| C7 | **RU Compatibility** | Quality of integration with Russian ad ecosystem: Яндекс.Директ, Яндекс.Метрика, ВКонтакте Ads, Roistat, Calltouch, amoCRM, ФЗ-152 data localization. Score 5 = native RU stack. Score 1 = no RU tooling at all. |
| C8 | **Global Compatibility** | Quality of integration with global ad ecosystem: Meta CAPI, Google Ads, GA4, Segment, HubSpot, Amplitude, Shopify. Score 5 = full global stack. Score 1 = no global tooling. |
| C9 | **Automation Depth** | Degree to which routine analytics tasks (reporting, anomaly detection, audience sync, alert routing) are automated without manual intervention. Score 5 = LLM-augmented anomaly detection + reverse ETL + AI narrative reports. Score 1 = all manual. |
| C10 | **Team Learning Curve** | Ease of onboarding non-data-engineers to the stack. Score 5 = marketer-operable within 1 day, no SQL required. Score 1 = requires data engineer + specialist SQL knowledge. |

---

## Weights per Persona

Three personas reflect distinct organizational realities. Weights sum to 100% per persona.

### Persona A — Startup
*Pre-PMF or early traction. Team 1–5. Budget under $200/mo. Speed and survival matter more than data depth. Revenue proof is the priority.*

| Criterion | Weight | Rationale |
|---|---|---|
| C3 Time-to-Deploy | 22% | Every week without data is a week of blind decisions |
| C2 Cost | 20% | Budget constraint is real and hard |
| C10 Learning Curve | 15% | No dedicated analyst; founder must operate the stack |
| C1 Data Quality | 12% | Directional signal is enough at this stage |
| C6 Privacy/Compliance | 10% | Minimum viable compliance to avoid fines |
| C5 Vendor Lock-in | 8% | Migration path matters but is not immediate |
| C4 Scalability | 6% | Premature optimization is harmful |
| C8 Global Compatibility | 4% | Basic traffic source data is sufficient |
| C7 RU Compatibility | 2% | Global-first default; RU is secondary |
| C9 Automation Depth | 1% | Manual is fine at this stage |

### Persona B — Growth-Stage
*PMF confirmed. Team 10–50. Budget $200–$1,500/mo. Paid media running at $20K–$200K/mo. Attribution accuracy directly impacts spend allocation. First dedicated marketing analyst or data hire.*

| Criterion | Weight | Rationale |
|---|---|---|
| C1 Data Quality | 20% | Attribution accuracy determines paid media efficiency |
| C2 Cost | 15% | Budget exists but ROI on spend matters |
| C4 Scalability | 14% | Growing fast; architecture must not require rebuild in 12 months |
| C8 Global Compatibility | 13% | Expanding international; Meta/Google CAPI coverage critical |
| C7 RU Compatibility | 12% | RU market is active; Яндекс.Директ attribution must be reliable |
| C9 Automation Depth | 10% | Small team; automation replaces headcount |
| C6 Privacy/Compliance | 8% | Regulatory risk grows with user base size |
| C5 Vendor Lock-in | 4% | Acceptable for now; plan to escape in 24 months |
| C3 Time-to-Deploy | 3% | Willing to invest 2–4 weeks for the right stack |
| C10 Learning Curve | 1% | Team has one analyst; SQL is acceptable |

### Persona C — Enterprise
*Series B/C or scaled company. Team 100+. Budget $1,500+/mo. Multi-region data residency. Data engineering team exists. Analytics is a business-critical function, not a reporting afterthought.*

| Criterion | Weight | Rationale |
|---|---|---|
| C1 Data Quality | 22% | Data is the company's competitive asset |
| C4 Scalability | 18% | Must scale with IPO-level event volume |
| C6 Privacy/Compliance | 16% | Legal exposure from ФЗ-152/GDPR violations is material |
| C5 Vendor Lock-in | 12% | Proprietary data silo risk is existential at this scale |
| C9 Automation Depth | 11% | Data team leverage; LLM-augmented reporting reduces analyst toil |
| C7 RU Compatibility | 7% | Russian business unit data must be in compliance |
| C8 Global Compatibility | 6% | Global operations require unified attribution |
| C2 Cost | 4% | Cost is secondary to capability at this stage |
| C3 Time-to-Deploy | 3% | Willing to invest 2–4 months for the right architecture |
| C10 Learning Curve | 1% | Data engineers own this; stakeholder UX is secondary |

---

## Weighted Scoring Matrix

### Raw Scores per Variant (1–5 per criterion)

Scores from Wave 05 scoring sections, with additional criteria (C7–C10) scored based on variant descriptions.

| Criterion | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 Data Quality | 3 | 4 | 5 | 5 | 4 | 4 | 5 | 3 | 5 | 5 | 3 | 4 |
| C2 Cost | 5 | 5 | 2 | 4 | 3 | 2 | 3 | 5 | 3 | 1 | 5 | 2 |
| C3 Time-to-Deploy | 5 | 4 | 1 | 2 | 4 | 3 | 4 | 2 | 3 | 1 | 5 | 1 |
| C4 Scalability | 2 | 3 | 5 | 4 | 3 | 4 | 4 | 4 | 3 | 5 | 2 | 5 |
| C5 Vendor Lock-in | 3 | 3 | 3 | 3 | 2 | 2 | 2 | 5 | 2 | 3 | 3 | 4 |
| C6 Privacy/Compliance | 2 | 4 | 4 | 4 | 5 | 4 | 4 | 5 | 5 | 4 | 5 | 5 |
| C7 RU Compatibility | 1 | 5 | 1 | 1 | 5 | 1 | 1 | 1 | 5 | 1 | 1 | 4 |
| C8 Global Compatibility | 4 | 3 | 5 | 5 | 2 | 5 | 5 | 3 | 1 | 5 | 4 | 4 |
| C9 Automation Depth | 2 | 2 | 3 | 3 | 3 | 3 | 3 | 2 | 3 | 5 | 2 | 3 |
| C10 Learning Curve | 5 | 5 | 1 | 2 | 4 | 3 | 4 | 2 | 3 | 1 | 5 | 2 |

---

### Persona A (Startup) — Weighted Scores

Weights: C3=22%, C2=20%, C10=15%, C1=12%, C6=10%, C5=8%, C4=6%, C8=4%, C7=2%, C9=1%

| Criterion | Wt | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C3 Time-to-Deploy | 0.22 | 1.10 | 0.88 | 0.22 | 0.44 | 0.88 | 0.66 | 0.88 | 0.44 | 0.66 | 0.22 | 1.10 | 0.22 |
| C2 Cost | 0.20 | 1.00 | 1.00 | 0.40 | 0.80 | 0.60 | 0.40 | 0.60 | 1.00 | 0.60 | 0.20 | 1.00 | 0.40 |
| C10 Learning Curve | 0.15 | 0.75 | 0.75 | 0.15 | 0.30 | 0.60 | 0.45 | 0.60 | 0.30 | 0.45 | 0.15 | 0.75 | 0.30 |
| C1 Data Quality | 0.12 | 0.36 | 0.48 | 0.60 | 0.60 | 0.48 | 0.48 | 0.60 | 0.36 | 0.60 | 0.60 | 0.36 | 0.48 |
| C6 Privacy/Compliance | 0.10 | 0.20 | 0.40 | 0.40 | 0.40 | 0.50 | 0.40 | 0.40 | 0.50 | 0.50 | 0.40 | 0.50 | 0.50 |
| C5 Vendor Lock-in | 0.08 | 0.24 | 0.24 | 0.24 | 0.24 | 0.16 | 0.16 | 0.16 | 0.40 | 0.16 | 0.24 | 0.24 | 0.32 |
| C4 Scalability | 0.06 | 0.12 | 0.18 | 0.30 | 0.24 | 0.18 | 0.24 | 0.24 | 0.24 | 0.18 | 0.30 | 0.12 | 0.30 |
| C8 Global Compat. | 0.04 | 0.16 | 0.12 | 0.20 | 0.20 | 0.08 | 0.20 | 0.20 | 0.12 | 0.04 | 0.20 | 0.16 | 0.16 |
| C7 RU Compat. | 0.02 | 0.02 | 0.10 | 0.02 | 0.02 | 0.10 | 0.02 | 0.02 | 0.02 | 0.10 | 0.02 | 0.02 | 0.08 |
| C9 Automation | 0.01 | 0.02 | 0.02 | 0.03 | 0.03 | 0.03 | 0.03 | 0.03 | 0.02 | 0.03 | 0.05 | 0.02 | 0.03 |
| **TOTAL** | **1.00** | **3.97** | **4.17** | **2.56** | **3.27** | **3.61** | **3.04** | **3.73** | **3.40** | **3.32** | **2.38** | **4.27** | **2.79** |

**Persona A Ranking:** V11 (4.27) > V2 (4.17) > V1 (3.97) > V7 (3.73) > V5 (3.61) > V8 (3.40) > V9 (3.32) > V4 (3.27) > V6 (3.04) > V12 (2.79) > V3 (2.56) > V10 (2.38)

---

### Persona B (Growth-Stage) — Weighted Scores

Weights: C1=20%, C2=15%, C4=14%, C8=13%, C7=12%, C9=10%, C6=8%, C5=4%, C3=3%, C10=1%

| Criterion | Wt | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 Data Quality | 0.20 | 0.60 | 0.80 | 1.00 | 1.00 | 0.80 | 0.80 | 1.00 | 0.60 | 1.00 | 1.00 | 0.60 | 0.80 |
| C2 Cost | 0.15 | 0.75 | 0.75 | 0.30 | 0.60 | 0.45 | 0.30 | 0.45 | 0.75 | 0.45 | 0.15 | 0.75 | 0.30 |
| C4 Scalability | 0.14 | 0.28 | 0.42 | 0.70 | 0.56 | 0.42 | 0.56 | 0.56 | 0.56 | 0.42 | 0.70 | 0.28 | 0.70 |
| C8 Global Compat. | 0.13 | 0.52 | 0.39 | 0.65 | 0.65 | 0.26 | 0.65 | 0.65 | 0.39 | 0.13 | 0.65 | 0.52 | 0.52 |
| C7 RU Compat. | 0.12 | 0.12 | 0.60 | 0.12 | 0.12 | 0.60 | 0.12 | 0.12 | 0.12 | 0.60 | 0.12 | 0.12 | 0.48 |
| C9 Automation | 0.10 | 0.20 | 0.20 | 0.30 | 0.30 | 0.30 | 0.30 | 0.30 | 0.20 | 0.30 | 0.50 | 0.20 | 0.30 |
| C6 Privacy/Compliance | 0.08 | 0.16 | 0.32 | 0.32 | 0.32 | 0.40 | 0.32 | 0.32 | 0.40 | 0.40 | 0.32 | 0.40 | 0.40 |
| C5 Vendor Lock-in | 0.04 | 0.12 | 0.12 | 0.12 | 0.12 | 0.08 | 0.08 | 0.08 | 0.20 | 0.08 | 0.12 | 0.12 | 0.16 |
| C3 Time-to-Deploy | 0.03 | 0.15 | 0.12 | 0.03 | 0.06 | 0.12 | 0.09 | 0.12 | 0.06 | 0.09 | 0.03 | 0.15 | 0.03 |
| C10 Learning Curve | 0.01 | 0.05 | 0.05 | 0.01 | 0.02 | 0.04 | 0.03 | 0.04 | 0.02 | 0.03 | 0.01 | 0.05 | 0.02 |
| **TOTAL** | **1.00** | **2.95** | **3.77** | **3.55** | **3.75** | **3.47** | **3.25** | **3.64** | **3.30** | **3.50** | **3.60** | **3.19** | **3.71** |

**Persona B Ranking:** V2 (3.77) > V4 (3.75) > V12 (3.71) > V7 (3.64) > V10 (3.60) > V3 (3.55) > V9 (3.50) > V5 (3.47) > V8 (3.30) > V6 (3.25) > V11 (3.19) > V1 (2.95)

---

### Persona C (Enterprise) — Weighted Scores

Weights: C1=22%, C4=18%, C6=16%, C5=12%, C9=11%, C7=7%, C8=6%, C2=4%, C3=3%, C10=1%

| Criterion | Wt | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 Data Quality | 0.22 | 0.66 | 0.88 | 1.10 | 1.10 | 0.88 | 0.88 | 1.10 | 0.66 | 1.10 | 1.10 | 0.66 | 0.88 |
| C4 Scalability | 0.18 | 0.36 | 0.54 | 0.90 | 0.72 | 0.54 | 0.72 | 0.72 | 0.72 | 0.54 | 0.90 | 0.36 | 0.90 |
| C6 Privacy/Compliance | 0.16 | 0.32 | 0.64 | 0.64 | 0.64 | 0.80 | 0.64 | 0.64 | 0.80 | 0.80 | 0.64 | 0.80 | 0.80 |
| C5 Vendor Lock-in | 0.12 | 0.36 | 0.36 | 0.36 | 0.36 | 0.24 | 0.24 | 0.24 | 0.60 | 0.24 | 0.36 | 0.36 | 0.48 |
| C9 Automation | 0.11 | 0.22 | 0.22 | 0.33 | 0.33 | 0.33 | 0.33 | 0.33 | 0.22 | 0.33 | 0.55 | 0.22 | 0.33 |
| C7 RU Compat. | 0.07 | 0.07 | 0.35 | 0.07 | 0.07 | 0.35 | 0.07 | 0.07 | 0.07 | 0.35 | 0.07 | 0.07 | 0.28 |
| C8 Global Compat. | 0.06 | 0.24 | 0.18 | 0.30 | 0.30 | 0.12 | 0.30 | 0.30 | 0.18 | 0.06 | 0.30 | 0.24 | 0.24 |
| C2 Cost | 0.04 | 0.20 | 0.20 | 0.08 | 0.16 | 0.12 | 0.08 | 0.12 | 0.20 | 0.12 | 0.04 | 0.20 | 0.08 |
| C3 Time-to-Deploy | 0.03 | 0.15 | 0.12 | 0.03 | 0.06 | 0.12 | 0.09 | 0.12 | 0.06 | 0.09 | 0.03 | 0.15 | 0.03 |
| C10 Learning Curve | 0.01 | 0.05 | 0.05 | 0.01 | 0.02 | 0.04 | 0.03 | 0.04 | 0.02 | 0.03 | 0.01 | 0.05 | 0.02 |
| **TOTAL** | **1.00** | **2.63** | **3.54** | **3.82** | **3.76** | **3.54** | **3.38** | **3.68** | **3.53** | **3.66** | **4.00** | **3.11** | **4.04** |

**Persona C Ranking:** V12 (4.04) > V10 (4.00) > V3 (3.82) > V4 (3.76) > V7 (3.68) > V9 (3.66) > V2 (3.54) > V5 (3.54) > V8 (3.53) > V6 (3.38) > V11 (3.11) > V1 (2.63)

---

## TOP-3 per Budget Tier

### Ultra-Budget (<$200/mo) (2026)

Budget-constrained operators who cannot absorb SaaS stacking costs. Variants eligible: those costing $0–$200/mo in practice.

**#1 — Variant 11: Startup Ultra-Lean** (~$9–$80/mo)
- PostHog Cloud + Plausible + Stripe + Sentry
- Best for global-first products at pre-revenue or early-revenue stage
- Startup persona score: **4.27** (highest of all variants for this persona)
- Deploy in < 1 day; marketer-operable; no SQL required
- **Constraint:** No attribution analytics, no CRM integration, no Russian market coverage

**#2 — Variant 1: GA4-Only Minimalist** (~$0–$30/mo)
- GA4 + GTM + Looker Studio
- Best for solo founders on global products who need attribution data (UTM → GA4 Goals)
- Startup persona score: **3.97**
- The industry default; maximum community/contractor support; BigQuery export gives SQL escape valve
- **Constraint:** No server-side events; iOS14 attribution degradation; useless for RU market

**#3 — Variant 2: Dual-Stack RU+Global** (~$0–$120/mo)
- Яндекс.Метрика + GA4 + DataLens + optional CoMagic
- Best for Russian companies with any international traffic
- Startup persona score: **4.17**
- YM unlimited hits + free Webvisor + free DataLens; GA4 covers global simultaneously
- **Constraint:** Two analytics silos; no unified identity across markets; no server-side events

**Tiebreaker note:** Variant 11 wins for pure global products; Variant 2 wins for any team with Russian users; Variant 1 wins for global products needing UTM attribution that PostHog's Plausible layer doesn't provide.

---

### Growth ($200–$1,500/mo) (2026)

Teams with confirmed PMF, active paid media, and a first analytics hire. Attribution accuracy directly impacts spend allocation decisions.

**#1 — Variant 4: Server-Side-First Post-iOS14** (~$150–$600/mo)
- sGTM on Cloud Run + GA4 Measurement Protocol + Meta CAPI + optional Segment
- Growth persona score: **3.75** (2nd highest for this persona, but highest among eligible variants)
- Closes the iOS14 attribution gap — typical Meta EMQ improvement from 4.0 → 7.5+
- Works alongside existing GA4 without replacing it; developer required for initial setup (~1–2 weeks)
- **Constraint:** No RU market support; developer required; does not solve attribution for anonymous users

**#2 — Variant 7: E-commerce Shopify Stack** (~$400–$1,200/mo)
- Elevar/Segment + Klaviyo + Meta CAPI + Triple Whale / Polar Analytics
- Growth persona score: **3.64**
- Best attribution available for Shopify DTC brands; Klaviyo behavioral triggers are production-grade
- Deploy time 1–3 days with Shopify app integrations
- **Constraint:** Shopify-only; no RU market; warehouse layer absent; Shopify Plus required for some pixel features

**#3 — Variant 5: Roistat Pure-RU** (~₽18K–₽55K/mo, ~$200–$610)
- Roistat + Яндекс.Метрика + amoCRM + Calltouch
- Growth persona score: **3.47** — but highest among RU-native options in this budget tier
- Native Russian ad ecosystem; deepest available multi-touch attribution for Яндекс.Директ + ВКонтакте
- amoCRM integration is turnkey; call tracking attribution is first-class
- **Constraint:** RU-only; no Meta CAPI; no SQL access; data export is CSV; Roistat pricing scales with sessions

**Tiebreaker note:** If primary channel is Meta/Google (global), V4 is the clear winner. If primary channel is Яндекс.Директ (RU), V5 is non-negotiable. If Shopify e-commerce, V7 has no competitor at this budget.

---

### Enterprise ($1,500+/mo) (2026)

Data-mature organizations with dedicated engineering, multi-region obligations, and analytics as a core business function.

**#1 — Variant 12: Multi-Region (RU+EU+US)** (~$1,800–$4,500/mo)
- Snowplow + Яндекс.Метрика + Matomo EU + Snowflake + RudderStack + Grafana
- Enterprise persona score: **4.04** (highest overall for this persona)
- The only architecture that satisfies ФЗ-152 + GDPR + CCPA simultaneously without compromise
- Data physically stays in each user's regulatory jurisdiction; RudderStack geo-routing prevents cross-region PII leakage
- **Constraint:** Requires multi-cloud DevOps; 4–8 week deploy; legal review mandatory; impractical below $2M ARR

**#2 — Variant 10: AI-Augmented Modern Data Stack** (~$3,500–$8,000/mo)
- Segment + Snowflake + dbt Cloud + Hex + Claude 4.6 API + Elementary + n8n + Hightouch
- Enterprise persona score: **4.00**
- LLM-augmented anomaly detection explains metric drops in natural language; Hex notebooks reduce analyst ticket queue
- Best automation depth of all twelve variants; dbt lineage makes data auditable from raw to executive report
- **Constraint:** Highest cost; requires 2+ data engineers; Claude API anomaly calls need prompt engineering; no RU market native tooling

**#3 — Variant 3: Warehouse-First Enterprise** (~$2,200–$5,500/mo)
- Segment + BigQuery + dbt Cloud + Mixpanel + Looker/Metabase + Hightouch
- Enterprise persona score: **3.82**
- Single source of truth; dbt-tested transformation models; Reverse ETL closes the loop to CRM and ad platforms
- The "safe" enterprise choice — the most proven stack in the market, extensive SaaS support, large talent pool
- **Constraint:** Requires data engineer; Segment Business pricing is non-transparent; no RU market integration; Looker is expensive

---

## TOP-3 per Geo

### Russia-first

Primary audience is Russian. Яндекс.Директ and ВКонтакте Ads are primary channels. ФЗ-152 data localization is required. Roistat/Calltouch/amoCRM are the standard operating toolchain.

**#1 — Variant 9: Call-Tracking-Centric B2B** (~₽30K–₽80K/mo, ~$330–$880)
- Calltouch + Roistat + Яндекс.Метрика + amoCRM
- RU compatibility score: **5/5**
- Best for offline-heavy Russian B2B where phone calls generate 30–70% of leads
- Calltouch SmartTag auto-classifies calls; Roistat closes the revenue loop from ad click to closed deal
- Speech analytics layer identifies high-intent keywords for lead scoring

**#2 — Variant 5: Roistat Pure-RU** (~$200–$610/mo)
- Roistat + Яндекс.Метрика + amoCRM + optional Calltouch
- RU compatibility score: **5/5**
- The default choice for Russian performance marketing teams without heavy phone sales
- Deepest Яндекс.Директ closed-loop attribution; built-in A/B landing page testing; ФЗ-152 native
- Lower cost than V9 when call volume is minimal

**#3 — Variant 2: Dual-Stack RU+Global** (~$0–$120/mo)
- Яндекс.Метрика + GA4 + DataLens
- RU compatibility score: **5/5**
- Best entry point for Russian companies that cannot afford Roistat yet
- YM unlimited hits + free Webvisor + DataLens native YM connector = full-featured RU analytics at zero cost
- Scales to Roistat when ad spend justifies it

---

### Global-first

Primary audience is US/EU/APAC. GA4, Meta Ads, Google Ads, and HubSpot are primary tools. GDPR compliance required. Russian market is absent or negligible.

**#1 — Variant 4: Server-Side-First Post-iOS14** (~$150–$600/mo)
- sGTM + GA4 Measurement Protocol + Meta CAPI + Segment
- Global compatibility score: **5/5**
- The foundational fix for any performance marketing operation since iOS14
- Additive to existing GA4 stack; developer-required but one-time setup investment
- EMQ scores above 7.0 recover 25–40% of Meta attribution that client-side pixels lose

**#2 — Variant 6: B2B Full-Funnel** (~$1,500–$3,500/mo)
- HubSpot + Segment + Amplitude + GA4 + Clearbit
- Global compatibility score: **5/5**
- The definitive stack for B2B SaaS companies using HubSpot as CRM
- Segment identity stitching from anonymous visit → contact → deal → revenue in one platform
- Amplitude experimentation layer enables A/B testing across marketing and product in unified data

**#3 — Variant 7: E-commerce Shopify Stack** (~$400–$1,200/mo)
- Elevar/Segment + Klaviyo + Meta CAPI + Triple Whale
- Global compatibility score: **5/5**
- Dominant stack for DTC Shopify brands globally; Klaviyo is non-negotiable for email/SMS
- Triple Whale/Polar "blended MER" view is the metric language of the DTC ecosystem
- Elevar achieves 90th+ percentile Meta CAPI EMQ scores for Shopify orders

---

### Dual-market (Russia + Global)

Serving both Russian and international audiences simultaneously. Needs ФЗ-152 data localization AND global ad platform integrations. Most operationally complex geo profile.

**#1 — Variant 12: Multi-Region (RU+EU+US)** (~$1,800–$4,500/mo)
- Snowplow + YM + Matomo + Snowflake + RudderStack
- The only architecture where each user's data physically stays in their regulatory jurisdiction
- Grafana cross-region dashboards provide aggregate analytics without PII cross-border transfer
- Requires multi-cloud DevOps but provides a legally defensible compliance posture for a multi-jurisdiction product

**#2 — Variant 2: Dual-Stack RU+Global** (~$0–$120/mo)
- Яндекс.Метрика + GA4 + DataLens + optional CoMagic
- The pragmatic dual-market entry architecture for teams without multi-cloud DevOps capacity
- Compliant with ФЗ-152 (YM stores RU data in Yandex infrastructure); GDPR requires additional CMP layer
- Deploy in < 1 day; zero cost for core stack; scales to V12 when ARR justifies it

**#3 — Variant 9 + Variant 4 (Hybrid)** (~$500–$1,200/mo combined)
- Calltouch + Roistat for RU pipeline / sGTM + Meta CAPI for global pipeline
- Not a single variant but a dual-pipeline hybrid — the practical answer for growth-stage companies with significant phone sales in RU AND Meta/Google spend globally
- Each pipeline is independently operated; n8n or manual reconciliation in Looker Studio / DataLens brings reports together
- Highest operational complexity of the three options; requires dedicated analytics owner

---

## Buy vs Build

Five scenarios where commissioning a custom analytics pipeline (not any of the twelve variants) is the correct decision.

**Scenario 1: Identity graph that spans offline + online + CRM + product events**
When a company needs to track a single user across anonymous web session, phone call, product trial, CRM contact, and post-sale product usage — none of the twelve variants solve this end-to-end. The closest are V3 and V10, but both rely on Segment's identity stitching which breaks without a consistent userId from day one. Build: custom identity resolution service (deterministic + probabilistic) backed by a PostgreSQL UUID graph with event ingestion via Kafka. Cost: 3–6 months of engineering; justified when LTV > $10K and customer journeys regularly span offline and digital.

**Scenario 2: Real-time attribution feed into bidding algorithms**
Google Smart Bidding and Meta Advantage+ require conversion signals within 1–2 hours of the conversion event for the algorithms to learn. Segment and Rudderstack batch delivery to ad platforms introduces 4–24 hour latency. If a company is spending $500K+/mo and needs to feed sub-hourly conversion signals directly to Google Ads API and Meta CAPI, build a custom streaming pipeline: Kafka → Flink → ad platform webhooks. Cost: 2 months of engineering. ROI: 15–30% bidding efficiency improvement at scale.

**Scenario 3: Russian-market product analytics with ФЗ-152 compliance**
Amplitude, Mixpanel, and Heap all store event data on US/EU servers. For a Russian product company needing session-level behavioral analytics AND ФЗ-152 compliance (personal data must stay in Russia), none of the twelve variants solve this simultaneously. Build: PostHog self-hosted on Yandex Cloud (Moscow region) — PostHog OSS is MIT-licensed, ClickHouse backend supports custom SQL, and Yandex Cloud provides ФЗ-152-compliant hosting. Setup time: 1–2 weeks. This is a partial build (PostHog is open-source) but requires custom hosting and integration work.

**Scenario 4: Analytics-as-a-product for clients**
A marketing analytics agency or SaaS company that wants to offer branded analytics dashboards to their own clients cannot use any of the twelve variants directly — those are operator-facing stacks, not multi-tenant client-facing products. Build: custom multi-tenant reporting layer on top of BigQuery + dbt, with per-client data isolation, white-label Metabase or Grafana embeds, and automated report generation via Claude API. This is 3–6 months of engineering but creates a product moat that no SaaS variant provides.

**Scenario 5: Attribution modeling for long B2B sales cycles (> 6 months)**
Standard attribution models (last-touch, linear, time-decay) are meaningless for B2B SaaS with 6–18 month sales cycles. A prospect may have touched 40 content pieces, 3 webinars, and 2 SDR sequences over 14 months before signing. Neither HubSpot's attribution reports nor Amplitude's conversion funnels handle this correctly without severe distortion. Build: custom Markov-chain attribution model in Python/dbt, trained on the company's own win/loss data, stored in BigQuery, served via a Looker custom dimension. This is a 4–6 week analytics engineering project that produces a proprietary attribution model no SaaS vendor can replicate.

---

## Anti-Patterns

Stacks and decisions that should not be adopted, with explicit reasoning.

**Anti-pattern 1: GA4-only for any company spending >$30K/mo on paid media**
GA4 client-side tracking loses 20–40% of Meta/Google conversions post-iOS14. At $30K/mo ad spend, that represents $6K–$12K/mo in misattributed spend allocated to the wrong campaigns. The fix (Variant 4: sGTM + CAPI) costs $200–$600/mo to implement — it is always ROI-positive above $20K/mo ad spend. Continuing with GA4-only is a false economy.

**Anti-pattern 2: Roistat as the sole analytics platform for a dual-market company**
Roistat is excellent for the Russian market but has weak integrations with Meta, LinkedIn, Shopify, and HubSpot. Companies that try to force global traffic attribution through Roistat end up with incomplete attribution for their highest-growth channels. The correct architecture is Roistat for RU pipeline + a separate global attribution layer (V4 sGTM or V6 HubSpot) with a unified reporting layer in DataLens or Looker Studio.

**Anti-pattern 3: Self-hosted PostHog (V8 pattern) without dedicated DevOps**
PostHog OSS's ClickHouse backend requires 8GB+ RAM, careful tuning, and regular upgrades. Teams that deploy self-hosted PostHog without a dedicated DevOps person spend more hours managing ClickHouse OOM issues than they save in SaaS subscription costs. Below 5M monthly events, PostHog Cloud EU is cheaper in total cost of ownership than self-hosting. Use self-hosted PostHog only when the compliance requirement explicitly prohibits cloud-hosted EU infrastructure (uncommon) or when volume exceeds 50M events/mo.

**Anti-pattern 4: Segment as a CDP before achieving consistent userId in the product**
Segment's identity stitching is built on the assumption that every authenticated user has a consistent userId passed to `analytics.identify()`. Companies that deploy Segment before fixing their authentication/identity system end up with thousands of anonymous user profiles that never merge correctly — producing incoherent cohort analysis and broken reverse ETL to HubSpot. The prerequisite for any Segment deployment is a single, stable, immutable userId passed at authentication. Without it, Segment is expensive noise.

**Anti-pattern 5: Snowflake at < $2M ARR**
Snowflake's value proposition is columnar storage + compute separation at high query volume. Below $2M ARR, a company typically runs < 50 SQL queries/day against analytics data. BigQuery on-demand pricing is $5/TB queried; a typical early-stage company spends $5–$30/mo on BigQuery. Snowflake's minimum commitment and the operational overhead of managing warehouses, credit allocation, and query governance is unjustified. Use BigQuery + dbt until Snowflake's cost-to-performance advantage becomes measurable.

**Anti-pattern 6: Using Variant 10 (AI-Augmented MDS) without human review of LLM hypotheses**
The Claude API anomaly detection in V10 generates diagnostic hypotheses — it does not generate verified root causes. Teams that treat LLM-generated hypotheses as conclusions and act on them without validation create false-positive-driven incidents (e.g., pausing campaigns because Claude diagnosed a "conversion rate drop" that was actually a timezone offset bug in the dashboard query). The human validation step is mandatory and must be explicitly designed into the workflow — not left to analyst discipline.

---

## Migration Paths

How to graduate from one variant to another as the company scales.

### V1 (GA4 Minimalist) → V4 (Server-Side-First)

**Trigger:** Paid media spend exceeds $20K/mo OR Meta ROAS degraded more than 25% since 2021.
**Migration steps:**
1. Audit existing GTM dataLayer — identify all conversion events currently firing client-side
2. Deploy sGTM on Cloud Run (single container, 1 min-instance to avoid cold starts)
3. Migrate GA4 tag from client GTM to sGTM server tag; verify parity in GA4 Realtime
4. Add Meta CAPI tag to sGTM; configure SHA256 hashing of email/phone fields in dataLayer
5. Enable first-party cookie via sGTM custom domain
6. Remove redundant client-side Meta Pixel (keep for deduplication only)
**Time:** 2–4 weeks. **Cost delta:** +$200–$600/mo.

---

### V2 (Dual-Stack RU+Global) → V5 (Roistat Pure-RU) + V4 (Server-Side-First)

**Trigger:** RU ad spend exceeds ₽200K/mo AND global ad spend exceeds $20K/mo simultaneously.
**Migration steps:**
1. Deploy Roistat — connect Яндекс.Директ and ВКонтакте as data sources
2. Add Roistat script to site (replaces manual UTM tracking for RU traffic)
3. Connect amoCRM to Roistat; sync deal stages and revenue
4. Optionally add Calltouch if phone leads exist (connect to Roistat)
5. In parallel: deploy sGTM for global pipeline (see V1→V4 path above)
6. Keep YM running alongside Roistat (they are complementary, not competing)
7. Build a unified Looker Studio report pulling from Roistat API (RU metrics) + GA4 BQ export (global metrics)
**Time:** 3–6 weeks. **Cost delta:** +$400–$800/mo.

---

### V4 (Server-Side-First) → V3 (Warehouse-First Enterprise)

**Trigger:** Team has hired a data engineer AND needs cohort analysis or multi-source attribution that GA4 Explorations cannot provide.
**Migration steps:**
1. Add Segment (or Rudderstack) as an event collection layer — route all sGTM events to Segment via HTTP destination
2. Connect Segment → BigQuery (native destination); verify event schema parity
3. Set up dbt project: staging models from Segment raw → dimensional models → attribution mart
4. Migrate GA4 reporting gradually to Looker Studio or Metabase connecting to BigQuery dbt models
5. Add reverse ETL (Census or Hightouch) to push BigQuery audience segments back to HubSpot/Google Ads
6. Keep sGTM running — it becomes the event relay layer feeding Segment
**Time:** 4–8 weeks. **Cost delta:** +$1,500–$2,500/mo.

---

### V5 (Roistat Pure-RU) → V9 (Call-Tracking-Centric)

**Trigger:** Phone leads grow to > 30% of total leads AND call attribution accuracy becomes a board-level concern.
**Migration steps:**
1. Add Calltouch number substitution pool (size: 1 number per 20 concurrent sessions minimum)
2. Configure Calltouch → Roistat integration (native, no code required)
3. Roistat now receives call leads with full source attribution — verify parity against manual call log
4. Add Calltouch SmartTag to auto-classify calls (target, non-target, repeat)
5. Connect Calltouch speech analytics if call volume > 500 calls/mo (cost-justified above that threshold)
**Time:** 1–2 weeks. **Cost delta:** +₽8,000–₽25,000/mo ($90–$275).

---

### V3 (Warehouse-First) → V10 (AI-Augmented MDS)

**Trigger:** Data team has 2+ engineers AND analyst ticket queue for "explain this metric drop" exceeds 10 tickets/week.
**Migration steps:**
1. Replace Looker (if used) with Hex — migrate existing dashboards to Hex notebooks
2. Add Elementary OSS to dbt project — configure data freshness + volume monitors
3. Build n8n anomaly workflow: daily Snowflake/BigQuery delta query → Claude 4.6 API for diagnosis → Slack alert
4. Tune anomaly prompts over 4–6 weeks to reduce false positives (aim: < 2 false alerts/week)
5. Add Hightouch if Reverse ETL is not already present
6. Optional: replace Metabase with Hex for stakeholder-facing reports
**Time:** 4–8 weeks. **Cost delta:** +$500–$1,500/mo (Hex + Claude API + Elementary maintenance).

---

### V11 (Startup Ultra-Lean) → V2 (Dual-Stack) or V4 (Server-Side-First)

**Trigger for V2 path:** First Russian customers appear OR any Яндекс.Директ campaign is launched.
**Trigger for V4 path:** First Meta/Google paid campaign launches at > $5K/mo.
- V11 → V2: Add YM counter alongside PostHog; set up DataLens. PostHog remains for product analytics. Time: 1 day.
- V11 → V4: Deploy sGTM; migrate conversion events. PostHog remains for product analytics. Time: 2–3 weeks.
Both paths are non-destructive — PostHog + Plausible continue running as product analytics and lightweight traffic layers respectively.

---

## Final Recommendations (Executive Summary)

**If you are a startup with < $200/mo analytics budget:**
Start with Variant 11 (global product) or Variant 2 (any Russian traffic). Both deploy in < 1 day. Do not spend money on Segment or any warehouse tooling until you have confirmed PMF and paying users. The single most important action at this stage is getting consistent UTM parameters on all traffic sources — a discipline that costs $0 and saves months of attribution archaeology later.

**If you are a growth-stage company spending $20K–$200K/mo on paid media:**
Variant 4 (Server-Side-First) is the highest-ROI infrastructure investment available in this budget tier. The 25–40% Meta attribution recovery alone justifies the $200–$600/mo cost at any meaningful spend level. If you are RU-primary, Variant 5 (Roistat) is non-negotiable for Яндекс.Директ attribution — it is the only system that closes the loop from ad click to closed deal in amoCRM with call tracking included. If you are operating Shopify e-commerce, Variant 7 with Elevar + Klaviyo is the dominant stack.

**If you are an enterprise with multi-jurisdictional compliance obligations:**
Variant 12 (Multi-Region) is the only architecture that satisfies ФЗ-152 + GDPR + CCPA simultaneously. It is expensive and complex, but any data residency non-compliance incident dwarfs its cost. Pair it with Variant 10's AI anomaly detection layer once the core data infrastructure is stable — n8n + Claude 4.6 anomaly alerts reduce the analyst toil of monitoring three regional data silos.

**The single most common mistake:**
Choosing the most sophisticated variant (V10 or V3) before the data input quality is validated. A warehouse full of misconfigured events, inconsistent userIds, and missing UTM parameters produces expensive confusion, not insight. The correct order is always: (1) fix tracking hygiene — consistent events, reliable UTM, validated identity — (2) then scale the architecture. Start with V1, V2, or V11. Migrate up only when data quality is confirmed.

**The RU+Global operator's dilemma:**
No single variant serves both markets at full fidelity below $1,500/mo. The pragmatic dual-pipeline approach (Roistat for RU + sGTM/GA4 for global + Looker Studio reconciliation) costs $500–$900/mo total and is the real-world choice for growth-stage companies that cannot yet justify Variant 12's $2K–$4.5K/mo price tag. Accept the two-silo architecture as a temporary state; plan the V12 migration when total ARR exceeds $3M.
