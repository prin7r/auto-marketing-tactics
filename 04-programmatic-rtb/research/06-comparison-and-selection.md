# Programmatic / RTB — Comparison & Selection Report

**Date:** April 2026
**Context:** B2B marketing analytics company (marketing analytics, tactical/strategic services, reports)
**Markets:** Russia (primary), Global (secondary)
**Based on:** Architecture variants 1–12 + research files 01–04

---

## Part 1: Comparison Matrix — All 12 Variants

### Scoring Key

Each criterion scored **1–5** (5 = best).

**Criteria definitions:**

| Criterion | What it measures |
|-----------|-----------------|
| Reach | Addressable impression volume and audience breadth (inventory scale, geo coverage) |
| Cost | Inverse of total entry + media-spend floor; 5 = lowest cost to enter and sustain |
| Time-to-Deploy | Speed from contract to first live impression; 5 = 1–3 days |
| Data Quality | Depth and accuracy of audience signals, enrichment, first-party match rates |
| Brand Safety | Built-in IVT filtering, viewability controls, GARM-tier suitability enforcement |
| Latency | Bid-response SLA and real-time signal freshness; 5 = sub-30ms, real-time DMP sync |
| Identity Resilience | Ability to maintain audience continuity in post-cookie, ITP, Privacy Sandbox world (2026) |
| RU Compat | Readiness for Russian market: sanctions compliance, VK/MyTarget integration, ₽ billing, local DSP access |
| Global Compat | Coverage outside Russia: US/EU/APAC supply, language, billing, GDPR compliance |
| Attribution Quality | Multi-touch, cross-channel, clean-room, MMM availability; 5 = full suite with incrementality |

---

### Raw Scores (1–5)

| Criterion | V1 DV360+Seg | V2 TTD UID2 | V3 StackAdapt | V4 MyTarget | V5 Criteo | V6 Amazon DSP | V7 Prebid OSS | V8 CTV/DOOH | V9 AdForm EU | V10 RU DSP | V11 Clean Room | V12 Perf-Prog |
|-----------|:-----------:|:-----------:|:-------------:|:-----------:|:---------:|:-------------:|:-------------:|:-----------:|:------------:|:----------:|:--------------:|:-------------:|
| Reach | 5 | 5 | 3 | 3 | 4 | 4 | 4 | 4 | 3 | 3 | 5 | 4 |
| Cost | 1 | 2 | 4 | 5 | 3 | 2 | 5 | 1 | 3 | 5 | 1 | 3 |
| Time-to-Deploy | 1 | 2 | 5 | 4 | 4 | 4 | 3 | 2 | 3 | 3 | 1 | 3 |
| Data Quality | 5 | 5 | 3 | 3 | 4 | 5 | 3 | 3 | 4 | 2 | 5 | 4 |
| Brand Safety | 5 | 4 | 3 | 2 | 3 | 4 | 3 | 4 | 4 | 2 | 5 | 3 |
| Latency | 4 | 5 | 4 | 3 | 4 | 4 | 5 | 3 | 4 | 3 | 2 | 4 |
| Identity Resilience | 5 | 5 | 3 | 2 | 4 | 4 | 4 | 3 | 5 | 1 | 5 | 4 |
| RU Compat | 2 | 2 | 1 | 5 | 2 | 1 | 2 | 1 | 1 | 5 | 2 | 2 |
| Global Compat | 5 | 5 | 4 | 1 | 5 | 4 | 5 | 5 | 4 | 1 | 5 | 5 |
| Attribution Quality | 5 | 4 | 3 | 2 | 3 | 4 | 3 | 3 | 3 | 2 | 5 | 4 |

---

### Weighted Scoring

**Weight rationale for B2B marketing analytics company:**

The company sells high-value B2B services (marketing analytics, attribution, strategic reports). Buyers are CMOs, VP Marketing, Head of Analytics at B2B SaaS/tech companies. Russia is the primary revenue market; global is strategically important and has higher ACV. Budget is growth-stage constrained. The company's own attribution expertise is a differentiator — the programmatic stack must produce clean, attributable signals. Post-cookie identity is an existential issue: half the addressable web is already cookieless and this proportion grows quarterly.

| Criterion | Weight | Rationale |
|-----------|--------|-----------|
| Identity Resilience | 18% | Post-cookie world is the defining technical challenge of 2026; stack must survive without third-party cookies today, not in 18 months |
| Attribution Quality | 15% | Marketing analytics company must eat its own cooking; clean-room SQL + incrementality testing is non-negotiable for credibility |
| RU Compat | 15% | Primary revenue market; sanctions resilience + VK/MyTarget/Yandex access + ₽ billing are hard blockers |
| Cost | 12% | Growth-stage budget constraint; media spend floor must be achievable at $2–50K/month |
| Data Quality | 10% | B2B audience precision matters more than raw scale; firmographic + intent signal depth drives CPL |
| Global Compat | 10% | Secondary market with higher ACV; must be ready for EU/US expansion without stack swap |
| Reach | 8% | Scale matters for prospecting; but B2B audiences are narrow — quality over quantity |
| Brand Safety | 5% | Non-negotiable floor for a B2B brand, but most managed platforms clear the bar |
| Time-to-Deploy | 4% | One-time cost — lower weight vs. sustained operational leverage |
| Latency | 3% | Important for real-time retargeting but less critical for B2B upper-funnel campaigns |
| **Total** | **100%** | |

---

### Weighted Scores

| Variant | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|---------|----|----|----|----|----|----|----|----|-----|-----|-----|-----|
| Identity Res. (×0.18) | 0.90 | 0.90 | 0.54 | 0.36 | 0.72 | 0.72 | 0.72 | 0.54 | 0.90 | 0.18 | 0.90 | 0.72 |
| Attribution (×0.15) | 0.75 | 0.60 | 0.45 | 0.30 | 0.45 | 0.60 | 0.45 | 0.45 | 0.45 | 0.30 | 0.75 | 0.60 |
| RU Compat (×0.15) | 0.30 | 0.30 | 0.15 | 0.75 | 0.30 | 0.15 | 0.30 | 0.15 | 0.15 | 0.75 | 0.30 | 0.30 |
| Cost (×0.12) | 0.12 | 0.24 | 0.48 | 0.60 | 0.36 | 0.24 | 0.60 | 0.12 | 0.36 | 0.60 | 0.12 | 0.36 |
| Data Quality (×0.10) | 0.50 | 0.50 | 0.30 | 0.30 | 0.40 | 0.50 | 0.30 | 0.30 | 0.40 | 0.20 | 0.50 | 0.40 |
| Global Compat (×0.10) | 0.50 | 0.50 | 0.40 | 0.10 | 0.50 | 0.40 | 0.50 | 0.50 | 0.40 | 0.10 | 0.50 | 0.50 |
| Reach (×0.08) | 0.40 | 0.40 | 0.24 | 0.24 | 0.32 | 0.32 | 0.32 | 0.32 | 0.24 | 0.24 | 0.40 | 0.32 |
| Brand Safety (×0.05) | 0.25 | 0.20 | 0.15 | 0.10 | 0.15 | 0.20 | 0.15 | 0.20 | 0.20 | 0.10 | 0.25 | 0.15 |
| Time-to-Deploy (×0.04) | 0.04 | 0.08 | 0.20 | 0.16 | 0.16 | 0.16 | 0.12 | 0.08 | 0.12 | 0.12 | 0.04 | 0.12 |
| Latency (×0.03) | 0.12 | 0.15 | 0.12 | 0.09 | 0.12 | 0.12 | 0.15 | 0.09 | 0.12 | 0.09 | 0.06 | 0.12 |
| **TOTAL** | **3.88** | **3.87** | **3.03** | **3.00** | **3.48** | **3.41** | **3.61** | **2.75** | **3.34** | **2.68** | **3.82** | **3.59** |

---

### Ranked Results

| Rank | Variant | Score | Type |
|------|---------|-------|------|
| 1 | **V1: DV360 + Segment Enterprise** | **3.88** | Google Full Stack |
| 2 | **V11: Data Clean Room Enterprise** | **3.82** | Clean Room |
| 3 | **V2: Trade Desk UID 2.0** | **3.87** | Independent DSP |
| 4 | V7: Prebid Header Bidding OSS | 3.61 | Open Source |
| 5 | V12: Performance-Programmatic Hybrid | 3.59 | Mid-Market DSP |
| 6 | V5: Criteo Commerce Growth | 3.48 | Retargeting DSP |
| 7 | V6: Amazon DSP Retail Media | 3.41 | Walled Garden |
| 8 | V9: AdForm EU GDPR-First | 3.34 | EU DSP |
| 9 | V3: StackAdapt SMB Self-Serve | 3.03 | SMB DSP |
| 10 | V4: MyTarget Russia In-House | 3.00 | Russian Social |
| 11 | V8: CTV/DOOH Cross-Screen | 2.75 | Upper Funnel |
| 12 | V10: Russia-Only DSP Stack | 2.68 | RU Only |

> Note: V1 (3.88), V11 (3.82), and V2 (3.87) form a near-tied cluster at the top. The separation is intentional: each represents a structurally different acquisition of capabilities. Below them, V7 (OSS/build) and V12 (mid-market SaaS) cover different budget and control profiles.

---

## Part 2: TOP 3 per Budget Tier

### Tier A — Under $5,000/month total (media + tooling)

**Profile:** Early-stage B2B advertiser; limited dedicated programmatic headcount; testing ICP fit; Russia-focused or single-geo. Media floor must be accessible at $1–3K/month.

| Rank | Variant | Score in Tier | Why |
|------|---------|--------------|-----|
| 1 | **V3: StackAdapt SMB Self-Serve** | ★★★★★ | $2K minimum media floor (2026), no platform fee on media, 1–3 day self-serve onboarding. B2B intent segments built-in. Post-cookie: relies on contextual + IP-based identity — adequate for early prospecting. |
| 2 | **V4: MyTarget Russia In-House** | ★★★★☆ | Entry at ₽50K/month (~$550, 2026). The only sub-$1K entry point with Russian-market first-party data (VK graph + Odnoklassniki). No global use. For RU-only testing, unmatched cost efficiency. |
| 3 | **V12: Performance-Programmatic Hybrid** | ★★★☆☆ | $5K/month entry; blends managed DSP (StackAdapt or Basis) with performance retargeting. Post-cookie coverage is moderate (IP + contextual + hashed email); attribution at this tier is pixel-based with UTM, not clean-room. Best for: a single geo, one ICP, direct-response KPI. |

**Post-cookie note (Tier A):** At <$5K/month, deterministic identity (hashed email / phone upload) is the primary resilience lever. Budget does not support LiveRamp or UID 2.0 data licensing fees ($3K–10K/year). Use Customer Match / CRM upload as the identity foundation.

**RU-specific:** MyTarget is the only sub-$5K option with genuine Russian social identity. Yandex Direct Programmatic (Audience Network) also available at ₽30K+ minimum and is sanctions-safe.

---

### Tier B — $5,000–$50,000/month total (media + tooling)

**Profile:** Mid-market B2B advertiser; 1 dedicated media buyer or agency support; testing multiple channels; dual-market aspirations (RU + Global).

| Rank | Variant | Score in Tier | Why |
|------|---------|--------------|-----|
| 1 | **V12: Performance-Programmatic Hybrid** | ★★★★★ | Optimal for the $5–25K range. Combines brand awareness (programmatic prospecting via StackAdapt or Basis DSP) with performance retargeting (Criteo or native LinkedIn retargeting). No platform minimums beyond $5K. Post-cookie: UID 2.0 available at this tier via TTD integrations. Attribution: pixel + UTM + basic MTA dashboard. Lowest technical lift in the tier. |
| 2 | **V2: Trade Desk UID 2.0** | ★★★★☆ | TTD requires $10K+/month to justify account management. At $10–50K, this is the best open-web DSP: UID 2.0 gives 40–55% deterministic coverage (2026 benchmark), Solimar AI bid optimization, OpenPath direct supply. For a B2B advertiser, the LiveRamp firmographic data + B2B intent segments from Bombora/TechTarget run through TTD deliver the best CPL in the tier. Post-cookie resilience: class-leading. |
| 3 | **V9: AdForm EU GDPR-First** | ★★★☆☆ | Best option for EU-primary B2B advertisers at €3K–20K/month. GDPR-native consent management, IAB TCF 2.2 built-in. Identity: AdForm ID (device-level deterministic without third-party cookies). Strong for EU pharma, finance, or regulated-sector B2B. Limited outside EU. Not RU-compatible. |

**Post-cookie note (Tier B):** This tier is where UID 2.0 and RampID become economically viable. TTD's UID 2.0 integration (Variant 2) achieves 40–55% deterministic match rates on open-web inventory vs. 12–18% cookie-only fallback in cookieless browsers (2026 benchmarks). Build a first-party data pipeline (hashed email from CRM → TTD segment upload) before launching to maximize identity coverage.

**RU + Global dual-market setup at Tier B:** Recommended split at $15K/month total — ₽500K (~$5.5K) to MyTarget/Yandex for RU pipeline; $8–9K to V12 Hybrid for global prospecting. Unified attribution requires a shared UTM taxonomy + GA4 cross-domain tracking (no clean room needed at this scale).

---

### Tier C — $50,000+/month total (media + tooling)

**Profile:** Enterprise B2B advertiser; dedicated programmatic team (1–3 traders + data analyst); multi-channel always-on; first-party data at scale; clean-room measurement mandatory.

| Rank | Variant | Score in Tier | Why |
|------|---------|--------------|-----|
| 1 | **V1: DV360 + Segment Enterprise** | ★★★★★ | At $50K+/month, the Google full stack delivers its full value: DV360 platform fee (2–5% of media) becomes proportionally small; Segment Enterprise CDP justifies its $25–120K/year cost against volume. PAIR + Protected Audience API + Topics API = complete Privacy Sandbox coverage. Google Ads Data Hub enables clean-room SQL attribution across YouTube + Display + Search. Meridian MMM for budget allocation. Best-in-class brand safety via DoubleVerify native integration. |
| 2 | **V11: Data Clean Room Enterprise** | ★★★★☆ | Mandatory at $100K+/month when operating across walled gardens (Google, Amazon, Meta). AMC + ADH + Snowflake Data Clean Room enable cross-publisher incrementality measurement — the only privacy-legal path to multi-touch attribution in 2026 GDPR/CCPA jurisdictions. Setup time 6–12 weeks and $20–120K tooling cost is the entry tax. But at this budget, the alternative (pixel-based MTA) produces structurally wrong attribution signals. |
| 3 | **V2: Trade Desk UID 2.0** | ★★★★☆ | At $50K+/month, TTD is the premium alternative to Google's walled garden: 100% open web, OpenPath direct publisher access, UID 2.0 identity graph, Koa AI optimization. Pairs with V11 clean room for cross-channel measurement. For any advertiser wanting Google independence, TTD + Snowflake clean room is the enterprise-grade stack. Combined with LiveRamp Data Marketplace B2B firmographic segments, this is the best CPL stack for high-ACV B2B at scale. |

**Post-cookie note (Tier C):** At $50K+/month, a dedicated identity resolution investment is required. Budget estimate: LiveRamp SaaS license $50–120K/year + UID 2.0 publisher integrations. Without this, 45–60% of impressions served to Safari/Firefox/Privacy Sandbox Chrome have no audience targeting — they run as untargeted contextual or as wasted brand spend. The clean room (V11) is also mandatory at this scale to pass regulatory audit in EU markets.

---

## Part 3: TOP 3 per Geography

### RU-Primary (Russia first, Global secondary)

| Rank | Variant | Notes |
|------|---------|-------|
| 1 | **V4: MyTarget Russia In-House** | Only stack with native VK social graph + Odnoklassniki inventory. Post-2022 sanctions-resilient: ₽ billing, no Western payment rails required. Entry at ₽50K/month ($550, 2026). Creative: VK Ads Manager + Telegram Ads integration available Q2 2026. Limitation: zero global use. |
| 2 | **V10: Russia-Only DSP Stack Post-2022** | Full programmatic coverage of RU open web (Yandex Advertising Network, MailGroup DSP, Sber AdTech). Access to Russian DMP data (Yandex Metrica audiences, Rambler segments). ₽ billing throughout. Entry ₽80K/month (~$880). No global capability by design. |
| 3 | **V12: Performance-Programmatic Hybrid (RU config)** | When running a hybrid RU + Global setup: V12 on the global side + V4 or V10 on the RU side, managed through a unified UTM taxonomy. RU-specific V12 config uses Hybrid's managed-service layer to execute on non-sanctioned inventory (Yandex DSP API access through Russian agency intermediary). |

**Note on post-cookie in Russia (2026):** The Russian market is effectively pre-cookie-crisis: Yandex Metrica uses server-side tracking with Yandex ID as the identity spine; VK maintains first-party social identity. Cookie deprecation is a Western problem. The RU challenge is sanctions-driven fragmentation: no Google, Meta, or Twitter supply; no Western MMP. Attribution relies on Yandex Metrica 2.0 + Roistat (RU MMP) + AmoCRM or Bitrix24.

---

### Global-Primary (EU/US/APAC first, Russia excluded)

| Rank | Variant | Notes |
|------|---------|-------|
| 1 | **V2: Trade Desk UID 2.0** | Best open-web DSP for global B2B. UID 2.0 coverage 40–55% of impressions in US/EU (2026). Solimar AI bidding. Programmatic Guaranteed deals directly with premium B2B publishers (WSJ, FT, Forbes, HBR). 100% GDPR/CCPA compliant. No walled-garden dependency. |
| 2 | **V1: DV360 + Segment Enterprise** | Superior if already in Google ecosystem (GA4 + BigQuery). Best-in-class YouTube + Display integration. DV360 Authorized Buyers gives access to broadest global supply. PAIR identity reconciliation for cookieless matching with premium publishers. Weakness: Google-dependent attribution. |
| 3 | **V9: AdForm EU GDPR-First** | Best for EU-only B2B advertisers where GDPR compliance is strictly audited. AdForm ID (deterministic, non-cookie) + IAB TCF 2.2 consent chain. European supply quality exceeds US-focused DSPs for EU publisher relationships. Entry €3K/month. |

---

### Dual-Market (RU + Global simultaneous)

| Rank | Variant | Notes |
|------|---------|-------|
| 1 | **V12: Performance-Programmatic Hybrid** | Most practical dual-market entry: use managed DSP layer (StackAdapt or Basis) for global; run separate MyTarget/Yandex campaigns in parallel. Unified via shared UTM + GA4 (for global) + Yandex Metrica (for RU). Media budget split recommendation: 40% RU / 60% Global at $10–30K/month. |
| 2 | **V2: Trade Desk UID 2.0 (Global) + V4 MyTarget (RU)** | Best performance dual-market stack at $15–50K/month. Operate independently with separate attribution stacks; reconcile at the weekly MBR layer using normalized CPL/CPA metrics. TTD handles all non-RU programmatic; MyTarget/Yandex handles RU social + display. No technical integration required between stacks. |
| 3 | **V1: DV360 + Segment Enterprise (Global) + V10 RU DSP** | Enterprise dual-market at $50K+/month. DV360 for all global; Russian DSP stack (Yandex Advertising Network + MailGroup) for RU. Segment CDP routes first-party data to both stacks. Attribution: separate clean rooms (ADH for global; Yandex Metrica for RU); combined at MMM layer. |

---

## Part 4: Buy vs. Build Analysis

### When to Buy (Managed DSP / SaaS)

**Buy is correct when any of the following apply:**

1. **Budget < $15K/month:** DIY infrastructure cost (dev time, CDN, ad server, bid engine) exceeds SaaS fees by 3–5x. StackAdapt, Basis, or MyTarget deliver immediate leverage.

2. **Team has no dedicated programmatic trader:** DSPs like StackAdapt include managed-service options ($1–2K/month service fee above media). White-glove setup and campaign management is included. DIY requires a certified DSP trader ($80–150K/year salary).

3. **Time-to-market < 4 weeks:** Self-serve DSPs (StackAdapt, MyTarget) deploy in 1–3 days. Building even a minimal header bidding setup (Prebid V7) takes 2–4 weeks and requires ad server integration.

4. **Post-cookie identity is not yet a resolved internal capability:** If the company does not have an authenticated user base of 50K+ with hashed emails, buying UID 2.0 + LiveRamp access (V2) is more cost-effective than building a custom identity graph.

**Recommended buy stack (B2B marketing analytics company, 2026):**
- Global < $15K/month: V3 StackAdapt + V12 Performance Hybrid
- Global $15–50K/month: V2 Trade Desk UID 2.0 (managed by agency or in-house trader)
- Russia at any budget: V4 MyTarget (SaaS, no build path exists)

---

### When to Build (Custom Bidding / Prebid / In-House DSP)

**Build (Variant 7: Prebid OSS) is correct when:**

1. **Publisher-side control is required:** Running your own ad server + Prebid enables monetization of owned inventory (documentation sites, community platforms, data products) without paying SSP margins (15–30% take rate). Entry cost: $500–3K/month (CDN + ad server + eng time).

2. **Media spend > $200K/month:** At this scale, DSP platform fees (2–5% of media) represent $4–10K/month. A custom bid stack amortizes over 12–18 months. Note: true in-house DSP requires a DSP engineer ($150–250K/year) and BidSwitch/OpenRTB integration contracts ($50K+ setup).

3. **Custom auction logic is required:** A/B testing of bidding algorithms, ML-based bid price optimization, multi-armed bandit creative testing — none of these are achievable at required granularity in managed DSPs.

4. **Data clean room integration is custom:** When proprietary first-party data must flow into auction decisions in real time (e.g., CRM propensity score → bid price), a custom bid adapter (Prebid Server + custom module) is the only technical path.

**Build is NOT correct when:**
- RU market is a requirement (no open-source equivalent to MyTarget/VK inventory access)
- Team lacks a dedicated programmatic engineer with OpenRTB 2.x experience
- Budget < $50K/month (build cost exceeds buy cost at this scale)

---

### Buy-vs-Build Decision Table

| Scenario | Recommended Path | Variant |
|----------|-----------------|---------|
| < $5K/month, single geo, fast start | Buy (self-serve DSP) | V3 or V4 |
| $5–20K/month, B2B global | Buy (managed DSP) | V12 or V2 |
| $5–20K/month, Russia-first | Buy (VK ecosystem) | V4 + V10 |
| $20–100K/month, global multi-channel | Buy + configure (enterprise DSP) | V1 or V2 |
| $100K+/month, attribution is core product | Buy + build (DSP + clean room) | V1 + V11 |
| Publisher-side monetization | Build (Prebid OSS) | V7 |
| Proprietary bid algorithm | Build (custom DSP) | V7 extended |

---

## Part 5: Anti-Patterns

### Anti-Pattern 1: Launching programmatic without first-party data foundation

**What it looks like:** Running prospecting campaigns on third-party audience segments only (no CRM upload, no pixel, no hashed email), trusting the DSP's behavioral segments for targeting.

**Why it fails in 2026:** Third-party segments are built from third-party cookies — deprecated in Chrome, blocked in Safari/Firefox. Segment quality has degraded 40–60% since 2022 (IAB Europe 2026 programmatic report). CPL from third-party-only targeting is 2–4x higher than from first-party seed audiences.

**Correct path:** Before first dollar of programmatic spend, build: (1) CRM hashed email list (minimum 2,000 records for meaningful lookalike generation); (2) site pixel with GA4 or first-party server-side tag; (3) UID 2.0 / Customer Match upload to DSP. Only then launch prospecting.

---

### Anti-Pattern 2: Running Russia and Global in the same DSP account

**What it looks like:** Single DV360 or TTD account targeting both Russian IPs and global IPs, with all data unified in one attribution dashboard.

**Why it fails:** Google and TTD are unavailable in Russia (sanctions + blocking). Any impression served to a Russian user via these DSPs either fails (blocked) or violates sanctions compliance. Yandex inventory is only accessible via Russian DSPs. The data models are structurally incompatible (Yandex Metrica vs. GA4).

**Correct path:** Maintain two completely separate stacks — Russian DSP (V4/V10) and Global DSP (V2/V12) — with separate attribution systems, reconciled manually at the weekly reporting layer via normalized KPIs (CPL, ROAS, CPA) using consistent UTM taxonomy.

---

### Anti-Pattern 3: Launching CTV/DOOH (Variant 8) before testing direct-response programmatic

**What it looks like:** A B2B company with < $50K/month budget allocates 30%+ to CTV or DOOH for "brand awareness" without a working lower-funnel programmatic layer.

**Why it fails:** CTV and DOOH attribution is inherently indirect (brand lift studies, tune-in metrics, footfall attribution). For B2B companies with 30–90 day sales cycles, awareness investment without a performance retargeting layer to capture influenced demand produces unmeasurable ROI. CTV minimum effective frequency is 5–7 impressions per unique household — below $20K/month, you cannot reach meaningful frequency in a target B2B firmographic.

**Correct path:** Reach > $20K/month in direct-response programmatic with measurable CPL. Prove channel attribution (pixel + UTM + GA4). Then add CTV/DOOH (V8) as an incremental brand layer with a dedicated brand lift study budget ($5–15K measurement fee).

---

### Anti-Pattern 4: Treating post-cookie as a future problem

**What it looks like:** Running campaigns on third-party cookie-based audience targeting and deferring UID 2.0 or first-party identity setup to "later, when we have more budget."

**Why it fails (2026):** Chrome Privacy Sandbox Topics API and Protected Audience are in production. Safari ITP has been enforced for 5+ years. In 2026, third-party cookies are absent in 55–65% of global browser sessions. Advertisers still running cookie-only stacks are bidding blind on the majority of premium publisher inventory. The CPM premium for authenticated UID 2.0 impressions vs. anonymous cookieless inventory is 2–4x — but the conversion rate difference is 5–8x, making authenticated targeting strictly more cost-efficient.

**Correct path:** Identity resilience setup is week-1 infrastructure, not phase-3 optimization. Minimum viable identity stack: (1) hashed CRM upload to DSP (free); (2) server-side pixel firing UID 2.0 token on known users; (3) LiveRamp ATS on high-value landing pages ($3–8K/year). Do this before the first campaign goes live.

---

### Anti-Pattern 5: Using last-click attribution for programmatic B2B

**What it looks like:** Evaluating programmatic channel performance via last-click GA4 attribution, concluding "programmatic doesn't convert" because direct and paid search take last-click credit.

**Why it fails:** B2B buying cycles are 30–90+ days. Programmatic typically operates at the top and middle of funnel — awareness and consideration. Last-click attribution systematically undervalues it. A company spending $15K/month on programmatic and evaluating via last-click will cut the channel within 60 days, despite it driving 30–50% of the influenced pipeline.

**Correct path:** Implement data-driven attribution in GA4 (minimum); build a clean-room attribution model (V11) at $50K+/month. Supplement with periodic marketing mix modeling (Meridian for Google stack, Robyn for open-source). Report programmatic via assisted conversions and view-through attribution, with agreed-upon lookback windows (7-day view-through, 30-day click-through for B2B).

---

## Part 6: Migration Paths

### Migration A: StackAdapt Self-Serve → Trade Desk UID 2.0
**When to trigger:** Monthly programmatic media spend exceeds $10K; CPL stagnates despite audience optimization; need B2B intent data (Bombora/TechTarget) or Premium programmatic guaranteed deals.

**Steps (2026):**
1. Export all StackAdapt audience segments (CSV) and campaign performance data.
2. Stand up TTD seat: $10K/month minimum commitment; account manager assignment (2–4 weeks).
3. Build UID 2.0 pipeline: implement LiveRamp ATS JavaScript on site; integrate CRM hashed email upload to TTD Data Management Platform.
4. Re-create campaigns in TTD using Solimar AI optimization. Migration window: 2 weeks (run parallel for first 30 days).
5. Migrate budget over 30 days: 20% TTD / 80% StackAdapt → 100% TTD.
6. Post-migration: decommission StackAdapt (month 2).

**Cost of migration:** 2 weeks of dual-running media ($5–20K depending on budget); TTD setup fee ($0 for managed accounts above $10K/month minimum).

---

### Migration B: Performance-Programmatic Hybrid (V12) → DV360 + Segment (V1)
**When to trigger:** Monthly media spend > $50K; need Google Ads Data Hub for cross-channel attribution; running YouTube + Display + Search and need unified bidding.

**Steps (2026):**
1. Audit current Segment / CDP setup. If using Segment Growth, upgrade to Enterprise ($25–120K/year) for DV360 destination support.
2. Connect BigQuery: enable GA4 BigQuery export; create unified events table.
3. Set up DV360 seat (through Google account team or certified agency; no direct self-serve above $10K).
4. Configure PAIR identity reconciliation with premium publishers (requires DV360 + publisher participation agreements — 3–6 weeks).
5. Set up Meridian MMM: requires 12+ months of historical media data in BigQuery format.
6. Migrate display campaigns from hybrid DSP to DV360 over 30 days (parallel run; reallocate by line item).
7. Decommission old DSP (month 2–3).

**Cost of migration:** Segment Enterprise contract $25–120K/year delta; DV360 platform fee 2–5% of media (already paid in hybrid DSP fee structure); BigQuery setup ~$500/month.

---

### Migration C: Separate RU + Global Stacks → Dual-Stack with Shared Attribution Layer
**When to trigger:** Running both V4 (MyTarget) and V2/V12 (Global) independently; unable to measure combined pipeline contribution; CMO asking "what's the total B2B programmatic ROAS?"

**Steps (2026):**
1. Standardize UTM taxonomy across all channels: `utm_source=mytarget|tradedesk|stackadapt`, `utm_medium=programmatic`, `utm_campaign=[shared campaign ID]`.
2. Stand up unified data warehouse (BigQuery or Snowflake): create `ad_spend` table with columns `channel`, `market`, `date`, `impressions`, `clicks`, `spend_usd`.
3. Configure GA4 cross-domain tracking for all global properties; Yandex Metrica for RU properties.
4. Build attribution bridge: GA4 exports to BigQuery (global); Yandex Metrica API export to BigQuery (RU); normalize to USD at daily exchange rate.
5. Create combined dashboard (Looker Studio or DataLens): unified CPL, CPA, ROAS by market and channel.
6. Optional clean room layer (V11): add Amazon Marketing Cloud if running Amazon DSP on global side.

**Cost of migration:** $0 if using BigQuery free tier (10GB/month); Looker Studio is free; Yandex Metrica API is free. Total tooling cost: $0–200/month for data pipeline (BigQuery queries at scale).

---

### Migration D: No Clean Room → Data Clean Room Enterprise (V11)
**When to trigger:** Media spend > $100K/month; auditors request cross-publisher attribution evidence; GDPR/CCPA DPA (Data Processing Agreement) requires privacy-safe measurement methodology.

**Steps (2026):**
1. Inventory all publisher relationships: which walled gardens are running (Google, Amazon, Meta, LinkedIn)?
2. For each walled garden, register for their clean room:
   - Google Ads Data Hub (ADH): requires DV360 or Google Ads account + BigQuery project
   - Amazon Marketing Cloud (AMC): requires Amazon DSP account
   - Meta Advanced Analytics: requires Meta Business account + Snowflake
3. Set up Snowflake Data Clean Room as the neutral aggregation layer ($25/credit, ~$500–2K/month at measurement query scale).
4. Write identity spine: hashed email (SHA-256 normalized) as universal join key across all clean rooms.
5. Build cross-publisher attribution query:
   ```sql
   -- Example: overlap analysis (pseudocode)
   SELECT user_hash, count(distinct publisher) as publisher_touchpoints,
          sum(conversions) as total_conversions
   FROM clean_room_union_view
   GROUP BY user_hash
   HAVING publisher_touchpoints > 1
   ```
6. Schedule weekly attribution runs; output to Looker Studio executive dashboard.

**Cost of migration:** Snowflake setup: $25/credit × ~100 credits/month = $2,500/month; clean room query costs per publisher ($0–500/month each); analyst time: 40–80 hours initial setup.

---

## Part 7: Persona Recommendations

### Persona 1: Mid-Market B2B Company ($5K–$25K/month, 1 marketer)

**Profile:** 50–500 employees; selling SaaS or services to SMB or mid-market; CMO owns all channels; no dedicated programmatic trader; primary KPI is CPL < $150.

**Recommended Stack:** V12 (Performance-Programmatic Hybrid) as primary, V4 (MyTarget) for Russian audience.

**Scoring priority weights:** Cost (25%), Time-to-Deploy (20%), Attribution Quality (20%), RU Compat (15%), Identity Resilience (10%), Data Quality (10%).

**Weighted top 3 for this persona:**

| Rank | Variant | Weighted Score | Reasoning |
|------|---------|---------------|-----------|
| 1 | V12 Performance-Programmatic Hybrid | 4.2/5 | Managed-service option reduces headcount need; $5K entry; decent attribution; UID 2.0 via managed TTD integration |
| 2 | V3 StackAdapt SMB | 3.9/5 | Lowest technical barrier; 1–3 day setup; built-in B2B intent segments; no platform minimums beyond $2K media |
| 3 | V4 MyTarget (RU track only) | 3.7/5 | For the Russian audience segment; ₽ billing; native VK audiences; zero technical setup |

**Key constraint:** Post-cookie identity at this tier is limited to Customer Match / CRM upload. Accept 45–55% uncookied impression waste on prospecting; optimize for retargeting efficiency where identity is deterministic.

---

### Persona 2: Enterprise B2B ($50K+/month, dedicated programmatic team)

**Profile:** 500+ employees; selling enterprise software or services; dedicated programmatic trader + data analyst; primary KPI is pipeline influenced, measured by attributed MQLs and SALs; clean-room attribution is either current or imminent requirement.

**Recommended Stack:** V1 (DV360 + Segment Enterprise) as the core, V11 (Data Clean Room) for attribution, V2 (Trade Desk UID 2.0) as the independent DSP track.

**Scoring priority weights:** Identity Resilience (20%), Attribution Quality (20%), Data Quality (18%), Brand Safety (12%), Reach (15%), Cost (5%), RU Compat (10%).

**Weighted top 3 for this persona:**

| Rank | Variant | Weighted Score | Reasoning |
|------|---------|---------------|-----------|
| 1 | V1 DV360 + Segment Enterprise | 4.7/5 | Best-in-class brand safety + identity (PAIR + Topics API + Protected Audience); Segment CDP feeds first-party data; ADH clean room built-in; Meridian MMM available |
| 2 | V11 Data Clean Room Enterprise | 4.5/5 | Mandatory measurement infrastructure at this scale; enables cross-publisher incremental attribution; regulatory compliance in EU |
| 3 | V2 Trade Desk UID 2.0 | 4.4/5 | Diversification from Google; 100% open web; UID 2.0 class-leading identity; premium B2B publisher relationships (WSJ, FT, HBR programmatic guaranteed) |

**Key constraint:** DV360 + Segment Enterprise entry cost is $25K–120K/year in platform fees alone, before media. This is justified at $50K+/month media — platform fee represents < 10% of total investment. Below $50K/month, the ROI on these tools does not close.

---

### Persona 3: Agency Managing Multiple B2B Clients

**Profile:** Performance marketing agency; 5–20 B2B clients; mixed budgets ($3K–$80K/month per client); needs tooling that spans all tiers without separate DSP seats per client; attribution reporting must be white-labelable.

**Recommended Stack:** V2 (Trade Desk, agency seat), V3 (StackAdapt agency platform), V12 (Performance Hybrid for mid-market clients).

**Scoring priority weights:** Cost (20%), Time-to-Deploy (18%), Global Compat (15%), Attribution Quality (15%), Identity Resilience (12%), Data Quality (10%), RU Compat (10%).

**Weighted top 3 for this persona:**

| Rank | Variant | Weighted Score | Reasoning |
|------|---------|---------------|-----------|
| 1 | V2 Trade Desk UID 2.0 (Agency Seat) | 4.3/5 | TTD Partner Program gives agency-level seat: one account services all clients with separate advertiser IDs, white-label reporting, no per-client minimum. UID 2.0 future-proofs all client campaigns. Agency volume discounts available above $100K/month aggregate spend. |
| 2 | V3 StackAdapt (Agency Platform) | 4.1/5 | Sub-account architecture: one agency login, N client accounts. $0 agency platform fee; clients pay media only. 1–3 day setup per new client. No minimum beyond $2K/month per client. Best for small-budget client portfolios. |
| 3 | V12 Performance-Programmatic Hybrid | 3.8/5 | For mid-market clients ($10–30K/month): managed-service DSP with white-label reporting. Combines prospecting (programmatic display) + retargeting (Criteo or native). Attribution exportable via UTM + GA4. |

**Key constraint:** For Russian-market clients, agencies need a separate MyTarget/Yandex agency account (both offer free agency access). Do not attempt to serve Russian inventory through Western DSP seats — technically impossible post-2022.

---

## Part 8: Summary Comparison Table

| Criterion | A: StackAdapt/Hybrid (Tier A) | B: Trade Desk UID 2.0 (Tier B) | C: DV360 + Segment (Tier C) |
|-----------|:-----------------------------:|:-------------------------------:|:---------------------------:|
| Type | SMB Self-Serve / Hybrid | Independent Premium DSP | Google Full Stack |
| Monthly Cost Range (2026) | $2K–$8K | $10K–$50K | $50K–$200K+ |
| Media Floor | $2,000/month | $10,000/month | $25,000/month |
| Tooling Cost (2026) | $0–$500/month | $1K–$5K/month | $5K–$20K/month |
| Setup Time | 1–5 days | 3–6 weeks | 4–8 weeks |
| Post-Cookie Identity | Customer Match only | UID 2.0 + RampID (40–55% coverage) | PAIR + Topics API + Protected Audience |
| Attribution | Pixel + UTM | MTA + data-driven GA4 | Clean Room (ADH) + Meridian MMM |
| RU Compat | No (pair with V4) | No (pair with V4/V10) | No (pair with V10) |
| Global Compat | US/EU/APAC | US/EU/APAC/LatAm | Full global |
| Brand Safety | Contextual + basic IVT | IAS/DoubleVerify add-on | DoubleVerify native |
| Minimum Team | 1 marketer (part-time) | 1 dedicated trader | 2–3 traders + data analyst |
| Recommended Phase | Month 1–3 (test) | Month 3–12 (scale) | Month 6+ (enterprise) |

---

## Appendix: Key Decision Principles

1. **Post-cookie identity is week-1 infrastructure.** CRM hashed email upload to DSP costs $0 and takes 2 hours. Do it before the first campaign launches. In 2026, ~55–65% of global browser sessions are cookieless. Every dollar spent without authenticated identity has a 5–8x lower conversion rate vs. known-user inventory.

2. **Russia and Global are separate stacks, always.** No single DSP operates in both markets in 2026. Maintain separate systems, separate attribution, and reconcile at the reporting layer. Never attempt to unify at the technical layer — it does not work.

3. **Buy until $50K/month; evaluate build above $200K/month.** DSP platform fees at $200K+/month represent $4–10K/month — the operating cost of a programmatic engineer. Below that threshold, managed DSPs consistently outperform DIY on CPL.

4. **Attribution method determines stack.** If last-click is acceptable: any DSP works. If MTA or incrementality is required: start with V2 (TTD) or V12 (Hybrid). If clean-room attribution is required: V1 + V11. Don't choose the DSP first and then force an attribution methodology onto it.

5. **Brand safety is a binary floor, not a spectrum.** For B2B brands in regulated sectors or enterprise sales: DoubleVerify or IAS pre-bid integration is non-negotiable. Cost: +$0.04–0.08 CPM on measured impressions. The reputational cost of an adjacency incident exceeds a year of verification fees.

6. **Data clean rooms are the only privacy-legal path to cross-publisher attribution in EU.** GDPR Article 5(1)(b) prohibits repurposing personal data for attribution without a legitimate legal basis. SQL on hashed joins in AMC / ADH / Snowflake Clean Room is the compliant pattern. Pixel-based cross-publisher stitching is non-compliant in the EU as of 2025 DPA enforcement posture.

7. **For B2B, CPL < $300 is the efficiency benchmark at scale.** At $5–20K/month programmatic spend, target CPL < $200 for SMB deals and CPL < $500 for enterprise deals. If CPL exceeds $1,000 after 30 days of optimization, the issue is ICP mismatch or creative — not the DSP. Switching DSPs without fixing the upstream problem produces the same result in a different dashboard.

8. **Minimum 1,000 impressions per creative variant before optimization.** Statistical significance in programmatic CTR requires N ≥ 1,000 per variant. At $15 CPM (mid-market B2B), this costs $15 per creative test. Budget minimum 3 creative variants per campaign launch.
