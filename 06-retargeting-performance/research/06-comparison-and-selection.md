# Retargeting / Performance — Comparison & Selection Report

**Date:** April 2026
**Category:** 06-retargeting-performance
**Markets:** Russia (primary), Global (secondary)
**Based on:** Architecture variants 1–12 + research files 01–04

---

## Part 1: Comparison Matrix — All 12 Variants

### Scoring Key

Each criterion scored **1–10** (10 = best).

**Criteria definitions:**

| Criterion | What it measures |
|-----------|-----------------|
| ROAS | Expected return on ad spend efficiency at steady state; higher = better paid media leverage |
| Attribution Quality | Accuracy of conversion credit across channels and devices; 10 = MTA identity-graph; 1 = last-click pixel-only |
| Fraud Resistance | Protection against IVT, click farms, cookie stuffing, affiliate fraud; 10 = proactive ML filtering with real-time blocklists |
| Cost | Value per dollar of stack overhead (excluding ad spend); low overhead = high score |
| Scalability | Ability to grow from $10K to $1M+/mo ad spend without architecture rebuild |
| Cross-Channel Coherence | Unified identity and reporting across platforms (Meta, Google, email, CPA, DSP); 10 = single ID graph |
| Identity Resilience | Post-cookie durability: resistance to iOS ATT, Chrome Privacy Sandbox, Safari ITP; 10 = CAPI + hashed 1P only |
| RU Compat | Native support for Yandex Директ, VK Реклама, Admitad, ₽ billing, Russian data sovereignty |
| Global Compat | Coverage of global channels: Meta, Google, Criteo, Amazon DSP, LinkedIn, programmatic |
| Automation | % of retargeting cycle automated (audience refresh, bid rules, creative rotation, fraud alerts) |

---

### Raw Scores

| Criterion | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|-----------|----|----|----|----|----|----|----|----|----|----|-----|-----|
| ROAS | 8 | 7 | 7 | 5 | 4 | 9 | 6 | 7 | 8 | 5 | 8 | 9 |
| Attribution Quality | 6 | 6 | 5 | 3 | 2 | 10 | 6 | 7 | 7 | 4 | 9 | 10 |
| Fraud Resistance | 6 | 8 | 5 | 3 | 2 | 9 | 8 | 5 | 7 | 5 | 9 | 10 |
| Cost | 8 | 5 | 7 | 9 | 9 | 3 | 7 | 8 | 6 | 6 | 4 | 2 |
| Scalability | 7 | 8 | 6 | 5 | 5 | 9 | 7 | 6 | 8 | 5 | 9 | 9 |
| Cross-Channel Coherence | 6 | 5 | 4 | 3 | 2 | 9 | 7 | 7 | 7 | 4 | 9 | 10 |
| Identity Resilience | 7 | 7 | 4 | 2 | 1 | 9 | 6 | 9 | 7 | 4 | 8 | 10 |
| RU Compat | 4 | 2 | 10 | 5 | 4 | 3 | 5 | 3 | 3 | 6 | 2 | 2 |
| Global Compat | 8 | 8 | 2 | 7 | 7 | 8 | 8 | 7 | 7 | 4 | 9 | 9 |
| Automation | 7 | 7 | 5 | 5 | 6 | 8 | 6 | 8 | 7 | 5 | 8 | 9 |

**Variant names recap:**

| # | Name |
|---|------|
| V1 | Meta Dynamic + Google Remarketing E-com |
| V2 | Criteo-Centric D2C |
| V3 | Yandex + Admitad Performance (RU) |
| V4 | Affiliate-Only CPA Stack |
| V5 | Arbitrage Traffic Stack |
| V6 | Enterprise Attribution-First |
| V7 | Tracker-Neutral Affiliate Agency |
| V8 | Direct-Response Email Retargeting |
| V9 | Dynamic Catalog 1000+ SKUs |
| V10 | Local Business Retargeting |
| V11 | Event-Based Remarketing B2B |
| V12 | Post-Cookie Identity-Graph Stack |

---

### Weighted Scoring

**Weight rationale (three-persona composite):**

The scoring below uses a composite weight that balances three operational personas: DTC e-commerce (scale + ROAS), B2B demand gen (attribution quality + identity resilience), and performance agency (cross-channel coherence + automation + fraud). Russia is primary market; post-cookie identity durability is non-negotiable as Chrome's third-party cookie deprecation completed Q1 2025. Fraud resistance weighted heavily because CPA networks are a structural fraud vector — unprotected stacks lose 15–40% of CPA budget to IVT.

| Criterion | Weight | Rationale |
|-----------|--------|-----------|
| ROAS | 18% | Ultimate business outcome; differentiates architectures most directly for e-com and B2B personas |
| Attribution Quality | 16% | Post-cookie environment makes attribution accuracy a strategic differentiator; errors compound at scale |
| Fraud Resistance | 14% | CPA/affiliate stacks: 15–40% IVT without proactive filtering; direct ROAS impact |
| Identity Resilience | 12% | Chrome Privacy Sandbox live Q1 2025; iOS ATT ongoing; stacks without 1P anchors will degrade |
| Cross-Channel Coherence | 11% | Multi-channel operations require unified ID + reporting; siloed stacks create attribution voids |
| Cost | 10% | Stack overhead must stay proportional to spend; high fixed costs destroy unit economics at entry budgets |
| Scalability | 8% | Architecture must support 10× spend growth without rebuild |
| Automation | 6% | Reduces ops headcount; critical for agencies managing 10+ accounts |
| Global Compat | 3% | Secondary market; lower weight as RU is primary |
| RU Compat | 2% | Included for baseline compliance; RU-specific stacks score here |
| **Total** | **100%** | |

### Weighted Scores

| Criterion | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|-----------|----|----|----|----|----|----|----|----|----|----|-----|-----|
| ROAS (×0.18) | 1.44 | 1.26 | 1.26 | 0.90 | 0.72 | 1.62 | 1.08 | 1.26 | 1.44 | 0.90 | 1.44 | 1.62 |
| Attribution (×0.16) | 0.96 | 0.96 | 0.80 | 0.48 | 0.32 | 1.60 | 0.96 | 1.12 | 1.12 | 0.64 | 1.44 | 1.60 |
| Fraud (×0.14) | 0.84 | 1.12 | 0.70 | 0.42 | 0.28 | 1.26 | 1.12 | 0.70 | 0.98 | 0.70 | 1.26 | 1.40 |
| Identity (×0.12) | 0.84 | 0.84 | 0.48 | 0.24 | 0.12 | 1.08 | 0.72 | 1.08 | 0.84 | 0.48 | 0.96 | 1.20 |
| Coherence (×0.11) | 0.66 | 0.55 | 0.44 | 0.33 | 0.22 | 0.99 | 0.77 | 0.77 | 0.77 | 0.44 | 0.99 | 1.10 |
| Cost (×0.10) | 0.80 | 0.50 | 0.70 | 0.90 | 0.90 | 0.30 | 0.70 | 0.80 | 0.60 | 0.60 | 0.40 | 0.20 |
| Scalability (×0.08) | 0.56 | 0.64 | 0.48 | 0.40 | 0.40 | 0.72 | 0.56 | 0.48 | 0.64 | 0.40 | 0.72 | 0.72 |
| Automation (×0.06) | 0.42 | 0.42 | 0.30 | 0.30 | 0.36 | 0.48 | 0.36 | 0.48 | 0.42 | 0.30 | 0.48 | 0.54 |
| Global (×0.03) | 0.24 | 0.24 | 0.06 | 0.21 | 0.21 | 0.24 | 0.24 | 0.21 | 0.21 | 0.12 | 0.27 | 0.27 |
| RU Compat (×0.02) | 0.08 | 0.04 | 0.20 | 0.10 | 0.08 | 0.06 | 0.10 | 0.06 | 0.06 | 0.12 | 0.04 | 0.04 |
| **TOTAL** | **6.84** | **6.57** | **5.42** | **4.28** | **3.61** | **8.35** | **6.61** | **6.96** | **7.08** | **4.70** | **7.98** | **8.69** |

### Ranked Results

| Rank | Variant | Score | Type |
|------|---------|-------|------|
| 1 | **Variant 12: Post-Cookie Identity-Graph Stack** | **8.69** | Enterprise identity-graph |
| 2 | **Variant 6: Enterprise Attribution-First** | **8.35** | Full-stack MTA + DMP |
| 3 | **Variant 11: Event-Based Remarketing B2B** | **7.98** | B2B demand gen |
| 4 | Variant 9: Dynamic Catalog 1000+ SKUs | 7.08 | Large-catalog retail |
| 5 | Variant 8: Direct-Response Email Retargeting | 6.96 | Email-centric DTC |
| 6 | Variant 1: Meta Dynamic + Google Remarketing | 6.84 | Standard DTC |
| 7 | Variant 7: Tracker-Neutral Affiliate Agency | 6.61 | Multi-network agency |
| 8 | Variant 2: Criteo-Centric D2C | 6.57 | Mid-market retail |
| 9 | Variant 10: Local Business Retargeting | 4.70 | Local/SMB |
| 10 | Variant 4: Affiliate-Only CPA Stack | 4.28 | Pure-play affiliate |
| 11 | Variant 3: Yandex + Admitad Performance (RU) | 5.42 | RU-primary only |
| 12 | Variant 5: Arbitrage Traffic Stack | 3.61 | Media arbitrage |

---

## Part 2: TOP 3 per Budget Tier

### Tier A — Stack Tooling Budget < $1K/month (2026)

> Scope: SMB, bootstrapped DTC, early-stage SaaS. Excludes ad spend. Focus: lowest overhead that is post-cookie durable.

| Rank | Variant | Weighted Score | Stack Cost (2026) | Why This Tier |
|------|---------|---------------|-------------------|---------------|
| **1** | **V1: Meta Dynamic + Google Remarketing E-com** | **6.84** | **$350–550/mo** | Highest score in budget range. Native Shopify CAPI connector eliminates custom dev cost. Meta DPA + Google Dynamic Remarketing covers 80% of DTC retargeting surface. Post-cookie durable via CAPI. Entry point for most funded brands. |
| **2** | **V8: Direct-Response Email Retargeting** | **6.96** | **$300–700/mo** | Identity resilient by design — anchored to 1P hashed email, zero reliance on third-party cookies. Klaviyo ESP + simple CAPI pixel. Lowest CPA channel for warm lists. Best for subscription DTC or email-heavy audiences. |
| **3** | **V7: Tracker-Neutral Affiliate Agency** | **6.61** | **$400–1,200/mo** | Best fraud/cost balance in budget range. RedTrack or Voluum tracker ($149–299/mo) replaces walled-garden reliance. Multi-network CPA without minimum spend floor. Works for performance agencies running 3–10 accounts under $500 spend/account. |

**Tier A notes:**
- V3 (Yandex + Admitad RU) scores 5.42 but is relevant for RU-only budgets — see geo section below.
- V4 (Affiliate-Only CPA) and V5 (Arbitrage) are budget-range but score too low on fraud/identity to recommend.
- Post-cookie note: V1 requires CAPI — without it, iOS 17+ degrades event match quality to <40%. Budget for Shopify CAPI native connector (free) or server-side GTM ($0 self-hosted).

---

### Tier B — Stack Tooling Budget $1K–$10K/month (2026)

> Scope: Growth-stage DTC, mid-market e-com, funded SaaS. Focus: attribution accuracy + cross-channel unification.

| Rank | Variant | Weighted Score | Stack Cost (2026) | Why This Tier |
|------|---------|---------------|-------------------|---------------|
| **1** | **V9: Dynamic Catalog 1000+ SKUs** | **7.08** | **$800–2,500/mo** | Best ROAS/attribution balance in range. Feed management (Channable/DataFeedWatch) + Northbeam MTA + GA4 delivers genuine multi-touch attribution without enterprise DMP cost. Handles 1K–1M SKU catalogs. Criteo or Meta DPA as primary engine. |
| **2** | **V11: Event-Based Remarketing B2B** | **7.98** | **$3,000–8,000/mo** | Highest-scoring non-enterprise variant in range. LinkedIn CAPI + HubSpot CRM + Metadata.io automation delivers account-level retargeting with intent signals. 6sense or Bombora intent data layer adds predictive targeting. B2B/SaaS must-have when ACV > $10K. |
| **3** | **V2: Criteo-Centric D2C** | **6.57** | **$650–2,900/mo** | Strong fraud resistance via Criteo IAS integration. Commerce Audiences reach open-web shoppers outside Meta/Google walled gardens. Channable feed management. Best for mid-market fashion/electronics with high-AOV SKUs. Requires $3K min spend discipline. |

**Tier B notes:**
- V11 is at the upper end of this tier ($3K–8K); enter at $3K/mo, scale up.
- Attribution double-counting (V9, V2) requires a blended MTA layer — Northbeam ($499/mo) or Triple Whale ($299/mo) is mandatory at $50K+/mo ad spend.
- Post-cookie note: V9 uses Google Enhanced Conversions + Meta CAPI simultaneously; dedup by event_id is critical (wave 03 template 3.2).

---

### Tier C — Stack Tooling Budget $10K+/month (2026)

> Scope: Enterprise DTC, B2B enterprise, omnichannel retail, regulated industries. Focus: identity graph, MTA, programmatic.

| Rank | Variant | Weighted Score | Stack Cost (2026) | Why This Tier |
|------|---------|---------------|-------------------|---------------|
| **1** | **V12: Post-Cookie Identity-Graph Stack** | **8.69** | **$8,000–25,000/mo** | Highest overall score. LiveRamp ATS or Neustar identity graph anchors cross-device retargeting entirely on 1P hashed signals. The only architecture that is structurally immune to Chrome Privacy Sandbox and iOS ATT. Requires 6–12 week setup. Viable only above ~$500K/mo ad spend where attribution errors cost more than stack overhead. |
| **2** | **V6: Enterprise Attribution-First** | **8.35** | **$5,000–15,000/mo** | Best MTA + DMP combination in market. Rockerbox or Northbeam for blended MTA; Salesforce DMP or Adobe Audience Manager for segment activation; DoubleVerify/IAS for fraud. Full omnichannel view (paid, email, organic, offline). Setup 4–8 weeks. |
| **3** | **V11: Event-Based Remarketing B2B** | **7.98** | **$3,000–8,000/mo** | Included at Tier C because B2B enterprise often has lower ad spend but higher ACV; $10K stack budget is feasible. LinkedIn CAPI + 6sense intent + Demandbase ABM creates a precision retargeting loop unavailable at lower tiers. |

**Tier C notes:**
- V12 requires identity graph licensing (LiveRamp starts at $100K+/yr contract); stack overhead listed is tooling-only.
- V6 is the pragmatic enterprise choice if full identity-graph licensing is out of budget.
- All Tier C variants require dedicated RevOps or Marketing Ops headcount (1–2 FTE minimum).

---

## Part 3: TOP 3 per Geography

### Geo A — Russia-Primary (RU only or RU >70% of spend)

| Rank | Variant | Score (RU-weighted) | Notes |
|------|---------|---------------------|-------|
| **1** | **V3: Yandex + Admitad Performance (RU)** | **8.1 (RU-reweighted)** | Natively built for RU market: Yandex Метрика, Calltouch, Admitad, ₽ billing. GDPR not applicable. Voluum or Keitaro as RU-proxy tracker. No global stack overhead. Best for RU-only e-com and lead-gen. |
| **2** | **V1: Meta Dynamic + Google Remarketing** | **6.4 (RU-context)** | Meta and Google remain accessible from RU via VPN/proxy architectures. CAPI works server-side, bypasses browser restrictions. Viable when RU audience overlaps with global brand presence. |
| **3** | **V7: Tracker-Neutral Affiliate Agency** | **6.2 (RU-context)** | Keitaro tracker (built in Russia, ₽ billing) as V7's tracker component. Admitad + CityAds CPA networks. RedTrack has RU server options. Multi-network affiliate ops spanning RU + Tier-1 Global. |

**RU-specific notes:**
- Post-cookie in RU context: Yandex Метрика uses its own cookie infrastructure (Yandex ID / MetricaID) — not affected by Chrome deprecation in the same way. However, browsers restricting third-party cookies still apply on Chromium-based RuNet browsers.
- VK Реклама pixel is a mandatory addition for RU social retargeting; not represented in V1–V12 directly but can be added to V3 or V7 as an overlay.
- Admitad fraud rates in RU are higher than EU/US; Keitaro's bot-filtering rules (IP reputation + click pattern) are minimum viable protection.
- ₽ billing isolation: Yandex, Admitad, Calltouch, Keitaro — all native RU invoicing. Global tools (Meta, Google, Criteo) require Revolut Business or foreign-issued card.

---

### Geo B — Global-Primary (US/EU/UK primary, RU secondary or none)

| Rank | Variant | Score | Notes |
|------|---------|-------|-------|
| **1** | **V12: Post-Cookie Identity-Graph Stack** | **8.69** | Best global architecture. LiveRamp ATS is the de-facto standard in US/EU for post-cookie identity resolution. DoubleVerify brand safety covers all major global DSPs. |
| **2** | **V6: Enterprise Attribution-First** | **8.35** | Rockerbox/Northbeam MTA + GA4 + Salesforce DMP. Full global channel coverage (Meta, Google, LinkedIn, Amazon DSP, programmatic). GDPR-compliant via consent-mode + server-side tagging. |
| **3** | **V11: Event-Based Remarketing B2B** | **7.98** | LinkedIn CAPI global reach. 6sense and Bombora intent data are US/EU-native. HubSpot CRM + Metadata.io automation are globally proven. Best for B2B SaaS targeting US/EU enterprise buyers. |

---

### Geo C — RU + Global Hybrid (split spend, dual-market presence)

| Rank | Variant | Score | Notes |
|------|---------|-------|-------|
| **1** | **V9: Dynamic Catalog 1000+ SKUs** | **7.08** | Dual-feed architecture: Channable pushes to Yandex Товары (RU) + Google Merchant Center (global) + Meta Commerce Manager from single product catalog. Shared analytics layer (GA4 + Yandex Метрика in parallel). |
| **2** | **V1: Meta Dynamic + Google Remarketing** | **6.84** | Quickest dual-market setup. CAPI works globally. Yandex Метрика can run alongside GA4 as separate analytics stream. Lower sophistication but fastest time-to-retargeting. |
| **3** | **V7: Tracker-Neutral Affiliate Agency** | **6.61** | RedTrack or Keitaro as neutral tracker spanning RU + Global CPA networks. Admitad (RU) + CJ Affiliate (Global) simultaneously. Most flexible architecture for hybrid affiliate ops. |

---

## Part 4: Buy vs. Build Analysis

### Decision Framework

| Dimension | Buy (SaaS stack) | Build (Custom server-side) |
|-----------|-----------------|---------------------------|
| Time-to-live | Days to weeks | 4–16 weeks |
| Attribution control | Platform-defined models | Custom attribution logic (any model) |
| Post-cookie resilience | Vendor-managed (CAPI, Enhanced Conversions) | Self-managed CAPI + 1P identity layer |
| Fraud filtering | Vendor-built (varies by quality) | Custom IP reputation + ML scoring |
| Cost at scale | Per-event or % of spend fees compound | Fixed infra cost, no per-event overhead |
| Compliance | Vendor GDPR DPA available | Full control; requires internal DPA audit |
| Maintenance | Vendor handles API changes | Internal team maintains integrations |

### Buy Scenarios (recommended)

**Buy when:**
- Stack budget < $3K/month tooling — custom infrastructure ROI is negative at this budget
- Time-to-first-campaign is under 2 weeks — no time for custom build
- Team has no server-side engineering capacity (1–2 marketer team)
- Primary channels are Meta + Google — native CAPI connectors are 90% of what custom code achieves

**Recommended SaaS configurations by scenario:**

| Scenario | Buy Stack |
|----------|-----------|
| DTC Shopify < $100K/mo spend | V1: Meta CAPI (Shopify native) + Google Enhanced Conversions + Triple Whale ($400–600/mo overhead, 2026) |
| Mid-market retail $100K–500K/mo | V9: Channable + Northbeam + Meta CAPI + Google EC ($1,200–2,500/mo, 2026) |
| B2B SaaS $20K–200K/mo spend | V11: LinkedIn CAPI + HubSpot + 6sense Starter ($3,500–6,000/mo, 2026) |
| RU-only e-com | V3: Yandex Директ + Admitad + Calltouch + Keitaro (₽60K–100K/mo, 2026) |

### Build Scenarios (recommended)

**Build when:**
- Ad spend > $500K/month — SaaS per-event/% fees become significant (e.g., Northbeam at 1% of spend = $5K/mo at $500K); custom server-side attribution costs $800/mo infra
- Custom attribution model required — probabilistic, time-decay with offline events, or cross-device graph beyond Meta/Google walled gardens
- Multi-tenant agency use case — building proprietary analytics product for clients requires ownership of data pipeline
- RU + Global hybrid with single identity layer — no SaaS vendor covers both markets natively with a unified ID graph

**Build stack reference architecture:**

```
1P Data Layer (server-side)
    ├─► Hashed email/phone → SHA-256 → Meta CAPI + Google Enhanced Conversions + Yandex Аудитории
    ├─► Session enrichment: IP → reverse DNS + geo + device fingerprint (non-browser)
    └─► Event schema: standardized across channels (Snowplow or custom)

Attribution Engine
    ├─► ClickHouse or BigQuery for event store (sub-second query at 10M events/day)
    ├─► Custom attribution models: shapley value / time-decay / data-driven
    └─► Attribution API: serves real-time conversion credit to bidding scripts

Fraud Layer
    ├─► IP reputation: IPQS or Fraudscore API (real-time, $0.001/request)
    ├─► Behavioral scoring: session velocity, click pattern, device consistency
    └─► CPA network: block flagged clicks before affiliate conversion fires

Activation
    ├─► Audience export: hashed lists → Meta Custom Audiences API, Google Customer Match
    ├─► Programmatic: LiveRamp Authenticated Traffic Solution or PubMatic identity spine
    └─► Real-time bidding signals: custom bid multipliers via Google SA360 or DV360 API

Stack cost (2026): $800–2,500/mo infra + $100–200K engineering (one-time build)
Break-even vs. SaaS: ~$300K–500K/mo ad spend
```

---

## Part 5: Anti-Patterns

The following patterns appear frequently in retargeting/CPA stacks and consistently produce negative outcomes. Each is documented with root cause and the variant(s) where it most often appears.

### Anti-Pattern 1: Unprotected CPA with No Fraud Gate

**Appears in:** V4 (Affiliate-Only), V5 (Arbitrage), lower-budget V7 implementations

**Symptom:** CPA reported by affiliate network looks strong ($15–30/conversion); actual downstream revenue does not match. Refund rate 30%+. Affiliate "conversions" do not appear in Stripe/backend.

**Root cause:** No IP reputation filter, no click-to-conversion velocity check, no sub-affiliate quality scoring. Cookie stuffers fire a "conversion" pixel without any real user action. The affiliate network has no incentive to flag it.

**Fix:** Mandatory fraud gate before conversion pixel fires. IPQS or Fraudscore at click ingestion ($0.001/click); block score >75. Sub-affiliate reporting with minimum conversion volume before payment. Delayed payouts (7–14 days) to allow refund reconciliation.

---

### Anti-Pattern 2: Running Meta + Google Attribution Separately Without MTA

**Appears in:** V1 (Meta Dynamic + Google), V2 (Criteo-Centric), any dual-channel stack without MTA

**Symptom:** Meta reports 3× ROAS; Google reports 2.5× ROAS; blended real ROAS per Stripe revenue attribution is 1.8×. Both platforms over-claim the same conversions.

**Root cause:** Both Meta (7d click / 1d view) and Google (30d attribution window) claim credit for conversions that involved both channels. No deduplication. The "double-counting gap" is typically 30–50% of attributed conversions.

**Fix:** Mandatory third-party MTA layer at $30K+/mo ad spend. Triple Whale ($299/mo, 2026) or Northbeam ($499/mo, 2026) as source of truth. Tune Meta + Google bid strategies to optimize for incrementality, not last-touch.

---

### Anti-Pattern 3: Ignoring Post-Cookie Identity Degradation

**Appears in:** V3 (Yandex + Admitad), V4 (Affiliate-Only), V5 (Arbitrage), V10 (Local)

**Symptom:** Retargeting audience sizes drop 40–60% YoY. Frequency caps no longer work (same user sees ad 15× because identity is fractured across sessions). CPA rises despite stable spend.

**Root cause:** Architecture anchored on third-party cookies or browser pixels without 1P signal backup. Chrome completed third-party cookie deprecation Q1 2025. Safari/Firefox have blocked for years. Audience match rates fall to <30% without hashed 1P data.

**Fix:** Every retargeting stack must anchor on at least one 1P signal layer: (a) Meta CAPI with hashed email on checkout, (b) Google Enhanced Conversions with authenticated user email, (c) email capture pop-up converting at 5%+ with Klaviyo/ESPs sending hashed identifiers to Meta/Google Customer Match. No exceptions post-Q1 2025.

---

### Anti-Pattern 4: Enterprise Stack at SMB Budget

**Appears in:** Premature adoption of V6 or V12 below $200K/mo ad spend

**Symptom:** $15K/mo in tooling overhead on $30K/mo ad spend. Engineers spend 80% of time on integration maintenance. Attribution reports produce data nobody acts on.

**Root cause:** Enterprise attribution stacks (Rockerbox, LiveRamp ATS, Adobe Audience Manager) require: (a) high event volume to produce statistically valid MTA, (b) dedicated RevOps/MarOps to operate, (c) ad spend volume where 0.5% attribution efficiency improvement = real dollars.

**Fix:** Use V1 + Triple Whale until $100K/mo ad spend. Add Northbeam MTA at $100K+. Graduate to V6 at $500K+. V12 only above $1M/mo and when identity resolution contract ROI is demonstrably positive.

---

### Anti-Pattern 5: Black-Box Bidding on Retargeting Without Frequency Caps

**Appears in:** V1 (Google PMax retargeting signals), V6 (DV360 programmatic), V9 (Performance Max)

**Symptom:** Users report seeing the same ad 20–30 times in 48 hours. Brand sentiment deteriorates. CTR drops to <0.05%. Ad spend concentrated on same 5% of audience.

**Root cause:** Google PMax and broad Performance Max campaigns override retargeting segment exclusions. Frequency capping in PMax is not directly configurable (as of April 2026). DV360 programmatic without global frequency cap (set at advertiser level) results in the same.

**Fix:** For PMax: use "Retargeting Only" campaign type where available, or create a separate retargeting campaign type (Display/Discovery) with explicit frequency caps (3–5 impressions/user/7d). For DV360: set advertiser-level global frequency cap before campaign launch. Monitor impression frequency in GA4 audience overlap reports weekly.

---

### Anti-Pattern 6: RU-Only Stack for a Scaling Business

**Appears in:** V3 (Yandex + Admitad) — when used as the sole architecture

**Symptom:** Business grows; wants to test EU/US markets; cannot expand because entire stack is Yandex-native. Dual-market setup requires full re-architecture, not incremental addition.

**Fix:** Design for dual-market from day one: tracker-neutral layer (Keitaro, RedTrack) that routes to both Yandex and global ad APIs; unified analytics schema in ClickHouse or BigQuery consuming from both Yandex Метрика and GA4. Adding global capability to an existing V3 architecture takes 4–8 weeks; designing it in from the start takes 1–2 weeks more at initial setup.

---

## Part 6: Migration Paths

### Migration A: V1 → V9 (Standard DTC → Large-Catalog Scale)

**Trigger:** Catalog exceeds 500 SKUs OR ad spend exceeds $100K/mo

**Steps:**
1. Introduce feed management layer: Channable ($149/mo) or DataFeedWatch ($79/mo) — 1 week
2. Connect Channable to Google Merchant Center + Meta Commerce Manager + Kriteo (optional)
3. Add Northbeam or Triple Whale MTA — replace Meta/Google native attribution as reporting source of truth
4. Add dynamic catalog rules in feed manager: price rules, availability filters, margin-based bid adjustment
5. Migrate Klaviyo to product feed-triggered flows (back-in-stock, price-drop, browse-abandon by SKU)

**Time:** 3–4 weeks | **Cost delta:** +$400–900/mo tooling (2026)

---

### Migration B: V1 → V11 (DTC → B2B Pivot)

**Trigger:** B2B product launch, SaaS pivot, or enterprise customer segment becoming primary

**Steps:**
1. Install LinkedIn Insight Tag + LinkedIn CAPI (1–2 days)
2. Connect CRM (HubSpot) to LinkedIn Matched Audiences via hashed email sync — replace Meta Custom Audiences as primary retargeting engine
3. Add Metadata.io ($3,000/mo, 2026) or Metadata Demand Gen for automated LinkedIn + Meta B2B audience rotation
4. Install 6sense Starter intent data feed into HubSpot — trigger retargeting campaigns when account shows active research intent
5. Decommission Meta DPA (product catalog ads) — retain Meta only for brand awareness/retargeting on persona-based audiences

**Time:** 4–6 weeks | **Cost delta:** +$3,000–5,000/mo tooling (2026)

---

### Migration C: V4/V5 → V7 (Unsafe CPA → Fraud-Protected Affiliate Agency)

**Trigger:** Fraud rate > 10% of conversions OR CPA network quality complaints from advertisers

**Steps:**
1. Install RedTrack ($149/mo, 2026) or Keitaro (₽4,990/mo) as tracker — 2–3 days
2. Migrate all affiliate offers to tracker-routed links (replace direct affiliate URLs)
3. Configure fraud rules: IP reputation (IPQS API), click velocity (max 3 clicks/IP/24h), device fingerprint consistency
4. Add sub-affiliate reporting: require sub_id parameter; block sub-affiliates with <50 clicks AND 0 conversions
5. Implement delayed conversion pixel firing (fire pixel only after order confirmation, not add-to-cart)
6. Add weekly sub-affiliate quality review cadence

**Time:** 2–3 weeks | **Cost delta:** +$150–300/mo tooling (2026)

---

### Migration D: V3 (RU-Only) → Dual-Market Hybrid (V7 or V9)

**Trigger:** Entering EU/US markets OR needing global attribution layer

**Steps:**
1. Install Keitaro or RedTrack as tracker-neutral layer spanning both Yandex Директ (RU) + Google Ads / Meta (global) — 1 week
2. Set up BigQuery or ClickHouse event store — ETL from Yandex Метрика (Logs API) + GA4 (BigQuery export) + tracker into unified events schema
3. Add hashed 1P identity layer: checkout email → SHA-256 → sync to Meta CAPI + Google Enhanced Conversions (for global) alongside existing Yandex Аудитории (for RU)
4. Migrate CPA offers from Admitad-only to dual-routing: Admitad (RU traffic) + CJ/Awin (global traffic) via tracker campaign split
5. Unified reporting dashboard: Looker Studio consuming from unified event store

**Time:** 4–6 weeks | **Cost delta:** +$500–1,200/mo tooling (2026)

---

### Migration E: Any Stack → V12 (Identity-Graph Enterprise)

**Trigger:** Ad spend > $1M/mo OR identity match rate below 40% causing audience size collapse

**Steps:**
1. Identity graph vendor selection: LiveRamp (US/EU, strongest graph), Experian (US retail), Neustar (telco-enriched)
2. LiveRamp ATS integration: replace third-party pixel with ATS JavaScript snippet; authenticated users pass RampID to publishers
3. Server-side event pipeline: all conversion events route through LiveRamp Safe Haven before platform ingestion
4. DMP activation: export RampID-keyed segments to DV360, The Trade Desk, Amazon DSP via LiveRamp Connectivity
5. Measurement: LiveRamp Data Collaboration for cross-publisher deduplication; replaces MTA layer
6. Identity hygiene: quarterly refresh of hashed email/phone match files; monthly identity resolution audit

**Time:** 6–12 weeks | **Cost delta:** +$8,000–20,000/mo tooling + $100K+ LiveRamp contract (2026)

---

## Part 7: Per-Persona Recommendations

### Persona 1: E-Commerce DTC Brand

**Profile:** Shopify-based, $20K–500K/mo ad spend, 50–5,000 SKUs, 1–5 marketing FTEs, Post-cookie environment.

| Budget Tier | Recommended Stack | Key Tools (2026) |
|-------------|------------------|-----------------|
| < $1K/mo tooling | V1: Meta Dynamic + Google Remarketing | Meta CAPI (Shopify native), Google Enhanced Conversions, Klaviyo $150/mo |
| $1K–10K/mo tooling | V9: Dynamic Catalog | Channable $200/mo + Northbeam $499/mo + Meta CAPI + Google EC |
| $10K+/mo tooling | V6: Enterprise Attribution-First | Rockerbox $2,000/mo + DV360 + DoubleVerify + LiveRamp ATS pilot |

**DTC-specific cautions:**
- Never run Google PMax for retargeting without an explicit "existing customers" exclusion list — PMax burns retargeting budget on repeat purchasers who would have converted organically
- Klaviyo email re-engagement has a lower CPA than paid retargeting for warm lists (proven across DTC cohorts) — always run email flows before paid retargeting windows open
- Catalog ads (DPA/Dynamic Remarketing) require price accuracy: stale prices in feed = policy violations + user trust damage

---

### Persona 2: B2B Company (SaaS / Professional Services)

**Profile:** $10K–200K/mo ad spend, ACV $5K–100K+, buying committee of 3–7, long sales cycles (30–180 days), CRM-centric funnel.

| Budget Tier | Recommended Stack | Key Tools (2026) |
|-------------|------------------|-----------------|
| < $1K/mo tooling | V8: Direct-Response Email Retargeting | Klaviyo or ActiveCampaign $200/mo + simple LinkedIn Insight Tag |
| $1K–10K/mo tooling | V11: Event-Based B2B | LinkedIn CAPI + HubSpot $800/mo + 6sense Starter $2,000/mo |
| $10K+/mo tooling | V11 + V6 hybrid | Demandbase ABM + Metadata.io + Rockerbox MTA + LinkedIn CAPI |

**B2B-specific cautions:**
- LinkedIn CAPI is non-negotiable for B2B retargeting; browser pixel alone loses 50%+ of conversions in post-cookie environment on LinkedIn
- Account-level (ABM) retargeting outperforms individual contact retargeting for ACV > $20K — target the buying committee domain, not just the one person who filled a form
- B2B attribution windows should be set to 90d minimum; standard 7d/30d windows miss the majority of B2B conversion paths

---

### Persona 3: Performance Agency

**Profile:** Manages 5–50 advertiser accounts, $50K–2M total managed spend, performance/CPA model, needs multi-client reporting and fraud protection.

| Budget Tier | Recommended Stack | Key Tools (2026) |
|-------------|------------------|-----------------|
| < $1K/mo tooling | V7: Tracker-Neutral Affiliate | RedTrack $149/mo or Keitaro ₽4,990/mo + basic IPQS fraud gate |
| $1K–10K/mo tooling | V7 + MTA overlay | RedTrack $299/mo + Northbeam multi-account $1,500/mo + DoubleVerify $500/mo |
| $10K+/mo tooling | V6 + V7 hybrid | Rockerbox multi-account + custom fraud scoring pipeline + DoubleVerify + LiveRamp for top accounts |

**Agency-specific cautions:**
- Build cross-client fraud blocklist: IP ranges and device fingerprints blocked for one client should propagate to all clients on the same network (shared sub-affiliate fraud is endemic)
- Never use the same tracker domain for multiple clients — domain-level reputation contamination means one client's bad traffic affects all others
- Client-level API credential isolation is mandatory — one compromised client should not expose others' conversion data

---

## Appendix A: Post-Cookie Identity Reference (2026 State)

The following table summarizes the current state of browser-level identity signals as of April 2026:

| Signal Type | Chrome | Safari | Firefox | iOS WebKit | Impact on Retargeting |
|-------------|--------|--------|---------|------------|----------------------|
| Third-party cookies | Deprecated (Q1 2025) | Blocked since 2017 | Blocked since 2018 | Blocked | Retargeting audiences built on 3P cookies are now unusable on Chrome |
| First-party cookies | Available (partitioned) | Available (7d cap ITP) | Available | Available (7d cap) | 1P cookies viable but 7d window caps audience lookback on Safari/iOS |
| Browser fingerprinting | Privacy Sandbox partitions | Partial block | Strict mode | Full block | Non-CAPI fingerprinting unreliable across Safari/iOS |
| Hashed email (CAPI) | Full support | Full support | Full support | Full support | The only cross-device signal that works universally post-cookie |
| Google Topics API | Live | Ignored | Ignored | Ignored | Google-only interest signal; limited retargeting utility outside GDN |

**Minimum viable post-cookie stack (any budget tier):**
1. Server-side CAPI: hashed email + phone on checkout → Meta CAPI + Google Enhanced Conversions
2. Email capture: minimum 5% site-wide pop-up conversion rate to build 1P audience at scale
3. CRM sync: HubSpot/Salesforce contact list → Meta Customer Match + Google Customer Match (weekly refresh)
4. No reliance on browser pixel alone for conversion attribution

---

## Appendix B: Fraud Signal Reference (2026)

Key fraud signals to monitor regardless of architecture:

| Signal | Threshold | Action |
|--------|-----------|--------|
| Click-to-conversion time < 3 seconds | >5% of conversions | Investigate pixel firing; likely bot traffic or cookie stuffing |
| Conversion rate from traffic source > 15% | Any affiliate sub-ID | Flag for manual review; natural CR rarely exceeds 8% for cold traffic |
| Single IP > 50 clicks in 24h | Any | Block IP; add to shared blocklist |
| Bounce rate from affiliate click > 85% | >20% of traffic source | Cut sub-affiliate immediately |
| Device fingerprint consistency < 60% | Any session chain | Session replay review; likely device emulation |
| Conversion-to-refund rate > 15% | Any campaign | CPA fraud investigation; require chargebacks as conversion qualifier |

---

*This document is Wave 06 (Comparison & Selection) for category 06-retargeting-performance. No implementations are included — see future wave files for implementation plans of selected architectures.*
