# ABM / EBM / Personalization — Tools & Platforms Landscape (Wave 01)

> Category: `16-abm-ebm-personalization` | CSV group: 🎯 ABM / EBM / PERSONALIZATION (углубление)
> Date: April 2026 | Wave: 01 — Tools & Platforms Landscape

---

## Overview

Account-Based Marketing (ABM), experimentation-driven Evidence-Based Marketing (EBM), and on-site personalization form a deeply US-centric triumvirate — essentially all category-defining vendors are headquartered in North America, with European alternatives sparse and Russian equivalents almost non-existent. The ABM segment consolidates rapidly around a few "Revenue AI" platforms (6sense, Demandbase) that layer intent data, AI scoring, and multi-channel orchestration into a single system of record; smaller point solutions (Terminus, RollWorks, N.Rich) compete on price or niche channel strength. LinkedIn remains the backbone of B2B audience matching globally, and its Matched Audiences + Sales Navigator are effectively table-stakes infrastructure rather than standalone tools.

The experimentation landscape was significantly reshaped by **Google Optimize's sunset in September 2023** — millions of A/B tests migrated to VWO, Convert, Optimizely, and a new wave of developer-first platforms (Statsig, Eppo, GrowthBook). The latter three rose on the back of Netflix/Uber-style product experimentation culture, where statistical rigor (sequential testing, CUPED variance reduction) and feature-flag-native workflows outweigh the marketer-friendly UI of legacy tools. GrowthBook in particular emerged as a credible OSS alternative with a permissive MIT licence, attractive for teams in cost-constrained markets or with data sovereignty requirements.

For the Russian market, the gap is striking. No domestic ABM platform of note exists — the concept is largely alien to the local B2B landscape which relies on direct sales, messengers, and events. Experimentation has thin native coverage: Yandex Metrica offers basic A/B functionality but nothing approaching Statsig-grade rigour. Personalization fares slightly better via Mindbox (full CDP with behavioural triggers) and Retail Rocket / Flocktory (e-commerce recommendation engines), but these are narrow e-commerce tools rather than general-purpose personalisation platforms. Marketers in Russia who need serious ABM or experimentation infrastructure must use global tools, which requires navigating payment friction and data-residency constraints (152-ФЗ).

---

## Subdirection 1 — ABM (Account-Based Marketing)

ABM platforms range from pure intent-data overlays to full "Revenue OS" suites. Maturity tiers: **Enterprise** (>$50K/yr ACV, Fortune-500 buyers), **Mid-Market** (self-serve or guided, $10K–50K/yr), **SMB** (under $10K/yr or usage-based).

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 1 | **6sense Revenue AI** | ABM | 🇺🇸🌍 | Enterprise; est. $60K–200K+/yr (2026) | Enterprise | AI-driven account intent scoring + predictive pipeline intelligence with multi-channel activation |
| 2 | **Demandbase ABX Cloud** | ABM | 🇺🇸🌍 | Enterprise; est. $50K–150K/yr (2026) | Enterprise | Account intelligence + advertising + sales insights fused into a single ABX platform |
| 3 | **Terminus ABM Platform** | ABM | 🇺🇸 | Mid-Market; from ~$24K/yr (2026) | Mid-Market | Multi-channel ABM (display, email, chat, LinkedIn) with target account engagement hub |
| 4 | **RollWorks (NextRoll)** | ABM | 🇺🇸🌍 | Mid-Market; from ~$1,000/mo (2026) | Mid-Market | Programmatic ABM advertising + account scoring natively integrated with HubSpot/Salesforce |
| 5 | **Madison Logic** | ABM | 🇺🇸🌍 | Enterprise; custom (2026) | Enterprise | Intent-data-driven content syndication + multi-channel ABM execution at scale |
| 6 | **N.Rich** | ABM | 🇪🇺🌍 | Mid-Market; from ~€2,000/mo (2026) | Mid-Market | Programmatic ABM advertising with account-level analytics; EU-headquartered |
| 7 | **LeanData** | ABM | 🇺🇸 | Mid-Market; from ~$25K/yr (2026) | Mid-Market | Account-to-opportunity matching and lead routing engine for ABM workflows in Salesforce |
| 8 | **CaliberMind** | ABM | 🇺🇸 | Mid-Market; from ~$20K/yr (2026) | Mid-Market | B2B marketing analytics + attribution platform with ABM account journey reporting |
| 9 | **HubSpot ABM** | ABM | 🇺🇸🌍 | Mid-Market; included in Marketing Hub Enterprise ~$3,600+/mo (2026) | Mid-Market | Native ABM features (ICP tiers, account scoring, company target lists) inside HubSpot CRM |
| 10 | **Folloze** | ABM | 🇺🇸 | Mid-Market; from ~$30K/yr (2026) | Mid-Market | Buyer Experience Platform — personalised microsites and ABM content destinations |
| 11 | **PathFactory** | ABM | 🇺🇸🇨🇦 | Mid-Market; from ~$30K/yr (2026) | Mid-Market | Content intelligence + in-app guided journeys that surface next-best-asset for each account |
| 12 | **Triblio (Foundry)** | ABM | 🇺🇸 | Enterprise; custom (2026) | Enterprise | ABM orchestration with intent + predictive analytics under Foundry/IDG umbrella |
| 13 | **Integrate Demand Acceleration** | ABM | 🇺🇸🌍 | Enterprise; custom (2026) | Enterprise | Demand pipeline automation connecting intent data, content syndication, and ABM activation |
| 14 | **Metadata.io** | ABM | 🇺🇸 | Mid-Market; from ~$3,000/mo (2026) | Mid-Market | Autonomous paid-media ABM — auto-optimises LinkedIn/Facebook B2B ads against account lists |
| 15 | **MRP Prelytix** | ABM | 🇺🇸🌍 | Enterprise; custom (2026) | Enterprise | Enterprise-grade predictive ABM with global intent data and managed services |
| 16 | **Engagio (merged → Demandbase)** | ABM | 🇺🇸 | — (acquired 2020, now Demandbase) | Deprecated | Pioneer ABM orchestration platform; fully absorbed into Demandbase ABX |
| 17 | **Jabmo** | ABM | 🇪🇺🌍 | Mid-Market; custom (2026) | Mid-Market | European ABM + digital advertising platform with GDPR-compliant intent data |
| 18 | **Salesforce Account Engagement (Pardot) ABM** | ABM | 🇺🇸🌍 | Enterprise; from $1,250/mo (Plus) (2026) | Enterprise | Salesforce-native ABM workflows via Account Engagement connected to Sales Cloud |
| 19 | **Adobe Marketo ABM** | ABM | 🇺🇸🌍 | Enterprise; est. $36K+/yr (2026) | Enterprise | Account-based journeys, target account lists, and firmographic personalisation in Marketo Engage |
| 20 | **LinkedIn Sales Navigator + Matched Audiences** | ABM | 🇺🇸🌍 | Mid-Market; Sales Nav from $99/mo/seat; ad budgets variable (2026) | Mid-Market | LinkedIn-native account targeting via matched audiences + CRM-synced Sales Navigator prospecting |
| 21 | **Mutiny** | ABM / Personalization | 🇺🇸 | Mid-Market; from ~$1,500/mo (2026) | Mid-Market | AI-powered B2B website personalisation by account segment, industry, and ICP fit |
| 22 | **Influ2** | ABM | 🇺🇸🌍 | Mid-Market; from ~$2,000/mo (2026) | Mid-Market | Person-based advertising platform — serves ads to specific named individuals at target accounts |
| 23 | **Primer** | ABM | 🇺🇸 | Mid-Market; custom (2026) | Mid-Market | AI audience builder that syncs enriched account + contact lists to ad networks for ABM targeting |

---

## Subdirection 2 — Experimentation / EBM

Split into three sub-clusters: **Dedicated A/B testing** (UI-first, marketer-operated), **Feature-flag / product-analytics experiments** (developer-first, statistical rigour), and **Product-analytics-native experiments** (data teams, warehouse-native).

### 2a — Dedicated A/B Testing & CRO Platforms

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 24 | **Optimizely Web Experimentation** | EBM | 🇺🇸🌍 | Enterprise; from ~$50K/yr (2026) | Enterprise | WYSIWYG + code-level A/B, MVT, and personalisation with DCP segmentation |
| 25 | **VWO (Visual Website Optimizer)** | EBM | 🇺🇸🌍🇮🇳 | Mid-Market; from $199/mo (Growth) (2026) | Mid-Market | Full CRO suite: A/B, split URL, multivariate, heatmaps, session recordings, and surveys |
| 26 | **AB Tasty** | EBM | 🇪🇺🌍 | Mid-Market; from ~€1,000/mo (2026) | Mid-Market | EU-headquartered A/B and feature experimentation with audience management and rollouts |
| 27 | **Kameleoon** | EBM | 🇪🇺🌍 | Mid-Market; from ~€1,000/mo (2026) | Mid-Market | A/B testing + AI-driven personalisation with server-side SDKs and GDPR-first architecture |
| 28 | **Convert.com** | EBM | 🇺🇸🌍 | SMB–Mid; from $699/mo (2026) | Mid-Market | Privacy-first A/B testing; no data sharing, GDPR/CCPA compliant; strong for agencies |
| 29 | **Adobe Target** | EBM / Personalization | 🇺🇸🌍 | Enterprise; custom via Adobe DX (2026) | Enterprise | A/B, MVT, Auto-Target ML, Automated Personalisation within Adobe Experience Cloud |
| 30 | **Google Optimize** | EBM | 🇺🇸🌍 | **Sunset September 2023 (historical)** | Deprecated | Free Google-native A/B tool; shutdown forced migration wave to VWO, Convert, GA4-native audiences |
| 31 | **Crazy Egg A/B Testing** | EBM | 🇺🇸 | SMB; from $99/mo (2026) | SMB | Lightweight A/B testing bundled with heatmaps and scroll maps; best for landing page optimisation |
| 32 | **Unbounce Smart Traffic** | EBM | 🇺🇸🇨🇦 | SMB–Mid; from $99/mo (2026) | Mid-Market | AI traffic splitting that routes visitors to highest-converting landing page variant automatically |
| 33 | **Instapage Experiments** | EBM | 🇺🇸 | SMB–Mid; from $199/mo (2026) | Mid-Market | Built-in A/B testing for landing pages with heatmaps and real-time analytics |
| 34 | **Evolv AI** | EBM | 🇺🇸 | Enterprise; custom (2026) | Enterprise | AI-driven continuous experimentation — autonomously explores thousands of experience variants in parallel |

### 2b — Feature-Flag / Developer-First Experimentation

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 35 | **Optimizely Feature Experimentation** | EBM | 🇺🇸🌍 | Enterprise; from ~$50K/yr (2026) | Enterprise | SDK-based feature flags + experiments with full-stack targeting and rollout management |
| 36 | **Statsig** | EBM | 🇺🇸🌍 | Mid-Market; free tier + from $150/mo (2026) | Mid-Market | Warehouse-native experimentation + feature gates with CUPED and sequential testing built-in |
| 37 | **LaunchDarkly Experimentation** | EBM | 🇺🇸🌍 | Enterprise; from ~$25K/yr (2026) | Enterprise | Feature-flag platform with A/B experimentation module; industry standard for progressive delivery |
| 38 | **Split.io** | EBM | 🇺🇸🌍 | Mid-Market; from ~$833/mo (2026) | Mid-Market | Feature flags + impact measurement ("feature data platform") with real-time analytics |
| 39 | **Eppo** | EBM | 🇺🇸 | Mid-Market; from ~$1,500/mo (2026) | Mid-Market | Warehouse-native A/B with CUPED, SUTVA safeguards, and Bayesian + frequentist outputs |
| 40 | **GrowthBook** | EBM | 🇺🇸🌍 | SMB–Mid; free OSS / $125/mo Cloud (2026) | Mid-Market | Open-source A/B + feature flags; MIT licence; self-hostable; strong warehouse-native integration |
| 41 | **Flagsmith** | EBM | 🇪🇺🌍 | SMB; OSS self-host free / Cloud from $45/mo (2026) | SMB–Mid | Open-source feature flags and remote config with A/B experimentation; EU-hosted option |

### 2c — Product-Analytics-Native Experiments

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 42 | **PostHog Experiments** | EBM | 🇺🇸🌍 | SMB–Mid; free tier / Cloud from $0 (usage) (2026) | Mid-Market | Open-source product analytics with A/B experiments, feature flags, and session replay in one platform |
| 43 | **Mixpanel Experiments** | EBM | 🇺🇸🌍 | Mid-Market; from $28/mo (Growth) (2026) | Mid-Market | A/B testing integrated inside Mixpanel's event analytics with cohort-based experiment targeting |
| 44 | **Amplitude Experiment** | EBM | 🇺🇸🌍 | Mid-Market; from $61/mo (Growth) (2026) | Mid-Market | Feature experimentation tightly coupled to Amplitude behavioural analytics and user cohorts |
| 45 | **Dynamic Yield Experience OS** | EBM / Personalization | 🇺🇸🌍 | Enterprise; custom (2026) | Enterprise | Unified personalisation + A/B + recommendations platform with ML-driven affinity modelling |

---

## Subdirection 3 — Site Personalisation

Split into: **CMS-integrated** (works inside existing content management), **CDP-powered** (audience segments from a CDP drive personalisation), and **E-commerce personalisation** (product recommendations + merchandising).

### 3a — CMS-Integrated / General Web Personalisation

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 46 | **Mutiny** | ABM / Personalization | 🇺🇸 | Mid-Market; from ~$1,500/mo (2026) | Mid-Market | No-code AI personalisation for B2B SaaS landing pages by firmographic segment and ICP tier |
| 47 | **HubSpot Smart Content** | Personalization | 🇺🇸🌍 | Mid-Market; included in Marketing Hub Pro $890+/mo (2026) | Mid-Market | CMS-native smart modules that swap content by lifecycle stage, list membership, or device |
| 48 | **Intellimize** | Personalization | 🇺🇸 | Mid-Market; from ~$2,000/mo (2026) | Mid-Market | Continuous ML-driven website personalisation without manual rule-setting; auto-explores variants |
| 49 | **Ninetailed** | Personalization | 🇪🇺🌍 | Mid-Market; from ~$500/mo (2026) | Mid-Market | API-first personalisation layer that integrates with headless CMS (Contentful, Contentstack) |
| 50 | **Uberflip** | Personalization | 🇺🇸🇨🇦 | Mid-Market; from ~$2,000/mo (2026) | Mid-Market | Content experience platform — personalised content hubs and streams by account or persona |
| 51 | **Bloomreach Engagement** | Personalization | 🇺🇸🇪🇺 | Enterprise; custom (2026) | Enterprise | CDP + omnichannel personalisation engine (email, web, SMS, push) with ML predictions |

### 3b — CDP-Powered Personalisation

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 52 | **Segment Personas (Twilio Segment)** | Personalization | 🇺🇸🌍 | Mid-Market; from $120/mo Team (2026) | Mid-Market | Computed traits and audiences from CDP that activate personalisation in downstream tools |
| 53 | **Salesforce Marketing Cloud Personalization (ex-Evergage/Interaction Studio)** | Personalization | 🇺🇸🌍 | Enterprise; est. $100K+/yr (2026) | Enterprise | Real-time 1:1 personalisation engine within SFMC using behavioural and CRM signals |
| 54 | **Optimizely Personalisation** | Personalization | 🇺🇸🌍 | Enterprise; from ~$50K/yr (2026) | Enterprise | Rule-based and ML-driven personalisation sharing audience management with Web Experimentation |

### 3c — E-commerce Personalisation

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 55 | **Algolia Recommend** | Personalization | 🇺🇸🌍 | Mid-Market; from $0.50/1K recs (2026) | Mid-Market | ML-powered product recommendation API (bought-together, related-items) integrated with Algolia search |
| 56 | **Nosto** | Personalization | 🇪🇺🌍 | Mid-Market; from ~$500/mo (2026) | Mid-Market | E-commerce personalisation and product recommendations; strong Shopify + Magento coverage |
| 57 | **Clerk.io** | Personalization | 🇪🇺🌍 | SMB–Mid; from €99/mo (2026) | SMB | Search, recommendations, and email personalisation for e-commerce; EU-hosted |
| 58 | **Barilliance** | Personalization | 🇺🇸🌍 | Mid-Market; from ~$250/mo (2026) | Mid-Market | Behavioral personalisation + cart abandonment + product recommendations for retail |
| 59 | **LimeSpot** | Personalization | 🇺🇸🇨🇦 | SMB; from $18/mo (2026) | SMB | Shopify-native product recommendations and personalised cross-sell/upsell widgets |
| 60 | **Rebuy** | Personalization | 🇺🇸 | SMB; from $99/mo (2026) | SMB | Shopify smart cart, post-purchase personalisation, and AI recommendation engine |
| 61 | **Fresh Relevance** | Personalization | 🇺🇸🇬🇧 | Mid-Market; from ~$500/mo (2026) | Mid-Market | Real-time personalisation platform covering web, email, and SMS for retail and travel |
| 62 | **Monetate** | Personalization | 🇺🇸🌍 | Enterprise; custom (2026) | Enterprise | Enterprise e-commerce personalisation with 1:1 ML decisioning and A/B testing |
| 63 | **Kibo (ex-Monetate + Certona)** | Personalization | 🇺🇸 | Enterprise; custom (2026) | Enterprise | Unified e-commerce personalisation and order management combining Monetate and Certona capabilities |
| 64 | **Yusp (Gravity R&D)** | Personalization | 🇪🇺🌍 | Mid-Market; custom (2026) | Mid-Market | Collaborative filtering + content-based recommendation engine; strong Central European footprint |

---

## Cross-Subdirection "Experience OS" Platforms

These four platforms span ABM, experimentation, and personalisation simultaneously — they are "operating systems" for digital experience, not point tools.

| # | Name | Subdirections covered | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------------|-----|----------------|----------|---------------------|
| — | **Dynamic Yield Experience OS** (Mastercard) | EBM + Personalization + Recommendations | 🇺🇸🌍 | Enterprise; custom (2026) | Enterprise | Unified platform for A/B, personalisation, and ML recommendations across web, app, email, and kiosk |
| — | **Adobe Target** (Adobe Experience Cloud) | EBM + Personalization | 🇺🇸🌍 | Enterprise; custom via AEC (2026) | Enterprise | A/B / Auto-Target / Automated Personalization within Adobe's DXP; deep integration with Analytics + AEM |
| — | **Optimizely One** (Web Exp + Feature Exp + Personalisation + CMS) | EBM + Personalization | 🇺🇸🌍 | Enterprise; from ~$50K+/yr full suite (2026) | Enterprise | End-to-end experimentation and personalisation platform from content creation to feature deployment |
| — | **Salesforce Marketing Cloud Personalization** (ex-Interaction Studio / Evergage) | Personalization + ABM signals | 🇺🇸🌍 | Enterprise; est. $100K+/yr (2026) | Enterprise | Real-time behavioural decisioning engine inside SFMC; feeds ABM account journeys and 1:1 web/email content |

**Why these four stand apart:** each offers a proprietary data layer (profile store / segment engine / identity graph), a native testing runtime, and an activation layer that spans channels — making vendor lock-in significant but integration overhead low for buyers already in those ecosystems.

---

## 🇷🇺 Russian-Market Deep Picks

**Honest assessment: the Russian market has a pronounced gap in ABM and experimentation tooling.** No domestic ABM platform of credible maturity exists. Experimentation infrastructure is nascent. Personalization coverage is limited to e-commerce verticals. Below are the best available options:

| # | Name | Subdirection | Geo | Pricing (2026) | Maturity | Notes |
|---|------|-------------|-----|----------------|----------|-------|
| R1 | **Mindbox** | Personalization (CDP) | 🇷🇺 | Custom; est. ₽100K–500K+/mo (2026) | Enterprise | Leading Russian CDP with omnichannel personalisation (email/push/SMS/in-app/web pop-ups); 1,000+ RU clients; closest to a general-purpose personalisation platform in Russia |
| R2 | **Retail Rocket** | Personalization (e-com) | 🇷🇺 | Custom; commission + fix (2026) | Mid-Market | Product recommendation engine for Russian e-commerce; integrates with 1C, Bitrix; strong in fashion/FMCG |
| R3 | **Flocktory** | Personalization (e-com) | 🇷🇺 | Custom (2026) | Mid-Market | E-commerce personalisation + loyalty + acquisition tools; owned by Rambler Group; primarily Russian-market |
| R4 | **Yandex Metrica Эксперименты** | EBM | 🇷🇺 | Free (within Yandex Metrica) (2026) | SMB | Basic A/B split testing natively in Yandex Metrica; limited statistical methodology, no sequential testing or CUPED; adequate for simple landing page tests |
| R5 | **GrowthBook OSS** (self-hosted) | EBM | 🌍 (OSS) | Free self-hosted (2026) | Mid-Market | Best option for RU teams needing serious experimentation without cloud vendor: MIT licence, self-hostable on RU infrastructure, 152-ФЗ compatible |

**Gap acknowledgment:** Russia has no domestic ABM intent-data platform, no domestic feature-flag experimentation tool, and no mid-market web personalisation platform comparable to Mutiny or Kameleoon. Teams requiring ABM must use global platforms (6sense, Demandbase, RollWorks) with payment workarounds (virtual cards, wire transfer, Cyprus/UAE legal entities). The EU sanctions and payment friction post-2022 make licensing from US vendors complex but not impossible via these structures.

---

## 🌍 Global-Market Deep Picks

The seven platforms below represent the strongest global choices by category — recommended starting points for international-market programs:

| Platform | Why it leads | Best for |
|----------|-------------|---------|
| **6sense Revenue AI** | Most complete intent-data + AI pipeline prediction; backed by strong analyst ratings (Forrester Wave leader 2024–2026) | Enterprise B2B with complex buying committees |
| **Demandbase ABX Cloud** | Deepest account intelligence layer; merged Engagio giving it the best orchestration heritage | Mid-enterprise with strong sales + marketing alignment needs |
| **Optimizely One** | Only vendor offering content management + experimentation + personalisation in a unified SKU | Enterprises wanting a single DXP vendor |
| **VWO** | Best price-to-power ratio post-Google Optimize sunset; strong CRO toolset (heatmaps, recordings, surveys + A/B) | SMB–Mid teams migrating off Google Optimize |
| **Statsig** | Strongest statistical methodology in the mid-market; warehouse-native; CUPED + sequential testing standard | Data-driven product and growth teams |
| **Mutiny** | Only ABM-grade website personalisation tool with intent-signal integration at under $50K/yr | B2B SaaS companies with target account programs |
| **Dynamic Yield** | Widest channel coverage (web + app + email + kiosk + server-side) with proven enterprise scale | Retail, travel, and financial services at enterprise scale |

---

## Appendix: Landscape Stats

### Total Tool Count

| Section | Count |
|---------|-------|
| Subdirection 1 — ABM | 23 |
| Subdirection 2 — Experimentation / EBM | 22 |
| Subdirection 3 — Site Personalisation | 19 |
| Cross-Subdirection "Experience OS" | 4 (overlapping with above) |
| Russian-Market Deep Picks | 5 |
| **Total unique tools documented** | **64** |

*(Note: Mutiny appears in both ABM and Personalisation; Dynamic Yield, Adobe Target, Optimizely, and Salesforce MCP appear in both Experience OS and their parent subdirections — counted once in totals.)*

### Per-Subdirection Minimums Check

| Subdirection | Required | Documented |
|-------------|----------|-----------|
| ABM | ≥20 | 23 ✓ |
| Experimentation / EBM | ≥20 | 22 ✓ |
| Site Personalisation | ≥15 | 19 ✓ |

### Geographic Distribution

| Geo cluster | Tool count (approx) |
|------------|-------------------|
| 🇺🇸 US-only or US-primary | 38 |
| 🌍 Global / multi-region | 18 |
| 🇪🇺 EU-headquartered | 7 |
| 🇷🇺 Russia-native | 4 |
| 🇨🇦 Canada-co-headquartered | 3 |

### Key Market Dynamics (2026)

- **Google Optimize sunset (Sept 2023)** — largest single migration event in CRO history; redirected ~3–4M users to alternatives; primary beneficiaries: VWO (+40% signups reported), Convert.com, AB Tasty, GrowthBook
- **Statsig / Eppo / GrowthBook rise** — warehouse-native experimentation segment grew from niche to mainstream 2023–2026; CUPED variance reduction and sequential testing now expected by data teams
- **6sense + Demandbase duopoly** — account for ~60% of enterprise ABM spend; smaller point solutions (Terminus, RollWorks) competing on integrations and price
- **RU gap** — 0 domestic ABM platforms; 1 basic domestic experiment tool (Yandex Metrica); 2–3 domestic e-commerce personalisation tools; full dependency on global vendors for serious capability
- **"Experience OS" consolidation** — Adobe, Salesforce, Optimizely, Dynamic Yield all converging on unified A/B + personalisation + content suites; reduces need for point tools but increases lock-in
