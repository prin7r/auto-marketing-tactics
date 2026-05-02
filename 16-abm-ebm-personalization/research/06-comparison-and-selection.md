# ABM / EBM / Personalization — Comparison & Selection Report

**Date:** April 2026
**Context:** B2B marketing analytics company (analytics, tactical/strategic services, reports)
**Markets:** Russia (primary), Global (secondary)
**Based on:** Architecture variants 1–12 + research files 01–05

> **Google Optimize sunset reminder:** Google Optimize was shut down on September 30, 2023. It does not appear in any recommendation below. Valid 2026 successors: GrowthBook, Statsig, Eppo, VWO, Optimizely. Yandex Метрика Эксперименты is the only viable free option for the Russian market.

---

## Part 1: Comparison Matrix — All 12 Variants

### Scoring Key

Each criterion scored **1–10** (10 = best).

**Criteria definitions:**

| Criterion | What it measures |
|-----------|-----------------|
| Precision | Account/segment targeting accuracy; depth of intent signal (IP reveal, predictive stage, behavioral) |
| Statistical Rigor | Quality of experiment analysis: CUPED variance reduction, sequential testing, p-hacking protection |
| Personalization Depth | Real-time vs. batch; content-swap depth (flag / headline / full page / ML-driven) |
| Cost | Value delivered per dollar; low cost = high score; scored relative to this company's budget reality |
| Integration Breadth | Number of native connectors; how well the stack plugs into CRM, CDP, warehouse, ads |
| Time-to-Insight | Speed from experiment start to statistically valid conclusion |
| Data/CDP Integration | How cleanly the stack integrates with a data warehouse or CDP as the source of truth |
| Learning Curve | Weeks to productive first experiment for a non-technical marketing team |
| RU Compat | Russian market viability: 152-ФЗ compliance, RU data centers, RU payment methods, Яндекс ecosystem |
| Global Compat | Non-Russian reach: GDPR readiness, global CDN, English-language support, US/EU vendor access |

---

### Raw Scores (1–10)

| Criterion | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|-----------|----|----|----|----|----|----|----|----|----|----|-----|-----|
| Precision | 10 | 5 | 6 | 6 | 8 | 6 | 4 | 5 | 6 | 5 | 8 | 5 |
| Statistical Rigor | 9 | 10 | 8 | 6 | 8 | 4 | 6 | 7 | 9 | 4 | 3 | 10 |
| Personalization Depth | 9 | 5 | 7 | 6 | 10 | 7 | 9 | 10 | 4 | 7 | 6 | 4 |
| Cost | 2 | 9 | 8 | 7 | 1 | 8 | 5 | 4 | 7 | 8 | 3 | 9 |
| Integration Breadth | 9 | 7 | 8 | 7 | 9 | 7 | 7 | 7 | 7 | 6 | 8 | 7 |
| Time-to-Insight | 7 | 9 | 6 | 7 | 5 | 6 | 7 | 8 | 9 | 7 | 6 | 6 |
| Data/CDP Integration | 9 | 8 | 10 | 6 | 9 | 5 | 7 | 8 | 7 | 5 | 7 | 10 |
| Learning Curve | 2 | 7 | 5 | 8 | 2 | 7 | 5 | 4 | 6 | 9 | 5 | 4 |
| RU Compat | 1 | 2 | 2 | 3 | 1 | 10 | 2 | 2 | 2 | 3 | 1 | 2 |
| Global Compat | 9 | 9 | 9 | 8 | 9 | 1 | 7 | 8 | 9 | 8 | 7 | 9 |

---

### Weighted Scoring

**Weight rationale for B2B marketing analytics company (Russia primary, Global secondary):**

The company sells high-value B2B services — attribution modeling, marketing analytics, strategic reports — to CMOs, VP Marketing, and Analytics Directors. Budget is real (not enterprise-unlimited). Russia is the primary revenue market. The team is small (1–3 people). Priorities: statistical credibility (a marketing analytics company must model good experimentation), personalization depth to demonstrate product sophistication, and dual-market reach.

| Criterion | Weight | Rationale |
|-----------|--------|-----------|
| Statistical Rigor | 18% | A marketing analytics company's credibility depends on running experiments that are not methodologically embarrassing. CUPED + sequential testing is the baseline requirement. |
| Personalization Depth | 16% | The core value proposition of ABM/EBM is delivering relevance at scale. Shallow flag-based personalization does not demonstrate differentiation. |
| Precision | 14% | Account-level intent signals separate noise from pipeline; especially critical for B2B enterprise deals with long sales cycles. |
| Cost | 12% | Early/mid-stage — budget is real. Stacks costing $25,000+/mo are disqualified unless ROI is demonstrably exceptional. |
| Data/CDP Integration | 10% | A marketing analytics company should own its data. Warehouse-native stacks score higher; black-box SaaS without data export score lower. |
| RU Compat | 10% | Primary market is Russia. 152-ФЗ compliance is non-negotiable. Stacks that cannot process Russian data legally are non-starters for RU market activation. |
| Global Compat | 8% | Secondary but growing; global deals carry 3–5x higher ACV. Stack must not block international expansion. |
| Integration Breadth | 6% | Matters for connecting to HubSpot/Salesforce and downstream channels; not the primary axis for this company. |
| Time-to-Insight | 4% | Faster is better but statistical validity outranks speed. |
| Learning Curve | 2% | One-time onboarding cost; lower priority than ongoing operational leverage. |
| **Total** | **100%** | |

---

### Weighted Scores

| Variant | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|---------|----|----|----|----|----|----|----|----|----|----|-----|-----|
| Stat Rigor (×0.18) | 1.62 | 1.80 | 1.44 | 1.08 | 1.44 | 0.72 | 1.08 | 1.26 | 1.62 | 0.72 | 0.54 | 1.80 |
| Person. Depth (×0.16) | 1.44 | 0.80 | 1.12 | 0.96 | 1.60 | 1.12 | 1.44 | 1.60 | 0.64 | 1.12 | 0.96 | 0.64 |
| Precision (×0.14) | 1.40 | 0.70 | 0.84 | 0.84 | 1.12 | 0.84 | 0.56 | 0.70 | 0.84 | 0.70 | 1.12 | 0.70 |
| Cost (×0.12) | 0.24 | 1.08 | 0.96 | 0.84 | 0.12 | 0.96 | 0.60 | 0.48 | 0.84 | 0.96 | 0.36 | 1.08 |
| Data/CDP (×0.10) | 0.90 | 0.80 | 1.00 | 0.60 | 0.90 | 0.50 | 0.70 | 0.80 | 0.70 | 0.50 | 0.70 | 1.00 |
| RU Compat (×0.10) | 0.10 | 0.20 | 0.20 | 0.30 | 0.10 | 1.00 | 0.20 | 0.20 | 0.20 | 0.30 | 0.10 | 0.20 |
| Global Compat (×0.08) | 0.72 | 0.72 | 0.72 | 0.64 | 0.72 | 0.08 | 0.56 | 0.64 | 0.72 | 0.64 | 0.56 | 0.72 |
| Integration (×0.06) | 0.54 | 0.42 | 0.48 | 0.42 | 0.54 | 0.42 | 0.42 | 0.42 | 0.42 | 0.36 | 0.48 | 0.42 |
| Time-to-Insight (×0.04) | 0.28 | 0.36 | 0.24 | 0.28 | 0.20 | 0.24 | 0.28 | 0.32 | 0.36 | 0.28 | 0.24 | 0.24 |
| Learning Curve (×0.02) | 0.04 | 0.14 | 0.10 | 0.16 | 0.04 | 0.14 | 0.10 | 0.08 | 0.12 | 0.18 | 0.10 | 0.08 |
| **TOTAL** | **7.28** | **7.02** | **7.10** | **6.12** | **6.78** | **6.02** | **5.94** | **6.50** | **6.46** | **5.76** | **5.16** | **6.88** |

---

### Ranked Results (Weighted)

| Rank | Variant | Score | Type |
|------|---------|-------|------|
| 1 | **Variant 1: 6sense + Optimizely Enterprise** | **7.28** | ABM + Experimentation SaaS |
| 2 | **Variant 3: GrowthBook OSS + Hightouch** | **7.10** | OSS + Warehouse-Native |
| 3 | **Variant 2: Statsig-First PLG** | **7.02** | SaaS Experimentation-First |
| 4 | Variant 12: Open-Source Eppo + GrowthBook + PostHog | 6.88 | OSS Experimentation |
| 5 | Variant 5: Adobe Experience Enterprise | 6.78 | Enterprise SaaS |
| 6 | Variant 4: HubSpot ABM Mid-Market | 6.12 | All-in-One SaaS |
| 7 | Variant 6: Mindbox + Retail Rocket (RU) | 6.02 | Russian Market Stack |
| 8 | Variant 8: Dynamic Yield Full-Funnel | 6.50 | ML Personalization |
| 9 | Variant 9: LaunchDarkly Feature-Flag First | 6.46 | Engineering-Led |
| 10 | Variant 7: Bloomreach E-com | 5.94 | E-commerce SaaS |
| 11 | Variant 10: Lightweight Mutiny + Clearbit | 5.76 | ABM Startup Stack |
| 12 | Variant 11: Terminus + Drift Conversational ABM | 5.16 | Conversational ABM |

> Note: V1 (6sense + Optimizely) scores highest on weighted criteria but is priced at $18,000–45,000/mo — it qualifies only at the $5,000+/mo tier and above (and only when the company has grown into justified ABM spend). Budget-tier selections below adjust for realistic purchasing power.

---

## Part 2: TOP 3 Per Budget Tier

### Tier 1: Under $500/month

**Constraint:** At sub-$500, full ABM platform licensing is not viable. The only paths are: (a) OSS self-hosted experimentation with a warehouse you already pay for, (b) free tiers of CDP/analytics tools, (c) a single lightweight personalization tool.

| Rank | Variant | Monthly Cost (2026) | Why This Tier |
|------|---------|--------------------|----|
| **#1** | **Variant 12: OSS Eppo + GrowthBook + PostHog** | **$0–$250/mo** (GrowthBook self-hosted: $0; PostHog free cloud: $0–$50; Eppo starter: $0–$200; dbt developer: $0; warehouse: $0–$100 if using BigQuery sandbox or existing) | Best statistical rigor at zero licensing cost. GrowthBook runs on a $5/mo VPS. PostHog free cloud handles up to 1M events/mo. No ABM identification — but experimentation quality is production-grade. Correct Google Optimize replacement. |
| **#2** | **Variant 2: Statsig-First PLG (free/starter tier)** | **$50–$400/mo** (Statsig free → $300 starter; PostHog free; HubSpot free CRM) | Statsig's free tier supports 1M events/day and full SPRT sequential testing — genuinely production-capable without upgrading. For PLG SaaS with an existing Segment CDP, this is the fastest setup. Clearbit enrichment at $100–200/mo adds light company identification. |
| **#3** | **Variant 3: GrowthBook + Hightouch (free tiers only)** | **$200–$500/mo** (GrowthBook OSS: $0; Hightouch free tier: $0; Mutiny excluded; dbt developer: $0; warehouse compute: $200–500) | GrowthBook warehouse-native on an existing Snowflake/BigQuery instance with dbt already set up costs close to nothing in licensing. Hightouch's free tier syncs up to 1 destination. Bayesian A/B without CUPED is acceptable at this tier. |

**Tier 1 anti-pattern:** Do not use Google Optimize (sunset September 30, 2023). Do not use Mutiny Starter ($1,500/mo minimum) — it does not fit this tier.

---

### Tier 2: $500–$5,000/month

**Constraint:** Room for 1–2 SaaS tools plus warehouse infrastructure. Full PLG experimentation or mid-market ABM is viable. Enterprise intent data (6sense, Demandbase) is still out of budget.

| Rank | Variant | Monthly Cost (2026) | Why This Tier |
|------|---------|--------------------|----|
| **#1** | **Variant 2: Statsig-First PLG** | **$620–$3,450/mo** (Statsig Pro: $300–1,200; Segment: $120–600; PostHog: $50–400; Clearbit: $100–800; HubSpot Starter: $50–450) | Highest statistical rigor per dollar at this tier. Statsig SPRT sequential testing prevents p-hacking; company_id as experiment unit prevents within-account contamination. For PLG SaaS companies, this is the definitive stack. PostHog replaces Google Analytics + Google Optimize simultaneously. No separate ABM identification budget required — Clearbit adds it at $100–200/mo. |
| **#2** | **Variant 3: GrowthBook OSS + Hightouch** | **$1,200–$4,800/mo** (GrowthBook Cloud Pro: $0–500; dbt Cloud: $0–300; Hightouch: $0–1,200; Mutiny Starter: $1,000–2,000; Snowflake: $200–800) | Warehouse-native experimentation with OSS core means zero vendor lock-in. Bayesian mode with dbt-computed exposures is auditable and debuggable. Adding Mutiny at the high end of this tier unlocks account-level content personalization. The correct architecture for data-forward teams that already have Snowflake + dbt. |
| **#3** | **Variant 4: HubSpot ABM Mid-Market** | **$2,300–$4,400/mo** (HubSpot Marketing Hub Pro: $890; HubSpot Sales Hub Pro: $500; VWO Business: $199–499; Clearbit: $200–500; LinkedIn Ads: $500–2,000) | If the company is already on HubSpot (very likely for B2B), this tier requires the least net-new spend. VWO replaces Google Optimize with a Bayesian engine and is not a code-heavy setup. HubSpot Smart Content handles email + landing page personalization without a separate tool. ABM depth is limited (no 6sense) but correct for companies with <2,000 target accounts. |

**Tier 2 anti-pattern:** Avoid Terminus ($2,000–5,000/mo base) without also budgeting for Bombora intent data ($1,500–3,000) and ad spend — the tool has no value without the complete stack. Avoid Dynamic Yield at this tier ($6,000+ minimum).

---

### Tier 3: $5,000+/month

**Constraint:** Full enterprise ABM is now viable. The decision axis becomes: B2B enterprise ABM (6sense-led), e-commerce personalization (Bloomreach/Dynamic Yield), or PLG at scale (Statsig + Mutiny overlay).

| Rank | Variant | Monthly Cost (2026) | Why This Tier |
|------|---------|--------------------|----|
| **#1** | **Variant 1: 6sense + Optimizely Enterprise** | **$18,000–$45,000/mo** (6sense Revenue AI: $8,000–18,000; Optimizely Feature Experimentation: $4,000–10,000; Mutiny Growth: $1,500–4,000; Segment CDP: $1,200–3,000; Salesforce + Marketo add-on: $2,500–6,000; Snowflake + dbt: $800–2,000) | Highest precision + rigor combination in this document. 6sense buying-stage AI model is the industry gold standard for B2B account identification. Optimizely CUPED + sequential testing is the fastest path to statistically valid experiments on enterprise traffic. Justified when: annual pipeline influenced exceeds $5M, Salesforce + Marketo are already in place, and a dedicated marketing ops person exists. Not justified below this threshold. |
| **#2** | **Variant 12: OSS Eppo + GrowthBook + PostHog + dbt (scaled)** | **$5,000–$15,000/mo** (Eppo Growth: $2,000–5,000; PostHog Scale: $500–2,000; Snowflake + dbt Team: $500–2,000; Hightouch Business: $500–2,000; Mutiny Growth: $1,500–4,000; engineering time: allocated separately) | Best rigor-per-dollar at this tier. CUPED + mSPRT via Eppo is statistically superior to Optimizely for warehouse-native teams. For a marketing analytics company, this stack is also a credibility asset — running Eppo-powered experiments demonstrates methodological sophistication to clients. Adding Mutiny brings ABM personalization without 6sense's cost. Correct for companies that want to own the data and avoid vendor lock-in at scale. |
| **#3** | **Variant 7: Bloomreach E-com** | **$5,300–$14,800/mo** (Bloomreach Discovery: $1,500–5,000; Bloomreach Engagement: $1,500–7,000; Klaviyo: $0–500; Shopify Plus if applicable: $2,300) | Best choice for e-commerce companies entering this tier. Unified search + CDP + personalization + experimentation in one platform eliminates the integration tax. Bloomreach Predictions (churn, LTV, next-purchase) are production-ready ML with no custom data science required. Note: only applies if the company has a product catalog. B2B service companies without an e-commerce storefront should skip this and use Tier 3 rank #1 or #2. |

**Tier 3 anti-pattern:** Do not buy Adobe Experience Enterprise (Variant 5, $25,000–80,000/mo) unless Adobe AEM and Marketo are already deployed and an Adobe architect is on staff. Buying into Adobe cold is a 12-month implementation risk with no guarantee of ROI.

---

## Part 3: TOP 3 Per Geography

### Global Stack (US/EU Primary)

| Rank | Variant | Rationale |
|------|---------|-----------|
| **#1** | **Variant 2: Statsig-First PLG** | Segment CDP + Statsig + PostHog stack is the current default for US/EU PLG SaaS. All components are GDPR-compliant with EU data residency options. Statsig warehouse native exports to BigQuery/Snowflake. No data sovereignty issues for EU. |
| **#2** | **Variant 3: GrowthBook OSS + Hightouch** | Self-hosting GrowthBook gives full data sovereignty. Hightouch → Mutiny pattern is battle-tested in US/EU B2B. dbt + warehouse architecture is the correct long-term foundation for a data-forward company. |
| **#3** | **Variant 1: 6sense + Optimizely** | For companies that have scaled to enterprise ABM (Salesforce + Marketo backbone), this is the definitive global B2B stack. 6sense's IP graph has deepest coverage in the US market; EU coverage is growing but still US-biased. |

### Russian Market Stack (RU Primary, CIS Adjacent)

**RU ABM platform gap acknowledged explicitly:** No global ABM platform (6sense, Demandbase, Terminus, Mutiny, Bloomreach) operates data centers in Russia or has obtained the ROSKOMNADZOR operator certification required for 152-ФЗ personal data storage. As of April 2026, there is no Russian-market equivalent of 6sense. The intent data layer (predictive buying stage AI) does not exist in the Russian B2B market in any comparable form.

Practical implications:
- RU ABM = **rules-based segmentation** (OKVED, revenue tier, geography, НДС status), not AI-driven stage prediction
- RU experimentation = **Яндекс.Метрика Эксперименты** (basic, no CUPED) or self-hosted GrowthBook on RU VPS
- RU personalization = **Mindbox** (communications) + **Retail Rocket** (e-com recommendations) — no Mutiny equivalent exists for Russia
- RU identity resolution = **Контур.Компас** + ЕГРЮЛ INN lookup, not Clearbit Reveal (Clearbit has near-zero RU IP-to-company coverage)

| Rank | Variant | Rationale |
|------|---------|-----------|
| **#1** | **Variant 6: Mindbox + Retail Rocket** | The only stack in this document that is fully 152-ФЗ compliant with Russian data centers. Mindbox is the most mature RU CDP. For e-commerce or B2C SaaS companies in Russia, this is the only viable full-stack option. Яндекс.Метрика Эксперименты provides free (limited) A/B testing within the RU ecosystem. |
| **#2** | **Variant 12: OSS Eppo + GrowthBook (self-hosted on RU VPS)** | GrowthBook self-hosted on a Yandex.Cloud or Selectel VPS is 152-ФЗ compliant by architecture. Eppo can be configured to read from a Yandex Managed PostgreSQL or ClickHouse instance. This is the highest-rigor Russian experimentation option available — but it is engineering-heavy and has no ABM personalization layer. Correct for data-driven Russian SaaS teams with a small warehouse budget. |
| **#3** | **Variant 4: HubSpot ABM Mid-Market (with RU data caveats)** | HubSpot has a GDPR DPA but no 152-ФЗ Russian data operator status. Acceptable if: (a) personal data of Russian citizens is NOT stored in HubSpot (use only company-level, anonymized data), or (b) the company operates as a Russian legal entity processing only business contact data under the B2B exemption. VWO has a Russian-language interface and EU data residency. For B2B marketing analytics companies targeting Russian companies without consumer personal data, this is a pragmatic mid-market path. Legal review required. |

**RU stack gap summary:** Precision (AI buying-stage intent), content personalization (Mutiny-class), and enterprise ABM advertising (6sense DSP, Terminus Engage) have no Russian-market equivalents as of April 2026. The RU stack delivers segmentation and communications automation — not predictive ABM.

### Dual-Market Stack (RU + Global Simultaneously)

| Rank | Variant | Rationale |
|------|---------|-----------|
| **#1** | **Variant 3: GrowthBook OSS + Hightouch (dual deployment)** | Run two GrowthBook instances: one self-hosted on Yandex.Cloud (RU, 152-ФЗ compliant) + one on AWS EU (global, GDPR compliant). Experiment metrics stay in separate warehouses. Hightouch syncs RU results to AmoCRM/RetailCRM; global results to HubSpot. Only architecture that achieves genuine dual-market statistical rigor without a single-vendor compromise. |
| **#2** | **Variant 12: OSS Eppo + GrowthBook (separate data residency zones)** | Same dual-deployment pattern as above but with Eppo's CUPED + mSPRT replacing GrowthBook's Bayesian engine for the global instance. RU instance stays on self-hosted GrowthBook (Eppo requires US/EU cloud infrastructure). Higher rigor on the global side; adequate on the RU side. Best dual-market statistical setup achievable in 2026. |
| **#3** | **Variant 2: Statsig (global) + Variant 6: Mindbox (RU) — parallel** | Run Statsig for the global product/SaaS layer (GDPR-compliant, EU data residency option available) while running Mindbox for the Russian communications and personalization layer independently. Accept that these two systems do not share experiment IDs or metric definitions — they are separate activation systems for separate markets. Operationally simple; analytically fragmented. Correct for companies where RU and Global products are effectively different deployments. |

---

## Part 4: Buy vs. Build Analysis

### When to Buy (SaaS-First)

**Buy when:**
- Team has fewer than 3 engineers allocatable to marketing infrastructure
- Time-to-first-experiment matters more than long-term cost efficiency
- The use case is well-defined and fits a vendor's core product (e.g., PLG SaaS → Statsig; e-com → Bloomreach)
- The company has not yet validated whether experimentation generates ROI — buy to de-risk the hypothesis before committing engineering hours

**Best buy choices by use case:**

| Use Case | Best SaaS Buy | Monthly Cost (2026) |
|----------|--------------|---------------------|
| PLG SaaS, global | Statsig Pro | $300–1,200 |
| Mid-market B2B, HubSpot shop | HubSpot ABM + VWO | $2,300–4,400 |
| E-commerce (Shopify Plus) | Bloomreach | $5,300–14,800 |
| Enterprise B2B ABM | 6sense + Optimizely | $18,000–45,000 |
| Russian market CDP + comms | Mindbox | $550–1,300 |

### When to Build (OSS/Custom-First)

**Build when:**
- A data warehouse (Snowflake/BigQuery/Redshift) is already in place and dbt models exist
- Statistical rigor is a business-critical credibility requirement (e.g., a marketing analytics company presenting experiment results to clients)
- The company intends to own the experiment results as a proprietary asset
- SaaS vendor pricing would exceed $2,000/mo but warehouse infrastructure is already paid
- Russian market data residency requires self-hosted infrastructure

**Best build choices:**

| Use Case | Build Stack | Monthly Cost (2026) |
|----------|------------|---------------------|
| Experimentation, any market | GrowthBook OSS + dbt + self-hosted PostHog | $0–300 (excl. warehouse) |
| High-rigor experimentation, global | Eppo + GrowthBook + dbt + PostHog | $750–4,000 |
| RU-compliant experimentation | GrowthBook self-hosted on Yandex.Cloud/Selectel | $100–400 (VPS + warehouse) |
| Dual-market personalization | Custom CDP segments → Hightouch → market-specific activation | $500–2,500 |

**Build cost vs. buy crossover:** At approximately $2,500–3,000/mo SaaS spend, the annualized licensing cost ($30–36K/yr) justifies 200–300 engineering hours of build investment. For a marketing analytics company with internal engineering capacity, the crossover is typically reached at 6–9 months of Statsig Pro or GrowthBook Cloud Pro usage.

---

## Part 5: Anti-Patterns — What Not to Do

### Anti-Pattern 1: Using Google Optimize in 2026

Google Optimize was shut down on September 30, 2023. Any A/B testing documentation, tutorial, or agency recommendation referencing Google Optimize is outdated. The correct migration paths are:
- **Free replacement:** GrowthBook OSS (identical redirect/element test functionality + warehouse-native)
- **SaaS replacement:** Statsig Experiments or VWO
- **Enterprise replacement:** Optimizely, Eppo

### Anti-Pattern 2: Buying 6sense Without Salesforce + Marketo Already Deployed

6sense Revenue AI requires a Salesforce account object as the entity for buying-stage predictions. Without Salesforce, 6sense cannot close the loop between intent signal and sales activation. Companies that buy 6sense without an existing Salesforce + Marketo backbone will spend 3–6 months in implementation with no activation benefit. Cost: $8,000–18,000/mo for a tool that cannot be used. Do not do this.

### Anti-Pattern 3: Running Client-Side Experiments Without a Server-Side Control Layer

Client-side A/B testing (via JavaScript injection) suffers from flicker (the original content briefly renders before the variant loads), bot contamination, and browser caching inconsistencies. For any experiment that personalization decisions must be consistent within a session or account, server-side assignment is mandatory. Use Statsig or LaunchDarkly SDKs (server-side) rather than VWO or Optimizely in purely client-side "visual editor" mode.

### Anti-Pattern 4: Treating Mutiny as an Experimentation Tool

Mutiny is a website personalization tool, not an experimentation platform. Its built-in A/B testing is frequentist with no CUPED variance reduction and no sequential testing protection. Using Mutiny experiments as the primary source of statistical truth for business decisions is methodologically unsound — particularly for a marketing analytics company that advises clients on measurement. Use Mutiny for activation; use Statsig/GrowthBook/Eppo for analysis.

### Anti-Pattern 5: Applying Global ABM Tools to Russian B2B Market Without Clearbit Workaround

Clearbit Reveal has approximately 30–40% match rate for Russian IP addresses. Demandbase and 6sense have near-zero Russian B2B intent coverage. Running 6sense or Mutiny without additional Russian identification fallback means 60–70% of Russian website visitors receive the default (un-personalized) experience. The correct workaround for Russian visitor identification: Яндекс.Метрика audience data (first-party) + form enrichment with INN/ОГРН lookup via Контур.API + UTM-based company segmentation.

### Anti-Pattern 6: Single-Vendor Lock-In at the Experiment Layer

Optimizely, Dynamic Yield, and Adobe Target each have proprietary experiment assignment schemas that are not transferable. If you run 12 months of experiments in Optimizely and decide to migrate to Statsig, your historical assignment data is not portable. The correct architecture: use a CDP (Segment or Rudderstack) as the neutral event bus; store raw assignment events in your own warehouse. This makes future migrations from any experimentation vendor non-destructive.

### Anti-Pattern 7: Buying Terminus + Drift Without Ad Spend Budget

Terminus ABM is an ad-serving + web personalization platform. Without the Bombora intent data layer ($1,500–3,000/mo) and active ABM ad spend ($2,000–8,000/mo), Terminus provides only basic web section swaps (worse than Mutiny at similar cost). Drift/Salesloft Conversations without Tier-1 sales rep availability for live routing is a chatbot that frustrates prospects. The Terminus + Drift stack requires the full budget ($7,300–20,800/mo including ad spend) to justify itself.

---

## Part 6: Migration Paths

### Path A: From Google Optimize (Sunset) to Current Stack

**If you are migrating from Google Optimize:**

```
Google Optimize (sunset Sept 2023)
  ↓
Step 1: Audit all running/paused experiments → export variant data
  ↓
Step 2: Install GrowthBook OSS (self-hosted, 1–2 days)
  → Replaces: redirect tests, element change tests, visual editor tests
  → Pricing: $0 (self-hosted) or $0–500/mo (GrowthBook Cloud)
  ↓
Step 3: If warehouse exists → configure warehouse-native mode
  → GrowthBook reads experiment_assignments + conversion events from Snowflake/BigQuery
  → Same SQL models power both GrowthBook analysis and existing BI
  ↓
Step 4: Add Eppo (optional, $500–2,000/mo) for CUPED + sequential testing
  → Upgrades from Bayesian to frequentist with variance reduction
  → Recommended if running >5 concurrent experiments
  ↓
Step 5: Add PostHog ($0–400/mo) for session replay + funnels
  → Replaces Google Analytics behavioral analysis
  → PostHog feature flags can optionally sync with GrowthBook
```

**Timeline:** 1–2 weeks to running first experiment. Full migration (historical data ported, metric catalog rebuilt) 3–4 weeks.

---

### Path B: From HubSpot Smart Content Alone to Full ABM Stack

**If you have HubSpot but want to upgrade personalization depth:**

```
HubSpot Smart Content (basic list-based personalization)
  ↓
Step 1: Add VWO ($199–499/mo)
  → Runs A/B tests on HubSpot CMS pages without developer
  → Bayesian engine handles low-traffic sites better than frequentist
  ↓
Step 2: Add Clearbit Enrichment ($100–500/mo)
  → Enriches form fills with company firmographics
  → HubSpot company properties auto-populate; triggers Smart Content segments
  ↓
Step 3 (optional): Add Mutiny ($1,500+/mo)
  → Account-level headline + CTA swaps by Clearbit company attributes
  → Supplements HubSpot Smart Content for website (not email) layer
  ↓
Step 4 (at scale): Add 6sense ($8,000+/mo)
  → Replaces Clearbit Reveal with predictive buying-stage intent
  → Requires Salesforce as CRM backbone; HubSpot must sync to SFDC first
```

**Timeline:** Steps 1–2: 1 week. Step 3: 2–3 weeks. Step 4: 3–6 months (6sense calibration).

---

### Path C: From Mindbox (RU) to Dual-Market Stack

**If you are running Mindbox for Russia and need to add a global layer:**

```
Mindbox (RU CDP + campaigns, 152-ФЗ compliant)
  ↓
Step 1: Stand up Segment CDP for global visitors (EU data residency)
  → DO NOT route Russian user data through Segment → stays in Mindbox
  → Segment handles US/EU/global user events only
  ↓
Step 2: Add Statsig (global experimentation)
  → company_id from Segment as experiment unit
  → Statsig EU cloud instance (Frankfurt) for GDPR compliance
  ↓
Step 3: Add GrowthBook OSS on RU VPS (Yandex.Cloud / Selectel)
  → Connects to ClickHouse or PostgreSQL in Russian data center
  → RU user experiment events stay on-premises, 152-ФЗ compliant
  ↓
Step 4: Unify reporting
  → Export RU metrics from GrowthBook → CSV/API → internal BI
  → Export global metrics from Statsig warehouse native → BigQuery/Snowflake
  → Manual or dbt-based cross-market comparison dashboard
```

**Key constraint:** Unified cross-market identity stitching (same user across RU and Global) is not possible without either (a) accepting 152-ФЗ risk by routing to a single global system, or (b) maintaining two permanently separate identity graphs with cross-reference only at aggregate/cohort level. Recommendation: accept fragmentation at the user level; unify only at campaign-performance level.

**Timeline:** Steps 1–2: 2–3 weeks. Step 3: 1–2 weeks (VPS + GrowthBook setup). Step 4: 4–6 weeks (BI modeling).

---

### Path D: From Lightweight (Mutiny + Clearbit Startup) to Enterprise ABM

**If you started with Mutiny + Clearbit and need to scale:**

```
Mutiny + Clearbit (startup ABM, <$3,000/mo)
  ↓
Step 1: Add Segment CDP (team tier, $120–600/mo)
  → Centralizes all Clearbit reveal events + Mutiny engagement events
  → Feeds into warehouse for experiment analysis
  ↓
Step 2: Add Statsig (or GrowthBook + Eppo)
  → Upgrades Mutiny's basic frequentist A/B to SPRT sequential testing
  → Mutiny handles activation; Statsig handles statistical analysis
  ↓
Step 3: Add 6sense (when budget allows, $8,000+/mo)
  → Replaces Clearbit Reveal with AI buying-stage prediction
  → Mutiny reads 6sense stage data natively (pre-built integration)
  → Requires Salesforce CRM to activate the closed-loop pipeline
  ↓
Step 4 (optional): Add Optimizely or Eppo for full CUPED experiments
  → Replaces Statsig if Optimizely's sequential testing + Opal AI are needed
  → Justified when running >20 concurrent experiments across product + marketing
```

**Timeline:** Steps 1–2: 2–4 weeks. Step 3: 2–4 months (6sense data calibration period). Step 4: 1–3 months.

---

## Part 7: Persona-Specific Recommendations

### Persona A: Product-Led SaaS (PLG)

**Profile:** B2B SaaS company, $2M–$50M ARR, self-serve growth motion, engineering team of 5–20, marketing team of 1–3. Key metrics: activation rate, trial-to-paid conversion, feature adoption by company segment.

**Primary recommendation: Variant 2 (Statsig-First PLG)**

Rationale:
- company_id as experiment unit prevents within-account contamination — critical for B2B SaaS where multiple users share an account
- SPRT sequential testing means experiments stop at significance, not at a pre-set date — directly reduces time-to-decision in a fast-shipping environment
- Statsig Pulse auto-computes guardrail metrics (error rate, latency) alongside business metrics — engineering and marketing share one dashboard
- PostHog session replay closes the "why did the experiment move the metric" loop without a separate product analytics tool

**Supplementary: Add Clearbit ($100–400/mo)** for company-level firmographic segmentation. Pass `company_size`, `industry`, and `plan` as Statsig custom dimensions — instant account-level experiment slicing without a separate ABM tool.

**Budget guidance:** Start at $620–1,200/mo (Statsig Pro + Segment free + PostHog free + Clearbit starter). Scale to $3,000–4,500/mo as experiment volume grows. Do not buy 6sense or Mutiny until ARR exceeds $20M and a dedicated ABM budget exists.

---

### Persona B: B2B Enterprise (High-ACV, Long Sales Cycle)

**Profile:** B2B company selling $50K–$500K ACV contracts, 6–18 month sales cycle, marketing team of 5–15, SDR/AE sales motion, Salesforce as CRM. Key metrics: pipeline influenced, account engagement score, deal stage velocity.

**Primary recommendation: Variant 1 (6sense + Optimizely) — at $5,000+/mo tier only**

At mid-market budget ($2,300–4,400/mo): **Variant 4 (HubSpot ABM + VWO)** first, migrate to 6sense when pipeline justifies it.

Rationale for 6sense at scale:
- AI buying-stage prediction converts anonymous site traffic into actionable pipeline signal — the exact problem that slows B2B enterprise growth
- 6sense DSP retargeting reaches accounts not yet on the site — fills the top-of-funnel gap that PLG stacks cannot address
- Optimizely CUPED + sequential testing enables rapid website experiment iteration during account consideration phase

**Rationale for HubSpot ABM as entry:**
- If <1,000 target accounts, HubSpot ABM tier + Smart Content + VWO handles the use case at 1/10th the cost
- VWO Bayesian handles low-traffic ABM landing pages better than Statsig's frequentist engine (Bayesian is more reliable with <500 visitors/variant)
- Zero additional tooling if already on HubSpot Professional; negligible change management

**RU B2B enterprise gap note:** There is no Russian equivalent of 6sense for B2B account intent. Russian B2B ABM must rely on: Контур.Компас firmographic segmentation + HH.ru hiring signal scraping + Яндекс.Директ retargeting lists. Intent signal depth is approximately 30–40% of what 6sense provides for global markets.

---

### Persona C: E-Commerce

**Profile:** E-commerce company on Shopify Plus or Magento, $5M–$50M GMV, product catalog of 500–50,000 SKUs, email + SMS marketing stack, GA4 or Яндекс.Метрика for analytics. Key metrics: AOV, repeat purchase rate, cart abandonment recovery, search-to-purchase conversion.

**Global e-commerce: Variant 7 (Bloomreach)**

Rationale:
- Unified search + merchandising + CDP + personalization in one platform eliminates the 3–5 tool integration tax that kills e-commerce marketing velocity
- Bloomreach Predictions (next-purchase, churn, LTV) are production-ready without custom data science — they plug directly into Scenarios (automated journeys)
- Bloomreach Discovery A/B testing on search result rankings is unique; no other stack provides this for catalog-heavy retailers
- Shopify Plus bidirectional sync is the best native integration in the market

**Russian e-commerce: Variant 6 (Mindbox + Retail Rocket)**

Rationale:
- Retail Rocket's recommendation model is trained on RU e-commerce behavioral patterns; global tools (Dynamic Yield, Bloomreach) have lower initial recommendation quality for Russian catalogs
- Mindbox + Яндекс.Метрика + RetailCRM integration is the canonical Russian e-commerce stack used by Wildberries-adjacent brands
- All components process data in Russian data centers; 152-ФЗ and ФЗ-38 (advertising law) compliance is built in
- Flocktory Exchange enables cross-brand post-purchase offers — unique to Russian market; no global equivalent

**Budget note (e-commerce):** Bloomreach starts at $5,300/mo (Shopify Plus included). Mindbox starts at $550/mo. The 10x cost difference reflects the global e-commerce market's acceptance of SaaS margins that the Russian market has not yet reached. Neither is justified at sub-$5M GMV — use Klaviyo + GrowthBook instead at that scale.

---

## Summary Recommendation Table

| Persona | Budget Tier | Primary Stack | Monthly Cost (2026) |
|---------|-------------|--------------|---------------------|
| PLG SaaS | <$500/mo | GrowthBook OSS + PostHog free | $0–250 |
| PLG SaaS | $500–5,000/mo | Statsig Pro + Segment + PostHog + Clearbit | $620–3,450 |
| PLG SaaS | $5,000+/mo | Statsig + Mutiny + Eppo (at scale) | $5,000–12,000 |
| B2B Enterprise | <$500/mo | GrowthBook OSS + dbt (warehouse-native) | $0–300 |
| B2B Enterprise | $500–5,000/mo | HubSpot ABM + VWO + Clearbit | $2,300–4,400 |
| B2B Enterprise | $5,000+/mo | 6sense + Optimizely + Mutiny | $18,000–45,000 |
| E-Commerce (Global) | $500–5,000/mo | GrowthBook + Klaviyo + PostHog | $500–2,500 |
| E-Commerce (Global) | $5,000+/mo | Bloomreach (Discovery + Engagement) | $5,300–14,800 |
| E-Commerce (RU) | $500–5,000/mo | Mindbox + Retail Rocket | $1,190–3,135 |
| Dual-Market | $500–5,000/mo | GrowthBook OSS (RU VPS) + Statsig (Global) | $700–3,800 |
| Dual-Market | $5,000+/mo | Eppo + GrowthBook dual-deploy + Mindbox RU | $3,000–8,000 |

---

*Based on research files 01–05. Google Optimize sunset September 30, 2023 — do not reference in any recommendation. RU ABM intent data gap acknowledged: no 6sense/Demandbase equivalent exists for Russian B2B market as of April 2026. All costs reflect 2026 pricing.*
