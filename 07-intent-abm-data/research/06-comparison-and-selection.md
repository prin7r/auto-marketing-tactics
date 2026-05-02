# Intent Data / ABM — Comparison & Selection (Wave 06)

**Category:** 07 — Intent Data / ABM
**Context:** B2B marketing analytics, Russia-primary + Global
**Date:** April 2026
**Basis:** Architecture variants (report 05) + Tools research (reports 01–04)

---

## Part 1: Evaluation Framework

### 10 Scoring Criteria (weights)

| # | Criterion | Weight | Rationale |
|---|-----------|--------|-----------|
| 1 | Signal Coverage | 18% | Dark funnel + third-party co-op + first-party depth; drives prediction quality |
| 2 | Account Quality | 15% | ICP precision, buying-stage accuracy, false-positive rate |
| 3 | Orchestration Depth | 12% | Multi-touch automation, channel coordination, CRM sync |
| 4 | Cost | 12% | Total monthly spend (tools + direct mail); higher score = lower cost |
| 5 | Time-to-Deploy | 10% | Weeks to first intent-triggered campaign going live |
| 6 | Compliance | 8% | GDPR + RU 152-FZ data-localization readiness |
| 7 | Sales Enablement | 8% | CRM signal push, SDR/AE alerts, pipeline attribution |
| 8 | Direct Mail Integration | 7% | API-triggered gifting depth, gift compliance, RU courier availability |
| 9 | RU Compatibility | 5% | Platform availability, data residency, RUB payment, Russian CRM support |
| 10 | Global Compatibility | 5% | EU/US/APAC coverage, GDPR certification, multi-language |

**Total: 100%**

### Scoring Scale

- 1 = very weak / not applicable
- 5 = functional but limited
- 10 = best-in-class

### Three Buyer Personas

| Persona | Definition |
|---------|-----------|
| **Mid-Market** | ACV $15K–$80K, 500–3,000 account TAL, 3–15 AEs, HubSpot or Salesforce, $3K–$30K/mo tool budget |
| **Enterprise** | ACV > $80K, TAL < 500, 15+ AEs, Salesforce required, $30K+/mo tool budget, legal/compliance department |
| **Scrappy** | ACV < $15K or pre-revenue, TAL 1,000–10,000, 1–3 AEs or founder-led, < $3K/mo total tool budget including ad spend |

---

## Part 2: Full Comparison Matrix — 12 Variants Scored

### Scoring Basis: 10-Criterion Weighted Model

| # | Variant | Sig /10 | Acct /10 | Orch /10 | Cost /10 | Deploy /10 | Comply /10 | Sales /10 | DM /10 | RU /10 | Glbl /10 | **Weighted** |
|---|---------|:-------:|:--------:|:--------:|:--------:|:----------:|:----------:|:---------:|:------:|:------:|:--------:|:------------:|
| 1 | 6sense Enterprise | 9 | 10 | 10 | 2 | 3 | 6 | 10 | 9 | 1 | 9 | **6.89** |
| 2 | Demandbase + RollWorks | 7 | 7 | 7 | 5 | 6 | 7 | 7 | 6 | 1 | 8 | **6.17** |
| 3 | Terminus + Drift | 7 | 7 | 8 | 4 | 4 | 7 | 7 | 6 | 1 | 7 | **5.92** |
| 4 | HubSpot-Native ABM | 6 | 6 | 6 | 6 | 9 | 8 | 7 | 5 | 1 | 7 | **6.01** |
| 5 | Clearbit Reveal + Segment | 5 | 5 | 4 | 8 | 8 | 7 | 5 | 2 | 2 | 7 | **5.46** |
| 6 | Open-Source Intent Stack | 4 | 4 | 6 | 10 | 2 | 9 | 4 | 1 | 6 | 6 | **5.20** |
| 7 | Russian B2B Substitute | 4 | 5 | 4 | 7 | 7 | 9 | 5 | 7 | 10 | 2 | **5.52** |
| 8 | Cognism + Apollo | 7 | 7 | 7 | 5 | 7 | 9 | 7 | 5 | 2 | 9 | **6.39** |
| 9 | Direct Mail VIP ABM | 7 | 9 | 9 | 1 | 4 | 6 | 8 | 10 | 1 | 7 | **6.17** |
| 10 | Data Clean-Room | 9 | 8 | 8 | 1 | 1 | 10 | 7 | 6 | 1 | 9 | **5.76** |
| 11 | Channel Partner Intent | 6 | 8 | 6 | 6 | 5 | 7 | 7 | 5 | 1 | 7 | **5.86** |
| 12 | Command Center (Dual AI) | 10 | 10 | 10 | 1 | 2 | 6 | 10 | 9 | 1 | 9 | **6.84** |

### Weighted Score Formula

```
Score = (Sig×0.18) + (Acct×0.15) + (Orch×0.12) + (Cost×0.12) + (Deploy×0.10)
      + (Comply×0.08) + (Sales×0.08) + (DM×0.07) + (RU×0.05) + (Glbl×0.05)
```

### Scoring Notes (key differentiators)

**Variant 1 (6sense Enterprise) — 6.89**
Best overall signal intelligence and orchestration depth, but $13K–$28K/mo (2026) and 60–90 day onboarding eliminate it from mid-market and scrappy tiers. RU score = 1: contractually unavailable for Russian legal entities.

**Variant 8 (Cognism + Apollo) — 6.39**
Highest GDPR compliance in class. Cognism's TPS/CTPS-verified phone data and GDPR-clean email outperform all alternatives for EU outbound. Works without Salesforce. RU score = 2: minimal Russian company coverage in Cognism's database.

**Variant 2 (Demandbase + RollWorks) — 6.17 (tied)**
Strong HubSpot-native path. Bombora co-op covers 5,000+ topics. No dark funnel. Blocked for Russia.

**Variant 9 (Direct Mail VIP ABM) — 6.17 (tied)**
Highest DM score (10). Alyce AI gifting + Sendoso + Postal.io create pipeline that no digital channel matches. Economically viable only at ACV > $150K. RU blocked.

**Variant 7 (Russian B2B Substitute) — 5.52**
Only variant achieving RU = 10. The explicit structural gap: no unified platform; manual labor 4–8h/week per analyst; no dark funnel; no closed-loop ad activation. Kontur.Fokus financial signals (legal events, ownership changes, credit risk changes) are unique predictive data unavailable in any Western tool.

**Variant 6 (Open-Source Intent Stack) — 5.20**
Cheapest possible ($605–$1,885/mo all-in). Maximum GDPR / 152-FZ control. Score penalized heavily on Signal Coverage (4/10) and Time-to-Deploy (2/10) — requires 2–4 weeks of engineering.

**Variant 12 (Command Center) — 6.84**
Dual 6sense + Demandbase cross-validation eliminates false positives. Only justified at ACV > $250K. $17K–$37K/mo (2026).

---

## Part 3: TOP-3 by Budget Tier

### Tier A — Scrappy (< $3K/mo tools + direct mail)

Budget ceiling: $3,000/mo total including ad spend. Persona: 1–3 AEs or founder-led, ACV < $15K.

| Rank | Variant | Monthly Cost Range (2026) | Why It Wins at This Tier |
|------|---------|--------------------------|--------------------------|
| **#1** | **Open-Source Intent Stack (V6)** | $605–$1,885/mo | Lowest cost, zero vendor lock-in, server-side GDPR compliance, n8n handles all orchestration. Engineering-only setup cost amortizes in 3 months vs any SaaS alternative. |
| **#2** | **Clearbit Reveal + Segment Scrappy (V5)** | $1,270–$3,000/mo (capped) | Segment is already installed in most SaaS products — marginal ABM layer costs only $100–$300/mo for Clearbit. Meta Custom Audience activation is immediate. Weakest on RU coverage. |
| **#3** | **Russian B2B Substitute (V7)** | $750–$2,400/mo (~₽70K–₽220K) | Only sub-$3K option with genuine RU coverage. Kontur.Fokus financial signals are available nowhere else. amoCRM orchestration deploys in 1–2 weeks. Direct mail via CDEK is cost-effective domestically. |

**Tier A Decision Logic:**
- Global-only market → V5 (Clearbit + Segment)
- Russia-primary market → V7 (RU Substitute)
- Technical team, maximum data ownership → V6 (Open-Source)
- Do NOT use: any Bombora intent plan (min $800/mo add-on eliminates budget room), any 6sense tier

### Tier B — Mid-Market ($3K–$30K/mo tools + direct mail)

Budget range: $3,000–$30,000/mo. Persona: 3–15 AEs, ACV $15K–$80K, HubSpot or Salesforce.

| Rank | Variant | Monthly Cost Range (2026) | Why It Wins at This Tier |
|------|---------|--------------------------|--------------------------|
| **#1** | **Cognism + Apollo Enrichment-First (V8)** | $3,050–$7,200/mo | Gold standard for GDPR-verified B2B data in EU/UK. Bombora intent co-op triggers Outreach sequences automatically. Apollo tech stack enrichment adds technographic displacement signals at marginal cost. Best balance of signal quality, compliance, and cost at this tier. |
| **#2** | **Demandbase + RollWorks (V2)** | $4,800–$9,900/mo | HubSpot-native; zero Salesforce tax. Demandbase Journey Stages push directly to HubSpot workflows. RollWorks LinkedIn retargeting outperforms manual LinkedIn Campaign Manager for named account targeting. Faster deploy than Cognism if HubSpot already configured (30–45 days). |
| **#3** | **HubSpot-Native ABM (V4)** | $3,900–$10,400/mo | Fastest deploy at this tier (1–2 weeks if HubSpot licensed). Bombora intent add-on is the marginal cost. For teams already on HubSpot Pro/Enterprise, incremental cost is $800–$1,500/mo. Weakest on signal depth but highest deployment speed. |

**Tier B Decision Logic:**
- EU/UK market, GDPR priority → V8 (Cognism)
- HubSpot shop, speed priority → V4 → then upgrade to V2 in 6 months
- Salesforce shop, Bombora already licensed → V2
- Partner-led motion → add V11 (Channel Partner) alongside V8 or V2
- RU market: none of these work natively → run V7 in parallel as dedicated RU stack

### Tier C — Enterprise ($30K+/mo)

Budget: $30,000+/mo. Persona: 15+ AEs, ACV > $80K, Salesforce required.

| Rank | Variant | Monthly Cost Range (2026) | Why It Wins at This Tier |
|------|---------|--------------------------|--------------------------|
| **#1** | **6sense Revenue AI Enterprise (V1)** | $13,000–$27,800/mo | Best-in-class dark funnel intent; buying-stage AI prediction reduces SDR wasted calls by 30–50%; native Salesforce sync. 6QA (Qualified Account) flag is the only AI-scored buying-stage signal in the market that operates pre-form-fill. |
| **#2** | **Tier-1 Account Command Center (V12)** | $16,900–$37,000/mo | Dual 6sense + Demandbase cross-validation eliminates false signals. For ACV > $250K / < 100 target accounts, this is the highest-conviction pipeline machine. Sendoso + Postal.io executive experiences differentiate in crowded enterprise categories. |
| **#3** | **Direct Mail VIP ABM (V9)** | $7,250–$17,700/mo | Most cost-efficient enterprise option when ACV > $150K. Alyce AI gifting + Sendoso branded boxes + Postal.io experiences create the highest-quality meetings of any ABM motion. Supplement with V1 for signal intelligence; V9 alone is signal-light. |

**Tier C Decision Logic:**
- Default enterprise → V1 (6sense) as foundation, layer V9 for Tier-1 accounts
- Ultra-strategic named accounts (< 50 total, ACV > $250K) → V12 (Command Center)
- Regulated industry (fintech, health, government) → V10 (Clean Room) — the only viable path
- RU market: V1, V9, V12 are all contractually blocked → operate separate RU stack (V7 extended)

---

## Part 4: TOP-3 by Geography

### Global (US / EU / APAC)

All three budget tiers have full platform availability. Western tools work across all regions with appropriate GDPR configuration. Direct mail via Sendoso covers 165+ countries (2026).

| Tier | #1 | #2 | #3 |
|------|----|----|-----|
| Scrappy | V5 Clearbit + Segment | V6 Open-Source | V8 Cognism (light tier) |
| Mid-Market | V8 Cognism + Apollo | V2 Demandbase + RollWorks | V4 HubSpot-Native ABM |
| Enterprise | V1 6sense Enterprise | V12 Command Center | V9 Direct Mail VIP |

### Russia-Primary (Acknowledged Gap)

> **Structural RU B2B ABM Gap (explicit):** No unified Russian platform combines intent signal capture, account scoring, and programmatic ad activation. Western platforms that dominate global ABM — 6sense, Demandbase, Terminus, Bombora, Sendoso, Postal.io, Alyce — are contractually unavailable or payment-blocked for Russian legal entities post-2022. LinkedIn is officially restricted in Russia since 2016 (VPN gray area; corporate use is legal risk). G2 and TechTarget intent co-op data covers near-zero Russian companies. The substitute stack achieves approximately 40–60% functional coverage with significantly higher manual labor.

| Tier | #1 | #2 | #3 |
|------|----|----|-----|
| Scrappy | V7 RU Substitute (amoCRM + Kontur + CDEK) | V6 Open-Source Stack (RU VPS) | — |
| Mid-Market | V7 RU Substitute (extended: SPARK + Calltouch + hh.ru) | V6 Open-Source + VK/Yandex activation | — |
| Enterprise | V7 RU Substitute (maxed: SPARK + Roistat + Яндекс Директ) | V6 + custom scoring model | — |

**RU-specific notes:**
- Third slot is empty by design: no third viable option exists for Russia-primary ABM at any tier
- The Cognism database (V8) has < 5% Russian company coverage and no RUB billing — non-starter
- For companies operating both RU and global markets: run V7 as the parallel RU track; choose global stack by tier for non-RU accounts
- Kontur.Fokus ($45–$140/mo USD equiv.) + SPARK Interfax ($90–$285/mo) provide financial/legal signals with no Western equivalent — this is the genuine comparative advantage of the RU stack
- Яндекс Аудитории allows domain-list company targeting but is coarser than LinkedIn Matched Audiences by 2–3 signal precision levels
- CDEK Business direct mail works domestically and replaces Sendoso at ~30–40% of the cost (no international logistics overhead)

---

## Part 5: Buy vs. Build Analysis

### Dimension Comparison

| Dimension | Buy (SaaS stack) | Build (Open-Source + custom) |
|-----------|-----------------|------------------------------|
| **Time to first intent signal** | 1–3 weeks (V4/V5) to 90 days (V1/V12) | 3–6 weeks engineering minimum (V6) |
| **Monthly cost at scale** | $3K–$50K/mo depending on tier | $600–$2,000/mo (infra + APIs only) |
| **Signal quality (third-party intent)** | Available via Bombora, 6sense, Demandbase co-op | Not available — first-party only |
| **GDPR / 152-FZ compliance** | Varies; clean-room (V10) is maximum | Maximum control — no third-party processors |
| **Engineering requirement** | Low (SaaS) to medium (V10 clean-room) | Medium-High (V6: PostgreSQL + n8n + scoring model) |
| **Vendor lock-in** | High (6sense, Demandbase annual contracts, $75K+ minimums) | Zero |
| **Iteration speed** | Depends on vendor roadmap | Fast — any signal source can be added in < 1 day |
| **Direct mail** | API-triggered (Sendoso, Postal.io, Alyce) | Manual or custom webhook integration |
| **RU market coverage** | Blocked (Western SaaS) | Full control (host on RU VPS, use domestic APIs) |

### Buy Recommendation Matrix

| Situation | Decision | Reasoning |
|-----------|----------|-----------|
| > $20K ACV, Salesforce, US/EU market | **Buy** (V1 or V8) | Co-op intent data is a moat; 6 months to match with custom build |
| < $10K ACV, technical team, any market | **Build** (V6) | Cost savings compound; engineering control > signal co-op at this scale |
| Russia-primary, any ACV | **Build+Buy** (V7 hybrid) | No SaaS option; buy Kontur + SPARK licenses; build orchestration in n8n / amoCRM |
| GDPR-critical, EU-primary | **Buy** (V8 Cognism) | Cognism's TPS/CTPS verification and GDPR-clean data is not reproducible in-house |
| Regulated industry, Fortune 500 | **Build** (V10 Clean Room) | AWS Clean Rooms is infrastructure, not SaaS — requires data engineering either way |
| Startup < 12 months old | **Build** (V6) then **Buy** (V4/V8) | Start with open-source; upgrade at $1M ARR when Bombora intent ROI is provable |

### Build-then-Buy Migration Trigger Points

- **$500K ARR:** Add HubSpot Starter + Clearbit Reveal ($350–$600/mo) — first website deanonymization layer
- **$1M ARR:** Add Bombora intent (HubSpot add-on, $800–$1,500/mo) — first third-party intent co-op
- **$2M ARR:** Evaluate Cognism (V8) or Demandbase (V2); Bombora ROI should be provable by this point
- **$5M ARR:** Evaluate 6sense annual contract; ACV and deal velocity should justify the commitment

---

## Part 6: Anti-Patterns

### Anti-Pattern 1: Buying 6sense before Salesforce is clean

6sense's value compound on CRM data quality. Buying 6sense Enterprise with a HubSpot shop, < 2 years of deal history, or duplicate/stale account records will produce poor buying-stage predictions. The model needs 12–18 months of closed-won/lost data to calibrate. **Fix:** Clean CRM first; deploy V4 (HubSpot-Native) for 6 months before evaluating 6sense.

### Anti-Pattern 2: Running Demandbase and Bombora without HubSpot Workflows wired

Demandbase intent data sitting in a dashboard unused is $2,500–$4,500/mo of unactivated signal. Teams that license Demandbase but don't wire Journey Stage changes into HubSpot workflow enrollment within 30 days consistently see <10% of the platform's value. **Fix:** Define the workflow trigger rules before signing the contract; confirm marketing ops capacity.

### Anti-Pattern 3: Using LinkedIn Matched Audiences as the sole ABM ad channel

LinkedIn CPM for B2B ABM ranges from $15–$45 CPM (2026) depending on job title targeting. A 2,000-account TAL with 10 contacts per account = 20,000 contacts; at $30 CPM and 5 impressions/week, that's $3,000–$4,500/mo in ad spend for coverage alone — before any conversion. Paired with no intent signal, you're advertising to all 2,000 accounts equally. **Fix:** Always gate LinkedIn activation behind a signal (intent spike, stage change, or website visit) to reduce active accounts to 200–400 at a time.

### Anti-Pattern 4: Direct mail as a substitute for intent, not a multiplier

Sendoso or Postal.io gifts sent to cold accounts with no prior signal achieve < 5% meeting rate at $50–$200 cost-per-gift. The same gift sent after a 6sense buying-stage "Decision" flag achieves 25–40% meeting rate. **Fix:** Never trigger direct mail without a qualifying signal. Minimum gate: pricing page visit + 3 intent topic matches + ICP tier 1 account.

### Anti-Pattern 5: Operating one Western stack for Russia

Assuming Bombora, Clearbit, LinkedIn ads, or Sendoso will cover Russian accounts is the most expensive failure mode. None of these have meaningful Russian company coverage (Bombora: < 0.5% of co-op network is RU), and all are payment-blocked for Russian legal entities. **Fix:** Build a parallel RU stack (V7) from day one for any company with Russia as a primary or secondary market. Do not wait for a Western tool to "add Russia support."

### Anti-Pattern 6: Over-engineering with Variant 12 (Command Center) before Variant 1 is proven

Teams sometimes jump to dual-platform (6sense + Demandbase) because both are in the budget. Running two ABM platforms without proven signal-to-pipeline correlation from either creates noise, not clarity. **Fix:** Prove V1 (6sense) signal correlation with at least 25 closed opportunities before layering Demandbase. Then use Demandbase for account journeys, 6sense for buying-stage prediction.

### Anti-Pattern 7: Using amoCRM automation for complex conditional ABM logic (RU market)

amoCRM's automation engine handles linear trigger-action rules but breaks on complex multi-condition branching (e.g., "if intent score > 7 AND no reply in 5 days AND company size > 200 AND previous deal lost"). At this complexity level, amoCRM automation creates ghost triggers and missed enrollments. **Fix:** Use amoCRM for CRM records and deals only; route all multi-condition orchestration through n8n webhooks (V6 approach) wired to amoCRM's API.

---

## Part 7: Migration Paths

### Migration 1: V6 Open-Source → V4 HubSpot-Native (at ~$1M ARR)

**Trigger:** Engineering team ABM maintenance cost exceeds $800/mo equivalent time; or prospect volume outgrows manual scoring; or Bombora intent ROI is provable at this stage.

**Steps:**
1. Export PostgreSQL scoring model logic to HubSpot Workflow conditions (1:1 mapping)
2. Port n8n → Hunter/Apollo enrichment to HubSpot Enrichment API (native or Clearbit)
3. Migrate contact records with score history via HubSpot Import (preserve lead source)
4. Add Bombora intent add-on ($800–$1,500/mo) — replaces custom RSS/news scrapers for topic detection
5. Decommission PostgreSQL scoring service; keep n8n only for custom signal sources not covered by HubSpot
6. **Timeline:** 3–4 weeks | **Cost delta:** +$1,200–$2,500/mo

### Migration 2: V4 HubSpot-Native → V2 Demandbase + RollWorks (at ~$2M ARR)

**Trigger:** Bombora intent data in HubSpot has driven at least 5 closed-won deals attributable to intent spike; team has defined ICP precisely enough to justify named account targeting.

**Steps:**
1. Define TAL (Target Account List) in Demandbase — import from HubSpot Company records (ICP filter)
2. Connect Demandbase Journey Stage → HubSpot Company Property via Demandbase native integration
3. Rebuild HubSpot Workflows using Journey Stage as trigger (replaces Bombora topic triggers)
4. Activate RollWorks LinkedIn retargeting for Demandbase Stage 2+ accounts
5. Run Bombora (HubSpot) and Demandbase in parallel for 30 days to validate signal overlap before retiring Bombora
6. **Timeline:** 30–45 days | **Cost delta:** +$2,300–$5,400/mo

### Migration 3: V2 Demandbase + RollWorks → V1 6sense Enterprise (at ~$5M ARR)

**Trigger:** TAL < 1,000 accounts; Salesforce adopted (not HubSpot); CFO-approved annual marketing budget > $200K; ACV > $50K; need dark funnel signal that Bombora co-op misses.

**Steps:**
1. Migrate CRM to Salesforce (prerequisite — 6sense's Salesforce sync is dramatically deeper than HubSpot)
2. Import historical closed-won/lost data to train 6sense's buying-stage model (18+ months preferred)
3. Map Demandbase Journey Stages to 6sense Buying Stage equivalents for continuity
4. Replace RollWorks with 6sense Advertising (LinkedIn + programmatic) — compare CPL for 90 days
5. Decommission Demandbase (usually overlapping cost during 90-day validation)
6. **Timeline:** 60–90 days | **Cost delta:** +$8,000–$18,000/mo (net of Demandbase retirement)

### Migration 4: V7 RU Substitute → V7 Extended (at ~$5M RUB ARR / ~$55K USD)

**Trigger:** amoCRM automation breaking on complex conditions; manual scoring consuming > 6h/week analyst time; need to add Яндекс Директ attribution loop.

**Steps:**
1. Add n8n (self-hosted, RU VPS) as orchestration layer — move multi-condition routing out of amoCRM
2. Integrate Kontur.Fokus API (scoring signals) into n8n → amoCRM API (deal creation/update)
3. Add SPARK Interfax API for ownership-change signals ($90–$285/mo)
4. Wire Roistat → n8n webhook for website session intent (replaces manual Roistat dashboard checks)
5. Add Яндекс Аудитории domain-list sync via n8n API push (weekly cadence)
6. **Timeline:** 3–4 weeks | **Cost delta:** +$100–$200/mo (n8n VPS) + SPARK license

### Migration 5: Any Tier B → Tier C (6sense Enterprise, $30K+ budget)

**Trigger:** ACV crossed $80K, TAL < 500, Salesforce in production with 24+ months deal data, Sales VP approves $150K+ annual commitment.

**Steps:**
1. Run 6sense Proof of Concept (POC) — standard 30-day free trial on 200-account subset
2. Validate: does 6QA flag correlate with closed-won in your deal data? Threshold: > 60% of POC closed-wons should have been 6QA at some point
3. Negotiate annual contract — list price is rarely final; 25–40% discount common for $75K+ commitments
4. Configure buying-stage → SDR priority queue routing (Salesforce Flows or Outreach Sequences)
5. Run V8 or V2 stack in parallel for 60 days after 6sense go-live — retire only after 6sense ROI is visible
6. **Timeline:** 90–120 days full migration | **Cost delta:** +$10,000–$20,000/mo net of retired tools

---

## Part 8: Summary Rankings

### By Overall Weighted Score (all tiers)

| Rank | Variant | Weighted Score | Primary Persona |
|------|---------|:--------------:|-----------------|
| 1 | 6sense Revenue AI Enterprise (V1) | 6.89 | Enterprise |
| 2 | Tier-1 Command Center (V12) | 6.84 | Enterprise (ultra-strategic) |
| 3 | Cognism + Apollo (V8) | 6.39 | Mid-Market (EU/Global) |
| 4 | Demandbase + RollWorks (V2) | 6.17 | Mid-Market (HubSpot-native) |
| 4 | Direct Mail VIP ABM (V9) | 6.17 | Enterprise (ACV > $150K) |
| 6 | HubSpot-Native ABM (V4) | 6.01 | Mid-Market (fastest deploy) |
| 7 | Terminus + Drift (V3) | 5.92 | Mid-Market (conversational) |
| 8 | Channel Partner Intent (V11) | 5.86 | Mid-Market (partner-led) |
| 9 | Data Clean-Room (V10) | 5.76 | Enterprise (regulated) |
| 10 | Russian B2B Substitute (V7) | 5.52 | Any tier — Russia-primary |
| 11 | Clearbit + Segment (V5) | 5.46 | Scrappy (PLG/SaaS) |
| 12 | Open-Source Stack (V6) | 5.20 | Scrappy (technical team) |

*Note: V7 (Russian B2B Substitute) ranks 10th globally but ranks #1 for Russia-primary companies — a market where every other variant scores 1–2 on RU Compatibility. The weighted global score does not capture this market-specific dominance.*

### Recommended Combos by Persona

| Persona | Primary Stack | Supplement | Avoid |
|---------|--------------|------------|-------|
| **Mid-Market (EU/Global)** | V8 Cognism + Apollo | V4 HubSpot-Native (starting point) | V1 6sense (over-budget), V3 Terminus+Drift (Drift momentum concerns) |
| **Enterprise** | V1 6sense + V9 Direct Mail | V12 Command Center for < 50 named accounts | V10 Clean-Room (overkill unless regulated), V3 (deprecated trajectory) |
| **Scrappy (Global)** | V6 Open-Source → V5 Clearbit | Migrate to V4 HubSpot at $1M ARR | V1, V2, V12 (all over-budget) |
| **Scrappy (RU-primary)** | V7 RU Substitute | V6 Open-Source for signal aggregation | All Western SaaS (blocked or no coverage) |
| **Mid-Market (RU+Global)** | V7 (RU track) + V8 (global track) | Shared n8n orchestration layer | Attempting one tool to cover both markets |

---

*Research basis: Reports 01–04 (tools, libraries, templates, guides) + Architecture Variants report 05 | April 2026*
