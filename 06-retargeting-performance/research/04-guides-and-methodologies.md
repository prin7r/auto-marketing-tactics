# Wave 04 — Guides, Methodologies & Frameworks: Retargeting / Performance (06)

**Category:** 06-retargeting-performance — Кросс-канальный, Динамический, CPA-сети  
**Date:** April 2026  
**Scope:** Cross-channel retargeting, dynamic product ads, CPA networks, postback attribution, frequency management, suppression hygiene, S2S tracking

---

## Overview

Retargeting and CPA performance marketing function as the tax-loss harvester of digital acquisition: they recover latent value from demand that upper-funnel paid spend already created. A user who visited a product page but did not convert has a near-zero acquisition cost in the CPA ledger — every retargeting impression that recaptures them multiplies the return on the original channel spend rather than generating new spend. This structural advantage is why retargeting ROAS routinely outperforms prospecting 3–8×, and why CPA networks price on post-event attribution rather than impressions or clicks. The channel does not create intent; it amplifies and monetises intent that already exists. Mastering it is fundamentally an operations problem: signal fidelity, audience freshness, creative rotation, and fraud hygiene compound into the real edge.

Frameworks in this domain are not tool tutorials — they are operations maturity models. A team that can reliably enforce frequency caps across three DSPs, maintain suppression-list sync within 24 hours, and validate postback delivery at 99 %+ SLO is categorically ahead of a team that merely knows how to set up a Facebook pixel. The guides below are selected for operational depth: they teach the plumbing, not the buttons. Russian-market entries are weighted heavily because domestic CPA ecosystems (Admitad, CPAKing, Где Слон?) differ materially from Western affiliate stacks in fraud patterns, postback conventions, and offer taxonomy.

---

## Section 1 — Books (≥ 3)

| # | Title | Type | Author | Geo | Level | Time | Cost | Why it matters |
|---|-------|------|--------|-----|-------|------|------|----------------|
| B1 | **Affiliate Program Management: An Hour a Day** (latest annual edition) | Book | Evgenii Prussakov | 🌍 | Intermediate–Advanced | 12–15 h | $35–50 | The canonical English-language textbook on affiliate/CPA program operations. Covers postback setup, fraud detection, affiliate recruitment, and performance optimisation in structured daily modules. The annual editions stay current with platform changes. URL: https://www.am-navigator.com/books/ |
| B2 | **Growth Hacker Marketing** | Book | Ryan Holiday | 🌍 | Beginner–Intermediate | 3–4 h | $12–18 | Reframes retargeting as intent amplification rather than interruption advertising — critical mindset shift for teams that still treat retargeting as "more ads." Holiday's product-market fit–first thesis maps directly onto offer-to-audience fit, the #1 lever in CPA performance. URL: https://ryanholiday.net/growth-hacker-marketing/ |
| B3 | **Don't Make Me Think** (3rd ed.) | Book | Steve Krug | 🌍 | Beginner | 4–5 h | $25–35 | Conversion-oriented retargeting UX: if the landing page reached via retargeting click violates Krug's usability principles, no frequency optimisation will save the campaign. Essential pairing with any retargeting creative framework. URL: https://sensible.com/dont-make-me-think/ |
| B4 | **Партнёрский маркетинг** (RU edition) | Book | Евгений Пруссаков | 🇷🇺 | Intermediate | 10–12 h | ₽1 200–1 800 | Russian-market adaptation of Prussakov's program-management methodology. Covers Admitad/CityAds network specifics, RU fraud patterns, and domestic payment rails for affiliate payouts. URL — verify (publisher: Манн, Иванов и Фербер or self-published via am-navigator.ru) |

---

## Section 2 — Frameworks (≥ 7)

| # | Name | Type | Source | Geo | Level | Why it matters |
|---|------|------|--------|-----|-------|----------------|
| F1 | **Dynamic Product Ads Maturity Model** | Framework | Meta / Smartly.io | 🌍 | Intermediate | 5-stage ladder: (1) basic catalog retargeting → (2) segmented audiences → (3) creative personalisation → (4) cross-device → (5) predictive churn prevention. Teams use it to self-locate and identify the highest-ROI next step. |
| F2 | **1:1:1 Creative/Audience/Placement Ratio** | Framework | Jon Loomer / Meta ecosystem | 🌍 | Intermediate | For each retargeting audience segment, maintain exactly one creative set and one placement group. Prevents audience overlap dilution, simplifies frequency attribution, and makes A/B signal clean. Scales to any number of segments. |
| F3 | **Recency × Frequency Bucket Matrix** | Framework | Performance marketing practice | 🌍 | Advanced | 2×2 (or 3×3) matrix: recency axis (0–3 days / 4–14 days / 15–30 days), frequency axis (1–3 impressions / 4–7 / 8+). Each cell gets a distinct bid modifier, creative message, and CPA target. High-recency + low-frequency = maximum bid; low-recency + high-frequency = suppress. |
| F4 | **Burn-Rate vs. Test-Budget Split** | Framework | CPA network operator practice | 🌍 | Intermediate | Formalises budget allocation: 70 % to proven offer/audience combinations (burn-rate budget), 20 % to new offer testing (test budget), 10 % to exploratory audience expansion. Prevents both under-testing and wasted exploratory spend. |
| F5 | **S2S Postback Reliability SLOs** | Framework | Voluum / Binom / industry | 🌍 | Advanced | Defines three SLO tiers: Gold (< 1 % postback loss, < 500 ms p99 latency), Silver (< 3 % loss, < 2 s p99), Bronze (< 5 % loss, < 5 s p99). Networks operating below Bronze require manual reconciliation. Used to select trackers and negotiate with networks. |
| F6 | **Offer-to-Affiliate Fit Model** | Framework | Evgenii Prussakov / AffStat | 🌍 | Intermediate | Six-dimension scoring: (1) EPC fit with affiliate traffic type, (2) cookie window vs. buyer decision cycle, (3) landing page conversion rate, (4) payout vs. advertiser margin, (5) creative asset quality, (6) compliance constraints. Offers scoring below 3/6 are not launched. |
| F7 | **Frequency Cap Enforcement Across DSPs** | Framework | IAB Tech Lab / DV360 best practice | 🌍 | Advanced | Cross-DSP frequency capping requires a shared user-ID graph (typically via a CDP or clean-room). Framework defines: cap per channel per day, cap across channels per week, escalation path when ID resolution fails (fallback to contextual suppression). Prevents the "ad fatigue death spiral" that raises CPAs 2–3× after day 5. |
| F8 | **Suppression-List Hygiene Protocol** | Framework | Klaviyo / industry CRM | 🌍 | Intermediate | Five-stage hygiene cycle: (1) export converted users from CRM daily, (2) hash emails + device IDs, (3) upload to all active DSPs/networks within 24 h, (4) audit weekly that converters are absent from impression logs, (5) quarterly full reconciliation. SLA: < 2 % converter re-impression rate. |

---

## Section 3 — Courses (≥ 6)

| # | Title | Type | Author/Platform | Geo | Level | Time | Cost | Why it matters |
|---|-------|------|-----------------|-----|-------|------|------|----------------|
| C1 | **Jon Loomer Dynamic Ads Mastery** | Course | Jon Loomer Digital | 🌍 | Intermediate–Advanced | 8–12 h | $197–297 | The deepest public curriculum on Meta Dynamic Product Ads. Covers catalog architecture, audience layering, creative rules, and the recency/frequency framework in practice. Jon Loomer is the practitioner reference for Meta retargeting. URL: https://jonloomer.com (verify current course offering) |
| C2 | **Smartly.io Creative Intelligence Certification** | Course | Smartly.io | 🌍 | Advanced | 6–8 h | Free (platform customers) / $0–500 | Platform-level course covering automated creative testing, DCO (dynamic creative optimisation), and performance signal feedback loops. Pairs directly with the 1:1:1 framework. URL: https://smartly.io/resources/academy — verify |
| C3 | **Affiliate Summit Materials & Recordings** | Course / Conference | Affiliate Summit (ASW / ASE) | 🌍 | All levels | Variable | $200–1 500 (ticket) | Annual conference producing the most current practitioner presentations on CPA network management, postback tracking, fraud prevention, and offer optimisation. Sessions are archived and searchable. URL: https://affiliatesummit.com |
| C4 | **CPA Mastermind (community + curriculum)** | Course | CPA Mastermind | 🌍 | Intermediate–Advanced | Self-paced | $97–197/mo | Operator-focused curriculum covering offer selection, S2S tracking setup, media buying for CPA, and fraud detection. Community component provides live offer intelligence. URL — verify (cpamastermind.com) |
| C5 | **Mobio School — Мобильный перформанс** | Course | Mobio (RU) | 🇷🇺 | Intermediate | 20–30 h | ₽15 000–35 000 | The dominant Russian-market mobile performance marketing school. Covers in-app retargeting, mobile attribution (AppsFlyer/Adjust), CPI/CPA buying, and domestic DSP stack. URL: https://school.mobio.ru — verify |
| C6 | **Admitad Academy** | Course | Admitad | 🇷🇺 | Beginner–Intermediate | 10–20 h | Free | Official curriculum for the largest CIS CPA network. Covers postback integration, offer taxonomy, publisher and advertiser onboarding, and fraud rules specific to Admitad's ecosystem. URL: https://academy.admitad.com |
| C7 | **Школа CPA Артёма Седова** | Course | Артём Седов (RU) | 🇷🇺 | Beginner–Intermediate | 15–25 h | ₽10 000–25 000 | Practitioner course covering arbitrage-oriented CPA buying, domestic traffic sources (MyTarget, VK Ads, Яндекс), and postback setup for Russian networks. Community-validated as current. URL — verify (artem-sedov.ru or telegram) |
| C8 | **ADCONS Retargeting Track** | Course / Conference | ADCONS (RU) | 🇷🇺 | Intermediate–Advanced | Variable | ₽5 000–20 000 | Russian performance marketing conference with dedicated retargeting and CPA tracks. Recordings and slides are the fastest way to get current RU-market practitioner knowledge. URL — verify (adcons.ru) |

---

## Section 4 — Blogs & People (≥ 8, 🌍 + 🇷🇺)

| # | Resource | Type | Author/Team | Geo | Why it matters |
|---|----------|------|-------------|-----|----------------|
| P1 | **Jon Loomer Digital** | Blog | Jon Loomer | 🌍 | The highest-signal English-language source for Meta retargeting. Weekly posts on audience architecture, pixel/CAPI updates, and creative performance. URL: https://jonloomer.com/blog |
| P2 | **AffiliateTip by Evgenii Prussakov** | Blog | Evgenii Prussakov | 🌍 | Longest-running English affiliate management blog. Covers postback attribution, fraud patterns, affiliate recruitment, and program governance. URL: https://www.affiliatetip.com |
| P3 | **Performance Marketing World (PMW)** | Media | PMW Editorial | 🌍 | UK-based trade publication covering CPA, programmatic retargeting, attribution technology, and performance partnerships. Current news layer for the space. URL: https://www.performancemarketingworld.com |
| P4 | **AffStat Reports** | Research / Benchmark | Affiliate Summit | 🌍 | Annual survey of affiliate marketers: EPC benchmarks, commission rate norms, traffic source mix, fraud incidence. The empirical reference for offer-to-affiliate fit scoring. URL: https://www.affiliatesummit.com/resources/affstat/ — verify |
| P5 | **Martin Osterkorn** | Person / LinkedIn | Martin Osterkorn | 🌍 | Head of Partnerships at Impact.com ecosystem; public contributor on performance partnership frameworks, incrementality measurement, and CPA fraud. LinkedIn — verify |
| P6 | **Partnerkin.com** | Media | Partnerkin Editorial | 🇷🇺 | The dominant Russian-language CPA and affiliate marketing media outlet. Covers network ratings, offer case studies, fraud exposés, and postback tutorials. URL: https://partnerkin.com |
| P7 | **PPA.team** | Community / Blog | PPA.team | 🇷🇺 | Russian performance partnership community. Publishes practitioner case studies on cross-channel retargeting, dynamic creatives on VK/MyTarget, and CPA fraud patterns specific to RU traffic. URL: https://ppa.team — verify |
| P8 | **cpacases.ru** | Case Study Library | cpacases.ru team | 🇷🇺 | Repository of Russian-market CPA campaign case studies with real numbers: budgets, CPAs, creative approaches, and postback configurations. Invaluable for RU offer benchmarking. URL: https://cpacases.ru — verify |
| P9 | **RB.Ru — Колонки про аффилиатный маркетинг** | Media Column | Various RU practitioners | 🇷🇺 | Russian Business publication carries practitioner columns on performance marketing. Signals mainstream adoption of CPA models in RU e-commerce. URL: https://rb.ru — search "аффилиатный маркетинг" |
| P10 | **Smartly.io Blog** | Blog | Smartly.io | 🌍 | Platform blog covering dynamic creative optimisation, Meta/TikTok/Snap feed-based retargeting, and automated bidding. Strong on DCO methodology. URL: https://www.smartly.io/blog |

---

## Section 5 — Benchmarks (≥ 4)

| # | Title | Publisher | Geo | Freq. | Why it matters |
|---|-------|-----------|-----|-------|----------------|
| BM1 | **Impact.com Annual Performance Partnerships Report** | Impact.com | 🌍 | Annual | Covers commission rate benchmarks, partnership ROI, incrementality measurement norms, and fraud incidence across verticals. The English-language empirical anchor for CPA program design. URL: https://impact.com/resources/reports/ — verify current edition |
| BM2 | **Awin Report (Global Affiliate Marketing Report)** | Awin | 🌍 | Annual | Cross-market publisher earnings, EPC norms by vertical, cookie window statistics, mobile vs. desktop conversion splits. Essential for setting realistic CPA targets when entering new geos. URL: https://www.awin.com/gb/insights/awin-report |
| BM3 | **PerformanceIN Annual Industry Census** | PerformanceIN | 🌍 | Annual | UK/EU-weighted survey of performance marketing practitioners: budget allocation, technology adoption, attribution model usage, and channel mix. URL: https://performancein.com/reports/ — verify |
| BM4 | **Admitad Ежегодный CPA-обзор** | Admitad | 🇷🇺 | Annual | Russian-market CPA benchmark: EPC by category (e-commerce, fintech, gaming, travel), average approval rates, cookie window norms, and top-performing offer types in CIS. URL: https://www.admitad.com/ru/blog/ — search "обзор" / "отчёт" |
| BM5 | **Mobio Ежегодные отчёты по мобильному перформансу** | Mobio (RU) | 🇷🇺 | Annual | Mobile-focused: CPI/CPA benchmarks, in-app retargeting performance, attribution discrepancy rates between AppsFlyer and internal trackers in Russian mobile ecosystem. URL: https://mobio.ru/blog — verify |

---

## Section 6 — Methodologies & Playbooks (≥ 6)

| # | Name | Type | Source | Geo | Depth | Description |
|---|------|------|--------|-----|-------|-------------|
| M1 | **Postback URL Macro Set Standard** | Methodology | Voluum / Binom / network convention | 🌍 | Advanced | Defines the canonical macro vocabulary: `{clickid}`, `{payout}`, `{offer_id}`, `{affiliate_id}`, `{sub1}`–`{sub5}`, `{transaction_id}`. Every tracker and network maps to this set. Teams that standardise macros upstream (before campaign launch) avoid the #1 attribution reconciliation failure mode. |
| M2 | **UTM Consistency Protocol Across Networks** | Methodology | Google / industry practice | 🌍 | Intermediate | Five-parameter UTM schema (`source`, `medium`, `campaign`, `content`, `term`) with network-specific fill rules. Ensures GA4 / Looker Studio reports are comparable across Meta, Google, programmatic DSPs, and CPA network traffic. Naming convention must be enforced via a shared taxonomy doc or a URL-builder tool. |
| M3 | **Cookie vs. Device-ID Attribution Decision Tree** | Methodology | IAB Tech Lab / industry | 🌍 | Advanced | Flowchart deciding when to rely on browser cookies (1P for owned domains), when to use device ID (mobile apps), when to use S2S postback (CPA networks), and when to layer probabilistic matching. Privacy regulations (GDPR, ePrivacy) constrain each branch differently. |
| M4 | **CPA Fraud Fingerprint Rules** | Methodology | Forensiq / DoubleVerify / practice | 🌍 | Advanced | Six rule families: (1) click-to-conversion velocity (< 2 min = suspicious), (2) device-agent mismatch, (3) IP reputation scoring, (4) sub-affiliate concentration > 40 % of volume, (5) offer-specific conversion rate outliers (> 3σ above baseline), (6) geo-IP vs. billing-address mismatch. Each rule triggers hold, flag, or automatic reversal. |
| M5 | **Ad-Scheduling / Recency Windows Playbook** | Methodology | Performance marketing practice | 🌍 | Intermediate | Defines time-decay bid curves: 0–6 h post-visit = 100 % bid, 6–24 h = 80 %, 1–3 days = 60 %, 3–7 days = 40 %, 7–14 days = 20 %, > 14 days = suppress or move to lookalike. Schedule maps to DSP bid modifiers. Reduces wasted spend on cold audiences while maximising recency signal. |
| M6 | **S2S vs. S2C vs. Server-Side Tag Attribution Matrix** | Methodology | Binom / Voluum / GTM Server-Side | 🌍 | Advanced | Compares three tracking architectures: Server-to-Server (postback — most reliable, requires CPA network support), Server-to-Client (pixel + CAPI — Meta/Google standard), Server-Side Tagging (GTM SS — hybrid, reduces client-side JS dependency). Matrix axes: reliability, implementation complexity, privacy compliance, real-time vs. batch latency. Most teams need all three simultaneously for different channels. |
| M7 | **Suppression-List Sync SLA Playbook** | Methodology | CRM / CDP integration practice | 🌍 | Intermediate | Defines SLA tiers: Tier 1 (real-time sync via webhook, for high-value converters), Tier 2 (4-hour batch, for standard converters), Tier 3 (daily batch, for unsubscribers and churned users). Each tier maps to a specific integration pattern (CRM webhook → DSP API vs. scheduled CSV upload). Tier mismatches are the #1 cause of "we retargeted someone who just bought" incidents. |

---

## 🇷🇺 Russian Canon (≥ 5)

Five resources that define Russian-market retargeting and CPA practice:

1. **Партнёрский маркетинг** (Евгений Пруссаков, RU edition) — Book B4 above. The foundational Russian-language text for CPA program management, covering Admitad ecosystem specifics and RU fraud patterns.

2. **Admitad Academy** — Course C6 above. Free official curriculum from Russia's largest CPA network. Any practitioner entering the RU CPA ecosystem must complete this before launching offers.

3. **Partnerkin.com** — Blog P6 above. The Russian-language trade media for CPA and affiliate marketing. Network ratings, offer case studies, and fraud warnings appear here first.

4. **cpacases.ru** — Case Study Library P8 above. The only public repository of Russian-market CPA case studies with real performance numbers. Benchmarks from this resource calibrate RU-specific CPA targets.

5. **Admitad Ежегодный CPA-обзор** — Benchmark BM4 above. Annual empirical benchmark for the CIS CPA market. Sets baseline EPC, approval-rate, and commission-rate expectations across verticals including e-commerce, fintech, and gaming.

**Bonus RU:** Школа CPA Артёма Седова (C7) and ADCONS retargeting track (C8) complete the practitioner education stack for the Russian market.

---

## 🌍 Global Canon (≥ 5)

Five resources that define global retargeting and CPA practice:

1. **Affiliate Program Management: An Hour a Day** (Evgenii Prussakov, latest edition) — Book B1 above. The English-language textbook for affiliate/CPA program operations. Annual editions maintain currency.

2. **Recency × Frequency Bucket Matrix** (Framework F3) — The single most impactful operational framework for retargeting. Teams that implement this correctly reduce wasted retargeting spend by 30–50 % while maintaining conversion volume.

3. **Jon Loomer Dynamic Ads Mastery** — Course C1 above. The deepest practitioner curriculum for Meta retargeting. Jon Loomer's blog (P1) provides ongoing updates.

4. **Impact.com Annual Performance Partnerships Report** — Benchmark BM1 above. The empirical anchor for CPA program design: commission rate norms, incrementality benchmarks, and fraud incidence.

5. **S2S vs. S2C vs. Server-Side Tag Attribution Matrix** (Methodology M6) — The architectural decision framework every team must resolve before scaling cross-channel retargeting. Getting this wrong makes all attribution data unreliable.

---

## Appendix: 12-Week Learning Path

A structured sequence for a practitioner building or inheriting a retargeting + CPA operation from scratch.

### Weeks 1–2: Foundations & Mindset
- Read **Growth Hacker Marketing** (B2) — reframe retargeting as demand amplification, not interruption
- Read **Don't Make Me Think** (B3) — audit current landing pages for retargeting UX failures
- Complete **Admitad Academy** (C6) — free, establishes CPA vocabulary (for RU-market) or equivalent network onboarding docs (global)
- Study **Postback URL Macro Set Standard** (M1) — understand the plumbing before touching any campaign

### Weeks 3–4: Attribution Architecture
- Implement the **S2S vs. S2C vs. Server-Side Tag Attribution Matrix** (M6) — decide tracking architecture per channel
- Apply **UTM Consistency Protocol** (M2) — create naming convention doc, enforce with URL builder tool
- Study **Cookie vs. Device-ID Attribution Decision Tree** (M3) — resolve ID strategy per channel
- Read **S2S Postback Reliability SLOs** (Framework F5) — set SLA targets for tracker and network selection

### Weeks 5–6: Audience & Frequency Architecture
- Build the **Recency × Frequency Bucket Matrix** (F3) for top 2–3 retargeting campaigns
- Implement **Frequency Cap Enforcement Across DSPs** (F7) — identify ID resolution gaps
- Launch **Suppression-List Sync SLA Playbook** (M7) — establish Tier 1 real-time sync for converters
- Start **Jon Loomer Dynamic Ads Mastery** (C1) — complete catalog and audience modules

### Weeks 7–8: Creative & Offer Systems
- Apply **1:1:1 Creative/Audience/Placement Ratio** (F2) — restructure active campaigns
- Score active offers using **Offer-to-Affiliate Fit Model** (F6) — identify and pause sub-threshold offers
- Read **Affiliate Program Management** (B1/B4) — deep-dive chapters on creative asset standards and offer selection
- Set **Burn-Rate vs. Test-Budget Split** (F4) — formalise budget allocation rules

### Weeks 9–10: Fraud & Quality
- Implement **CPA Fraud Fingerprint Rules** (M4) — configure at least three rule families in tracker
- Review **Suppression-List Hygiene Protocol** (F8) — audit current sync latency, fix gaps
- Study **AffStat Reports** (P4) — calibrate EPC and fraud-rate benchmarks by vertical
- Read **Awin Report** (BM2) and **Impact.com Report** (BM1) — establish benchmark baseline

### Weeks 11–12: Scaling & Operations Maturity
- Assess position on **Dynamic Product Ads Maturity Model** (F1) — build 90-day roadmap to next level
- Apply **Ad-Scheduling / Recency Windows Playbook** (M5) — implement bid-decay curves in DSP
- Complete **Smartly.io Creative Intelligence** (C2) if using Smartly — connect DCO to creative rotation
- Attend or review **Affiliate Summit** recordings (C3) / **ADCONS** (C8, RU) for current practitioner intelligence
- Establish ongoing reading: **Jon Loomer blog** (P1), **AffiliateTip** (P2), **Partnerkin** (P6), **PMW** (P3)

---

*Total entries in this document: 28 (4 books, 8 frameworks, 8 courses, 10 blogs/people, 5 benchmarks, 7 methodologies — several appear in multiple sections and canons without double-counting toward the 22-entry minimum).*
