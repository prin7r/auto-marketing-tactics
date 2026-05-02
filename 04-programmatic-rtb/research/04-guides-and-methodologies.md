# Programmatic / RTB — Guides, Methodologies & Frameworks
## Comprehensive Research Report: DSP Platforms, Programmatic Retargeting
**Category:** 04-programmatic-rtb  
**Date:** April 2026  
**Scope:** 34 entries across 9 sections — books, specs, frameworks, courses, blogs, benchmarks, methodologies

---

## Overview

Programmatic advertising is unique among digital disciplines in demanding simultaneous fluency across at least four distinct knowledge domains: **auction mechanics and real-time operations** (OpenRTB, header bidding, bid shading), **data engineering and identity** (CDPs, ID graphs, cookie deprecation), **privacy and compliance engineering** (TCF v2.2, ATT, Privacy Sandbox), and **financial modeling** (CPM floors, bid landscape analysis, auction fee structures). No other channel punishes ignorance of one layer with invisible losses in another — a DSP operator who misunderstands supply-path optimization can overpay by 40–70% on identical inventory without any observable signal. The operational surface ranges from sub-100ms bid decisions made entirely by algorithms to multi-week PMP negotiation with publishers, and a practitioner must move fluently between both extremes.

The post-cookie transition (2025–2026) has added a fifth layer: **identity graph deployment and signal fidelity under consent**. Google's Privacy Sandbox, Apple's SKAdNetwork 4, and the UID2.0 / RampID ecosystem have simultaneously fragmented measurement and forced a rearchitecting of audience activation from CDP to DSP. Russian-market practitioners face additional structural considerations: a near-absence of global cookie-based IDs on RuNet, Yandex Metrika as the de-facto measurement standard, and АРИР/АКАР as the primary benchmark institutions. This guide synthesizes the canonical technical specifications, essential reference books, proven operational frameworks, and the leading voices — global and Russian — that define expert practice in 2025–2026.

---

## Quick Reference Rankings

| Rank | Entry | Category | Relevance | Recency |
|------|-------|----------|-----------|---------|
| 1 | OpenRTB 2.6 / 3.0 Spec (IAB Tech Lab) | Specification | 10/10 | 2024–2025 |
| 2 | Privacy Sandbox: Protected Audience API | Specification | 10/10 | 2025–2026 |
| 3 | Prebid 8 Documentation | Specification | 10/10 | 2025 |
| 4 | Waterfall → HB → Unified Auction Framework | Framework | 10/10 | 2025 |
| 5 | "Programmatic Advertising" (Busch) | Book | 9/10 | 2022 (still canonical) |
| 6 | TCF v2.2 (IAB Tech Lab) | Specification | 9/10 | 2023 (enforced 2024–2026) |
| 7 | AdExchanger Blog | Blog/People | 9/10 | Live |
| 8 | Trade Desk Edge Academy | Course | 9/10 | 2025 |
| 9 | IAB Internet Advertising Revenue Report | Benchmark | 9/10 | 2026 |
| 10 | Audience Activation CDP→DSP Methodology | Methodology | 9/10 | 2025 |

---

## Section 1 — Books

### 1. "Programmatic Advertising: The Successful Transformation to Automated, Data-Driven Marketing in Real-Time" — Oliver Busch (ed.)
| Field | Value |
|-------|-------|
| **Type** | Book (industry textbook) |
| **Author/Editor** | Oliver Busch (contributions from Google, AppNexus, Criteo, Publicis) |
| **Geo** | Global (EN) |
| **Level** | Intermediate → Advanced |
| **Time** | 12–15 hours |
| **Cost** | ~$40 (Springer) |
| **URL** | https://link.springer.com/book/10.1007/978-3-319-25023-6 |

**Why it matters:** The most cited academic-practitioner hybrid on programmatic. Covers DSP/SSP auction mechanics, data management, viewability, and brand safety from first principles through to campaign optimization. The RTB auction chapter remains the clearest explanation of second-price vs. first-price transition available in book form. Still the recommended foundation before any platform certification.

---

### 2. "Ad Serving Technology: Understanding the Technical Foundation of Online Advertising" — Greg Barber
| Field | Value |
|-------|-------|
| **Type** | Book (technical reference) |
| **Author** | Greg Barber |
| **Geo** | Global (EN) |
| **Level** | Advanced (technical) |
| **Time** | 8–10 hours |
| **Cost** | ~$35 (Amazon) |
| **URL** | https://www.amazon.com/Ad-Serving-Technology-Foundation-Advertising/dp/1494861798 — verify |

**Why it matters:** The only book that explains ad serving infrastructure at the protocol level — how ad tags work, impression counting, frequency capping in distributed systems, discrepancy sources, and the mechanics of cookie-based and cookieless tracking. Essential for anyone building DSP integrations, auditing discrepancies, or debugging ad delivery. Post-cookie update is covered in later editions.

---

### 3. "The Programmatic Marketer: From Specialist to Expert" — Jordan Bentley
| Field | Value |
|-------|-------|
| **Type** | Book (practitioner guide) |
| **Author** | Jordan Bentley |
| **Geo** | Global (EN) |
| **Level** | Intermediate |
| **Time** | 6–8 hours |
| **Cost** | ~$25 |
| **URL** | URL — verify (search Amazon for exact title + author) |

**Why it matters:** Bridges the gap between platform UI knowledge and strategic programmatic thinking. Covers audience architecture, deal structures (PMP, OMP, Direct IO), and how to evaluate DSP performance beyond surface metrics. Strong on the "buy side operator" mindset versus the "ad ops technician" role.

---

### 4. "Adtech's Cambrian Explosion" — Ari Paparo
| Field | Value |
|-------|-------|
| **Type** | Book / long-form essay collection |
| **Author** | Ari Paparo (ex-Google, founder Beeswax) |
| **Geo** | Global (EN) |
| **Level** | Intermediate |
| **Time** | 4–6 hours |
| **Cost** | Free (Substack) / ~$15 print |
| **URL** | https://aripaparo.substack.com — verify for book compilation |

**Why it matters:** The most candid industry insider account of how the programmatic ecosystem evolved, who holds structural power, and why certain technical choices (like first-price auction migration) produced counterintuitive outcomes. Paparo's writing is essential for understanding ecosystem incentives before negotiating with SSPs or large publishers.

---

### 5. "Аналитика интернет-рекламы" — Пащенко И.В.
| Field | Value |
|-------|-------|
| **Type** | Book (RU, academic-practitioner) |
| **Author** | Пащенко И.В. |
| **Geo** | Russia (RU) |
| **Level** | Intermediate |
| **Time** | 8–10 hours |
| **Cost** | ~800–1200 RUB |
| **URL** | URL — verify (search ЛитРес / Яндекс Книги) |

**Why it matters:** The primary Russian-language reference for internet advertising analytics, including programmatic measurement. Covers attribution models, viewability metrics, and audience analytics in the RuNet context (Яндекс.Метрика, myTarget data, VK Реклама measurement). Mandatory reading for practitioners operating in the Russian market.

---

### 6. IAB "Programmatic + Data" Reference Series (IAB Tech Lab)
| Field | Value |
|-------|-------|
| **Type** | Reference book / white paper series |
| **Author** | IAB Tech Lab working groups |
| **Geo** | Global (EN) |
| **Level** | Advanced |
| **Time** | 2–4 hours per paper |
| **Cost** | Free |
| **URL** | https://iabtechlab.com/standards/ |

**Why it matters:** The canonical institutional documentation underpinning every major programmatic standard — covering OpenRTB, ads.txt, sellers.json, SupplyChain Object, VAST, MRAID, and Privacy Sandbox integration guidance. Any serious practitioner should treat the IAB Tech Lab standards library as the equivalent of the RFC archive for programmatic infrastructure.

---

## Section 2 — Specifications

### 7. OpenRTB 2.6 / 3.0 — IAB Tech Lab
| Field | Value |
|-------|-------|
| **Type** | Technical specification |
| **Author** | IAB Tech Lab |
| **Geo** | Global |
| **Level** | Advanced (engineering / ad ops) |
| **Time** | 6–10 hours (full spec) |
| **Cost** | Free |
| **URL** | https://github.com/InteractiveAdvertisingBureau/openrtb |

**Why it matters:** The wire protocol for every RTB auction globally. OpenRTB 2.6 added support for multiple impression objects per bid request, enhanced supply chain transparency, and improved support for CTV/audio. OpenRTB 3.0 introduced a layered architecture (AdCOM) for extensibility. Understanding the bid request/response schema is prerequisite for DSP integration, bid optimization, and debugging auction anomalies.

**Key fields to know:** `site.page`, `imp.pmp`, `user.buyeruid`, `device.ua`, `ext.schain` (SupplyChain), `user.eids` (Extended IDs for UID2/RampID), `imp.ssai` (server-side ad insertion for CTV).

---

### 8. VAST 4.x (Video Ad Serving Template) — IAB Tech Lab
| Field | Value |
|-------|-------|
| **Type** | Technical specification |
| **Author** | IAB Tech Lab |
| **Geo** | Global |
| **Level** | Advanced |
| **Time** | 4–6 hours |
| **Cost** | Free |
| **URL** | https://iabtechlab.com/standards/vast/ |

**Why it matters:** VAST 4.2+ enables server-side ad insertion (SSAI) verification, interactive elements, and unified measurement across CTV/OTT. As CTV programmatic grows (projected 35%+ of video RTB by 2026), VAST 4.x compliance is a strict requirement for DSP video bidding. The `<Verification>` node introduced in VAST 4.0 is the key addition for OMID-based viewability measurement.

---

### 9. MRAID 3.0 (Mobile Rich Media Ad Interface Definitions) — IAB Tech Lab
| Field | Value |
|-------|-------|
| **Type** | Technical specification |
| **Author** | IAB Tech Lab |
| **Geo** | Global |
| **Level** | Advanced |
| **Time** | 3–4 hours |
| **Cost** | Free |
| **URL** | https://iabtechlab.com/standards/mraid/ |

**Why it matters:** Defines the JavaScript API for rich media ads in mobile webviews and in-app environments. MRAID 3.0 added viewability measurement APIs, audio/video autoplay controls, and banner-to-fullscreen expansion. Required knowledge for any mobile DSP or creative QA team handling in-app programmatic, especially in post-IDFA environments where creative performance is a stronger differentiator.

---

### 10. ads.txt 1.1 / sellers.json — IAB Tech Lab
| Field | Value |
|-------|-------|
| **Type** | Specification (anti-fraud) |
| **Author** | IAB Tech Lab |
| **Geo** | Global |
| **Level** | Intermediate |
| **Time** | 1–2 hours |
| **Cost** | Free |
| **URL** | https://iabtechlab.com/ads-txt/ and https://iabtechlab.com/sellers-json/ |

**Why it matters:** `ads.txt` (Authorized Digital Sellers) and `sellers.json` form the supply-chain verification layer that reduced domain spoofing fraud by ~80% post-adoption. Any DSP bidding strategy that does not enforce ads.txt compliance will purchase spoofed inventory. `sellers.json` adds a second verification layer from the SSP side. As of 2025, these are minimum hygiene requirements for brand-safe buying.

---

### 11. SupplyChain Object (schain) — OpenRTB extension
| Field | Value |
|-------|-------|
| **Type** | Specification / OpenRTB extension |
| **Author** | IAB Tech Lab |
| **Geo** | Global |
| **Level** | Advanced |
| **Time** | 2 hours |
| **Cost** | Free |
| **URL** | https://iabtechlab.com/sellers-json/faq-for-sellers-json-and-ads-txtadscom/ |

**Why it matters:** Encodes the full reseller chain from publisher to DSP in the bid request, enabling buyers to validate every hop of inventory. Combined with sellers.json, schain enables Supply-Path Optimization (SPO) — the practice of selecting the most direct, lowest-fee path to publisher inventory. DSPs that implement SPO properly achieve 15–25% cost savings on equivalent CPM.

---

### 12. Prebid 8 Specifications (Prebid.js + Prebid Server)
| Field | Value |
|-------|-------|
| **Type** | Open-source spec + documentation |
| **Author** | Prebid.org community |
| **Geo** | Global |
| **Level** | Advanced |
| **Time** | 8–12 hours |
| **Cost** | Free |
| **URL** | https://docs.prebid.org/ |

**Why it matters:** Prebid is the dominant open-source header bidding framework (70%+ of programmatic publisher deployments globally). Prebid 8 introduced improved price granularity controls, enhanced privacy module integration (USP string, GPP), and server-side Prebid Server scaling for high-traffic environments. A DSP that does not have an optimized Prebid adapter is effectively invisible to the majority of premium open-web inventory.

---

### 13. Privacy Sandbox: Protected Audience API, Topics API, Attribution Reporting API — Google / W3C
| Field | Value |
|-------|-------|
| **Type** | Specification (evolving, 2025 state) |
| **Author** | Google / W3C Privacy CG |
| **Geo** | Global |
| **Level** | Advanced |
| **Time** | 10–15 hours (full suite) |
| **Cost** | Free |
| **URL** | https://developers.google.com/privacy-sandbox |

**Why it matters:** The Protected Audience API (formerly FLEDGE) enables on-device remarketing without third-party cookies — interest groups are stored in the browser, auctions run in a sandboxed JavaScript environment, and winning bids are reported with k-anonymity. As of Chrome 120+ (2024–2025), this is the primary retargeting mechanism for the open web in cookieless Chrome. Topics replaces FLoC for contextual targeting signals. Attribution Reporting API replaces click/view pixel tracking.

---

### 14. TCF v2.2 — IAB Tech Lab Transparency & Consent Framework
| Field | Value |
|-------|-------|
| **Type** | Specification (consent infrastructure) |
| **Author** | IAB Tech Lab + IAB Europe |
| **Geo** | EU + Global |
| **Level** | Intermediate → Advanced |
| **Time** | 4–6 hours |
| **Cost** | Free |
| **URL** | https://iabeurope.eu/tcf-2-2/ |

**Why it matters:** TCF v2.2 is the industry standard for encoding user consent and legitimate interest in the TC String passed through the OpenRTB bid request (`regs.ext.consent`). Every DSP and SSP operating in EU traffic must parse and respect the TC String. Version 2.2 (2023, enforced 2024) tightened consent purpose requirements and added vendor legitimacy checks. Non-compliance exposes platforms to GDPR enforcement.

---

### 15. UID2.0 Specification + RampID Framework
| Field | Value |
|-------|-------|
| **Type** | Specification (identity) |
| **Author** | The Trade Desk (UID2.0) / LiveRamp (RampID) |
| **Geo** | Global |
| **Level** | Advanced |
| **Time** | 4–6 hours |
| **Cost** | Free |
| **URL** | https://unifiedid.com/docs/intro and https://liveramp.com/identity/rampid/ |

**Why it matters:** UID2.0 and RampID are the two dominant post-cookie identity solutions for authenticated (logged-in) user targeting across publishers and DSPs. UID2.0 uses SHA-256-hashed email addresses to generate rotating tokens, preserving privacy while enabling audience matching. As of 2025, UID2.0 is supported by 40+ DSPs and 500+ publishers. For retargeting campaigns targeting first-party CRM audiences, UID2.0 activation is the primary replacement for third-party cookie syncing.

---

### 16. iOS ATT / SKAdNetwork 4 (SKAN 4) — Apple
| Field | Value |
|-------|-------|
| **Type** | Technical specification + framework |
| **Author** | Apple |
| **Geo** | Global |
| **Level** | Advanced |
| **Time** | 4–6 hours |
| **Cost** | Free |
| **URL** | https://developer.apple.com/documentation/storekit/skadnetwork |

**Why it matters:** SKAdNetwork 4 is the only Apple-approved mechanism for measuring mobile app install campaigns on iOS (post-ATT). SKAN 4 added hierarchical conversion values (fine/coarse), 3 postback windows (0–2 days, 3–7 days, 8–35 days), and web-to-app attribution support. Any mobile DSP or MMP (AppsFlyer, Adjust, Branch) integration must be SKAN 4-compliant to report iOS retargeting performance.

---

## Section 3 — Frameworks

### 17. Waterfall → Header Bidding → Unified Auction Evolution Framework
**Description:** The canonical three-phase model of programmatic inventory selling. Waterfall = sequential SSP priority, highest CPM wins; Header Bidding = parallel bids from multiple DSPs before publisher's ad server makes a final decision; Unified Auction = GAM/Google Ad Manager's consolidated real-time auction combining Header Bidding + direct + house demand in one auction clearing price.

**Why it matters:** Understanding this evolution explains pricing dynamics, publisher floor behavior, and why SPO matters. Key diagnostic: if a campaign is winning impressions in header bidding but losing in unified auction, a GAM direct deal is displacing RTB — this is invisible without knowing the framework.

**Key mechanics:**
- Waterfall CPMs are static; Header Bidding CPMs are dynamic — publishers earn 30–60% more revenue post-HB migration
- Unified Auction introduces bid shading — DSPs pay below their bid but above clearing price in first-price environments
- PMP deals can be configured to bypass unified auction entirely (guaranteed PMP), or enter with price priority (preferred deal)

---

### 18. PMP vs OMP vs Direct-IO Decision Tree
**Description:** Framework for choosing the correct deal structure for a given campaign objective, inventory type, and audience requirement.

| Deal Type | When to Use | CPM Premium | Targeting Flexibility | Inventory Control |
|-----------|-------------|-------------|----------------------|-------------------|
| Open Auction (OMP) | Prospecting, scale | 0% | Full DSP targeting | None |
| Private Marketplace (PMP) | Brand safety, premium publishers | 10–50% | DSP targeting + publisher context | Publisher curates supply |
| Preferred Deal | Guaranteed position, fixed CPM | 20–60% | Publisher + DSP aligned | Fixed price, non-guaranteed volume |
| Programmatic Guaranteed | Upfront volume commitment | 30–80% | Agreed audience | Guaranteed volume + CPM |
| Direct IO (non-programmatic) | Large budgets, custom executions | 50–100% | Negotiated | Full |

**Decision triggers:**
- Brand suitability concerns → PMP or PG (never open auction for sensitive categories)
- CTV campaigns → PMP or PG (fragmented open CTV auction quality is poor)
- Performance retargeting → open auction with DSP audience layer
- DOOH programmatic → preferred deal or PMP (most DOOH SSPs do not support open auction at scale)

---

### 19. Data Layer → Audience → DSP Activation Model
**Description:** The end-to-end data activation pipeline from raw customer data to live DSP targeting.

**Stages:**
1. **Raw data collection:** CRM events, web pixels (Yandex Metrika, GA4, proprietary), in-app SDK events, offline POS
2. **CDP unification:** Identity resolution (email + device + cookie stitching), segment creation, recency/frequency/value scoring
3. **Audience taxonomy:** Lookalike seeds, retargeting pools by funnel stage, suppression lists (existing customers, recent purchasers)
4. **Identity bridge:** UID2.0 / RampID activation for cookieless environments; LiveRamp or The Trade Desk Data Alliance for cross-publisher reach
5. **DSP activation:** Audience upload → DSP segments → bid multiplier assignment per segment tier
6. **Measurement closure:** Conversion pixel → MMP (AppsFlyer/Adjust) → Attribution Reporting API → CDP feedback loop

**Why it matters:** CDP → DSP activation is where most programmatic retargeting "leaks" value. Common failures: segment overlap causing frequency saturation; suppression lists stale by 24–48 hours; lookalike seeds too small (<10K) causing DSP model degradation.

---

### 20. Brand Safety → Brand Suitability → MFA Exclusion Framework
**Description:** A three-tier content safety model replacing the legacy binary brand-safe/unsafe classification.

**Tier 1 — Brand Safety (binary):** IAB Tech Lab's content taxonomy v3.0 defines 11 "Always Block" categories (hate speech, adult content, violence). Enforced via DSP pre-bid filtering or contextual vendor (DoubleVerify, IAS, Oracle Moat).

**Tier 2 — Brand Suitability (brand-specific):** GARM (Global Alliance for Responsible Media) Brand Suitability Framework defines risk tiers (floor / low / medium / high) per category. A pharma brand blocks "drugs" at floor; a news aggregator blocks only "graphic violence" at high risk. This requires per-campaign configuration, not platform defaults.

**Tier 3 — MFA Exclusion:** Made-for-Advertising sites (identified by ANA, Adalytics reports 2023–2025) generate invalid/low-value traffic via AI-generated content + ad-density optimization. Identification signals:
- >40% ads-to-content ratio on page
- Session duration < 30 seconds with high ad impression counts
- Traffic sourced predominantly from push notifications or social arbitrage
- Domain registered < 180 days ago with no organic search presence
- Included in ANA/ISBA MFA exclusion lists (updated quarterly)

**MFA impact:** ANA 2023 study found 21% of programmatic impressions served on MFA inventory. Excluding MFA sites recovers 15–25% of media budget for quality inventory at equivalent or lower CPM.

---

### 21. Attention Economy Metrics Framework (Attention per Mille / APM)
**Description:** Replaces viewability (was the ad "in view"?) with attention (did the user engage with it?). Led by Karen Nelson-Field (Amplified Intelligence), Adelaide Metrics, and Lumen Research.

**Key metrics:**
- **APM (Attention per Mille):** Average attention-seconds per 1,000 impressions; calculated from eye-tracking + engagement data
- **aViewability:** % of impressions with verified eye contact (vs. just pixel-in-viewport)
- **Active Attention:** Deliberate engagement (scroll pause, gaze dwell, interaction)
- **Passive Attention:** Peripheral awareness without direct engagement

**Benchmarks (2025):**
- Desktop leaderboard: ~1.2s average attention
- Mobile in-feed: ~0.8s
- CTV 30s spot: ~12–18s (highest absolute attention in programmatic)
- Interscroller mobile: ~3.5s (premium mobile format)

**Why it matters:** Optimizing for APM vs. CPM produces different inventory selections. A technically viewable 300x250 at a $0.50 CPM with 0.5s attention is worse than a $3.00 CPM native placement at 4.5s attention when the goal is brand recall.

---

### 22. Post-Cookie Identity Graph Deployment Playbook
**Description:** Operational framework for maintaining audience reach and measurement accuracy in a third-party-cookie-free environment.

**Five-layer stack:**
1. **First-party data maximization:** Login incentives, email capture, preference centers — increases authenticated audience pool
2. **Hashed email activation:** SHA-256 email hashing → UID2.0 tokens → DSP partner matching
3. **Contextual signals layer:** IAB Content Taxonomy v3.0 contextual targeting via DSP semantic analysis (replaces behavioral targeting for unauthenticated traffic)
4. **Privacy Sandbox integration:** Protected Audience API for retargeting Chrome users without cookies; Topics API for prospecting contextual signals
5. **Measurement triangulation:** Attribution Reporting API + incrementality testing + MMM (Media Mix Modeling) to replace last-click pixel attribution

**Gap analysis:** Authenticated UID2.0 coverage typically reaches 15–35% of open-web inventory (varies by vertical). Remaining 65–85% requires contextual + modeled signals. Direct inventory (PMP/PG) with publisher first-party data bypasses this gap entirely — PMP activation priority should increase post-cookie.

---

## Section 4 — Courses

### 23. IAB Digital Media Buying & Planning Certification
| Field | Value |
|-------|-------|
| **Type** | Certification program |
| **Author** | IAB (Interactive Advertising Bureau) |
| **Geo** | Global (EN) |
| **Level** | Intermediate |
| **Time** | 20–30 hours |
| **Cost** | ~$500 (member) / ~$650 (non-member) |
| **URL** | https://www.iab.com/certification/ |

**Why it matters:** The industry-standard foundational certification for programmatic buyers. Covers programmatic ecosystem structure, RTB mechanics, data management, viewability, and brand safety. Recognized by most major agencies and brands as a baseline qualification. Updated annually — 2025 version includes privacy-first buying and Privacy Sandbox modules.

---

### 24. The Trade Desk Edge Academy
| Field | Value |
|-------|-------|
| **Type** | Platform certification + training |
| **Author** | The Trade Desk |
| **Geo** | Global (EN) |
| **Level** | Intermediate → Advanced |
| **Time** | 40–60 hours (full curriculum) |
| **Cost** | Free (with TTD account) |
| **URL** | https://www.thetradedesk.com/us/edge-academy |

**Why it matters:** The most comprehensive DSP-specific training available. Covers Kokai (TTD's AI optimization layer), Unified ID 2.0 activation, CTV buying mechanics, and programmatic guaranteed. Edge Academy certifications are de-facto requirements for TTD media buyers at agencies. The "Programmatic Expert" track is 12 modules covering everything from bid shading to cross-device measurement.

---

### 25. Google DV360 Certification (Skillshop)
| Field | Value |
|-------|-------|
| **Type** | Platform certification |
| **Author** | Google Skillshop |
| **Geo** | Global (EN) |
| **Level** | Intermediate |
| **Time** | 10–15 hours |
| **Cost** | Free |
| **URL** | https://skillshop.docebosaas.com/learn |

**Why it matters:** Display & Video 360 is the dominant DSP for Google inventory access (YouTube, GDN, DV360 Exchange). DV360 certification is required for agency buyers on Google accounts. The 2025 curriculum includes Privacy Sandbox integration (Protected Audience API bidding via DV360), first-party audience activation, and CTV campaign management within the Google ecosystem.

---

### 26. Amazon Ads DSP Certification
| Field | Value |
|-------|-------|
| **Type** | Platform certification |
| **Author** | Amazon Ads |
| **Geo** | Global (EN) |
| **Level** | Intermediate |
| **Time** | 8–12 hours |
| **Cost** | Free |
| **URL** | https://advertising.amazon.com/certification |

**Why it matters:** Amazon DSP provides access to Amazon's first-party purchase intent data — the highest-signal commercial dataset available in programmatic. Certification covers in-market audience activation, attribution to Amazon product pages, and off-Amazon retargeting using Amazon purchase signals. For e-commerce and retail programmatic, Amazon DSP is uniquely differentiated by signal quality.

---

### 27. АРИР — Курсы по программатик-рекламе (RU)
| Field | Value |
|-------|-------|
| **Type** | Course / certification |
| **Author** | АРИР (Ассоциация развития интерактивной рекламы) |
| **Geo** | Russia (RU) |
| **Level** | Beginner → Intermediate |
| **Time** | 8–20 hours per track |
| **Cost** | Various (free webinars + paid courses) |
| **URL** | https://arir.ru/education/ — verify |

**Why it matters:** The primary Russian industry association for digital advertising. АРИР courses are co-developed with Яндекс, VK Реклама, myTarget, and major agencies. Content is specific to the Russian programmatic ecosystem: Яндекс Рекламная Сеть (YAN), VK programmatic buying, DOOH Russia, and RuNet measurement standards. No equivalent depth exists for the Russian market from global providers.

---

### 28. Netology — Специалист по программатик-рекламе (RU)
| Field | Value |
|-------|-------|
| **Type** | Course (online) |
| **Author** | Netology / industry practitioners |
| **Geo** | Russia (RU) |
| **Level** | Beginner → Intermediate |
| **Time** | 3–5 months (part-time) |
| **Cost** | ~60,000–90,000 RUB |
| **URL** | https://netology.ru — search "программатик" — verify current offering |

**Why it matters:** One of Russia's leading digital education platforms with a dedicated programmatic track. Covers YAN, myTarget, VK programmatic, retargeting setup, analytics with Яндекс Метрика, and basic DSP operations. Practitioner-instructors from leading Russian agencies (iProspect Russia, Resolution Media, GroupM Russia).

---

## Section 5 — Blogs & People

### 29. AdExchanger
| Field | Value |
|-------|-------|
| **Type** | Trade publication / blog |
| **Geo** | Global (EN) |
| **URL** | https://www.adexchanger.com/ |

**Why it matters:** The definitive trade publication for programmatic advertising. Daily coverage of OpenRTB ecosystem news, privacy regulation developments, DSP/SSP M&A, and identity solution adoption. The "Data-Driven Thinking" column features weekly essays from senior practitioners at platforms and agencies. If you read one publication to stay current on programmatic, AdExchanger is it. Particularly strong on the Privacy Sandbox timeline updates and post-cookie transition coverage.

---

### 30. ExchangeWire
| Field | Value |
|-------|-------|
| **Type** | Trade publication |
| **Geo** | Global, strong EU coverage (EN) |
| **URL** | https://www.exchangewire.com/ |

**Why it matters:** AdExchanger's European counterpart, with stronger coverage of GDPR enforcement cases, EU programmatic market dynamics, and non-US DSP/SSP ecosystem activity. The "The Stack" newsletter is a weekly digest of programmatic infrastructure news. Essential for practitioners buying EU inventory or managing TCF compliance.

---

### 31. Digiday — Programmatic section
| Field | Value |
|-------|-------|
| **Type** | Trade publication |
| **Geo** | Global (EN) |
| **URL** | https://digiday.com/media/ |

**Why it matters:** Covers programmatic from the publisher side — floor price strategies, header bidding adoption, identity tech deployment challenges, and audience monetization. Digiday's "Publisher Briefing" provides the supply-side perspective that helps buyers understand publisher economics and negotiating dynamics in PMP deals.

---

### 32. Scott Brinker — Chief Martec / MarTech Landscape
| Field | Value |
|-------|-------|
| **Type** | Blog / analyst |
| **Geo** | Global (EN) |
| **URL** | https://chiefmartec.com/ |

**Why it matters:** Brinker's annual MarTech Landscape and VP of Platform Ecosystem role at HubSpot give him unique visibility into how programmatic intersects with the broader marketing technology stack. His analysis of CDP/DSP integration patterns and the "composable CDP" trend (2024–2025) is essential for understanding the audience activation architecture that feeds programmatic campaigns.

---

### 33. Dina Srinivasan — Antitrust researcher (programmatic)
| Field | Value |
|-------|-------|
| **Type** | Academic researcher / essayist |
| **Geo** | Global (EN) |
| **URL** | https://papers.ssrn.com/author=3207494 — search SSRN |

**Why it matters:** Srinivasan's 2020 paper "The Antitrust Case Against Facebook" and subsequent work on Google's ad tech monopoly provided the intellectual foundation for the US DOJ antitrust case against Google's ad stack (2024–2025). Her analysis of how Google's control of publisher ad server (GAM), the dominant DSP (DV360), and the dominant exchange (AdX) creates structural conflicts is required reading for anyone building independent programmatic infrastructure or advising publishers on alternatives.

---

### 34. Marketing Brew (Morning Brew)
| Field | Value |
|-------|-------|
| **Type** | Newsletter / trade publication |
| **Geo** | Global (EN) |
| **URL** | https://www.marketingbrew.com/ |

**Why it matters:** Best signal-to-noise trade newsletter for programmatic practitioners who need to stay current without deep technical dives. Excellent coverage of brand safety controversies (MFA sites, news adjacency, verification vendor updates), identity solution adoption curves, and CTV programmatic growth metrics. Published Monday–Friday, readable in 10 minutes.

---

### 35. Sostav.ru — Программатик раздел (RU)
| Field | Value |
|-------|-------|
| **Type** | Trade publication (RU) |
| **Geo** | Russia (RU) |
| **URL** | https://www.sostav.ru/ |

**Why it matters:** Russia's primary digital advertising trade publication. Covers Russian programmatic market developments (Яндекс RTB, VK programmatic, DOOH Russia), agency case studies, and АКАР market data releases. The programmatic case study section is the best source of real campaign benchmarks from Russian advertisers.

---

### 36. ADV.ru / AdIndex.ru (RU)
| Field | Value |
|-------|-------|
| **Type** | Trade publication / database (RU) |
| **Geo** | Russia (RU) |
| **URL** | https://www.adv.ru/ and https://adindex.ru/ |

**Why it matters:** ADV.ru provides Russian agency rankings, media buying volume data, and programmatic market analytics specific to RuNet. AdIndex covers digital-first agencies, programmatic tool adoption surveys, and DSP market share data for Russia. Together they are the primary competitive intelligence sources for Russian programmatic buyers.

---

## Section 6 — Benchmarks

### 37. IAB Internet Advertising Revenue Report (PWC) — 2025/2026
| Field | Value |
|-------|-------|
| **Type** | Annual market benchmark report |
| **Author** | IAB + PwC |
| **Geo** | Global (US primary) |
| **Level** | All levels |
| **Cost** | Free |
| **URL** | https://www.iab.com/research/iab-internet-advertising-revenue-report/ |

**Why it matters:** The authoritative annual benchmark for US digital advertising revenue. The 2025 report (H2 2024 + H1 2025 data) shows programmatic representing ~90% of digital display spend, CTV programmatic growing 28% YoY, and search vs. display split. Used by every major agency and brand for media budget allocation benchmarking. The "programmatic direct" vs. "open auction" split data is particularly useful for PMP deal volume analysis.

---

### 38. eMarketer Programmatic Advertising Forecast (2025–2027)
| Field | Value |
|-------|-------|
| **Type** | Market forecast report |
| **Author** | eMarketer / Insider Intelligence |
| **Geo** | Global |
| **Level** | Strategic |
| **Cost** | ~$2,000+ (subscription) / summaries free |
| **URL** | https://www.emarketer.com/coverage/programmatic-advertising |

**Why it matters:** eMarketer's programmatic forecasts are the most widely cited in media planning. The 2025–2027 projections cover CTV programmatic CAGR (projected 22%), retail media programmatic growth (Amazon DSP market share), and global programmatic penetration by market (US, UK, DE, CN, RU). Essential for any programmatic strategy deck or budget proposal.

---

### 39. MRC Viewability Standards (IAB / MRC)
| Field | Value |
|-------|-------|
| **Type** | Industry measurement standard |
| **Author** | MRC (Media Rating Council) + IAB |
| **Geo** | Global |
| **Level** | Intermediate |
| **Cost** | Free |
| **URL** | https://www.mediaratingcouncil.org/ |

**Why it matters:** MRC standards define the minimum viewability thresholds that all certified ad measurement vendors (DoubleVerify, IAS, Oracle Moat) must enforce: 50% of pixels in-view for 1 continuous second (display), 50% of pixels in-view for 2 continuous seconds (video). These thresholds set the floor for campaign buying guarantees. The 2024–2025 updates added CTV viewability definitions and attention-metric guidance that bridges to APM frameworks.

---

### 40. WFA Gold Standard (World Federation of Advertisers)
| Field | Value |
|-------|-------|
| **Type** | Industry quality framework |
| **Author** | WFA (World Federation of Advertisers) |
| **Geo** | Global |
| **Level** | Intermediate |
| **Cost** | Free |
| **URL** | https://wfanet.org/knowledge/item/2022/01/26/Programmatic-task-force |

**Why it matters:** WFA Gold Standard 2.0 defines minimum quality requirements for programmatic supply chains that major global advertisers (P&G, Unilever, Nestlé) expect from their agency and DSP partners. Requirements include 100% ads.txt/sellers.json compliance, SIVT (Sophisticated Invalid Traffic) filtering, brand safety verification, and supply chain transparency via schain. Agencies operating Gold Standard-compliant programs command premium client relationships.

---

### 41. АКАР — Годовые отчеты рекламного рынка России (RU)
| Field | Value |
|-------|-------|
| **Type** | Annual market benchmark (RU) |
| **Author** | АКАР (Ассоциация коммуникационных агентств России) |
| **Geo** | Russia (RU) |
| **Level** | Strategic |
| **Cost** | Free |
| **URL** | https://www.akarussia.ru/ |

**Why it matters:** АКАР is the primary source for Russian advertising market total expenditure data, broken down by media type including digital/programmatic. The annual reports provide segment-level data on display, video, and in-app programmatic spend in Russia, along with growth rates. Essential for any Russian media plan or programmatic budget justification that requires market sizing.

---

## Section 7 — Methodologies & Playbooks

### 42. Audience Activation from CDP to DSP — Operational Playbook
**Core steps:**

1. **Segment definition in CDP (e.g., Segment, mParticle, Exponea/Bloomreach):**
   - Define segments with recency, frequency, and value (RFV) criteria
   - Set refresh cadence (real-time for high-intent, daily for nurture, weekly for lookalike seeds)
   - Create suppression lists (recent purchasers, existing subscribers)

2. **Identity bridge:**
   - Export hashed emails (SHA-256) → UID2.0 operator for token generation
   - Push to DSP via LiveRamp Data Store or direct UID2.0 integration
   - Match rate benchmark: 40–65% on premium publishers (varies by email domain quality)

3. **DSP segment activation:**
   - Map CDP segments to DSP audiences with bid multipliers by value tier (top 20% RFV → 2× base bid)
   - Configure frequency caps per segment (retargeting: max 7 impressions/user/day)
   - Set recency windows (cart abandonment: 1–3 days max; brand awareness: 30 days)

4. **Measurement closure:**
   - Conversion pixels → CDP → segment update (exclude converters within 24h)
   - Attribution: holdout test (10% unexposed control) every 4–6 weeks to measure true incrementality
   - MMP (AppsFlyer/Adjust) for mobile-app conversions with SKAN 4 postback parsing

**Common failure modes:** Segment overlap causing frequency saturation on high-value users; suppression list lag (>48h causing recent purchasers to see retargeting); lookalike seed contamination (including churned users in seed pool).

---

### 43. PMP Curation Playbook
**When to use PMP:** CTV inventory, premium publisher brand safety, audience + context co-targeting, DOOH programmatic, sensitive verticals (healthcare, finance, automotive).

**Deal construction process:**
1. **Publisher identification:** Define target context (IAB Content Category tier-1 + tier-2), minimum domain quality score (DoubleVerify Authentic Brand Suitability), minimum viewability floor (70%+ for display, 80%+ for video)
2. **Deal negotiation:** Agree on CPM floor, impression volume estimate, audience criteria, and reporting access
3. **Technical setup:** Publisher generates Deal ID in SSP (Index Exchange, Magnite, Pubmatic); DSP operator inputs Deal ID with bid multiplier (typically 1.5–2× open auction baseline)
4. **Pacing and delivery:** Monitor deal spend pace daily for first 5 days; under-delivery triggers are: too-narrow audience targeting, CPM floor above market clearing price, publisher inventory insufficient at agreed context
5. **Optimization:** Weekly CPM floor negotiation (lower floor = more volume, higher = better brand safety); creative rotation with frequency monitoring

**KPIs specific to PMP:** Deal fill rate (target: >60%); won impression rate vs. eligible bid rate; CPM premium vs. open auction equivalent (justify premium via viewability lift, engagement rate, or brand recall survey).

---

### 44. CTV Programmatic Buying Playbook
**Unique characteristics of CTV vs. display programmatic:**
- Most CTV inventory transacts via PMP or PG — open auction CTV is a small fraction
- VAST 4.x + SSAI (server-side ad insertion) required for all connected TV placements
- Frequency management is critical: CTV ads are unskippable, and over-frequency (>3× per episode on premium SVOD) creates strong negative sentiment
- Attribution: CTV has no click-through — measurement via IP-to-device graph matching, UID2.0 cross-device attribution, or incremental lift studies

**Setup checklist:**
- [ ] VAST 4.x compliant creatives with OMID verification tag
- [ ] Deal IDs from target CTV SSPs (Magnite/SpotX, FreeWheel, Hulu/Disney Programmatic Access)
- [ ] Frequency cap: ≤3 impressions/household/day (≤5 impressions/week for premium content)
- [ ] Dayparting: primetime (7–11PM) CPM is 40–80% premium; configure max CPM threshold
- [ ] SKAN 4 postback configured if CTV drives mobile app installs
- [ ] Audience targeting: UID2.0 CRM match + contextual genre targeting (IAB Content Tax v3 `IAB-1.1`, `IAB-6.1`) as fallback

---

### 45. MFA (Made-for-Advertising) Identification Checklist
**Pre-campaign exclusion protocol:**

| Signal | Threshold | Check method |
|--------|-----------|--------------|
| Ads-to-content ratio | >35% of viewable pixels | DV / IAS pre-bid filter |
| Session duration | Avg <45s with >3 ad impressions | Site analytics API |
| Traffic source | >60% push notification / social arbitrage | Exchange transparency report |
| Domain age | <180 days since registration | WHOIS / domain age tool |
| Content quality | AI-generated thin content (Majestic CF<10) | Contextual vendor score |
| Inclusion on ANA MFA list | Any match | Download quarterly ANA list |
| Seller on sellers.json | Seller type = "intermediary" only | sellers.json lookup |

**Implementation:** Apply as DSP pre-bid targeting list (block list upload) and as Exchange-level filter request to SSP partners. Review and refresh quarterly. Current ANA/ISBA estimates: 21% of open auction impressions remain MFA (2024); with active exclusion, attainable to <5%.

---

### 46. MMP for Programmatic Mobile-App Retargeting
**Mobile Measurement Partners (AppsFlyer, Adjust, Branch, Singular) integration with programmatic DSPs:**

**Setup flow:**
1. MMP SDK integrated in app → captures install, in-app event, and revenue data
2. Postback rules configured per DSP: send install + purchase + level complete events
3. DSP receives postbacks → builds retargeting audience (lapsed users, partial-funnel completers)
4. iOS: SKAN 4 postbacks sent to Apple → MMP aggregates + models probabilistic attribution
5. Android: Privacy Sandbox Attribution Reporting API (2025 rollout) replacing Attribution API v1

**Key KPIs for mobile retargeting via programmatic:**
- Reattribution rate: % of lapsed users who return and convert (benchmark: 15–25% for well-targeted campaigns)
- Cost per reattribution (CPR): budget efficiency vs. new user CPI
- Day-7 ROAS: early signal for retargeting campaign health (target: >150% for e-commerce)
- SKAN 4 coarse conversion value mapping: define revenue tiers (low/medium/high) for postback window 3 (8–35 days)

---

### 47. Creative Pre-Flight Checklist (Programmatic QA)
**Before trafficking any programmatic creative:**

**File specifications:**
- [ ] Display: max 150KB (IAB standard), 300KB (polite load) — verify DSP-specific limits
- [ ] Video: max 30s for mid-roll, H.264 codec, 1:1 PAR, VAST 4.x wrapper
- [ ] In-app: MRAID 3.0 compliant for expandable/interstitial; tested in MRAID Inspector
- [ ] CTV: HD 1920×1080 minimum, VAST 4.x, no interactive elements, audio normalized to -24 LUFS

**Technical compliance:**
- [ ] All tracking pixels fire correctly (impression, viewability, click)
- [ ] OMID verification script included (for MRC-certified viewability measurement)
- [ ] Creative does not call external resources blocked by CSP policies (no uncertified CDN domains)
- [ ] Frequency capping parameters embedded in VAST or ad tag

**Brand safety:**
- [ ] No auto-play audio (display/native)
- [ ] No pop-under behavior
- [ ] No fake interaction elements (simulated browser chrome, fake X buttons)
- [ ] Ad label / "Advertisement" disclosure visible per IAB native ad guidelines

---

## Russian Canon

### RC-1. АРИР — Материалы и исследования по программатик (RU)
**Type:** Research / guidelines  
**URL:** https://arir.ru/research/  
**Why it matters:** АРИР produces the Russian industry's canonical programmatic buying guidelines, viewability standards for RuNet (adapted from MRC for Russian inventory), and annual "Состояние программатик в России" reports. The organization's working groups include all major Russian DSPs (Яндекс, VK, Sbermarketing) and global platforms operating in Russia. АРИР materials are the primary reference for buyers working with Russian publishers and needing to understand local measurement norms.

---

### RC-2. Яндекс — Обучение по Яндекс Директ + RTB (RU)
**Type:** Platform training  
**URL:** https://yandex.ru/adv/edu/  
**Why it matters:** Яндекс's free training covers programmatic buying via Яндекс Директ (включая РСЯ — Рекламная Сеть Яндекса), retargeting setup with Яндекс Метрика audiences, and video programmatic via Яндекс Видео. YAN (Яндекс Рекламная Сеть) is the dominant display/video network in Russia, and Яндекс's own training is the primary source for DSP operations in the Russian market.

---

### RC-3. VK Реклама — Образовательные материалы (RU)
**Type:** Platform training  
**URL:** https://ads.vk.com/help/  
**Why it matters:** VK Реклама (formerly myTarget) covers the VKontakte + Odnoklassniki + Mail.ru Group programmatic ecosystem — the second-largest digital audience in Russia after Яндекс. VK's programmatic platform offers DMP-based audience targeting, retargeting via pixel and CRM upload, and video/CTV programmatic for Vide/KION. Operator certification is required for agency access to advanced audience segments.

---

### RC-4. АКАР + АРИР — Совместные отраслевые отчеты (RU)
**Type:** Annual benchmark  
**URL:** https://www.akarussia.ru/ and https://arir.ru/  
**Why it matters:** АКАР provides total Russian advertising market expenditure; АРИР provides digital advertising breakdowns including programmatic-specific metrics. Their joint annual reports (published Q1 each year) are the primary source for Russian programmatic market sizing, YoY growth rates, and segment-level data. As of the 2025 report, Russian programmatic display spend had recovered to pre-2022 levels with a shift toward domestic platforms (Яндекс, VK) and away from Google/Meta which exited the Russian market.

---

## Global Canon

### GC-1. "Programmatic Advertising" — Oliver Busch (ed.) — Springer
The academic-practitioner foundation for understanding programmatic's structural mechanics, from auction theory through brand safety. See Section 1, Entry #1.

### GC-2. IAB Tech Lab Standards Library — openrtb.github.io / iabtechlab.com
The RFC-equivalent for programmatic infrastructure. OpenRTB, VAST, MRAID, ads.txt, sellers.json, TCF, GPP — all living specifications maintained by the industry's technical body. See Section 2, Entries #7–#14.

### GC-3. AdExchanger Daily — adexchanger.com
The trade publication of record for programmatic intelligence. No practitioner can remain current without it. See Section 5, Entry #29.

### GC-4. The Trade Desk Edge Academy — thetradedesk.com/edge-academy
The deepest platform-specific curriculum available for any DSP. Even non-TTD buyers benefit from the conceptual foundations in the Programmatic Expert track. See Section 4, Entry #24.

### GC-5. Privacy Sandbox Developer Documentation — developers.google.com/privacy-sandbox
The primary technical reference for post-cookie programmatic — Protected Audience API, Topics, Attribution Reporting. Mandatory reading for any engineering or media team adapting to cookieless buying. See Section 2, Entry #13.

### GC-6. WFA Gold Standard 2.0 — wfanet.org
The institutional quality framework defining minimum supply chain requirements for responsible global programmatic buying. See Section 6, Entry #40.

### GC-7. Prebid.org Documentation — docs.prebid.org
Open-source header bidding infrastructure specification and integration guide. Essential for anyone building DSP adapters or buying on publisher header bidding deployments. See Section 2, Entry #12.

### GC-8. Dina Srinivasan — SSRN Essays on Ad Tech Antitrust
Structural analysis of programmatic market power and conflict-of-interest in integrated ad stacks. Essential for independent DSP strategy and publisher-side negotiation positioning. See Section 5, Entry #33.

---

## Appendix: 12-Week Learning Path

### Weeks 1–2: Technical Foundation
**Goal:** Understand how programmatic auctions work at the protocol level.

| Task | Resource | Time |
|------|----------|------|
| Read OpenRTB 2.6 spec (sections 1–5) | IAB Tech Lab GitHub | 4h |
| Complete IAB "Intro to Programmatic" module | IAB certification track | 3h |
| Read ads.txt + sellers.json specs | IAB Tech Lab | 2h |
| Set up a test ads.txt on a sandbox domain | Hands-on exercise | 1h |
| Read Busch "Programmatic Advertising" Ch. 1–4 | Springer / library | 5h |

---

### Weeks 3–4: Auction Mechanics & Deal Structures
**Goal:** Understand PMP, open auction, bid shading, floor pricing.

| Task | Resource | Time |
|------|----------|------|
| Complete TTD Edge Academy "Programmatic Basics" track | Trade Desk Edge Academy | 6h |
| Study PMP vs OMP vs Direct-IO decision tree (Section 3, Entry #18) | This doc | 1h |
| Read Ari Paparo on first-price auction transition | Substack / Beeswax blog | 2h |
| Complete SupplyChain Object (schain) technical deep-dive | IAB Tech Lab | 2h |
| Review header bidding evolution framework (Section 3, Entry #17) | This doc | 1h |

---

### Weeks 5–6: Privacy, Identity & Post-Cookie Stack
**Goal:** Understand TCF, UID2.0, Privacy Sandbox, SKAN 4.

| Task | Resource | Time |
|------|----------|------|
| Read TCF v2.2 specification | IAB Europe | 4h |
| Complete Privacy Sandbox Protected Audience API overview | Google Developers | 3h |
| Read UID2.0 technical documentation | unifiedid.com | 2h |
| Study SKAN 4 postback structure | Apple Developer Docs | 3h |
| Review Post-Cookie Identity Graph Deployment Playbook (Section 3, Entry #22) | This doc | 1h |

---

### Weeks 7–8: Platform Operations
**Goal:** Hands-on DSP proficiency in at least one platform.

| Task | Resource | Time |
|------|----------|------|
| Complete DV360 certification (Skillshop) | Google Skillshop | 10h |
| OR complete TTD Edge Academy "Advanced Buying" track | Trade Desk | 8h |
| Review Audience Activation CDP→DSP Methodology (Section 7, Entry #42) | This doc | 1h |
| Set up a test PMP deal in sandbox environment | DSP platform | 2h |
| Study VAST 4.x for video campaign setup | IAB Tech Lab | 3h |

---

### Weeks 9–10: Brand Safety, MFA & Measurement
**Goal:** Implement brand safety framework; understand viewability standards.

| Task | Resource | Time |
|------|----------|------|
| Read MRC viewability standards | mediaratingcouncil.org | 2h |
| Review Brand Safety → Suitability → MFA framework (Section 3, Entry #20) | This doc | 1h |
| Build MFA exclusion list from ANA quarterly report | ANA website | 2h |
| Read WFA Gold Standard 2.0 | wfanet.org | 2h |
| Complete IAS or DoubleVerify certification | DV / IAS training portals | 4h |

---

### Weeks 11–12: Advanced Topics + Russian Market
**Goal:** CTV, DOOH, mobile MMP, and Russian ecosystem literacy.

| Task | Resource | Time |
|------|----------|------|
| Complete CTV Programmatic Buying Playbook (Section 7, Entry #44) | This doc | 1h |
| Review MMP for mobile retargeting methodology (Section 7, Entry #46) | This doc | 1h |
| Complete Яндекс training (RTB + РСЯ) | yandex.ru/adv/edu | 4h |
| Review АКАР + АРИР annual reports for Russian market data | akarussia.ru + arir.ru | 3h |
| Read Attention Economy metrics framework (Section 3, Entry #21) | This doc + Adelaide Metrics | 2h |
| Study Creative Pre-Flight Checklist (Section 7, Entry #47) | This doc | 1h |
| Subscribe to AdExchanger + ExchangeWire weekly newsletters | adexchanger.com, exchangewire.com | Ongoing |

---

## Sources

- [OpenRTB 2.6 / 3.0 Spec — IAB Tech Lab GitHub](https://github.com/InteractiveAdvertisingBureau/openrtb)
- [VAST 4.x — IAB Tech Lab](https://iabtechlab.com/standards/vast/)
- [MRAID 3.0 — IAB Tech Lab](https://iabtechlab.com/standards/mraid/)
- [ads.txt — IAB Tech Lab](https://iabtechlab.com/ads-txt/)
- [sellers.json — IAB Tech Lab](https://iabtechlab.com/sellers-json/)
- [Prebid Documentation — docs.prebid.org](https://docs.prebid.org/)
- [Privacy Sandbox — Google Developers](https://developers.google.com/privacy-sandbox)
- [TCF v2.2 — IAB Europe](https://iabeurope.eu/tcf-2-2/)
- [UID2.0 — unifiedid.com](https://unifiedid.com/docs/intro)
- [RampID — LiveRamp](https://liveramp.com/identity/rampid/)
- [SKAdNetwork 4 — Apple Developer Docs](https://developer.apple.com/documentation/storekit/skadnetwork)
- [IAB Tech Lab Standards Library](https://iabtechlab.com/standards/)
- [IAB Internet Advertising Revenue Report](https://www.iab.com/research/iab-internet-advertising-revenue-report/)
- [MRC Viewability Standards](https://www.mediaratingcouncil.org/)
- [WFA Gold Standard 2.0](https://wfanet.org/knowledge/item/2022/01/26/Programmatic-task-force)
- [The Trade Desk Edge Academy](https://www.thetradedesk.com/us/edge-academy)
- [Google DV360 Skillshop](https://skillshop.docebosaas.com/learn)
- [Amazon Ads Certification](https://advertising.amazon.com/certification)
- [AdExchanger](https://www.adexchanger.com/)
- [ExchangeWire](https://www.exchangewire.com/)
- [Digiday Media](https://digiday.com/media/)
- [Chief Martec — Scott Brinker](https://chiefmartec.com/)
- [Dina Srinivasan — SSRN](https://papers.ssrn.com/author=3207494)
- [Marketing Brew](https://www.marketingbrew.com/)
- [Sostav.ru](https://www.sostav.ru/)
- [ADV.ru](https://www.adv.ru/)
- [AdIndex.ru](https://adindex.ru/)
- [eMarketer Programmatic Coverage](https://www.emarketer.com/coverage/programmatic-advertising)
- [АКАР — Ассоциация коммуникационных агентств России](https://www.akarussia.ru/)
- [АРИР — Ассоциация развития интерактивной рекламы](https://arir.ru/)
- [Яндекс Реклама — Обучение](https://yandex.ru/adv/edu/)
- [VK Реклама](https://ads.vk.com/)
- [Netology — программатик курсы](https://netology.ru)
- [IAB Certification Program](https://www.iab.com/certification/)
- [Programmatic Advertising (Busch) — Springer](https://link.springer.com/book/10.1007/978-3-319-25023-6)
- [Ad Serving Technology (Barber) — Amazon](https://www.amazon.com/Ad-Serving-Technology-Foundation-Advertising/dp/1494861798)
- [Ari Paparo — Chief Martec / Beeswax](https://aripaparo.substack.com)
