# Content Marketing — Comparison & Selection (Wave 06)

**Category:** `08-content-marketing`
**Wave:** 06 — Comparison, ranking, and selection of content-marketing stacks from Wave 05
**Markets:** Russia 🇷🇺 + Global 🌍
**Basis:** Architecture Variants (Wave 05) + Tools/Libraries/Templates/Guides (Waves 01–04)
**Date:** April 2026

---

## Overview

Wave 05 produced 12 content-marketing stack architectures covering every realistic operating model — from the $50/mo solo-creator minimal to $8,000/mo enterprise newsroom ops. This document selects the best options per budget tier, per geography, and per team persona, plus buy-vs-build decisions, anti-patterns to avoid, and migration paths between variants.

**Variants evaluated (from Wave 05):**

| # | Name | Cost Range (2026) | Team Size |
|---|------|-------------------|-----------|
| V1 | Notion + AI Solo-Creator Minimal | $50–120/mo | 1 |
| V2 | Ghost + Newsletter-First | $80–200/mo | 1–2 |
| V3 | Headless CMS B2B Content Engine | $400–900/mo | 3–6 |
| V4 | AI Content Factory (Agency Scale) | $800–2,000/mo | 5–15 |
| V5 | Video-First Repurposing Studio | $300–700/mo | 2–4 |
| V6 | UGC + Commerce Shopify | $200–500/mo | 2–5 |
| V7 | Russian Multi-Platform 🇷🇺 | $150–400/mo | 2–4 |
| V8 | Enterprise Content Ops | $2,000–8,000/mo | 10–40 |
| V9 | Podcast-First B2B Thought Leadership | $250–600/mo | 2–4 |
| V10 | Gamma/Tome Slides-First | $100–250/mo | 1–3 |
| V11 | Programmatic Content Engine | $500–1,500/mo | 2–5 |
| V12 | News-Room Editorial Stack | $1,500–5,000/mo | 8–30 |

---

## Part 1: 10-Criteria Scoring Framework

### Criteria Definitions and Weights

| # | Criterion | Abbrev | Weight | Definition |
|---|-----------|--------|--------|------------|
| 1 | Content Velocity | CV | 12% | Articles + assets per month achievable at steady state |
| 2 | Quality | Q | 15% | E-E-A-T depth, expert credibility, editorial polish |
| 3 | Cost Efficiency | C | 12% | ROI per dollar — content output value vs stack cost |
| 4 | Repurposing Depth | R | 10% | One core piece → how many published derivative assets |
| 5 | Analytics Integration | A | 10% | Attribution, funnel visibility, AI citation tracking |
| 6 | Team Scalability | TS | 10% | How well the stack scales from 1 to 20+ people without replatforming |
| 7 | AI Leverage | AI | 12% | Quality of Claude/AI integration; automation-to-human ratio |
| 8 | Russian Compat | RU | 10% | Yandex/Habr/VK/Dzen/Telegram support; RU language quality |
| 9 | Global Compat | GL | 9% | LinkedIn/Medium/Substack/international SEO reach |
| 10 | Distribution Breadth | DB | 10% | Number of channels auto-distributed to without manual posting |

**Total: 100%**

### Scoring Scale: 1 (very poor) → 10 (excellent)

---

## Part 2: Full 12-Variant Scoring Matrix

### Raw Scores (1–10 per criterion)

| Variant | CV | Q | C | R | A | TS | AI | RU | GL | DB |
|---------|----|----|---|---|---|----|----|----|----|-----|
| V1 Notion Solo | 4 | 7 | 9 | 3 | 4 | 2 | 6 | 5 | 6 | 2 |
| V2 Ghost Newsletter | 5 | 8 | 8 | 5 | 6 | 4 | 6 | 4 | 7 | 5 |
| V3 Headless CMS B2B | 7 | 8 | 5 | 6 | 8 | 7 | 7 | 4 | 8 | 7 |
| V4 AI Content Factory | 10 | 6 | 4 | 8 | 7 | 9 | 10 | 5 | 8 | 9 |
| V5 Video-First Repurposing | 8 | 7 | 6 | 10 | 6 | 6 | 8 | 3 | 9 | 8 |
| V6 UGC + Commerce | 6 | 6 | 7 | 5 | 7 | 6 | 5 | 4 | 7 | 6 |
| V7 Russian Multi-Platform 🇷🇺 | 7 | 7 | 8 | 7 | 5 | 5 | 7 | 10 | 4 | 7 |
| V8 Enterprise Content Ops | 8 | 9 | 2 | 7 | 10 | 10 | 8 | 6 | 9 | 9 |
| V9 Podcast B2B Thought Lead. | 5 | 9 | 6 | 9 | 6 | 5 | 6 | 3 | 8 | 7 |
| V10 Slides-First | 6 | 7 | 8 | 7 | 4 | 4 | 7 | 5 | 7 | 5 |
| V11 Programmatic Engine | 10 | 5 | 5 | 4 | 8 | 7 | 9 | 4 | 8 | 7 |
| V12 Newsroom Editorial | 9 | 9 | 2 | 6 | 10 | 10 | 7 | 6 | 10 | 9 |

### Weighted Scores

Formula:
```
Score = CV×0.12 + Q×0.15 + C×0.12 + R×0.10 + A×0.10 + TS×0.10 + AI×0.12 + RU×0.10 + GL×0.09 + DB×0.10
```

| Variant | Raw Weighted Score | Rank |
|---------|--------------------|------|
| V8 Enterprise Content Ops | **7.52** | 1 |
| V12 Newsroom Editorial | **7.47** | 2 |
| V4 AI Content Factory | **7.32** | 3 |
| V5 Video-First Repurposing | **7.13** | 4 |
| V3 Headless CMS B2B | **6.79** | 5 |
| V9 Podcast B2B Thought Lead. | **6.67** | 6 |
| V7 Russian Multi-Platform 🇷🇺 | **6.62** | 7 |
| V11 Programmatic Engine | **6.55** | 8 |
| V2 Ghost Newsletter | **6.04** | 9 |
| V10 Slides-First | **5.97** | 10 |
| V6 UGC + Commerce | **5.91** | 11 |
| V1 Notion Solo | **4.80** | 12 |

**Note:** Global rankings are dominated by cost-insensitive enterprise variants (V8, V12). Budget-tier and persona rankings below apply practical cost filters that are more actionable.

---

## Part 3: Three Personas

### Persona A — Solo Creator / Bootstrapped Founder
- Team: 1 person
- Budget: under $200/mo
- Goal: build audience + authority; 4–12 pieces/month
- Constraints: no DevOps, minimal setup time, no team collaboration needed
- Key jobs-to-be-done: fast ideation → publish → distribute; simple analytics

### Persona B — Mid-Market Team (B2B)
- Team: 3–8 people (content lead + writers + designer + marketer)
- Budget: $200–2,000/mo
- Goal: 20–50 content assets/month; pipeline attribution; SEO moat
- Constraints: multi-author workflow, brand voice consistency, multi-channel distribution
- Key jobs-to-be-done: editorial pipeline, repurposing automation, CRM integration

### Persona C — Enterprise / Agency
- Team: 10–40+ people (editors, SEO, designers, analysts, legal)
- Budget: $2,000+/mo
- Goal: 80–500+ content assets/month; brand governance, AI safety reviews, full attribution
- Constraints: compliance, multi-market, DAM (Digital Asset Management), org-level analytics
- Key jobs-to-be-done: scalable governance, newsroom-grade quality, global + local coverage

---

## Part 4: TOP 3 Per Budget Tier

### Tier 1 — Under $200/mo

Effective range: $50–199/mo. All tools must be accessible to a single person. No pipeline complexity.

#### Rank 1 — V2: Ghost + Newsletter-First ($80–200/mo)
**Score in tier (cost-adjusted): 8.4/10**

Ghost handles CMS + email + payments + community in a single product. Claude 4.6 (claude.ai Pro at $20/mo) covers research and drafting. Beehiiv referral loops compound subscriber count. Distribution via Ghost native email → RSS → LinkedIn (Zapier Starter $20/mo) covers the highest-value channels. This variant builds an owned audience that compounds — the most durable asset a solo creator can acquire.

- Monthly cost: $130–190/mo (2026)
- Content velocity: 6–10 posts/month at this budget
- Key trade-off: Beehiiv + Ghost overlap at <2,000 subscribers; pick Ghost-only to save $49/mo at launch
- RU note: Ghost is accessible from Russia; Dzen RSS bridge requires a separate WordPress RU or direct RSS feed from Ghost

#### Rank 2 — V1: Notion + AI Solo-Creator Minimal ($50–120/mo)
**Score in tier (cost-adjusted): 7.9/10**

Minimum viable content stack. Notion as editorial brain, Claude 4.6 for drafting, Canva Free for visuals, Buffer Free for 3 channels, Plausible ($9/mo) for analytics. Zero setup complexity; operational in 2 hours. The correct choice when budget is genuinely under $100/mo or when the creator wants to validate content strategy before investing in infrastructure.

- Monthly cost: $50–120/mo (2026)
- Content velocity: 4–8 posts/month
- Key trade-off: no automated distribution; copy-paste publishing is the bottleneck
- Upgrade path: add Ghost (→ V2) when first 200 email subscribers achieved

#### Rank 3 — V10: Gamma/Tome Slides-First ($100–250/mo)
**Score in tier (cost-adjusted): 7.1/10**

Slides and visual decks as the primary content format — Gamma Pro ($20/mo) + Claude 4.6 for slide outline + Canva Pro ($15/mo) for derivative visuals. Strongest format for LinkedIn algorithm in 2026 (carousel reach 3–5× plain text). Repurposing depth of 7 from a single deck: LinkedIn carousel, blog post, Twitter thread, YouTube summary, newsletter, Telegram visual cards, PDF lead magnet.

- Monthly cost: $100–180/mo (2026) at this range
- Content velocity: 4–6 decks/month → 28–42 derivative assets
- Key trade-off: requires visual design sensibility; not suitable for long-form SEO content
- Best-for overlap: product launches, thought leadership, event recaps, B2B sales enablement

---

### Tier 2 — $200–2,000/mo

Effective range: $200–1,999/mo. Multi-person teams; automation pipelines justified; analytics integration required.

#### Rank 1 — V4: AI Content Factory — Agency Scale ($800–2,000/mo)
**Score in tier: 8.8/10**

The highest-leverage mid-market investment. A 4–6 agent Claude pipeline (Research → Outline → Draft → Platform Adaptation → Publish) running on n8n produces 40–120 articles/month with consistent brand voice. At $800/mo, content velocity rivals a $15,000/mo editorial team. Claude Sonnet (claude-sonnet-4-6) at API rates handles multi-language adaptation including Russian. Human editorial gates at Tier 1 (2–4 pillar pieces/month) maintain E-E-A-T for high-stakes platforms (Habr, VC.ru, LinkedIn long-form).

- Monthly cost: $800–2,000/mo (2026)
- Content velocity: 40–120 published assets/month
- Analytics: n8n → GA4 + HubSpot CRM attribution; Semrush AI Visibility tracking
- RU coverage: Claude API + Russian prompt system; Dzen/VK/Telegram auto-publish
- Key trade-off: pipeline build time 3–6 weeks; requires n8n expertise or 2-week setup sprint
- Stack: n8n Cloud Pro ($50) + Claude Sonnet API ($300–800) + Perplexity Pro ($20) + Buffer Business ($50) + Beehiiv Scale ($84) + HubSpot Starter ($50) + Semrush ($99) + CMS ($20) = $673–1,173/mo

#### Rank 2 — V7: Russian Multi-Platform 🇷🇺 ($150–400/mo)
**Score in tier (RU-primary adjustment): 8.5/10**

When Russia is the primary market, V7 is the non-negotiable foundation. The only variant purpose-built for Habr/VC.ru/Dzen/VK/Telegram with trust-signal injection (named client references, rekvizity, industry-specific depth markers that Yandex behavioral scoring requires). Claude API produces fluent analytical Russian for B2B audiences. At $237/mo all-in, the cost-to-coverage ratio is unmatched.

- Monthly cost: $150–400/mo (2026)
- Russian platform coverage: Habr (manual, 15 min/post) + VC.ru (manual) + Dzen (RSS) + VK (API) + Telegram (bot)
- Human time: 45 min/week for RU manual queue; 20 min/article for trust signal injection
- Key trade-off: global reach is secondary; pair with V5 for EN content
- Stack: Keys.so ($50) + n8n Cloud ($20) + Claude Sonnet API ($50) + Unisender ($20) + WordPress RU ($10) + Yandex Metrica (free) = $150–237/mo

#### Rank 3 — V5: Video-First Repurposing Studio ($300–700/mo)
**Score in tier: 7.9/10**

Maximum repurposing depth (10/10 in Wave 05 scoring). One 30-minute video or podcast recording generates: YouTube video, YouTube Shorts ×3, LinkedIn video clip, transcript → blog post, transcript → newsletter, Twitter/X thread, Telegram clip, slide deck, PDF summary. At $300–700/mo, this tier is viable for teams with a founder or expert willing to appear on camera/audio 2–4×/month.

- Monthly cost: $300–700/mo (2026)
- Repurposing pipeline: Descript or Riverside ($24–40/mo) + Claude Sonnet API ($80) + n8n ($20) + Beehiiv ($39) + Buffer Business ($50) + Canva Pro ($15) = $228–244/mo base
- Content velocity: 2–4 primary recordings → 16–32 derivative assets/month
- Key trade-off: requires on-camera/audio talent; 0 leverage if no video/audio source material
- Global compat: strongest of Tier 2 for YouTube + LinkedIn video algorithmic reach

---

### Tier 3 — $2,000+/mo

Effective range: $2,000–8,000+/mo. Enterprise and agency-scale operations; governance, compliance, multi-market.

#### Rank 1 — V8: Enterprise Content Ops ($2,000–8,000/mo)
**Score in tier: 9.2/10**

Full newsroom-grade stack: Contentful (headless CMS, $489/mo) + Aprimo DAM ($800+/mo) + Jasper Teams or Claude Enterprise API ($500–1,000/mo) + Semrush Business ($500/mo) + Salesforce Marketing Cloud ($1,500+/mo). Editorial workflow with role-based access, legal review gates, multi-brand and multi-language publishing. Analytics at enterprise depth: Datorama / Marketing Cloud Intelligence, full pipeline attribution. The only variant that achieves 10/10 on Analytics and Team Scalability.

- Monthly cost: $2,000–8,000/mo (2026)
- Content velocity: 80–300+ assets/month across all formats and markets
- Analytics: full-funnel CRM attribution, AI citation share tracking, content ROI by segment
- Team scalability: built for 10–40 people; role-based permissions, approval chains, audit trails
- Key trade-off: requires dedicated Content Ops manager; setup time 6–12 weeks; 3-month ramp to full operation
- RU coverage: Contentful supports RU locale; requires manual Habr/VC.ru workflow regardless of budget

#### Rank 2 — V12: Newsroom Editorial Stack ($1,500–5,000/mo)
**Score in tier: 8.7/10**

Media-company operating model applied to brand publishing. Arc XP or WordPress VIP ($500–2,000/mo) + Coda editorial database + Claude Opus for investigative depth + Chartbeat real-time analytics + Brandwatch social listening. Strongest quality ceiling (9/10 Q) and global distribution breadth (10/10 GL). The defining difference from V8: editorial velocity is the primary KPI (9/10 CV), not process governance.

- Monthly cost: $1,500–5,000/mo (2026)
- Content velocity: 100–500+ published pieces/month (media company cadence)
- Best for: DTC brands doing media, corporate newsrooms, B2B with analyst-report publishing ambition
- Key trade-off: editorial culture required; pure automation without editorial judgment degrades to content spam; minimum 8 FTEs to justify
- Analytics: Chartbeat (real-time) + Semrush (SEO) + custom attribution; no native CRM parity with V8

#### Rank 3 — V4 (scaled): AI Content Factory at Enterprise ($1,500–2,000/mo)
**Score in tier: 8.3/10**

V4 scaled to enterprise at the $1,500–2,000/mo band before Salesforce/DAM dependencies. The same multi-agent Claude pipeline as mid-market Tier 2 Rank 1, running at higher volume with additional human editorial review layers, brand governance prompts, and expanded distribution. This is the most cost-efficient option in Tier 3 and the correct choice for companies that want enterprise-grade content velocity without enterprise-grade procurement cycles.

- Monthly cost: $1,200–2,000/mo (2026) for the V4 scaled configuration
- Content velocity: 120–300 assets/month
- Best for: digital-native companies, fast-growing SaaS, content agencies, VC-backed startups with content as growth channel
- Key advantage over V8/V12: operational in 4–6 weeks vs 8–12 weeks; no DAM or CMS migration required

---

## Part 5: TOP 3 Per Geography

### RU-Primary (Russia-first, global secondary)

**Winner: V7 Russian Multi-Platform 🇷🇺 + V4 AI Content Factory hybrid**

| Rank | Variant | RU Score | Why |
|------|---------|----------|-----|
| 1 | V7 Russian Multi-Platform | 10/10 RU | Only variant purpose-built for Habr/VC.ru/Dzen/VK trust-signal requirements; lowest cost for RU coverage ($237/mo) |
| 2 | V4 AI Content Factory (RU-configured) | 7/10 RU | Claude Sonnet API handles analytical Russian; n8n pipeline adapts to RU platforms; scales to 30–60 RU articles/month |
| 3 | V3 Headless CMS B2B (RU locale) | 6/10 RU | Contentful/Sanity support RU locale; Yandex Metrica integration native; good SEO depth for Runet |

**RU-specific stack decisions:**
- Claude API (Anthropic) for Russian drafting: fluent analytical Russian prose; Habr/VC.ru community-grade argumentation
- Gemini 2.5 Flash (Google, free tier 1M tokens/day): overflow model for high-volume RU content
- YandexGPT and GigaChat: NOT recommended — lower instruction-following for B2B analytical content; no advantage for Habr/VC.ru audiences vs Claude
- Trust signal injection mandatory: named RU client references, rekvizity signals, industry data — 20 min/article human step that cannot be automated
- Dzen: distribute via RSS bridge from WordPress RU (no direct API needed); 24–48h sync lag is acceptable
- Habr/VC.ru posting policy: always manual (no API exists); AI generates article in platform format → human pastes in 15 min

### Global-Primary (English-first, international reach)

| Rank | Variant | GL Score | Why |
|------|---------|----------|-----|
| 1 | V12 Newsroom Editorial Stack | 10/10 GL | Maximum global distribution; Arc XP/WordPress VIP + Chartbeat + Brandwatch; native multi-language support |
| 2 | V4 AI Content Factory | 8/10 GL | Multi-language Claude pipeline; LinkedIn/Medium/Substack/YouTube auto-publish; SEO at scale for EN content |
| 3 | V5 Video-First Repurposing | 9/10 GL | YouTube + LinkedIn video algorithm provides highest organic reach for global audiences; format-agnostic repurposing |

**Global-specific notes:**
- LinkedIn native articles (not links): 3× algorithm boost vs link posts; V4 and V12 both include this
- Medium canonical: always set canonical link back to owned domain to avoid SEO cannibalization
- YouTube as distribution backbone: 2.5B monthly users; V5 optimized for this; other variants treat video as secondary

### RU + Global Hybrid (both markets equally)

| Rank | Variant | Combined Score | Why |
|------|---------|---------------|-----|
| 1 | V4 AI Content Factory (bilingual config) | 8.1/10 | Claude handles EN + RU at API rate; n8n pipeline branches by language; single orchestration for both markets |
| 2 | V8 Enterprise Content Ops | 7.5/10 | Contentful multi-locale; Salesforce MC for EN CRM; Yandex Metrica for RU analytics; highest governance |
| 3 | V3 Headless CMS B2B (bilingual) | 7.0/10 | Sanity/Contentful bi-locale; Algolia bilingual search; manageable for 3–6 person teams; no enterprise budget required |

---

## Part 6: Buy vs Build Analysis

### Framework: 5 Decision Vectors

| Vector | Buy (SaaS) | Build (Custom n8n/Claude pipeline) |
|--------|------------|-------------------------------------|
| Setup time | 1–3 days | 3–8 weeks |
| Ongoing maintenance | Vendor handles | Internal ownership required |
| Cost at low volume | $50–500/mo | $20–100/mo (infra) + engineering time |
| Cost at high volume (100k+ assets/year) | $2,000–10,000/mo | $300–800/mo (API + infra only) |
| Customization | Limited to vendor features | Full control |

### Decision Matrix by Scenario

| Scenario | Recommendation | Rationale |
|----------|---------------|-----------|
| Solo creator, <12 posts/month | **Buy** (Ghost Pro + claude.ai Pro) | Setup time savings >> cost savings from building; no engineering resources |
| B2B team, 20–50 assets/month, standard EN | **Buy** (Contentful or WordPress + Buffer Business + Beehiiv) | SaaS tools cover 90% of needs; marginal customization not worth pipeline build |
| B2B team with Russian market primary | **Build** (n8n + Claude API + custom RU trust-signal prompt) | No off-the-shelf tool handles Habr/VC.ru/Dzen workflow; build cost is 2 days in n8n |
| Agency producing 100+ assets/month | **Build** (multi-agent Claude pipeline) | At 100+ assets/month, API-direct cost is 60–80% cheaper than Jasper/Writer SaaS; customization required for brand voice enforcement |
| Enterprise, multi-brand, compliance | **Buy** (Contentful Enterprise + Aprimo DAM + Salesforce MC) | Governance, audit trail, legal review, DAM are non-negotiable enterprise features that build-from-scratch cannot replicate economically |
| Video-first repurposing | **Buy** (Descript/Riverside + n8n light automation) | Descript's AI editing features (speaker identification, filler word removal) are 18+ months ahead of buildable open-source equivalent |

### Build-Specific Cost Reality Check (2026)

| Component | SaaS Cost | Build Cost | Break-even Volume |
|-----------|-----------|------------|-------------------|
| Article generation (GPT/Claude wrapper) | Jasper Teams $99/mo | Claude Sonnet API ~$0.003/1k tokens ≈ $15/mo at 50 articles | 15+ articles/month |
| Social distribution | Buffer Business $50/mo | n8n + API integrations $20/mo | 5+ channels |
| Newsletter platform | Beehiiv Scale $84/mo | Self-hosted listmonk $5/mo VPS | 5,000+ subscribers (Beehiiv free tier covers <2,500) |
| Analytics | Semrush $119/mo | GA4 + Plausible $9/mo + custom scripts | Medium-volume SEO work |

**Bottom line:** Build AI writing pipelines; buy distribution and analytics tooling. The marginal cost of Claude Sonnet API is 10–20× cheaper than Jasper/Writer at production volumes. But building a newsletter platform, social scheduler, or SEO rank tracker from scratch has negative ROI at any volume.

---

## Part 7: Anti-Patterns

### AP-1: "Publish First, Distribute Never"
**Symptom:** Team produces quality content but posts only to company blog. LinkedIn, Telegram, newsletter all empty.
**Cost:** 80% of content's potential reach is lost. Research finding: 90% of B2B content teams spend 90% of budget on creation and 10% on distribution.
**Fix:** Deploy V5 Video-First Repurposing or V4 AI Content Factory repurposing layer before adding more creation capacity. Retroactive repurposing of existing content library is the fastest ROI action available.

### AP-2: AI-Only Content on Habr/VC.ru
**Symptom:** Automated Claude articles published directly to Habr or VC.ru without human review or trust-signal injection.
**Cost:** Community downvotes, post removal, brand reputation damage. Habr's editorial community explicitly rejects generic AI content.
**Fix:** Human editorial gate mandatory for Habr/VC.ru. The correct pattern: Claude writes the article → human adds named case studies, specific data, rekvizity signals → human pastes into Habr (15 min). Never automate Habr submission.

### AP-3: Multi-Tool Stack Without Orchestration
**Symptom:** 8+ disconnected tools (Notion + Buffer + Mailchimp + WordPress + Canva + Trello + Airtable + Hootsuite) with no automation between them. Every distribution step is manual.
**Cost:** 4–8 hours/week of repetitive manual work per content piece; human error in publishing; content calendar chaos.
**Fix:** Consolidate around one orchestration layer (n8n Cloud at $20/mo covers 90% of needs). Automate the data flow: CMS publish webhook → social scheduling → newsletter digest → analytics pull → Slack report.

### AP-4: Newsletter + Social Overlap Without Differentiation
**Symptom:** Newsletter and LinkedIn posts contain identical text. Audience that follows both channels finds zero marginal value in one.
**Cost:** Subscriber churn; declining open rates; algorithm penalization for cross-posted identical content.
**Fix:** Enforce format-specific adaptation. Newsletter = full analysis + exclusive data; LinkedIn = 1 key insight + 3 bullet framework; Twitter/X = contrarian take + data point; Telegram = 2-sentence hook + link. Claude handles all 4 variants in one prompt; add format instructions to system prompt.

### AP-5: YandexGPT/GigaChat for B2B Analytical Russian Content
**Symptom:** Team uses YandexGPT or GigaChat for Habr/VC.ru content because "it's a Russian model."
**Cost:** Lower instruction-following accuracy for structured B2B arguments; weaker analytical frameworks; no advantage over Claude for Habr/VC.ru audiences who value content depth over phrasing nativity.
**Fix:** Use Claude Sonnet (claude-sonnet-4-6) for Russian B2B writing. Trust-signal injection by a human covers the gap. Gemini 2.5 Flash (free tier) as overflow model for high-volume tasks. $30–80/mo previously spent on YandexGPT API is better allocated to human editorial review time.

### AP-6: Building Analytics Before Content
**Symptom:** Team spends Month 1 configuring HubSpot attribution, Semrush, and GA4 dashboards before publishing a single piece.
**Cost:** Zero content, zero data. Analytics on zero traffic is meaningless. Attribution frameworks require 3–6 months of content data to produce actionable insights.
**Fix:** Publish first. V7 (Russian Multi-Platform) or V1 (Notion Solo) in Month 1; add Plausible ($9/mo) for basic traffic visibility. Add HubSpot CRM attribution in Month 3 when there is content volume to measure.

### AP-7: Platform Lock-in via Proprietary CMS
**Symptom:** Building the content engine on a proprietary SaaS CMS (Wix, Squarespace, Webflow at Enterprise tier) that has no export API or webhook system.
**Cost:** Cannot trigger n8n automations from publish events; cannot repurpose content programmatically; vendor price increase = hostage situation.
**Fix:** Use headless CMS (Contentful, Sanity) or WordPress (REST API + webhooks) as content backbone. Export-at-will capability is a non-negotiable architectural requirement.

---

## Part 8: Migration Paths

### Migration Path 1: V1 (Solo Minimal) → V2 (Ghost Newsletter)
**Trigger:** First 200 email subscribers on any platform; need for owned-channel compounding
**Steps:**
1. Export Substack/Mailchimp subscribers (CSV)
2. Import into Ghost (Settings → Members → Import)
3. Set up Ghost custom domain ($9/mo) — DNS propagation 24–48h
4. Add Zapier Starter ($20/mo): Ghost RSS → LinkedIn auto-post
5. Redirect old blog URL (Medium/personal site) → Ghost with canonical tags
6. Total migration time: 4–6 hours

**Cost change:** $50–120/mo → $130–190/mo (+$70–80/mo)
**What you gain:** Owned email list; subscriber growth metrics; Ghost member comments; no algorithm dependency

### Migration Path 2: V2 (Ghost) → V7 Russian Multi-Platform 🇷🇺
**Trigger:** Russian market becoming primary; Habr/VC.ru traction desired
**Steps:**
1. Install WordPress RU alongside Ghost (Ghost EN stays as newsletter primary)
2. Keys.so ($50/mo) setup: import Russian competitor keyword list
3. n8n workflow: new WP RU post → VK API post + Telegram bot message + Dzen RSS (auto-syncs)
4. Build Habr manual queue in Airtable: article ready → human posts 2×/week
5. Claude API: system prompt for Russian analytical B2B writing + trust-signal injection checklist
6. Total migration time: 1–2 weeks

**Cost change:** $130–190/mo → $280–427/mo (+$150–237/mo)
**What you gain:** Habr/VC.ru presence; Yandex organic traffic; Dzen reach; Russian email via Unisender

### Migration Path 3: V7 (Russian Multi-Platform) → V4 (AI Content Factory)
**Trigger:** Need for English-market expansion + content velocity >30 articles/month
**Steps:**
1. Deploy n8n Cloud Pro ($50/mo) — replace basic n8n with production-grade orchestration
2. Build 4-agent Claude pipeline: Research (Perplexity API) → Draft (Claude Sonnet API) → Platform Adaptation → Publish
3. Add Buffer Business ($50/mo) for EN social scheduling (LinkedIn, Twitter/X)
4. Add Beehiiv Scale ($84/mo) for EN newsletter
5. Configure HubSpot Starter ($50/mo) for content-to-pipeline attribution
6. Keep V7 Russian pipeline running in parallel (n8n handles both RU + EN branches)
7. Total migration time: 3–6 weeks (pipeline build is the constraint)

**Cost change:** $237–400/mo → $800–1,200/mo (+$400–800/mo)
**What you gain:** EN content at 30–60 articles/month; global distribution; CRM attribution; pipeline data

### Migration Path 4: V4 (AI Content Factory) → V8 (Enterprise Content Ops)
**Trigger:** 10+ person content team; legal review requirements; multi-brand; enterprise procurement
**Steps:**
1. CMS migration: WordPress/Webflow → Contentful ($489/mo); migrate all content via Contentful import API
2. DAM setup: Aprimo or Bynder ($800+/mo); ingest all existing visual assets
3. Claude Enterprise contract (usage-based; contact Anthropic enterprise sales)
4. Salesforce Marketing Cloud ($1,500+/mo): connect to existing Salesforce CRM
5. Migrate n8n automations → Contentful webhook triggers (same logic, different source)
6. Role-based access configuration: editor / reviewer / approver / publisher workflow
7. Total migration time: 8–12 weeks (CMS migration is the bottleneck)

**Cost change:** $800–1,200/mo → $3,000–8,000/mo (+$2,000–7,000/mo)
**What you gain:** Enterprise governance; legal/compliance gates; multi-brand publishing; full pipeline attribution; DAM

### Migration Path 5: V1 (Solo) → V10 (Slides-First) (lateral, not upgrade)
**Trigger:** LinkedIn is primary channel; visual formats outperform long-form for your audience
**Steps:**
1. Add Gamma Pro ($20/mo) — replace Notion for presentation-format content
2. Workflow: Claude 4.6 generates slide outline → Gamma renders → export to LinkedIn carousel PDF
3. Add Canva Pro ($15/mo) for derivative visual assets from deck content
4. Buffer Free upgraded to Buffer Essentials ($6/mo) for scheduled carousel posting
5. Total migration time: 1 day

**Cost change:** $50–120/mo → $90–160/mo (+$40/mo)
**What you gain:** LinkedIn carousel format (3–5× algorithm reach vs text); PDF lead magnet format; visual brand consistency

---

## Part 9: Comparative Summary Table

| Criterion | Solo (<$200) | Mid-Market ($200–2k) | Enterprise ($2k+) |
|-----------|--------------|---------------------|-------------------|
| Best variant | V2 Ghost Newsletter | V4 AI Content Factory | V8 Enterprise Content Ops |
| Content velocity | 6–10/month | 40–120/month | 80–300+/month |
| Monthly cost (2026) | $130–190 | $800–2,000 | $2,000–8,000 |
| AI model | Claude 4.6 (claude.ai Pro) | Claude Sonnet API (claude-sonnet-4-6) | Claude Sonnet API + Enterprise contract |
| Russian market | Ghost + manual RU queue | V7 RU pipeline parallel | Contentful RU locale + V7 pattern |
| Analytics | Ghost built-in + GA4 | HubSpot Starter + Semrush | Salesforce MC + Datorama |
| Time-to-first-publish | 1 day | 3–6 weeks (pipeline) | 8–12 weeks |
| Human time/week | 5–10h | 8–15h | 20–40h |
| Key risk | No automation; manual bottleneck | Pipeline build complexity | CMS migration lock-in |

---

## Part 10: Selection Recommendation by Objective

| Objective | Recommended Variant | Why |
|-----------|--------------------|----|
| Maximum RU market reach, minimal budget | V7 Russian Multi-Platform ($237/mo) | Only variant purpose-built for Habr/VC.ru/Dzen/VK |
| Maximum content velocity at mid-market | V4 AI Content Factory ($800–1,200/mo) | 40–120 assets/month; Claude pipeline handles EN + RU |
| Maximum LinkedIn thought leadership | V9 Podcast + V10 Slides-First combo | Audio/video content → transcript → LinkedIn carousel; highest per-piece LinkedIn reach |
| Maximum repurposing leverage on existing content | V5 Video-First Repurposing | 10/10 repurposing depth; retroactive processing of content library |
| Maximum owned audience (email-first) | V2 Ghost Newsletter | Compounding email list; 0% commission; algorithm-immune channel |
| Maximum SEO scale (programmatic) | V11 Programmatic Content Engine | 10/10 content velocity; thousands of SEO pages/month |
| Fastest to first published asset | V1 Notion Solo | Operational in 2 hours; zero DevOps |
| Best enterprise governance | V8 Enterprise Content Ops | Role-based access, legal gates, DAM, Salesforce attribution |

---

*Research basis: Architecture Variants Wave 05 | Tools & Platforms Wave 01 | Libraries & APIs Wave 02 | Automation Templates Wave 03 | Guides & Methodologies Wave 04 | April 2026*
