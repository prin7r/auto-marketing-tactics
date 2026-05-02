---
title: "Comparison & Selection: Social Targeting Stacks (Wave 06)"
date: 2026-04-18
scope: Social media targeted advertising — stack comparison and selection
category: 05-social-targeting
based_on:
  - 01-tools-and-platforms.md
  - 02-libraries-apis-and-code.md
  - 03-automation-templates.md
  - 04-guides-and-methodologies.md
  - 05-architecture-variants.md
---

# Comparison & Selection: Social Targeting Stacks (Wave 06)

**Wave context:** 12 end-to-end social-targeting stacks evaluated across 10 criteria for
three buyer personas (SMB, Growth, Agency). Outcome: TOP-3 per budget tier, TOP-3 per geo,
buy-vs-build guidance, anti-patterns, and migration paths.

> **Hard note — Meta RF ban:** Meta (Facebook/Instagram) has been blocked in Russia since
> March 2022 (Meta declared an extremist organisation). Any stack using Meta is **not usable**
> for Russian-market campaigns. All RU stacks must use VK Реклама, Telegram Ads, and/or
> Яндекс ОРД ecosystem.
>
> **Hard note — ERID:** All paid advertising materials targeting Russian audiences require an
> ERID token from an ОРД (Яндекс ОРД, VK ОРД, МТС ОРД) since 01.09.2023. Fine: up to
> ₽500 000 per unapproved material.

---

## Part 1: Scoring Methodology

### 10 Criteria with Persona-Weighted Scores

Each of the 12 variants (from `05-architecture-variants.md`) is scored 1–5 on each criterion.
Three persona weighting schemes are applied in parallel.

| Criterion | SMB Weight | Growth Weight | Agency Weight | Rationale |
|-----------|-----------|---------------|---------------|-----------|
| **ROAS** (1–5) | 20% | 25% | 15% | Revenue-per-dollar is the primary KPI for most advertisers |
| **Cost** (1–5, lower infra cost = higher score) | 25% | 15% | 10% | SMB: budget constrained; Agency: spread across clients |
| **Time-to-Deploy** (1–5) | 15% | 10% | 5% | SMB needs fast wins; Agency has onboarding runway |
| **Creative Velocity** (1–5) | 5% | 15% | 20% | Agencies rotate many creatives across many accounts |
| **iOS-ATT Resilience** (1–5) | 10% | 15% | 15% | Affects measured ROAS quality across all global stacks |
| **Attribution Quality** (1–5) | 10% | 10% | 15% | Agency must prove value per channel to clients |
| **RU Compat** (1–5) | 5% | 5% | 5% | Explicit Russian-market legality |
| **Global Compat** (1–5) | 5% | 5% | 5% | Operational reach outside Russia |
| **ERID/Compliance** (1–5) | 3% | 2% | 5% | Regulatory overhead and penalty risk |
| **Platform Breadth** (1–5) | 2% | 3% | 10% | Number of manageable channels in a single stack |

**Weighted Score = Σ(criterion score × persona weight)**

---

## Part 2: Variant Scores

### Scoring Table — SMB Persona (weights as above)

| # | Variant | ROAS ×.20 | Cost ×.25 | Deploy ×.15 | Creative ×.05 | iOS-ATT ×.10 | Attribution ×.10 | RU ×.05 | Global ×.05 | ERID ×.03 | Breadth ×.02 | **SMB Total** |
|---|---------|----------|----------|------------|--------------|-------------|-----------------|--------|------------|----------|-------------|--------------|
| 1 | Meta-Only SMB E-com | 4 (.80) | 4 (1.00) | 5 (.75) | 3 (.15) | 5 (.50) | 4 (.40) | 1 (.05) | 4 (.20) | 4 (.12) | 2 (.04) | **4.01** |
| 2 | Meta + TikTok DTC | 5 (1.00) | 3 (.75) | 3 (.45) | 5 (.25) | 5 (.50) | 4 (.40) | 1 (.05) | 5 (.25) | 3 (.09) | 3 (.06) | **3.80** |
| 3 | LinkedIn B2B Enterprise | 3 (.60) | 2 (.50) | 3 (.45) | 3 (.15) | 5 (.50) | 4 (.40) | 1 (.05) | 4 (.20) | 4 (.12) | 2 (.04) | **3.01** |
| 4 | VK+Telegram RU Performance | 4 (.80) | 5 (1.25) | 4 (.60) | 3 (.15) | 3 (.30) | 3 (.30) | 5 (.25) | 1 (.05) | 3 (.09) | 2 (.04) | **3.83** |
| 5 | Multichannel Meta+LI+X | 3 (.60) | 3 (.75) | 3 (.45) | 3 (.15) | 4 (.40) | 4 (.40) | 1 (.05) | 4 (.20) | 4 (.12) | 4 (.08) | **3.20** |
| 6 | Advantage+ First-Party Data | 5 (1.00) | 3 (.75) | 3 (.45) | 3 (.15) | 5 (.50) | 5 (.50) | 1 (.05) | 4 (.20) | 4 (.12) | 2 (.04) | **3.76** |
| 7 | AI Creative Factory | 4 (.80) | 4 (1.00) | 3 (.45) | 5 (.25) | 4 (.40) | 3 (.30) | 1 (.05) | 4 (.20) | 3 (.09) | 3 (.06) | **3.60** |
| 8 | Telegram Ads-First RU | 3 (.60) | 5 (1.25) | 5 (.75) | 3 (.15) | 2 (.20) | 2 (.20) | 5 (.25) | 1 (.05) | 2 (.06) | 1 (.02) | **3.53** |
| 9 | Agency Multi-Brand | 3 (.60) | 2 (.50) | 2 (.30) | 3 (.15) | 4 (.40) | 4 (.40) | 1 (.05) | 4 (.20) | 3 (.09) | 4 (.08) | **2.77** |
| 10 | Pinterest + Reddit Niche | 3 (.60) | 5 (1.25) | 4 (.60) | 3 (.15) | 3 (.30) | 3 (.30) | 1 (.05) | 3 (.15) | 4 (.12) | 2 (.04) | **3.56** |
| 11 | Russia Alt-Meta Substitute | 4 (.80) | 3 (.75) | 3 (.45) | 3 (.15) | 3 (.30) | 3 (.30) | 5 (.25) | 1 (.05) | 2 (.06) | 4 (.08) | **3.19** |
| 12 | TikTok Shop + IG Shopping | 5 (1.00) | 5 (1.25) | 3 (.45) | 5 (.25) | 5 (.50) | 4 (.40) | 1 (.05) | 4 (.20) | 3 (.09) | 3 (.06) | **4.25** |

### Scoring Table — Growth Persona (weights as above)

| # | Variant | ROAS ×.25 | Cost ×.15 | Deploy ×.10 | Creative ×.15 | iOS-ATT ×.15 | Attribution ×.10 | RU ×.05 | Global ×.05 | ERID ×.02 | Breadth ×.03 | **Growth Total** |
|---|---------|----------|----------|------------|--------------|-------------|-----------------|--------|------------|----------|-------------|-----------------|
| 1 | Meta-Only SMB E-com | 4 (1.00) | 4 (.60) | 5 (.50) | 3 (.45) | 5 (.75) | 4 (.40) | 1 (.05) | 4 (.20) | 4 (.08) | 2 (.06) | **4.09** |
| 2 | Meta + TikTok DTC | 5 (1.25) | 3 (.45) | 3 (.30) | 5 (.75) | 5 (.75) | 4 (.40) | 1 (.05) | 5 (.25) | 3 (.06) | 3 (.09) | **4.35** |
| 3 | LinkedIn B2B Enterprise | 3 (.75) | 2 (.30) | 3 (.30) | 3 (.45) | 5 (.75) | 4 (.40) | 1 (.05) | 4 (.20) | 4 (.08) | 2 (.06) | **3.34** |
| 4 | VK+Telegram RU Performance | 4 (1.00) | 5 (.75) | 4 (.40) | 3 (.45) | 3 (.45) | 3 (.30) | 5 (.25) | 1 (.05) | 3 (.06) | 2 (.06) | **3.77** |
| 5 | Multichannel Meta+LI+X | 3 (.75) | 3 (.45) | 3 (.30) | 3 (.45) | 4 (.60) | 4 (.40) | 1 (.05) | 4 (.20) | 4 (.08) | 4 (.12) | **3.40** |
| 6 | Advantage+ First-Party Data | 5 (1.25) | 3 (.45) | 3 (.30) | 3 (.45) | 5 (.75) | 5 (.50) | 1 (.05) | 4 (.20) | 4 (.08) | 2 (.06) | **4.09** |
| 7 | AI Creative Factory | 4 (1.00) | 4 (.60) | 3 (.30) | 5 (.75) | 4 (.60) | 3 (.30) | 1 (.05) | 4 (.20) | 3 (.06) | 3 (.09) | **3.95** |
| 8 | Telegram Ads-First RU | 3 (.75) | 5 (.75) | 5 (.50) | 3 (.45) | 2 (.30) | 2 (.20) | 5 (.25) | 1 (.05) | 2 (.04) | 1 (.03) | **3.32** |
| 9 | Agency Multi-Brand | 3 (.75) | 2 (.30) | 2 (.20) | 3 (.45) | 4 (.60) | 4 (.40) | 1 (.05) | 4 (.20) | 3 (.06) | 4 (.12) | **3.13** |
| 10 | Pinterest + Reddit Niche | 3 (.75) | 5 (.75) | 4 (.40) | 3 (.45) | 3 (.45) | 3 (.30) | 1 (.05) | 3 (.15) | 4 (.08) | 2 (.06) | **3.44** |
| 11 | Russia Alt-Meta Substitute | 4 (1.00) | 3 (.45) | 3 (.30) | 3 (.45) | 3 (.45) | 3 (.30) | 5 (.25) | 1 (.05) | 2 (.04) | 4 (.12) | **3.41** |
| 12 | TikTok Shop + IG Shopping | 5 (1.25) | 5 (.75) | 3 (.30) | 5 (.75) | 5 (.75) | 4 (.40) | 1 (.05) | 4 (.20) | 3 (.06) | 3 (.09) | **4.60** |

### Scoring Table — Agency Persona (weights as above)

| # | Variant | ROAS ×.15 | Cost ×.10 | Deploy ×.05 | Creative ×.20 | iOS-ATT ×.15 | Attribution ×.15 | RU ×.05 | Global ×.05 | ERID ×.05 | Breadth ×.10 | **Agency Total** |
|---|---------|----------|----------|------------|--------------|-------------|-----------------|--------|------------|----------|-------------|-----------------|
| 1 | Meta-Only SMB E-com | 4 (.60) | 4 (.40) | 5 (.25) | 3 (.60) | 5 (.75) | 4 (.60) | 1 (.05) | 4 (.20) | 4 (.20) | 2 (.20) | **3.85** |
| 2 | Meta + TikTok DTC | 5 (.75) | 3 (.30) | 3 (.15) | 5 (1.00) | 5 (.75) | 4 (.60) | 1 (.05) | 5 (.25) | 3 (.15) | 3 (.30) | **4.30** |
| 3 | LinkedIn B2B Enterprise | 3 (.45) | 2 (.20) | 3 (.15) | 3 (.60) | 5 (.75) | 4 (.60) | 1 (.05) | 4 (.20) | 4 (.20) | 2 (.20) | **3.40** |
| 4 | VK+Telegram RU Performance | 4 (.60) | 5 (.50) | 4 (.20) | 3 (.60) | 3 (.45) | 3 (.45) | 5 (.25) | 1 (.05) | 3 (.15) | 2 (.20) | **3.45** |
| 5 | Multichannel Meta+LI+X | 3 (.45) | 3 (.30) | 3 (.15) | 3 (.60) | 4 (.60) | 4 (.60) | 1 (.05) | 4 (.20) | 4 (.20) | 4 (.40) | **3.55** |
| 6 | Advantage+ First-Party Data | 5 (.75) | 3 (.30) | 3 (.15) | 3 (.60) | 5 (.75) | 5 (.75) | 1 (.05) | 4 (.20) | 4 (.20) | 2 (.20) | **3.95** |
| 7 | AI Creative Factory | 4 (.60) | 4 (.40) | 3 (.15) | 5 (1.00) | 4 (.60) | 3 (.45) | 1 (.05) | 4 (.20) | 3 (.15) | 3 (.30) | **3.90** |
| 8 | Telegram Ads-First RU | 3 (.45) | 5 (.50) | 5 (.25) | 3 (.60) | 2 (.30) | 2 (.30) | 5 (.25) | 1 (.05) | 2 (.10) | 1 (.10) | **2.90** |
| 9 | Agency Multi-Brand | 3 (.45) | 2 (.20) | 2 (.10) | 3 (.60) | 4 (.60) | 4 (.60) | 1 (.05) | 4 (.20) | 3 (.15) | 4 (.40) | **3.35** |
| 10 | Pinterest + Reddit Niche | 3 (.45) | 5 (.50) | 4 (.20) | 3 (.60) | 3 (.45) | 3 (.45) | 1 (.05) | 3 (.15) | 4 (.20) | 2 (.20) | **3.25** |
| 11 | Russia Alt-Meta Substitute | 4 (.60) | 3 (.30) | 3 (.15) | 3 (.60) | 3 (.45) | 3 (.45) | 5 (.25) | 1 (.05) | 2 (.10) | 4 (.40) | **3.35** |
| 12 | TikTok Shop + IG Shopping | 5 (.75) | 5 (.50) | 3 (.15) | 5 (1.00) | 5 (.75) | 4 (.60) | 1 (.05) | 4 (.20) | 3 (.15) | 3 (.30) | **4.45** |

---

## Part 3: TOP-3 Per Budget Tier

### Tier 1 — Under $2 000/mo (media + tools combined)

**Target persona:** SMB, solo founder, early-stage startup.
**Constraint:** Infrastructure overhead must stay ≤ $300/mo; simplicity over sophistication.

| Rank | Variant | SMB Score | Monthly Infra Cost (2026) | Why it wins at this tier |
|------|---------|-----------|--------------------------|--------------------------|
| **#1** | **V12 — TikTok Shop + IG Shopping** | **4.25** | $229–800/mo (2026) | Native checkout + CapCut removes paid creative tools; TikTok Shop attribution is free; Shopify basic $79/mo covers the catalog layer. Zero MTA spend needed. |
| **#2** | **V1 — Meta-Only SMB E-commerce** | **4.01** | $280–500/mo (2026) | CAPI via Cloudflare Workers ($5–20/mo); Revealbot base plan $99/mo; Klaviyo free tier up to 250 contacts. Proven path to positive ROAS for e-commerce inside 7 days. |
| **#3** | **V4 — VK+Telegram RU Performance** | **3.83** | ₽11 500–20 000 RUB/mo (2026) | For RU-market operators: lowest viable paid-social entry. TargetHunter ₽2 500/mo; Telemetr.me ₽3 000/mo; amoCRM ₽6 000/mo. ERID via VK ОРД is free. **Only legal mass-reach option in Russia at this tier.** |

**Budget tier guidance:**
- Global DTC on < $2K/mo: Start V12 (TikTok Shop / Instagram). Do not attempt Meta + TikTok dual-stack — Smartly.io alone costs $800/mo.
- Russia on < ₽150K/mo: Start V8 (Telegram Ads-First) if audience is predominantly Telegram-native. Upgrade to V4 when monthly ad spend exceeds ₽100K.
- Skip at this tier: V3 LinkedIn (CPC $5–12 = budget burns in 1 week), V9 Agency stack ($1 700+/mo infra alone).

---

### Tier 2 — $2 000–$15 000/mo (media + tools combined)

**Target persona:** Growth stage, DTC brand, B2B SaaS early-commercial.
**Constraint:** Can absorb $500–2 000/mo infra; needs measurable ROAS and automation.

| Rank | Variant | Growth Score | Monthly Infra Cost (2026) | Why it wins at this tier |
|------|---------|-------------|--------------------------|--------------------------|
| **#1** | **V12 — TikTok Shop + IG Shopping** | **4.60** | $229–1 159/mo (2026) | Best growth-stage ROAS (5–20x) with lowest infra overhead. TikTok Shop native attribution solves iOS ATT without paying for MTA tools. CapCut Business free tier handles video. Creator Marketplace CPAs typically 30–40% lower than standard TikTok Ads at $3K–15K budgets. |
| **#2** | **V2 — Meta + TikTok Global DTC** | **4.35** | $1 200–4 500/mo (2026) | Smartly.io ($800+) is justified from ~$8K ad spend. Triple Whale ($300–1 200/mo) delivers cross-platform MTA that V12 lacks. Recommended when brand needs both Meta retargeting (email-matched LAL) and TikTok discovery in one workflow. |
| **#3** | **V6 — Advantage+ First-Party Data** | **4.09** | $825–3 980/mo (2026) | Best pick for brands with an existing CRM (50K+ contacts). Northbeam MTA ($500–2 000/mo) is only justified at this tier and above. The "compound effect" — Meta algorithm improves with every order enriching first-party signals — creates a durable moat. |

**Budget tier guidance:**
- If audience skews 18–35 and product is visual/impulse: V12 first, add V2 at $8K+/mo.
- If CRM exists with 50K+ records: V6 over V1 — CAPI + Northbeam MTA recovers 30–40% of iOS-suppressed conversions.
- Russia $2K–15K equivalent: V4 (VK+Telegram) is the only compliant choice. Add TargetHunter Pro + eLama for Telegram pacing. Budget ₽150K–700K/mo covers both channels meaningfully.

---

### Tier 3 — $15 000+/mo (media + tools combined)

**Target persona:** Scale-up brand, agency, enterprise, or multi-market DTC.
**Constraint:** Infra cost is secondary; optimise for attribution quality, platform breadth, and creative velocity.

| Rank | Variant | Agency Score | Monthly Infra Cost (2026) | Why it wins at this tier |
|------|---------|-------------|--------------------------|--------------------------|
| **#1** | **V12 — TikTok Shop + IG Shopping** | **4.45** | $229–1 159/mo (2026) | Scales proportionally — platform commission (2–8% TikTok Shop) is the only variable infra cost. At $50K+/mo ad budget, SparkAds from Creator Marketplace deliver the highest ROAS of any social format in 2026 for DTC. |
| **#2** | **V2 — Meta + TikTok Global DTC** | **4.30** | $1 200–4 500/mo (2026) | At $15K+/mo the Smartly.io cost (≤3% of budget) is fully justified. Triple Whale MTA becomes essential — without it, budget allocation between Meta and TikTok is guesswork. The strongest global-market duopoly stack. |
| **#3** | **V7 — AI Creative Factory** | **3.90** | $378–1 698/mo (2026) | Acts as a multiplier layer on top of any other stack. Madgicx Creative Intelligence ($49–499/mo) + Claude API ($50–300/mo) + SDXL ($50–200/mo) = 10–20x creative output. At $15K+/mo ad spend, creative refresh velocity is the primary lever — running 50+ variants/week is only sustainable with AI automation. |

**Budget tier guidance:**
- V7 (AI Creative Factory) at this tier is a **modifier**, not a standalone. Deploy it alongside V12 or V2.
- B2B at $15K+/mo: V3 (LinkedIn B2B Enterprise) becomes cost-viable. ABM with Demandbase ($3K–8K/mo) is justified when ACV > $10K.
- Agency managing 10+ client accounts: V9 (Agency Multi-Brand) is operationally necessary — Revealbot Agency ($499–999/mo) and Whatagraph ($299–799/mo) justify their cost when managing ≥ 8 clients.
- Russia at ₽1M+/mo: V11 (Russia Alt-Meta Substitute) — maximum legal reach across VK, ОК, Telegram, and Яндекс.Дзен. Requires ERID for every material in every channel.

---

## Part 4: TOP-3 Per Geographic Segment

### Russia (RU) — Compliant Stacks Only

> Meta, TikTok, LinkedIn, Pinterest, Reddit are **blocked** in Russia. X/Twitter is restricted.
> All RU paid social must route through VK Реклама, Telegram Ads, or Яндекс ОРД ecosystem.
> ERID token required on every ad material.

| Rank | Variant | RU Score | Entry Budget | ERID Overhead | Key Tool |
|------|---------|----------|-------------|---------------|----------|
| **#1** | **V4 — VK+Telegram RU Performance** | 3.83 (SMB) / 3.77 (Growth) | ₽100K/mo media + ₽11 500/mo tools (2026) | Per-campaign via VK ОРД — 1–2h setup per flight | TargetHunter ₽2 500–6 000/mo |
| **#2** | **V8 — Telegram Ads-First RU Startup** | 3.53 (SMB) | €50–500 Telegram Ads + ₽20K–300K channel placements (2026) | Per-post in channels — high operational load | Telemetr.me + TGStat |
| **#3** | **V11 — Russia Alt-Meta Substitute** | 3.41 (Growth) | ₽200K/mo media minimum + ₽15 000–54 000/mo tools (2026) | Centralised via Яндекс ОРД API — scales to multiple channels | amoCRM + Яндекс DataLens |

**RU selection logic:**
- Budget < ₽100K/mo: V8 (Telegram channel placements are the cheapest RU paid social entry).
- Budget ₽100K–500K/mo: V4 (VK Реклама + Telegram Ads). TargetHunter delivers Meta-equivalent audience precision on VK.
- Budget ₽500K+/mo: V11 — add Одноклассники (VK Реклама для ОК covers 35–65 demographic), Яндекс.Дзен for content amplification.
- B2B in Russia: LinkedIn is blocked. Use VK Реклама targeting by "должность" + Telegram Ads targeting by professional channels. Native B2B reach is weaker than LinkedIn but is the only option.

---

### Global (non-RU) — English-Language + EU/APAC Markets

| Rank | Variant | Growth Score | Media Budget Minimum | Attribution Stack |
|------|---------|-------------|---------------------|-------------------|
| **#1** | **V12 — TikTok Shop + IG Shopping** | **4.60** | $3K/mo media | TikTok Events API + Meta CAPI — both free |
| **#2** | **V2 — Meta + TikTok Global DTC** | **4.35** | $10K/mo media | Triple Whale MTA ($300–1 200/mo) (2026) |
| **#3** | **V1 — Meta-Only SMB E-commerce** | **4.09** (SMB) | $2K/mo media | Meta CAPI + Cloudflare Workers ($5–20/mo) (2026) |

---

### B2B / Enterprise Global

| Rank | Variant | Agency Score | Media Budget Minimum | ABM Signal Layer |
|------|---------|-------------|---------------------|-----------------|
| **#1** | **V3 — LinkedIn B2B Enterprise** | 3.40 | $5K/mo LinkedIn Ads | Demandbase/6sense ($3K–8K/mo) (2026) — optional |
| **#2** | **V5 — Multichannel Meta+LI+X** | 3.55 | $15K/mo combined | HubSpot Multi-Touch + UTM — free |
| **#3** | **V9 — Agency Multi-Brand** | 3.35 | $30K+ total under management | Revealbot Agency + Whatagraph white-label |

---

## Part 5: Buy vs. Build

### Decision Framework

```
Is your primary need to run ads on existing platforms
with standard targeting?
  YES → BUY (SaaS stack)
  NO  → BUILD (custom backend) if:
         • you need custom ROMI attribution logic
         • you need multi-tenant audience sync
         • you operate a Russian-market stack where
           VK/Telegram APIs require bespoke integration
```

### Buy (SaaS-First) — Recommended for 80% of use cases

**When to buy:**
- Ad budget < $30K/mo — SaaS overhead is < 5% of media spend
- Team size < 5 — no engineering bandwidth to maintain custom code
- Global Meta/TikTok/LinkedIn stacks — CAPI, Events API, Matched Audiences are already SaaS-native
- Time-to-deploy < 14 days is required

**Recommended buy stack by tier:**

| Budget Tier | Core SaaS | Attribution | Creative Automation |
|-------------|-----------|-------------|---------------------|
| < $2K/mo | Shopify ($79/mo) + Klaviyo (free tier) | Meta CAPI (free, CF Workers $5/mo) | CapCut Business (free) |
| $2K–15K/mo | Revealbot ($99–299/mo) + Shopify | Triple Whale ($300–1 200/mo) | Madgicx ($49–499/mo) |
| $15K+/mo | Smartly.io ($800–3 000/mo) | Northbeam ($500–2 000/mo) | Madgicx + Claude API |

**Cost reference (2026):**
- Revealbot Pro: $299/mo (2026)
- Triple Whale Growth: $499/mo (2026)
- Northbeam Growth: $999/mo (2026)
- Smartly.io: $800–3 000/mo (2026)
- Madgicx Pro: $199/mo (2026)

### Build (Custom Backend) — Justified in specific scenarios

**When to build:**
1. **Russian market with ≥ ₽500K/mo ad spend** — VK Ads API access requires formal approval; Python FastAPI backend with Celery enables ROMI-based auto-bidding that SaaS tools do not offer for VK.
2. **ERID centralisation at scale** — Яндекс ОРД API integration for automated token generation across 50+ materials per month.
3. **Agency with 15+ RU-market clients** — no off-the-shelf tool covers multi-account VK Реклама management the way Meta Business Manager covers Meta.
4. **First-party data CDP integration** — custom CAPI Gateway on Cloudflare Workers to enrich events with hashed CRM data before sending to Meta Events API.

**Build reference stack (2026):**

| Component | Tool | Monthly Cost (2026) |
|-----------|------|---------------------|
| Backend | Python 3.12 + FastAPI + Celery | Free |
| VK Ads automation | vk_api v11.10.0 + VK Ads REST | Free |
| Telegram Ads | eLama API (15% commission) | Per spend |
| ERID pipeline | Яндекс ОРД API | Free |
| Queue | Redis | $10–30/mo (2026) |
| Hosting | VPS 2 CPU, Hetzner/Selectel | $15–50/mo (2026) |
| **Total infra** | | **$25–80/mo excl. commission** |

**Build break-even:** If the automation saves > 8h/month of manual media buyer time or recovers > 5% of ad budget through faster bid adjustments, the custom build pays for itself.

---

## Part 6: Anti-Patterns

The following configurations appear attractive but consistently underperform or create compliance risk.

### Anti-Pattern 1: Russian brand using Meta-based stack
**Symptom:** Team builds out Meta CAPI + Shopify stack, then discovers Meta is blocked in Russia.
**Impact:** Zero reach, wasted 2–4 weeks of setup, potential legal exposure.
**Fix:** For RU audience → V4 or V8. For RU+Global split → run V4 for RU, V1/V12 for global — separate ad accounts, separate ERID flow for RU materials.

### Anti-Pattern 2: Launching Advantage+ ASC without a first-party data foundation
**Symptom:** Brand turns on Advantage+ Shopping Campaigns with a pixel-only setup and a customer list < 1 000 contacts.
**Impact:** ASC has no quality seed audience; algorithm wastes budget on broad cold traffic; ROAS 1.2–1.8x instead of 5–15x.
**Fix:** Minimum viable first-party base = 10 000 hashed email matches before activating ASC. Use V1 (standard Meta campaigns) until that threshold is reached.

### Anti-Pattern 3: Running TikTok Ads without TikTok Events API
**Symptom:** Advertiser installs TikTok Pixel only (browser-side), no server-side Events API.
**Impact:** iOS ATT destroys 40–60% of reported conversions; algorithm cannot optimise on incomplete signal; reported ROAS 2x lower than actual.
**Fix:** Implement TikTok Events API via Shopify's native TikTok channel (handles server-side automatically) or via Segment → TikTok destination.

### Anti-Pattern 4: Agency deploying single Meta Pixel across multiple clients
**Symptom:** Agency reuses one Meta Pixel across several client domains to "save time".
**Impact:** Cross-contamination of audience data, violation of Meta Terms of Service, potential account suspension of the Business Manager.
**Fix:** V9 (Agency Multi-Brand) prescribes one Pixel + one CAPI Gateway per client domain. Meta Business Manager supports up to 1 000 Pixels per BM — there is no technical reason to share.

### Anti-Pattern 5: Ignoring ERID on Telegram channel placements
**Symptom:** RU advertiser buys placements in Telegram channels, posts without ERID token.
**Impact:** Fine up to ₽500 000 per material. Repeated violations → advertiser registry blacklist.
**Fix:** Before any Telegram channel placement, obtain ERID via VK ОРД or Яндекс ОРД. Add "Реклама. Erid: [token]" to the post copy. Takes 15–30 min per material via API; can be automated via V4/V11 ERID pipeline.

### Anti-Pattern 6: Scaling LinkedIn Ads before hitting 50 conversions/week
**Symptom:** B2B SaaS scales LinkedIn budget from $3K to $15K/mo after 2 weeks.
**Impact:** LinkedIn Campaign Manager algorithm is in learning phase; budget increase restarts learning; CPC spikes 2–3x, CVR drops.
**Fix:** Hold budget stable until ≥ 50 conversions/week for ≥ 3 weeks. Scale by ≤ 20% per week. Use Lead Gen Forms (LGF) — they convert 3–5x better than landing page clicks on LinkedIn, which accelerates the 50-conversion threshold.

### Anti-Pattern 7: Building AI Creative Factory (V7) before creative brief discipline exists
**Symptom:** Team deploys Madgicx + Claude API pipeline but has no brand voice guide, no ICP definition, and no DoD for "approved creative".
**Impact:** Pipeline produces 100+ low-quality variants; human review bottleneck kills the velocity gain; Claude API costs spike without corresponding ROAS improvement.
**Fix:** Define brand voice (2 pages), ICP (3 segments, 5 signals each), and creative brief template before touching V7 infrastructure. The pipeline is only as good as its inputs.

---

## Part 7: Migration Paths

### Path 1: V1 → V6 (Meta-Only SMB to Advantage+ First-Party Data)

**Trigger:** CRM reaches 50 000+ contacts; ROAS flattening on standard Meta campaigns; iOS ATT signal loss > 30%.

**Migration steps:**
1. Deploy Segment CDP (or Klaviyo as lightweight CDP): unify email + purchase data → $120–500/mo (2026)
2. Implement CAPI Gateway on Cloudflare Workers — enriches browser pixel events with hashed email/phone from CRM
3. Validate Event Match Quality (EMQ) ≥ 7.5 before switching campaigns to Advantage+ ASC
4. Replace standard Ad Sets with ASC — provide "Existing Customer Budget Cap" to prevent full cannibalisation of remarketing
5. Add Northbeam MTA to separate email contribution from paid social in reported ROAS
6. **Timeline:** 4–6 weeks. Do not migrate mid-flight during peak season.

### Path 2: V8 → V4 (Telegram Ads-First to VK+Telegram RU Performance)

**Trigger:** Russian brand growing past ₽100K/mo media spend; Telegram-only reach is insufficient; need broader 35–55 demographic (ОК/VK).

**Migration steps:**
1. Open VK Реклама account; apply for VK Ads API access if custom audiences will exceed 50/month (api request to ads_api@vk.team, 1–5 days)
2. Install VK Pixel on all landing pages; set conversion goals mirroring Яндекс.Метрика goals
3. Import amoCRM contact list as Custom Audience in VK Реклама (CSV hash upload)
4. Set up TargetHunter: parse competitor communities, build Lookalike from top-10% VK buyers
5. Migrate ERID workflow from per-placement manual to VK ОРД API batch (reduces overhead from 30 min/material to 5 min/batch)
6. Run VK and Telegram in parallel for 4 weeks before cutting Telegram-only budget
7. **Timeline:** 3–4 weeks. Budget: ₽11 500–28 000/mo tools (2026).

### Path 3: V4 → V11 (VK+Telegram to Full Russia Alt-Meta Substitute)

**Trigger:** Monthly RU media spend exceeds ₽500K; brand needs to reach the 35–65 demographic (Одноклассники); content amplification needed via Яндекс.Дзен.

**Migration steps:**
1. Activate Одноклассники placements via VK Реклама (ОК audience within same cabinet — no new account needed)
2. Set up Яндекс.Дзен brand channel; publish 4–6 native articles per month as content amplification layer
3. Migrate to Яндекс ОРД for centralised ERID (handles VK, ОК, Яндекс.Дзен, Telegram in one API)
4. Add Яндекс DataLens as unified dashboard — free connector to Яндекс.Метрика, VK Пиксель (replace fragmented reporting)
5. Add TargetHunter Pro (₽6 000–12 000/mo) for cross-platform audience mining
6. **Timeline:** 4–6 weeks. Budget: ₽15 000–54 000/mo tools (2026).

### Path 4: V1 → V2 (Meta-Only to Meta + TikTok Global DTC)

**Trigger:** Meta CPMs rising > $15; brand needs 18–30 audience growth; monthly Meta budget > $10K; ROAS flattening.

**Migration steps:**
1. Set up TikTok Business Account + TikTok Ads Manager
2. Install TikTok Events API via Shopify TikTok channel (server-side — handles iOS ATT automatically)
3. Create TikTok Shop feed from Shopify catalogue (automated sync, no manual CSV)
4. Source 5–10 UGC videos (TikTok Creator Marketplace or existing customers) as first creative seed
5. Deploy Smartly.io once combined Meta + TikTok budget exceeds $20K/mo (below this, Smartly is not cost-justified)
6. Replace Triple Whale entry plan with full MTA once TikTok data is 30+ days old
7. **Timeline:** 6–8 weeks to full dual-platform operation.

### Path 5: V7 → V2 (AI Creative Factory standalone to Meta + TikTok + AI Creative)

**Trigger:** Creative Factory is running; team wants to add a second platform; Madgicx insights reveal TikTok CPM is 40% lower than Meta for top-of-funnel.

**Migration steps:**
1. V7 already handles creative production for multiple platforms — add TikTok as a deployment destination in the Make.com pipeline
2. Format-adapt existing Meta creatives for TikTok: 9:16 aspect, 15–30s video, captions required
3. Add TikTok Events API as a new branch in the tracking flow
4. Madgicx supports TikTok Ads natively — activate the TikTok connector
5. Split-test same creative brief output on Meta vs. TikTok; Madgicx aggregates cross-platform winner detection
6. **Timeline:** 2–3 weeks (V7 infra already exists).

---

## Part 8: Summary Decision Table

| Question | Answer → Stack |
|----------|----------------|
| Global DTC, budget < $2K/mo | V12 (TikTok Shop + IG Shopping) |
| Global DTC, budget $2K–15K/mo | V12 first; add V2 at $8K+ media |
| Global DTC, existing CRM 50K+ | V6 (Advantage+ First-Party Data) |
| Global B2B SaaS, ACV > $10K | V3 (LinkedIn B2B Enterprise) |
| Global multi-platform brand | V5 (Multichannel Meta+LI+X) |
| High creative volume needed | V7 (AI Creative Factory) as modifier |
| Agency, 10+ client accounts | V9 (Agency Multi-Brand) |
| Russia, budget < ₽100K/mo | V8 (Telegram Ads-First RU) |
| Russia, budget ₽100K–500K/mo | V4 (VK+Telegram RU Performance) |
| Russia, budget ₽500K+/mo | V11 (Russia Alt-Meta Substitute) |
| Russia + Global hybrid | V4 for RU + V1/V12 for Global (separate accounts) |
| Need fastest launch (< 5 days) | V8 (RU) or V1 (Global) |

---

## Summary Ranking (all variants, composite persona average)

| # | Variant | SMB | Growth | Agency | Composite Avg | Tier |
|---|---------|-----|--------|--------|---------------|------|
| 12 | TikTok Shop + IG Shopping | 4.25 | 4.60 | 4.45 | **4.43** | All |
| 2 | Meta + TikTok DTC | 3.80 | 4.35 | 4.30 | **4.15** | $10K+ |
| 1 | Meta-Only SMB E-com | 4.01 | 4.09 | 3.85 | **3.98** | < $10K |
| 6 | Advantage+ First-Party Data | 3.76 | 4.09 | 3.95 | **3.93** | $5K+ |
| 7 | AI Creative Factory | 3.60 | 3.95 | 3.90 | **3.82** | $10K+ |
| 4 | VK+Telegram RU Performance | 3.83 | 3.77 | 3.45 | **3.68** | RU only |
| 5 | Multichannel Meta+LI+X | 3.20 | 3.40 | 3.55 | **3.38** | $15K+ |
| 10 | Pinterest + Reddit Niche | 3.56 | 3.44 | 3.25 | **3.42** | Niche |
| 8 | Telegram Ads-First RU | 3.53 | 3.32 | 2.90 | **3.25** | RU < ₽100K |
| 11 | Russia Alt-Meta Substitute | 3.19 | 3.41 | 3.35 | **3.32** | RU ₽500K+ |
| 3 | LinkedIn B2B Enterprise | 3.01 | 3.34 | 3.40 | **3.25** | B2B $5K+ |
| 9 | Agency Multi-Brand | 2.77 | 3.13 | 3.35 | **3.08** | Agency |

---

*Date: 2026-04-18 | Category: 05-social-targeting | Wave: 06-comparison-and-selection*
*Next: 07-ultra-budget-variant.md (optional) or implementation planning*
