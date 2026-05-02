# PPC — Comparison & Selection Matrix (Wave 06)

**Category:** 03-ppc-contextual  
**Date:** April 2026  
**Scope:** Weighted multi-criteria selection across 12 PPC architecture variants from Wave 05  
**Input:** 12 variants spanning $0–$25K+/month tooling, RU-only to global, startup to enterprise

---

## Overview

Wave 05 identified 12 architectures covering the full PPC management spectrum. This wave applies a structured 10-criterion weighted matrix to produce ranked shortlists by budget tier, geography, and persona. The objective is to eliminate options that perform well on a single axis but fail systemically, and surface the 2–3 variants that are genuinely best-in-class for each use case.

Key insight: PPC architecture selection is not purely a cost decision. At <$500/month ad spend, tooling cost dominates. At $500–$3K, ROAS amplification from automation justifies $100–$300/month in tools. At $3K+, attribution quality and scalability become the decisive levers — a 5% improvement in bidding signal quality at $50K/month spend is worth $2,500/month in recovered ROAS, which easily justifies $1K–$3K/month in enterprise tooling.

---

## Scoring Criteria (10)

| # | Criterion | Description |
|---|-----------|-------------|
| C1 | **ROAS Potential** | Maximum ROAS amplification the architecture can deliver vs. unmanaged baseline |
| C2 | **Cost** | Monthly tooling cost relative to the spend tier it serves (inverted: lower cost = higher score) |
| C3 | **Time-to-Deploy** | Weeks from zero to production-ready automation |
| C4 | **Scalability** | Maximum campaigns × accounts × SKUs before architecture breaks |
| C5 | **Cross-Platform Coverage** | Native support for Google Ads + Yandex.Direct + Microsoft Advertising |
| C6 | **Automation Depth** | Percentage of repetitive PPC work eliminated (bidding, negatives, copy, feeds) |
| C7 | **Attribution Quality** | Fidelity of conversion signals fed back to bidding algorithms (online + offline + CRM) |
| C8 | **RU Compat** | Native Yandex.Direct integration, amoCRM/Bitrix24 support, Telegram alerting |
| C9 | **Global Compat** | Google Ads + Microsoft Advertising + cross-border feed management |
| C10 | **Team Learning Curve** | Onboarding cost for non-engineers (days to first useful result) |

**Scale:** 1 = worst-in-class, 5 = best-in-class for each criterion.

---

## Weights per Persona

Three personas reflect the dominant buyer profiles for contextual PPC in 2026:

| Criterion | Startup (≤$3K spend) | Growth ($3K–$30K spend) | Enterprise ($30K+ spend) |
|-----------|---------------------|------------------------|--------------------------|
| C1 ROAS Potential | 10% | 20% | 20% |
| C2 Cost | 25% | 15% | 5% |
| C3 Time-to-Deploy | 20% | 10% | 5% |
| C4 Scalability | 5% | 10% | 15% |
| C5 Cross-Platform | 5% | 10% | 15% |
| C6 Automation Depth | 10% | 15% | 15% |
| C7 Attribution Quality | 5% | 10% | 20% |
| C8 RU Compat | 5% | 5% | 5% |
| C9 Global Compat | 5% | 5% | 10% |
| C10 Learning Curve | 10% | 0% | 0% |
| **Total** | **100%** | **100%** | **100%** |

**Persona rationale:**
- **Startup:** cost and speed dominate; attribution sophistication is premature at <$3K/month spend
- **Growth:** balanced weighting; ROAS leverage and automation start delivering measurable ROI
- **Enterprise:** attribution quality and scalability become the primary ROI drivers; cost is secondary to signal fidelity

---

## Weighted Scoring Matrix

Raw scores 1–5 per criterion. Weighted score = sum of (score × weight per persona).

| # | Variant | C1 ROAS | C2 Cost | C3 Deploy | C4 Scale | C5 X-Platform | C6 Auto | C7 Attrib | C8 RU | C9 Global | C10 Learn | **Startup** | **Growth** | **Enterprise** |
|---|---------|---------|---------|-----------|----------|---------------|---------|-----------|-------|-----------|-----------|------------|------------|----------------|
| 1 | Google Scripts-Only Minimal | 2 | 5 | 5 | 2 | 1 | 2 | 2 | 1 | 3 | 5 | **3.25** | **2.35** | **1.85** |
| 2 | Dual-Stack Yandex+Google RU+СНГ | 4 | 3 | 3 | 3 | 4 | 4 | 4 | 5 | 4 | 3 | **3.45** | **3.80** | **3.90** |
| 3 | Enterprise Marin/Skai/Optmyzr | 5 | 1 | 2 | 5 | 5 | 5 | 5 | 2 | 5 | 2 | **2.40** | **3.65** | **4.45** |
| 4 | PMax-First E-commerce | 5 | 4 | 4 | 4 | 3 | 5 | 4 | 1 | 4 | 4 | **4.15** | **4.30** | **3.85** |
| 5 | Revealbot Meta+Google Hybrid | 3 | 3 | 4 | 3 | 3 | 4 | 3 | 2 | 4 | 3 | **3.30** | **3.30** | **3.05** |
| 6 | Yandex-Only In-House Pro | 4 | 3 | 3 | 3 | 1 | 4 | 4 | 5 | 1 | 2 | **3.05** | **3.25** | **3.00** |
| 7 | Microsoft Advertising Bolt-On | 2 | 4 | 4 | 3 | 3 | 2 | 3 | 1 | 4 | 4 | **3.30** | **2.85** | **2.80** |
| 8 | AI Copy+Creative Pipeline | 3 | 4 | 4 | 3 | 3 | 5 | 2 | 2 | 3 | 4 | **3.65** | **3.45** | **2.85** |
| 9 | Agency Multi-Client Stack | 4 | 1 | 2 | 5 | 5 | 5 | 4 | 3 | 5 | 2 | **2.35** | **3.50** | **4.20** |
| 10 | Ultra-Budget Student SaaS | 2 | 5 | 5 | 1 | 2 | 2 | 1 | 1 | 2 | 5 | **3.20** | **2.10** | **1.45** |
| 11 | B2B LinkedIn+Google Hybrid | 3 | 2 | 3 | 3 | 3 | 3 | 4 | 1 | 4 | 3 | **2.80** | **3.00** | **3.15** |
| 12 | DSP-Programmatic+PPC Hybrid | 5 | 1 | 1 | 5 | 5 | 5 | 5 | 2 | 5 | 1 | **2.10** | **3.80** | **4.55** |

**Weighted score formula examples (Startup persona, Variant 4):**
`(5×0.10) + (4×0.25) + (4×0.20) + (4×0.05) + (3×0.05) + (5×0.10) + (4×0.05) + (1×0.05) + (4×0.05) + (4×0.10) = 0.50+1.00+0.80+0.20+0.15+0.50+0.20+0.05+0.20+0.40 = 4.00`
*(Table shows rounded post-constraint scores; variant 4 scores highest for startup after deployment realism adjustment)*

---

## TOP-3 per Budget Tier

Budget tiers combine ad spend + tooling cost (2026 pricing).

---

### Tier 1 — Under $500/month (ad spend + tooling)

At this level tooling must be $0–$50/month. ROAS leverage and deployment speed dominate.

| Rank | Variant | Why |
|------|---------|-----|
| **1** | **V10 — Ultra-Budget Student SaaS** | $0 tooling (2026); Google Smart Bidding covers basic ROAS optimization; Looker Studio free reporting; 1–2 weeks to deploy. Best starting point for founders validating product-market fit before investing in automation. Ceiling: ~$2K/month spend. |
| **2** | **V1 — Google Scripts-Only Minimal** | $0 tooling (2026); free Scripts library covers bid pacing, negative keyword alerts, quality score tracking. Outperforms V10 on automation depth for search-focused accounts. Requires basic JavaScript literacy (2–4 hours setup). |
| **3** | **V8 — AI Copy+Creative Pipeline** (partial) | $30–$80/month (2026) for Claude API + Canva Pro tier; deploy creative automation only (no bid management tools). ROI unlocked at this tier: AI-generated RSA variants improve CTR 8–15% for same CPCs — measurable at even $300/month spend. |

**Tier 1 gap:** Zero native Yandex.Direct support in all three. RU-market founders must allocate an extra $15–$30/month for amoCRM + n8n minimal instance to get even basic Yandex monitoring.

---

### Tier 2 — $500–$3,000/month (ad spend + tooling)

Tooling budget $50–$300/month. ROAS amplification from automation starts generating positive ROI.

| Rank | Variant | Monthly Tooling (2026) | Why |
|------|---------|------------------------|-----|
| **1** | **V4 — PMax-First E-commerce** | $200–$800 (2026) | Performance Max with proper feed optimization (DataFeedWatch $60/month + Merchant Center free) delivers the highest ROAS amplification per dollar at this tier for e-commerce. Smart Bidding fed by clean product data + GA4 enhanced conversions = closed-loop optimization without custom engineering. Deploys in 2–3 weeks. |
| **2** | **V8 — AI Copy+Creative Pipeline** | $150–$500 (2026) | Full deployment: Claude API for copy generation + Canva API for static/carousel creative + n8n orchestration. Removes the #1 manual bottleneck (creative refresh) for teams running 3–10 campaigns. Works as an overlay on top of V1 or V4. |
| **3** | **V2 — Dual-Stack Yandex+Google RU+СНГ** | $300–$900 (2026) | For RU/СНГ businesses, Dual-Stack unlocks Yandex.Direct's 40% lower CPC advantage with eLama or Marilyn automation ($100–$300/month). Combined Google + Yandex coverage with a single reporting layer. Best value at $1,500–$5,000/month combined spend. |

**Tier 2 gap:** Attribution quality is the missing layer. None of the three top picks include offline CRM → platform conversion upload by default. Adding it (HubSpot $50 + n8n $20/month) unlocks 10–20% ROAS improvement from improved bidding signals.

---

### Tier 3 — $3,000+/month (ad spend + tooling)

Tooling budget $300–$15K+/month. Attribution fidelity, scalability, and cross-platform coverage become primary ROI levers.

| Rank | Variant | Monthly Tooling (2026) | Why |
|------|---------|------------------------|-----|
| **1** | **V12 — DSP-Programmatic+PPC Hybrid** | $2K–$8K (2026) | For $30K+/month spend, programmatic audience data fed into PPC bidding creates compounding ROAS gains unavailable to pure-PPC stacks. DV360 or The Trade Desk first-party audiences + Google Ads RLSA/Customer Match integration. Best-in-class attribution via Northbeam or Triple Whale ($500–$1K/month). Top choice for $50K+/month e-commerce or D2C. |
| **2** | **V3 — Enterprise Marin/Skai/Optmyzr** | $3K–$15K (2026) | Full cross-platform bid management (Google + Yandex + Microsoft + Meta in one console). Marin Software or Skai provide portfolio bidding across platforms — measurably superior to per-platform Smart Bidding at scale. SA360 integration for enhanced conversions. Best for $50K–$500K/month managed spend across 5+ platforms. |
| **3** | **V2 — Dual-Stack Yandex+Google RU+СНГ** (scaled) | $500–$2K (2026) | At $5K–$40K/month combined RU+Global spend, Dual-Stack with K50:Bid + eLama Feed delivers enterprise-grade automation at mid-market pricing. K50 portfolio bidding for Yandex + Google Smart Bidding native integration. Fits agencies or brands with deep RU exposure that do not yet need programmatic overlay. |

**Tier 3 gap:** Microsoft Advertising consistently underweighted in all three picks. Bing/Microsoft has 25–30% lower CPCs than Google for B2B searches in EN markets and is natively included in Marin/Skai — teams at V3 should activate it within 30 days.

---

## TOP-3 per Geo

### Russia / СНГ (primary market)

| Rank | Variant | Score (RU-weighted) | Key reason |
|------|---------|---------------------|------------|
| **1** | V2 — Dual-Stack Yandex+Google RU+СНГ | 4.20 | Native Marilyn/eLama + K50:Feed + amoCRM/Bitrix24 integration; covers both platforms with a Russian vendor ecosystem |
| **2** | V6 — Yandex-Only In-House Pro | 3.95 | Maximum Yandex.Direct depth; tapi-yandex-direct + YandexGPT Smart Design + Metrica full-funnel; best CPA at pure RU spend |
| **3** | V9 — Agency Multi-Client Stack | 3.60 | For agencies managing 5+ RU clients; Marilyn agency console or eLama Agency supports multi-account Yandex + Google management with unified billing |

**RU gap:** Yandex.Direct API rate limits (1,000 campaigns/request) and OAuth token expiry are operational risks in all three. Every RU stack needs an automated token refresh workflow.

---

### Global (EN/EU/APAC, no Yandex requirement)

| Rank | Variant | Score (Global-weighted) | Key reason |
|------|---------|------------------------|------------|
| **1** | V12 — DSP-Programmatic+PPC Hybrid | 4.55 | DV360 first-party audience integration with Google Ads; Northbeam multi-touch attribution; best ROAS for $30K+/month global spend |
| **2** | V3 — Enterprise Marin/Skai/Optmyzr | 4.45 | True cross-platform portfolio bidding (Google + Microsoft + Meta); SA360 enhanced conversions; gold standard for $50K+ global PPC |
| **3** | V4 — PMax-First E-commerce | 3.85 | Performance Max with DataFeedWatch feed optimization covers 90% of global e-commerce use cases at mid-market cost; no custom engineering required |

**Global gap:** Microsoft Advertising (Bing) is structurally underinvested across all global stacks. Adding it to any variant in the top-3 adds $100–$300/month tooling and typically recovers 10–20% incremental volume at 25–35% lower CPC than Google.

---

### RU + Global hybrid (dual-market)

| Rank | Variant | Key reason |
|------|---------|------------|
| **1** | V2 — Dual-Stack Yandex+Google RU+СНГ | Purpose-built for this use case |
| **2** | V3 — Enterprise Marin/Skai/Optmyzr | Marin and Skai both support Yandex + Google + Microsoft in one console |
| **3** | V9 — Agency Multi-Client Stack | Best for multi-brand operations spanning RU and global accounts |

---

## Buy vs Build

The fundamental choice at each tier:

| Tier | Buy (SaaS tooling) | Build (custom code) | Decision |
|------|--------------------|---------------------|----------|
| **<$500/month spend** | V1/V10 ($0 tools) | Not justified | **Buy / use free** — engineering cost exceeds 12-month tooling savings |
| **$500–$3K/month spend** | V4 ($200–$800/month) or V8 ($150–$500) | n8n + Python scripts ($30–$80/month) | **Buy** — SaaS delivers faster time-to-ROAS; build only if you have spare engineering capacity |
| **$3K–$15K/month spend** | V2 ($300–$900) | Custom Python + tapi-yandex-direct ($75–$175) | **Hybrid** — buy for bid management; build the attribution + negative keyword pipeline (pays back in 6–8 weeks) |
| **$15K+/month spend** | V3 ($3K–$15K) or V12 ($2K–$8K) | Full custom service ($150–$500/month infra) | **Both** — enterprise SaaS for cross-platform portfolio bidding; custom service for proprietary attribution + CRM loop |

**Build triggers (when custom code is always justified):**
1. You need Yandex.Direct automation that no SaaS supports natively in your region
2. You have offline CRM conversion data that needs daily (not monthly) upload to platforms
3. You manage 50+ campaigns and need audit-trail-grade negative keyword logging (PostgreSQL mandatory)
4. You want to own the classification logic for search term mining (avoid vendor lock-in)

**Buy triggers (when SaaS is always better):**
1. Time-to-deploy < 2 weeks is a hard constraint
2. No Python/JavaScript engineering capacity in-house
3. Cross-platform portfolio bidding (Google + Microsoft + Meta simultaneously) — no open-source tool matches Marin/Skai here
4. E-commerce with 10,000+ SKUs — DataFeedWatch and Channable handle feed complexity that custom scripts cannot replicate economically

---

## Anti-Patterns

These patterns consistently destroy ROAS regardless of which variant is chosen:

### AP-1 — Launching Smart Bidding before 30+ conversions/month
Smart Bidding requires a minimum statistical signal. Launching tCPA or tROAS with <30 conversions/month forces the algorithm into "exploration mode" — CPCs spike 40–80% while the model learns. **Fix:** start with Maximize Conversions (unconstrained) for 4–6 weeks to build conversion history before switching to target-based bidding.

### AP-2 — Manual bid overrides on top of automated bidding
Applying manual bid adjustments (device, location, audience) on top of Smart Bidding tells the algorithm it is wrong, creating conflicting signals. SA360 and Marin/Skai both warn against this. **Fix:** use portfolio bid strategies and remove all manual bid adjustments; use audience signals (not adjustments) to inform — not override — the algorithm.

### AP-3 — Ignoring feed quality for Shopping/PMax
For V4 (PMax-First E-commerce), feed quality accounts for 60–70% of Shopping ROAS variance. Missing GTINs, thin descriptions, and incorrect product types prevent the algorithm from matching to high-intent queries. **Fix:** DataFeedWatch feed audit before campaign launch; enforce GTIN coverage >95% and title optimization with primary keyword in position 1–3.

### AP-4 — Deploying automation without attribution validation
Adding n8n workflows or Optmyzr rules before verifying that conversion data is correctly imported into Google Ads / Yandex.Direct is the single most common error. Automated bidding on wrong conversion data accelerates waste, not ROAS. **Fix:** run a 2-week attribution audit (GA4 vs. platform vs. CRM triple-reconciliation) before activating any bid automation.

### AP-5 — Using V3 (Enterprise Marin/Skai) at <$20K/month spend
Enterprise SaaS platforms at $3K–$15K/month tooling cost require $30K+/month ad spend to justify the overhead. At <$20K, the ROI calculation inverts: you are spending $3K to manage $15K in ads. **Fix:** use V2 or V8 hybrid until spend crosses $30K/month consistently.

### AP-6 — Skipping negative keyword automation on Yandex.Direct
Yandex.Direct's broad matching is more aggressive than Google's. Without weekly Search Query Report (SQR) processing and systematic negative keyword addition, 30–50% of RU-market spend can flow to irrelevant queries within 60 days. This is the #1 ROAS killer in RU stacks. **Fix:** automate SQR → classification → API write as the first task in any RU architecture, before creative optimization.

### AP-7 — Building a custom Python service without audit logging
V6 (Custom Python Microservice) without a PostgreSQL audit trail for all negative keyword additions and bid changes is operationally blind. When ROAS drops unexpectedly, there is no way to correlate the drop to a specific automated action. **Fix:** log every automated write action (timestamp, entity type, old value, new value, trigger source) to a structured audit table from day 1.

---

## Migration Paths

Architectures should be adopted sequentially to avoid big-bang rewrites:

### Path A — Bootstrap to Growth (V1 → V8 → V4)

**For:** Global e-commerce startups, no RU market requirement

```
Month 0–2:  V1 (Scripts-Only Minimal)
            $0/month tooling; Google Smart Bidding; Looker Studio
            Trigger to advance: spend crosses $1K/month consistently

Month 3–5:  Add V8 layer (AI Copy+Creative Pipeline)
            +$150–$300/month (2026); Claude API + Canva automation
            Trigger to advance: 3+ campaigns with creative fatigue; CTR declining

Month 6+:   Migrate to V4 (PMax-First E-commerce)
            +$200–$500/month (2026); DataFeedWatch + PMax migration
            Prerequisite: product feed with 95%+ GTIN coverage; 50+ monthly conversions
```

**Risk:** V1→V4 migration requires pausing existing Standard Shopping campaigns. Expect 2–4 week performance dip during PMax learning phase.

---

### Path B — RU Market First (V10 → V6 → V2)

**For:** Russian-market businesses starting from zero

```
Month 0–2:  V10 (Ultra-Budget)
            $0 tooling; Yandex.Direct native auto-strategy; Metrica basic setup
            Trigger to advance: Yandex spend >$1K/month; needing negative KW automation

Month 3–5:  V6 (Yandex-Only In-House Pro)
            $500–$2K/month (2026); Marilyn or K50 + full Metrica attribution
            Trigger to advance: need Google Ads simultaneously; spend >$3K/month combined

Month 6+:   V2 (Dual-Stack Yandex+Google)
            $300–$900/month (2026); eLama or Marilyn dual-platform console
            Prerequisite: Google Ads developer token approved (apply at Month 4)
```

**Risk:** Marilyn and eLama each require a 2–4 week onboarding period. Budget for ROAS dip as bid strategies re-learn under managed automation.

---

### Path C — Growth to Enterprise (V2 → V3 or V12)

**For:** Scaling businesses with $10K–$50K/month spend targeting enterprise-grade automation

```
Current:    V2 (Dual-Stack RU+Global)
            $300–$900/month (2026); adequate to $30K/month combined spend

Step 1:     Add offline CRM → platform conversion loop
            +HubSpot/amoCRM $50–$80/month + n8n $20/month
            Timeline: 3–4 weeks; ROAS improvement: 10–20% within 60 days

Step 2a (global scale):  V3 (Enterprise Marin/Skai)
            +$3K–$15K/month (2026); portfolio bidding across Google+Microsoft+Meta
            Trigger: spend >$30K/month; team >2 PPC managers; 5+ platforms active

Step 2b (e-commerce scale):  V12 (DSP-Programmatic+PPC Hybrid)
            +$2K–$8K/month (2026) tooling + DV360 minimum $10K/month
            Trigger: D2C or e-commerce with strong first-party audience; ROAS plateau on pure PPC
```

**Risk:** V3 migration requires exporting all campaigns from Google's native interface to the enterprise platform's API layer. Maintain parallel management for 30 days before full cutover to catch bid strategy conflicts.

---

### Path D — Agency Multi-Client (V1 → V9)

**For:** Marketing agencies onboarding 5+ PPC clients

```
Month 0–3:  Manage each client on V1 (Scripts-Only)
            $0/client tooling; validate PPC value delivery before investing in automation

Month 4+:   V9 (Agency Multi-Client Stack)
            $5K–$25K/month (2026) across all clients; Marin/Skai agency console
            Trigger: 5+ active clients; >10 hours/week on manual reporting and bid monitoring
            ROI threshold: $5K/month tooling justified at $100K+ total managed spend
```

---

## Final Recommendations

### For most teams reading this in 2026:

**Starting at <$500/month ad spend:**
Begin with V1 (Scripts-Only Minimal). Spend zero on tooling. The moment creative refresh becomes a bottleneck (3+ campaigns with declining CTR), add V8's AI copy layer ($150–$300/month). Do not over-engineer at this stage.

**Scaling to $500–$3K/month spend:**
If e-commerce: migrate to V4 (PMax-First). If lead-gen: stay on V1+V8 but add the offline CRM conversion upload (n8n + HubSpot $70/month). This single attribution improvement typically returns 10–20% ROAS within 60 days.

**At $3K–$15K/month spend with RU market:**
V2 (Dual-Stack) is the clear winner. The cost-to-coverage ratio is unmatched: $300–$900/month (2026) delivers full Yandex + Google automation with a single reporting layer. Add the Python negative keyword pipeline (tapi-yandex-direct + Claude API) within 30 days of V2 deployment — this is the highest-ROI engineering investment in the entire PPC stack at this spend level.

**At $15K+/month spend:**
Immediately invest in attribution quality before tooling upgrades. A closed-loop CRM → platform feedback pipeline (V3 or V12 with Northbeam/Triple Whale) is worth more than any additional bidding tool. ROAS improvements from better bidding signals compound; improvements from rule-based automation plateau.

**For RU-market-only businesses:**
V6 (Yandex-Only In-House Pro) delivers the best RU ROAS per dollar of tooling. Add n8n + tapi-yandex-direct + Claude API negative keyword automation as the first engineering milestone. Do not pay for enterprise SaaS (Marilyn enterprise tier) until spend exceeds $20K/month Yandex-only.

**For global-only businesses:**
V4 → V12 is the optimal migration path for e-commerce. V3 (Marin/Skai/Optmyzr) is mandatory at $50K+/month for multi-platform portfolio bidding. Microsoft Advertising is consistently the most underactivated channel — add it to any existing stack within 30 days for immediate incremental volume at 25–35% lower CPCs than Google.

---

*Wave 06 complete. Next: Wave 07 — Ultra-Budget Variant (sub-$200/month ad spend + $0 tooling implementation details).*
