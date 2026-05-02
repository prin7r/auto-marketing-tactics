# Intent Data / ABM — Tools & Platforms Landscape (Wave 01)

**Date:** April 2026
**Context:** B2B marketing analytics company (marketing analytics, tactical/strategic services, reports)
**Primary market:** Russia | **Secondary market:** Global

> Category: `07-intent-abm-data` | CSV group: 🎯 INTENT DATA / ABM

---

## Overview

Intent data is the "pre-lead" signal layer — evidence that a buyer is actively researching a solution before they ever fill out a form. Third-party intent (Bombora, G2 Buyer Intent, TechTarget Priority Engine) aggregates behavioural signals from publisher networks and review sites to identify accounts in an active buying cycle. First-party intent (web visitor deanonymization, content engagement scoring, product usage) is owned by the seller and increasingly central to modern GTM stacks. The shift to cookieless tracking since 2024 has accelerated demand for identity-resolution and IP-based deanonymization tools as alternatives to pixel retargeting.

ABM (Account-Based Marketing) flips the traditional funnel: instead of generating volume and qualifying down, teams start with a finite target account list and run coordinated, personalised plays across display advertising, content, email, gifting, and direct outreach. The precision vs. volume tradeoff is stark — ABM programmes typically target 200–2,000 named accounts with 5–15% pipeline conversion vs. 0.5–2% for inbound volume plays. Platform maturity has converged around a few archetypes: data providers (Bombora, ZoomInfo), orchestration platforms (6sense, Demandbase, Terminus), and execution channels (RollWorks display, Madison Logic content syndication, Sendoso gifting).

The Russian market faces a structural gap: the major Western ABM and intent platforms (6sense, Demandbase, Bombora, TechTarget) have almost no coverage of Russian companies, Russian-language publisher networks, or CIS IP ranges in their co-op data pools. Russian B2B teams instead assemble a patchwork — HubSpot ABM lists, LinkedIn Sales Navigator for account targeting, Kontur.Fokus / СПАРК-Интерфакс for firmographic enrichment, and manual account research. Account deanonymization tools (Leadfeeder, Albacross) work in Russia only where the visiting companies have internationally registered IP blocks, which covers perhaps 10–20% of Russian B2B traffic. This gap is explicitly acknowledged throughout this document; no Russian-native ABM intent platform with comparable depth exists as of April 2026.

---

## Subdirection 1 — Intent-платформы (Intent Platforms)

### 1.1 Third-Party Intent Data Providers

These aggregate behavioural signals (content consumption, search queries, review site activity) from external publisher networks and deliver account-level intent scores.

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|----------------|-----|----------------|----------|---------------------|
| 1 | **Bombora** | Intent data | Global (US-heavy) | Custom / enterprise (contact sales, 2026) | Mature | Co-op data from 5,000+ B2B publisher sites; 7,500+ topics; surge score per account per topic |
| 2 | **TechTarget Priority Engine** | Intent data | Global (US-heavy) | Custom / enterprise (contact sales, 2026) | Mature | Intent signals from TechTarget's own 140+ B2B tech media properties; purchase intent score + named buyers |
| 3 | **G2 Buyer Intent** | Intent data | Global | Included in G2 Selling Solutions; $10K+/yr (2026) | Mature | Signals from G2 review + comparison page visits; identifies in-market accounts researching your category/competitors |
| 4 | **TrustRadius Intent** | Intent data | Global (US-heavy) | Custom / enterprise (contact sales, 2026) | Mid-market | Intent signals from TrustRadius review + comparison pages; direct buyer identification |
| 5 | **Slintel (acquired by 6sense)** | Intent data | Global | Now bundled within 6sense Revenue AI (contact sales, 2026) | Mature (absorbed) | Technographic + intent signals; integrated into 6sense's data layer post-acquisition |
| 6 | **LeadSift** | Intent data | Global (US/Canada) | Custom (contact sales, 2026) | Mid-market | Social and web intent signals; identifies accounts showing competitor or category interest |
| 7 | **Aberdeen (Bombora alternative)** | Intent data | Global (US-heavy) | Custom / enterprise (contact sales, 2026) | Mature | Proprietary B2B intent data network; account-level surge scoring across 20,000+ topics |
| 8 | **Clickagy (acquired by Bombora)** | Intent data | Global | Now part of Bombora data layer (2026) | Absorbed | Real-time intent signals; integrated into Bombora's co-op following 2021 acquisition |
| 9 | **HG Insights** | Intent data + technographics | Global | Custom / enterprise (contact sales, 2026) | Mature | Technographic intelligence (installed tech stack) + contract intelligence; intent signals from tech adoption |
| 10 | **ZoomInfo Intent** | Intent data | Global | Bundled in ZoomInfo Advanced/Elite plans; $20K+/yr (2026) | Mature | 4,000+ B2B intent topics powered by Bombora co-op; integrated directly into ZoomInfo prospecting |
| 11 | **Lusha Intent** | Intent data | Global | Add-on to Lusha Scale/Enterprise plans (contact sales, 2026) | Growing | Buyer intent + job-change signals layered onto Lusha's contact database |

### 1.2 First-Party Intent Signal Tools

Tools that surface behavioural signals from your own web properties, product, and content assets.

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|----------------|-----|----------------|----------|---------------------|
| 12 | **Clearbit Reveal** (HubSpot Breeze Intelligence) | First-party intent | Global | Bundled in HubSpot Marketing Hub (contact sales, 2026) | Mature | Reverse IP lookup on your own web traffic; identifies visiting companies in real time |
| 13 | **KickFire** (now part of Foundry/IDG) | First-party intent | Global | Custom / enterprise (contact sales, 2026) | Mature | IP-to-company resolution with firmographic enrichment; first-party intent scoring from your site |
| 14 | **PathFactory** | First-party intent | Global | Custom / enterprise (contact sales, 2026) | Mid-market | Content intelligence platform; tracks account-level content consumption and surfaces buying stage signals |
| 15 | **Folloze** | First-party intent | Global | Custom / enterprise (contact sales, 2026) | Mid-market | Personalised content hubs (boards) with account-level engagement analytics and intent scoring |

### 1.3 Intent Data Aggregators / Platforms

Platforms that aggregate multiple intent sources (third-party + first-party) and score accounts for outreach prioritisation.

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|----------------|-----|----------------|----------|---------------------|
| 16 | **6sense Revenue AI** | Intent aggregation + ABM | Global | Custom / enterprise (contact sales, 2026) | Market leader | Unifies first-party + third-party + CRM signals; predictive AI scores accounts by buying stage; executes ABM campaigns |
| 17 | **Demandbase One** | Intent aggregation + ABM | Global | Custom / enterprise (contact sales, 2026) | Market leader | Account intelligence platform with Bombora intent, advertising, personalization, and analytics in one suite |
| 18 | **Klue (competitive intent)** | Competitive intent | Global | From $1,500/mo (contact sales, 2026) | Growing | Competitive intelligence with intent signals from win/loss, review sites, and job postings; battle cards + alerts |
| 19 | **MRP Prelytix** | Intent aggregation | Global (enterprise) | Custom / enterprise (contact sales, 2026) | Mature | Multi-channel ABM platform with third-party intent; specialises in global enterprise accounts with complex buying committees |
| 20 | **Amplemarket** | Intent signals + ABM motions | Global | From $600/mo annual (2026) | Growing | Sales AI with intent-based triggers (job change, hiring signals, funding); ABM-style outreach sequences |

---

## Subdirection 2 — Идентификация аккаунтов / Visitor Deanonymization

Tools that identify which companies are visiting your website (reverse IP, company graph matching) and/or deanonymize anonymous traffic into named accounts for follow-up.

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|----------------|-----|----------------|----------|---------------------|
| 21 | **Leadfeeder / Dealfront** | Visitor identification | Europe + Global | Free (limited); from €99/mo Lite; €139/mo Pro (2026) | Mature | Identifies companies visiting your site via IP resolution; integrates with CRM for direct follow-up routing |
| 22 | **Albacross** | Visitor identification | Europe-first | From €79/mo (2026) | Mid-market | B2B visitor identification with GDPR-compliant European IP database; stronger EU coverage than US tools |
| 23 | **Lead Forensics** | Visitor identification | Global (UK-based) | Custom / enterprise (contact sales, 2026) | Mature | Reverse IP company identification; provides named contacts at identified companies for direct outreach |
| 24 | **Visitor Queue** | Visitor identification | Global | From $39/mo (2026) | SMB / mid-market | Affordable website visitor identification with CRM integrations (HubSpot, Salesforce, Pipedrive) |
| 25 | **VisitorTrack** (netFactor) | Visitor identification | US-primary | Custom (contact sales, 2026) | Mid-market | IP-to-company with intent signal overlay; US business IP registry for higher match rate domestically |
| 26 | **Kickfire** | Visitor identification | US-primary | Custom (contact sales, 2026) | Mature | First-party intent from IP resolution; feeds into Terminus ABM or standalone CRM enrichment |
| 27 | **Clearbit Reveal** | Visitor identification | Global | Part of HubSpot (contact sales, 2026) | Mature | Real-time company ID from IP; native HubSpot integration for immediate lead routing or personalisation |
| 28 | **RB2B** | Visitor identification | US-primary | Free tier; from $149/mo Pro (2026) | New / growing | Person-level website visitor identification (not just company); LinkedIn profile matching for US visitors |
| 29 | **Warmly** | Visitor identification + intent | Global | Free tier; from $700/mo (2026) | Growing | Real-time website intent — identifies visiting companies + signals reps via Slack; integrates with Outreach/Salesloft |
| 30 | **Salespanel** | Visitor identification | Global | From $99/mo (2026) | SMB / mid-market | B2B visitor tracking with lead scoring, source attribution, and CRM sync; segment by firmographic data |
| 31 | **Factors.ai** | Visitor identification + analytics | Global | From $99/mo (2026) | Growing | Account intelligence layer: identifies visiting companies, scores accounts, maps to revenue attribution |
| 32 | **N.Rich** | Visitor identification + ABM display | Europe + Global | Custom (contact sales, 2026) | Mid-market | ABM advertising platform with visitor identification; retargets identified accounts across programmatic inventory |

---

## ABM Orchestration / Execution

Platforms that orchestrate the full account-based go-to-market motion: target account selection, multi-channel campaign execution (display, email, content), and revenue attribution.

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|----------------|-----|----------------|----------|---------------------|
| 33 | **6sense Revenue AI** | ABM orchestration | Global | Custom / enterprise (contact sales, 2026) | Market leader | End-to-end ABM: account selection → predictive scoring → display ads → sales alerts → attribution |
| 34 | **Demandbase ABX** | ABM orchestration | Global | Custom / enterprise (contact sales, 2026) | Market leader | Account-Based Experience cloud: ad targeting, site personalization, sales intelligence, and revenue attribution |
| 35 | **Terminus** | ABM orchestration | Global | Custom / enterprise (contact sales, 2026) | Mature | Multi-channel ABM hub: display, email, chat, web personalisation; strong mid-market positioning |
| 36 | **RollWorks** | ABM orchestration | Global (US-primary) | From $975/mo (2026) | Mature | ABM display advertising platform; account-based targeting across programmatic + retargeting; mid-market focused |
| 37 | **Madison Logic** | ABM content syndication | Global | Custom / enterprise (contact sales, 2026) | Mature | ABM content syndication + display; specialises in reaching buying committees at target accounts via publisher network |
| 38 | **Triblio (Foundry / IDG)** | ABM orchestration | Global | Custom / enterprise (contact sales, 2026) | Mature | Account orchestration: web personalization + display advertising + sales activation with intent data from IDG network |
| 39 | **Metadata.io** | ABM paid advertising | Global (US-primary) | Custom / enterprise (contact sales, 2026) | Mid-market | Autonomous demand generation — automatically optimises LinkedIn + Facebook + Google campaigns for target accounts |
| 40 | **LeanData** | ABM routing / orchestration | Global | Custom (contact sales, 2026) | Mature | Revenue orchestration: routes leads/accounts to the right rep/sequence based on account tier and intent stage |
| 41 | **Engagio** (now Demandbase) | ABM orchestration | Global | Now part of Demandbase (2026) | Absorbed | Pioneer ABM orchestration platform; merged into Demandbase One following 2020 acquisition |
| 42 | **Integrate** | ABM demand orchestration | Global | Custom / enterprise (contact sales, 2026) | Mid-market | Demand orchestration — aggregates intent signals from multiple sources; manages content syndication and lead intake |
| 43 | **CaliberMind** | ABM attribution + analytics | Global (US-primary) | Custom (contact sales, 2026) | Mid-market | Revenue attribution and ABM analytics; multi-touch attribution for account-based programmes |

---

## B2B Enrichment / Contact Intelligence

Firmographic, technographic, and contact databases that fuel ABM targeting and account list building. Positioned as the data fuel for ABM motions rather than orchestration platforms.

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|----------------|-----|----------------|----------|---------------------|
| 44 | **ZoomInfo** | B2B enrichment | Global (US-primary) | Custom / enterprise; ~$15K+/yr minimum (2026) | Market leader | 265M+ contacts, 100M+ companies; intent data, technographics, org charts, Chorus conversation AI |
| 45 | **Clearbit** (HubSpot Breeze Intelligence) | B2B enrichment | Global | Bundled in HubSpot (contact sales, 2026) | Mature | Real-time firmographic + technographic enrichment; API-first; now natively embedded in HubSpot |
| 46 | **Apollo.io** | B2B enrichment + outreach | Global | Free (10K credits); $49/mo Starter; $99/mo Pro (2026) | Mature | 275M+ contacts + 2B data points; intent signals, built-in sequences; most affordable enrichment at scale |
| 47 | **Cognism** | B2B enrichment | Europe + Global | Custom; Platinum + Diamond tiers (contact sales, 2026) | Mature | GDPR-compliant; Diamond-verified mobile numbers; strong EU coverage; intent data add-on |
| 48 | **LeadGenius** | B2B enrichment | Global | Custom / enterprise (contact sales, 2026) | Mid-market | Human-verified + AI-enriched contact data; custom ICP-driven research for hard-to-reach verticals |
| 49 | **Lusha** | B2B enrichment | Global | Free (40 credits); $22.45/mo Pro; Enterprise custom (2026) | Mature | Direct-dial + email for 100M+ professionals; Chrome extension for LinkedIn prospecting |
| 50 | **Wiza** | B2B enrichment | Global | Free (20 exports); $49/mo Pro (2026) | Growing | LinkedIn Sales Navigator → verified email export; real-time enrichment at point of LinkedIn prospecting |
| 51 | **DiscoverOrg** (now ZoomInfo) | B2B enrichment | Global | Absorbed into ZoomInfo (2026) | Absorbed | Pioneer in human-verified org-chart data; now the core ZoomInfo data layer |
| 52 | **Cognism Diamond** | B2B enrichment | Europe + Global | Custom add-on (contact sales, 2026) | Mature | Phone-verified mobile numbers with 98%+ accuracy; key differentiator vs ZoomInfo in European markets |
| 53 | **Clay.com** | B2B enrichment + ABM data | Global | From $185/mo Launch (2026) | High growth | Waterfall enrichment from 150+ providers; Claygent AI web research; builds hyper-targeted ABM lists |

---

## Direct-Mail / Gifting for ABM

Physical touchpoints (gifts, branded items, handwritten notes) that break through digital noise in high-value ABM programmes. Proven to accelerate pipeline in enterprise deals.

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|----------------|-----|----------------|----------|---------------------|
| 54 | **Sendoso** | Direct mail / gifting | Global (US-primary) | Custom / enterprise (contact sales, 2026) | Market leader | ABM gifting + direct mail platform; marketplace of 30,000+ gifts; CRM-triggered sending workflows; ROI attribution |
| 55 | **Alyce** (acquired by Demandbase) | Direct mail / gifting | Global (US-primary) | Now part of Demandbase (contact sales, 2026) | Mature (absorbed) | AI-personalised gifting; recipient chooses their gift; native Demandbase integration |
| 56 | **Reachdesk** | Direct mail / gifting | Global (US + Europe) | Custom (contact sales, 2026) | Mature | Global gifting with local fulfilment hubs in US + EU; CRM-native triggers; food, branded swag, eGifts |
| 57 | **Postal.io** | Direct mail / gifting | Global (US-primary) | From $249/mo Starter (2026) | Mid-market | Gifting + direct mail automation; marketplace + custom branded items; HubSpot + Salesforce integrations |
| 58 | **PFL (Tactile Marketing Automation)** | Direct mail | Global (US-primary) | Custom / enterprise (contact sales, 2026) | Mature | Enterprise-grade direct mail automation; print-on-demand personalisation at scale; Salesforce native |

---

## 🇷🇺 Russian-Market Deep Picks

The Russian market has a pronounced structural gap in intent data and ABM. No domestic platform provides third-party intent data across Russian B2B publisher networks at scale. Western ABM platforms (6sense, Demandbase, Terminus) have negligible coverage of Russian company data, CIS IP ranges in co-op intent pools, and Russian-language content networks. Russian B2B teams assemble workarounds:

**What Russian teams actually use instead:**

| Tool | Role in RU ABM stack | Coverage | Pricing (2026) |
|------|---------------------|----------|----------------|
| **Kontur.Fokus** (kontur.ru/focus) | Firmographic enrichment + financial health scoring; the closest RU equivalent to ZoomInfo company data | Russian companies only | From ₽20,000/yr subscription (2026) |
| **СПАРК-Интерфакс** (spark-interfax.ru) | Deep company intelligence: ownership structure, financials, court records, affiliations | Russian companies only | Custom / enterprise (contact sales, 2026) |
| **Контур.Компас** (kontur.ru/compas) | B2B list building from Russian business registries; ICP-based filtering by industry, revenue, headcount | Russian companies only | From ₽15,000/yr (2026) |
| **LinkedIn Sales Navigator** | The closest to ABM account targeting available in Russia; company lists + InMail + account alerts | Global (incl. RU companies with LinkedIn presence) | $99.99/mo (2026); payment requires non-RU card |
| **HubSpot ABM** (Marketing Hub Pro+) | Account-based workflows, company scoring, ABM dashboards; usable with Russian contact lists | Global (no RU-specific data) | From $800/mo (contact sales, 2026) |
| **Amplemarket** | Intent-based ABM outreach sequences; supports CIS accounts if they appear in global data sources | Global (weak CIS coverage) | From $600/mo (2026) |
| **Leadfeeder / Dealfront** | Visitor identification; identifies Russian companies only when they visit from internationally registered ISP IP blocks (~15–25% of RU B2B traffic) | EU + Global (partial RU) | From €99/mo (2026) |

**The gap:** No Russian-native third-party intent data aggregator. No Russian IP deanonymization tool with comprehensive domestic ISP coverage. For enterprise RU accounts, СПАРК + LinkedIn is the state of the art. For SMB/mid-market, Контур.Компас + manual enrichment dominates. RU teams doing serious ABM rely entirely on first-party signals (HubSpot/site analytics + CRM) rather than third-party intent co-op data.

---

## 🌍 Global-Market Deep Picks

The global ABM and intent data market is mature and consolidating. Best-in-class tools by role:

| Tool | Role | Why Best-in-Class |
|------|------|-------------------|
| **6sense Revenue AI** | Full-stack ABM platform | AI-driven buying stage prediction; most complete data+activation in one platform; strong enterprise ROI data |
| **Demandbase One** | Full-stack ABM platform | Best-in-class account intelligence; strongest Bombora intent integration; Alyce gifting now native |
| **Bombora** | Third-party intent data | Largest co-op publisher network (5,000+ sites, 7,500+ topics); lingua franca for intent data |
| **ZoomInfo** | B2B enrichment + intent | Deepest US company + contact database; intent, technographics, org charts; Chorus conversation AI |
| **Terminus** | ABM orchestration (mid-market) | Most accessible enterprise ABM platform on price/value; strong display + email + chat integration |
| **RollWorks** | ABM display advertising | Best mid-market ABM display; easy ICP targeting without full enterprise ABM platform commitment |
| **Madison Logic** | Content syndication ABM | Unmatched for reaching buying committees at target accounts via publisher content syndication |
| **Leadfeeder / Dealfront** | Visitor identification | Most accessible entry point for visitor deanonymization; strong EU coverage + CRM integration |
| **TechTarget Priority Engine** | Tech-sector intent | Best intent data for B2B technology companies; signals from owned, authoritative tech media |
| **G2 Buyer Intent** | Review-site intent | Essential for software companies; identifies accounts actively evaluating your category on G2 |
| **Clay.com** | ABM list building + enrichment | Best tool for building hyper-targeted ABM account lists; 150+ enrichment sources + AI research |
| **Sendoso** | ABM gifting | Largest gifting marketplace; best CRM integration depth; most mature ABM gifting workflow |

**2026 market trends:**
- Cookieless shift accelerating demand for IP-based visitor ID and first-party intent; pixel-only approaches declining
- AI-powered buying committee identification (6sense, Demandbase) expanding beyond CMO-level titles
- Intent data quality consolidation: buyers demanding signal-to-noise ratio, not just volume of topics
- ABM gifting normalising as a pipeline acceleration tactic (avg deal size $20K+ justifies $50–150 gift sends)
- Mid-market adoption of ABM growing fast via RollWorks, Terminus Essentials, HubSpot ABM

---

## Appendix: Landscape Stats

- **Total tools documented:** 58
- 🇷🇺 Russian-market capable (native or partial): 7
- 🌍 Global market: 51
- Intent data providers (3rd-party + 1st-party): 20
- Visitor identification / deanonymization: 12
- ABM orchestration / execution: 11
- B2B enrichment / contact intelligence: 10
- Direct-mail / gifting for ABM: 5

**Note on RU count:** 7 tools have meaningful RU applicability — but none are native RU intent/ABM platforms. All 7 are either global tools with partial RU coverage (LinkedIn, HubSpot, Amplemarket, Leadfeeder) or RU-native firmographic/enrichment tools (Kontur.Fokus, СПАРК-Интерфакс, Контур.Компас). A true native RU intent data co-op or ABM orchestration platform does not exist as of April 2026.

---

## Sources

- [6sense Revenue AI Platform](https://6sense.com/)
- [Demandbase One — ABM Platform](https://www.demandbase.com/)
- [Bombora B2B Intent Data](https://bombora.com/)
- [TechTarget Priority Engine](https://www.techtarget.com/priority-engine/)
- [G2 Buyer Intent Data](https://sell.g2.com/buyer-intent)
- [TrustRadius Intent Data](https://go.trustradius.com/vendor-solutions/intent-data/)
- [HG Insights Technographics + Intent](https://hginsights.com/)
- [ZoomInfo Intent (Bombora-powered)](https://www.zoominfo.com/solutions/marketing/intent-data)
- [Leadfeeder (Dealfront) Pricing 2026](https://www.leadfeeder.com/pricing/)
- [Albacross Website Visitor Identification](https://www.albacross.com/)
- [Lead Forensics B2B Visitor ID](https://www.leadforensics.com/)
- [Visitor Queue Pricing](https://www.visitorqueue.com/pricing)
- [Warmly Real-Time Buyer Intent](https://www.warmly.ai/)
- [RB2B Person-Level Website Visitor ID](https://www.rb2b.com/)
- [Terminus ABM Platform](https://terminus.com/)
- [RollWorks ABM Platform Pricing](https://www.rollworks.com/pricing)
- [Madison Logic ABM Content Syndication](https://www.madisonlogic.com/)
- [Metadata.io Autonomous Demand Gen](https://metadata.io/)
- [LeanData Revenue Orchestration](https://www.leandata.com/)
- [Triblio (Foundry) ABM Platform](https://www.foundryco.com/products/triblio/)
- [MRP Prelytix Enterprise ABM](https://www.mrpfd.com/)
- [Sendoso ABM Gifting Platform](https://sendoso.com/)
- [Reachdesk Global Gifting](https://www.reachdesk.com/)
- [Postal.io Gifting Automation](https://www.postal.io/)
- [PFL Tactile Marketing Automation](https://www.pfl.com/)
- [Clay.com ABM List Building](https://www.clay.com/)
- [ZoomInfo B2B Data Platform](https://www.zoominfo.com/)
- [Cognism B2B Data](https://www.cognism.com/)
- [Apollo.io Pricing 2026](https://www.apollo.io/pricing)
- [Kontur.Fokus — Russian company intelligence](https://focus.kontur.ru/)
- [СПАРК-Интерфакс — Russian business intelligence](https://www.spark-interfax.ru/)
- [Контур.Компас — Russian B2B list building](https://compas.kontur.ru/)
- [N.Rich ABM Advertising Platform](https://n.rich/)
- [Salespanel B2B Visitor Tracking](https://salespanel.io/)
- [Factors.ai Account Intelligence](https://www.factors.ai/)
- [Klue Competitive Intelligence + Intent](https://klue.com/)
- [Integrate Demand Orchestration](https://www.integrate.com/)
- [Folloze Personalised Content Hubs](https://www.folloze.com/)
- [PathFactory Content Intelligence](https://www.pathfactory.com/)
- [LinkedIn Sales Navigator](https://business.linkedin.com/sales-solutions/sales-navigator)
- [HubSpot ABM Software](https://www.hubspot.com/products/marketing/account-based-marketing)
- [Amplemarket Sales AI + ABM Motions](https://www.amplemarket.com/)
- [State of ABM 2026 — Demandbase](https://www.demandbase.com/resources/research/state-of-abm/)
- [Intent Data Buyers Guide 2026 — Bombora](https://bombora.com/resources/)
- [ABM Benchmark Report 2025 — Terminus](https://terminus.com/resources/)
- [B2B Intent Data: What Works in 2026 — TechTarget](https://www.techtarget.com/)
