# Intent Data & ABM: Guides, Methodologies & Frameworks
## Comprehensive Research Report for B2B Intent-Driven Account-Based Marketing
**Context:** B2B marketing analytics company, Russian + global markets  
**Date:** April 2026  
**Category:** 07 — Intent Data / ABM  
**Scope:** 32 guides/frameworks/resources across 8 sections

---

## Overview

Account-Based Marketing canon is overwhelmingly US-first. The foundational books, major frameworks, certification programs, and benchmark studies all originate from a tight cluster of American practitioners and vendors — Terminus, Demandbase, 6sense, RollWorks — who built the discipline starting around 2013–2016. The result is a mature, well-documented methodology with clear progression from strategic frameworks (Flipped Funnel, TEAM, RAMP) through operational playbooks (TAL scoring, MQA staging, buying-committee mapping) to measurement standards (Forrester B2B benchmarks, Gartner ABM MQ, SiriusDecisions Demand Waterfall). Intent data in particular remains US-dominant: the major providers (Bombora, G2, TechTarget Priority Engine, 6sense) are built on English-language behavioral signals from North American / Western European web properties, and their predictive models are calibrated on industries where digital research behavior is a reliable purchase-intent proxy.

The Russian B2B marketing culture has a smaller but distinct tradition. The ABM concept arrived approximately five to seven years later than in the US, is referred to as "маркетинг ключевых клиентов" in practitioner circles, and lives primarily in enterprise telecoms, fintech, and SaaS contexts. Intent data infrastructure is almost entirely absent as a commercial product: Bombora and 6sense have no meaningful Russian-language corpus, and LinkedIn — the foundational signal source for most Western ABM toolchains — is blocked in Russia. Practitioners substitute open government registries (ЕГРЮЛ, Rusprofile), Kontur.Fokus for firmographic enrichment, TenChat as a professional-network proxy, and direct-relationship intelligence sourced from trade conferences and partner ecosystems. This gap is both a constraint and an opportunity for teams building intent-data products for the Russian market.

---

## Quick Reference Rankings

| # | Title | Type | Geo | Level | Must-Read? |
|---|-------|------|-----|-------|------------|
| 1 | *ABM Is B2B* (Vajre & Spett) | Book | 🌍 US | Foundational | Yes |
| 2 | *Account-Based Marketing* (Vajre & Spett) | Book | 🌍 US | Foundational | Yes |
| 3 | TEAM Framework (Terminus) | Framework | 🌍 US | Strategic | Yes |
| 4 | Bowtie Funnel (Winning by Design) | Framework | 🌍 US | Revenue | Yes |
| 5 | 6sense University — ABM Fundamentals | Course | 🌍 US | Practitioner | Yes |
| 6 | Terminus ABM Academy | Course | 🌍 US | Practitioner | Yes |
| 7 | Jon Miller — Demandbase Blog | Blog | 🌍 US | Expert | Yes |
| 8 | TOPO ABM Benchmark Report | Benchmark | 🌍 US | Data | Yes |
| 9 | TAL→MQA→SAL→SQL Stage Model | Methodology | 🌍 US | Operational | Yes |
| 10 | Илья Балахнин — Paper Planes | Blog/RU | 🇷🇺 RU | Strategic | Yes |

---

## Section 1 — Books

### 1. *Account-Based Marketing: How to Target and Engage the Companies That Will Grow Your Revenue*
| Field | Detail |
|-------|--------|
| **Author** | Sangram Vajre, Eric Spett |
| **Type** | Book |
| **Geo** | 🌍 US |
| **Level** | Foundational |
| **Time** | 4–6 hours |
| **Cost** | ~$25 (print/Kindle) |
| **URL** | https://www.wiley.com/en-us/Account+Based+Marketing-p-9781119572237 — verify |

**Why it matters:** The first full-length treatment of ABM as a discipline. Vajre (Terminus co-founder) and Spett introduce the Flipped Funnel concept — moving from lead-volume logic to account-centric pipeline — and provide the first practitioner framework for ICP definition, account selection, and measurement. Establishes vocabulary (TAL, named accounts, account scoring) that every subsequent ABM tool and course uses. Required pre-reading before any intent-data implementation because intent signals are meaningless without a defined account universe to score them against.

**Core methodology:**
- Flipped Funnel: Identify → Expand → Engage → Advocate (account replaces lead as unit of motion)
- ICP definition via firmographic + technographic + behavioral fit
- Named account list construction and tiering (1:1 / 1:few / 1:many)
- Cross-functional alignment: marketing + sales + CS share the account

---

### 2. *ABM Is B2B: Why B2B Marketing and Sales Is Broken and How to Fix It*
| Field | Detail |
|-------|--------|
| **Author** | Sangram Vajre, Eric Spett |
| **Type** | Book |
| **Geo** | 🌍 US |
| **Level** | Strategic / Advanced |
| **Time** | 5–7 hours |
| **Cost** | ~$20 (print/Kindle) |
| **URL** | https://www.abmisb2b.com — verify |

**Why it matters:** The sequel and conceptual upgrade to the first book. Argues that ABM is not a tactic but the default operating model for B2B — the "ABM is B2B" thesis. Introduces TEAM Framework (Target-Engage-Activate-Measure) as a structured four-phase execution model. More operationally detailed than the first book; covers intent data integration, buying-committee orchestration, and how to instrument ABM at scale. Widely cited in practitioner curricula at Terminus ABM Academy and Demandbase Academy.

**Core methodology:**
- TEAM Framework (see Section 2 — Frameworks for full detail)
- Intent data as the engine of account prioritization (not just fit scoring)
- "Buying committee" as the unit of engagement (not a single decision-maker)
- Measurement shift: pipeline influence + account progression vs. MQLs

---

### 3. *Intent Data: A Practitioner's Guide to B2B Demand Generation*
| Field | Detail |
|-------|--------|
| **Author** | Laura Patterson |
| **Type** | Book |
| **Geo** | 🌍 US |
| **Level** | Practitioner / Technical |
| **Time** | 6–8 hours |
| **Cost** | ~$30 |
| **URL** | https://www.amazon.com/Intent-Data-Practitioners-Demand-Generation — URL requires verification |

**Why it matters:** The only book-length treatment specifically dedicated to intent data mechanics. Patterson covers signal taxonomy (first-party vs. second-party vs. third-party intent), decay models, scoring architecture, and integration with MAP/CRM workflows. Particularly valuable for teams building their own intent-data infrastructure because it demystifies vendor black boxes and gives practitioners the vocabulary to evaluate data quality. Essential for anyone working on Russian-market intent data alternatives given that Western providers' signals do not apply directly.

**Core methodology:**
- Signal taxonomy: first-party (web, CRM, product), second-party (partner networks, G2/TrustRadius reviews), third-party (Bombora co-op, content syndication)
- Intent decay model: signals lose predictive value at different rates (topic surge vs. individual visit vs. form fill)
- Scoring architecture: composite intent score = topic relevance × recency × depth × account fit
- Integration pipeline: intent platform → MAP enrichment → CRM routing → SDR prioritization queue

---

### 4. *Revenue Architecture* (Winning by Design)
| Field | Detail |
|-------|--------|
| **Author** | Jacco van der Kooij, Winning by Design |
| **Type** | Book / Framework Compendium |
| **Geo** | 🌍 US/Global |
| **Level** | Revenue Leadership |
| **Time** | 8–10 hours |
| **Cost** | ~$35 (print) / Free digital excerpts on wbd.io |
| **URL** | https://www.winningbydesign.com/revenue-architecture — verify |

**Why it matters:** Introduces the Bowtie Funnel as a replacement for the linear sales funnel — recognizing that B2B revenue is recurring and that retention/expansion are mirror images of acquisition. Defines NDR (Net Dollar Retention) as the primary health metric. Directly relevant to ABM because account-based motion applies equally to expansion and retention as to new logo acquisition. The Bowtie model is now referenced in virtually every modern ABM planning conversation.

---

### 5. *Predictable Revenue: Turn Your Business Into a Sales Machine with the $100 Million Best Practices of Salesforce.com*
| Field | Detail |
|-------|--------|
| **Author** | Aaron Ross, Marylou Tyler |
| **Type** | Book |
| **Geo** | 🌍 US |
| **Level** | Foundational |
| **Time** | 4–5 hours |
| **Cost** | ~$18 (print/Kindle) |
| **URL** | https://predictablerevenue.com/book — verify |

**Why it matters:** While not an ABM book per se, *Predictable Revenue* established the outbound specialization model (SDR/AE split), the concept of cold calling 2.0 (research-first, no cold calls), and the pipeline-as-machine metaphor that ABM later inherited and upgraded. Understanding its limitations — it optimizes for volume and MQLs, not account progression — explains *why* ABM emerged as a corrective. Also introduced "Spears, Nets, Seeds" demand-gen taxonomy still used to categorize ABM tiers.

---

## Section 2 — Frameworks

### 6. TEAM Framework (Target → Engage → Activate → Measure)
| Field | Detail |
|-------|--------|
| **Origin** | Terminus (Sangram Vajre) |
| **Type** | Strategic Execution Framework |
| **Geo** | 🌍 US |
| **Level** | Practitioner |
| **URL** | https://terminus.com/abm-resources/ — verify |

**Why it matters:** The most widely adopted ABM execution framework. Four sequential phases map to a complete program:
- **Target:** Define ICP, build TAL (Target Account List), score by fit + intent + engagement. Segment into Tier 1 (1:1), Tier 2 (1:few), Tier 3 (1:many).
- **Engage:** Orchestrate multi-channel touches across the buying committee — display ads, LinkedIn, email, direct mail, events — timed to intent signals.
- **Activate:** Enable sales with account intelligence dashboards, buying-committee maps, intent alerts. Create sales plays tied to signal triggers.
- **Measure:** Track account progression through pipeline stages, not lead volume. Report on account engagement score, pipeline coverage, deal velocity, win rate by tier.

Practical value: provides a shared vocabulary for marketing-sales alignment conversations and a natural audit checklist for ABM program health.

---

### 7. RAMP Framework (Reach → Activate → Measure → Predict)
| Field | Detail |
|-------|--------|
| **Origin** | Demandbase / Jon Miller |
| **Type** | Go-to-Market Framework |
| **Geo** | 🌍 US |
| **Level** | Strategic |
| **URL** | https://www.demandbase.com/blog/ — verify individual post |

**Why it matters:** Demandbase's answer to TEAM. Emphasizes the predictive loop: measurement feeds back into model refinement, which improves targeting, which generates better measurement data. The "Predict" phase is where intent data becomes the primary input — AI-driven propensity scores replace manual account selection. RAMP makes explicit what TEAM implies: ABM at scale requires machine learning, not just process discipline. Critical reading for teams evaluating 6sense or Demandbase for their predictive ABM layer.

---

### 8. Bowtie Funnel (Winning by Design)
| Field | Detail |
|-------|--------|
| **Origin** | Jacco van der Kooij, Winning by Design |
| **Type** | Revenue Model / Funnel Architecture |
| **Geo** | 🌍 US/Global |
| **Level** | Revenue Leadership |
| **URL** | https://www.winningbydesign.com/blog/the-bowtie-model — verify |

**Why it matters:** Replaces the linear funnel with a symmetric model: left side = acquisition (Awareness → Interest → Evaluate → Purchase), right side = expansion (Adopt → Retain → Expand → Advocate). The central node is "Customer" — the moment of recurring value delivery. Intent signals apply to both sides: a customer showing intent on competitive solutions is an expansion/retention risk; a prospect showing intent on your category is an acquisition opportunity. ABM programs that only target new logos leave half the Bowtie dark.

---

### 9. 1:1 / 1:Few / 1:Many ABM Tiering
| Field | Detail |
|-------|--------|
| **Origin** | ITSMA (Jon Miller, Alicia Tillman) |
| **Type** | Resource Allocation Framework |
| **Geo** | 🌍 US |
| **Level** | Operational |
| **URL** | https://www.itsma.com/research/ — verify |

**Why it matters:** The original ITSMA tiering model defines how to allocate ABM investment across account segments. **1:1 (Strategic ABM):** fully customized plays for 5–50 named accounts, each with dedicated budget, custom content, executive outreach. **1:Few (ABM Lite):** cluster of 10–100 accounts sharing industry or persona, semi-customized campaigns. **1:Many (Programmatic ABM):** hundreds to thousands of accounts targeted with personalized-at-scale tactics (intent-triggered ads, dynamic content). Intent data is most powerful at 1:Many scale where manual signal reading is impossible. This tiering model determines how a team should spend its intent data budget.

---

### 10. Account Scoring: ICP Fit + Intent + Engagement
| Field | Detail |
|-------|--------|
| **Origin** | 6sense / Bombora / common practitioner synthesis |
| **Type** | Scoring Methodology |
| **Geo** | 🌍 US |
| **Level** | Technical |
| **URL** | https://6sense.com/blog/account-scoring/ — verify |

**Why it matters:** The composite account score is the operational heart of any ABM program. Three dimensions: **(1) ICP Fit** — firmographic and technographic match (industry, size, tech stack, geography). **(2) Intent** — third-party topic surge (Bombora), G2 category research, content consumption, search behavior. **(3) Engagement** — first-party signals (web visits, email opens, ad clicks, event attendance, product usage). Accounts that score high on all three are "in-market now" and should trigger immediate sales activation. Understanding the decay rates of each dimension (engagement decays fastest; fit changes slowest) is essential for scoring model maintenance.

---

### 11. MEDDPICC Qualification Framework
| Field | Detail |
|-------|--------|
| **Origin** | John McMahon (PTC origin, now ubiquitous) |
| **Type** | Deal Qualification Framework |
| **Geo** | 🌍 US |
| **Level** | Sales / AE |
| **URL** | https://www.meddpicc.com — verify |

**Why it matters:** Metrics → Economic Buyer → Decision Criteria → Decision Process → Paper Process → Identify Pain → Champion → Competition. MEDDPICC is the qualification lens that turns ABM-sourced accounts into closeable pipeline. Intent signals help identify when an account is likely at the "Decision Criteria" or "Decision Process" stage — they show the research behavior that precedes vendor evaluation. SDR/AE teams trained on MEDDPICC can use intent data to prioritize outreach timing: reach accounts at "Identify Pain" moment, not after they've already built their shortlist.

---

### 12. BANT vs. MEDDIC: Legacy vs. Modern Qualification
| Field | Detail |
|-------|--------|
| **Origin** | BANT: IBM (1960s); MEDDIC: PTC (1990s) |
| **Type** | Qualification Comparison |
| **Geo** | 🌍 US |
| **Level** | Sales / Strategic |
| **URL** | Multiple sources — search "BANT vs MEDDIC comparison" |

**Why it matters:** BANT (Budget-Authority-Need-Timeline) is the default qualification model most B2B teams were trained on. MEDDIC/MEDDPICC is its modern replacement for complex enterprise deals. The comparison matters for ABM because BANT-trained SDRs disqualify accounts that show strong intent signals but haven't explicitly confirmed budget — a false negative that kills pipeline. MEDDIC-trained reps use intent signals to enter accounts at pain-identification stage, before budget is formally allocated. ABM teams need to audit which qualification model their SDRs use before deploying intent data activation workflows.

---

### 13. Flipped Funnel
| Field | Detail |
|-------|--------|
| **Origin** | Sangram Vajre / Terminus |
| **Type** | Conceptual Model |
| **Geo** | 🌍 US |
| **Level** | Strategic |
| **URL** | https://terminus.com/blog/the-flipped-funnel/ — verify |

**Why it matters:** The Flipped Funnel inverts traditional demand generation: instead of casting wide to generate leads and then filtering down to qualified accounts, ABM starts with a defined account list and expands engagement within it. The funnel goes from top (all companies) to narrow (ICP-fit accounts) to wide again (multiple stakeholders within each account). This model makes intent data the prioritization mechanism at the top of the inverted funnel — you're not qualifying leads out, you're identifying which pre-selected accounts are showing active buying signals right now.

---

## Section 3 — Courses

### 14. Terminus ABM Academy
| Field | Detail |
|-------|--------|
| **Provider** | Terminus |
| **Type** | Certification Course |
| **Geo** | 🌍 US |
| **Level** | Practitioner |
| **Time** | 6–8 hours (self-paced) |
| **Cost** | Free |
| **URL** | https://terminus.com/abm-resources/abm-academy/ — verify |

**Why it matters:** Terminus is one of the two founding ABM platforms (alongside Demandbase), and their Academy is the most practitioner-focused free training available. Covers ICP definition, TAL construction, channel orchestration, measurement and attribution — all grounded in the TEAM framework. Includes playbooks for SDR activation, executive gifting cadences, and Tier 1/2/3 program design. Certification is recognized in hiring for ABM roles at mid-market B2B companies.

---

### 15. Demandbase Academy — ABM Certification
| Field | Detail |
|-------|--------|
| **Provider** | Demandbase |
| **Type** | Certification Course |
| **Geo** | 🌍 US |
| **Level** | Practitioner to Advanced |
| **Time** | 8–10 hours |
| **Cost** | Free (with Demandbase account; partial content free) |
| **URL** | https://academy.demandbase.com — verify |

**Why it matters:** Demandbase Academy covers the full ABM stack from the perspective of a platform that combines advertising, intent data (via the Demandbase Data Cloud), and CRM integration. Particularly strong on intent signal interpretation and predictive account scoring. The "Go-to-Market" certification tracks are structured around the RAMP framework. Required for anyone evaluating Demandbase as an intent platform; also useful as vendor-neutral ABM curriculum because the conceptual modules are platform-agnostic.

---

### 16. 6sense University — Revenue AI & ABM Fundamentals
| Field | Detail |
|-------|--------|
| **Provider** | 6sense |
| **Type** | Certification / Learning Path |
| **Geo** | 🌍 US |
| **Level** | Practitioner |
| **Time** | 10–15 hours (full curriculum) |
| **Cost** | Free (registration required) |
| **URL** | https://6sense.com/university/ — verify |

**Why it matters:** 6sense University is the deepest publicly available curriculum on predictive intent scoring and AI-driven ABM. Covers the 6sense Revenue AI platform but also teaches transferable concepts: dark funnel identification (anonymous account research before any form fill), buying stage prediction (Awareness → Consideration → Decision → Purchase), and the mechanics of third-party intent signal aggregation. The "dark funnel" module alone is worth the investment — it explains why 67–90% of B2B buying research happens before a prospect ever identifies themselves, and how to surface that signal.

---

### 17. Winning by Design — Revenue Collective / GTM School
| Field | Detail |
|-------|--------|
| **Provider** | Winning by Design |
| **Type** | Paid Cohort Course |
| **Geo** | 🌍 US/Global |
| **Level** | Revenue Leadership |
| **Time** | 8 weeks (cohort) |
| **Cost** | $1,500–$3,000 per person |
| **URL** | https://www.winningbydesign.com/revenue-collective — verify |

**Why it matters:** WbD's Revenue Collective trains go-to-market leaders on recurring revenue architecture. The Bowtie Funnel, SPICED sales methodology, and NDR-first measurement framework are taught as an integrated system. For ABM teams that have adopted account-centric motion, WbD provides the measurement language (account health score, time-to-value, expansion signal triggers) that connects ABM activity to board-level revenue metrics. Expensive relative to free vendor academies but provides peer cohort discussion and live case work.

---

### 18. LinkedIn B2B Institute — B2B Marketing Resources
| Field | Detail |
|-------|--------|
| **Provider** | LinkedIn B2B Institute |
| **Type** | Research Reports + Webinar Series |
| **Geo** | 🌍 US/Global |
| **Level** | Strategic |
| **Time** | Variable (reports 30–60 min each) |
| **Cost** | Free |
| **URL** | https://www.linkedin.com/business/marketing/b2b-institute — verify |

**Why it matters:** LinkedIn B2B Institute publishes research-grade reports on B2B marketing effectiveness, buyer behavior, and category creation. Key publications include "The Long and Short of It" (B2B brand vs. demand balance), "The 5% Problem" (only 5% of your market is in-market at any time — the foundational argument for intent data investment), and category-specific demand landscapes. The 5% insight directly explains why ABM + intent data outperforms broad-reach demand gen: you're concentrating resources on the 5% who are actually buying.

---

## Section 4 — Blogs & People

### 19. Sangram Vajre — Terminus Co-Founder, "Move" Podcast
| Field | Detail |
|-------|--------|
| **Type** | Blog / Podcast / LinkedIn |
| **Geo** | 🌍 US |
| **Level** | Foundational / Strategic |
| **URL** | https://sangramvajre.com — verify; LinkedIn: linkedin.com/in/sangramvajre |

**Why it matters:** Vajre is the practitioner most associated with popularizing ABM as a mainstream B2B discipline. His "Move" podcast interviews GTM leaders on scaling ABM programs. His LinkedIn content is consistently among the highest-signal ABM commentary available — equal weight given to strategy, team alignment, and measurement. Follow for first-signal awareness of how the ABM discipline is evolving.

---

### 20. Jon Miller — Demandbase CMO, ABM Pioneer
| Field | Detail |
|-------|--------|
| **Type** | Blog / LinkedIn / Speaking |
| **Geo** | 🌍 US |
| **Level** | Expert / Technical |
| **URL** | https://www.demandbase.com/blog/author/jon-miller/ — verify |

**Why it matters:** Miller is the intellectual architect of modern ABM theory. Before Demandbase, he co-founded Marketo and defined marketing automation. At Demandbase, he formalized the intent data category and wrote the most cited technical pieces on predictive ABM. His writing on dark funnel identification, account-level attribution, and the transition from MQL to MQA (Marketing Qualified Account) is required reading for anyone building an ABM measurement framework. More technically rigorous than Vajre; more valuable for practitioners building systems than marketers building strategy.

---

### 21. Brandon Redlinger — Growth & ABM Practitioner
| Field | Detail |
|-------|--------|
| **Type** | Blog / LinkedIn |
| **Geo** | 🌍 US |
| **Level** | Practitioner |
| **URL** | https://www.linkedin.com/in/brandonredlinger — verify |

**Why it matters:** Redlinger has held ABM and growth roles at Engagio, RollWorks, and other ABM platforms, giving him a uniquely multi-vendor perspective. His writing on account scoring models, SDR activation workflows, and ABM program audits is consistently practical. Less theoretical than Miller; more useful for teams implementing their first ABM program and looking for "what should we actually do in week 2."

---

### 22. Samantha Stone — The Marketing Advisory Network
| Field | Detail |
|-------|--------|
| **Type** | Blog / Book / Advisory |
| **Geo** | 🌍 US |
| **Level** | Strategic |
| **URL** | https://www.themangroup.com — verify |

**Why it matters:** Stone's focus is complex B2B buying dynamics — how large committees make purchase decisions and how marketing should respond. Her work on "mobilizers" (internal champions who drive change) and "Heroic Buyers" applies directly to buying-committee mapping in ABM. Her perspective is practitioner-advisory rather than platform-vendor, so it's not shaped by the incentive to over-count ABM attribution.

---

### 23. Corrina Owens — ABM Practitioner, Community Builder
| Field | Detail |
|-------|--------|
| **Type** | LinkedIn / Community |
| **Geo** | 🌍 US |
| **Level** | Practitioner |
| **URL** | https://www.linkedin.com/in/corrinaowens — verify |

**Why it matters:** Owens brings a community-led growth lens to ABM, focusing on how peer influence and community signals can supplement or replace traditional intent data in verticals where Bombora coverage is thin (e.g. niche SaaS, developer tools, Russian-adjacent markets). Her work on "warm outbound" using community engagement signals as intent proxies is directly applicable to teams building intent programs in markets underserved by commercial intent vendors.

---

### 24. Trish Bertuzzi — The Bridge Group, SDR/ABM Activation
| Field | Detail |
|-------|--------|
| **Type** | Blog / Book (*The Sales Development Playbook*) / Advisory |
| **Geo** | 🌍 US |
| **Level** | SDR / Revenue Operations |
| **URL** | https://www.bridgegroupinc.com/blog — verify |

**Why it matters:** Bertuzzi's Bridge Group is the leading research firm on SDR team design and inside sales. Her annual SDR benchmark reports (conversion rates, ramp times, quota attainment) are the standard reference for resourcing ABM activation teams. The "SDR as ABM activation layer" model — where SDRs receive intent-triggered account alerts and execute high-personalization outreach — depends entirely on team design principles Bertuzzi has documented over 15+ years. Essential for any ABM program that includes an outbound sales motion.

---

### 25. Илья Балахнин — Paper Planes Agency (🇷🇺 RU)
| Field | Detail |
|-------|--------|
| **Type** | Blog / YouTube / LinkedIn / Книги |
| **Geo** | 🇷🇺 RU |
| **Level** | Стратегический |
| **URL** | https://paper-planes.ru/blog — verify; YouTube: Paper Planes |

**Why it matters:** Балахнин является наиболее системным русскоязычным практиком в области B2B-маркетинга. Его концепция "Customer Journey Architecture" и подход к сегментации корпоративных клиентов — ближайший русскоязычный аналог ICP-логики ABM. Блог Paper Planes регулярно публикует кейсы по B2B-маркетингу в российских реалиях (промышленность, финтех, IT-аутсорс), где западные intent-платформы недоступны. Особенно полезны материалы по firmographic-сегментации через открытые реестры и по построению аккаунт-базированных программ без CRM-интеграции западного уровня.

---

### 26. vc.ru — B2B Marketing Content (🇷🇺 RU)
| Field | Detail |
|-------|--------|
| **Type** | Platform / Колонки |
| **Geo** | 🇷🇺 RU |
| **Level** | Practitioner to Strategic |
| **URL** | https://vc.ru/marketing |

**Why it matters:** vc.ru является основной площадкой для публикации B2B-маркетинговых кейсов в России. В разделах "Маркетинг" и "B2B" регулярно появляются колонки от практиков корпоративных продаж Сбера, Ростелекома, 1С-Битрикс и SaaS-стартапов. Аналога западных "demand gen" блогов нет, но этот контент дает реалистичное представление о том, как российские B2B-команды думают об account-based подходах, какие инструменты они реально используют, и где именно находится методологический разрыв по сравнению с US-практиками.

---

## Section 5 — Benchmarks

### 27. TOPO (Gartner) ABM Benchmark Report
| Field | Detail |
|-------|--------|
| **Provider** | TOPO Research (acquired by Gartner) |
| **Type** | Annual Benchmark Report |
| **Geo** | 🌍 US |
| **Level** | Strategic / Data |
| **Cost** | Gartner subscription required (~$10K+) or via analyst briefing |
| **URL** | https://www.gartner.com/en/sales/insights/account-based-marketing — verify |

**Why it matters:** TOPO's ABM benchmark reports are the gold standard for program performance data: average account engagement rates, TAL conversion benchmarks, pipeline influence percentages, and technology stack adoption rates. Before TOPO was absorbed into Gartner, it produced the most practitioner-accessible ABM data. The core finding that ABM programs outperform non-ABM programs by 2–3x on win rate and deal size is sourced from TOPO data and reproduced in every ABM vendor pitch deck. Having access to the underlying benchmark — not just vendor-cited excerpts — is essential for program design and executive reporting.

---

### 28. Gartner Magic Quadrant for Account-Based Marketing Platforms
| Field | Detail |
|-------|--------|
| **Provider** | Gartner |
| **Type** | Vendor Evaluation Report |
| **Geo** | 🌍 US/Global |
| **Level** | Strategic / Procurement |
| **Cost** | Gartner subscription or complimentary via vendor request |
| **URL** | https://www.gartner.com/en/marketing/research — verify for latest edition |

**Why it matters:** The Gartner ABM MQ is the primary reference for platform selection decisions. Leaders (typically 6sense, Demandbase, Terminus) are differentiated by intent data depth, AI capabilities, and enterprise integration. Challengers and Niche Players often have better fit for mid-market or specific use cases. For teams building intent-data products, the MQ's capability criteria define the competitive table stakes: if your product doesn't address these categories, enterprise buyers won't include you in evaluations.

---

### 29. Forrester B2B Revenue Benchmarks
| Field | Detail |
|-------|--------|
| **Provider** | Forrester Research |
| **Type** | Annual Benchmark / Survey Reports |
| **Geo** | 🌍 US/Global |
| **Level** | Strategic |
| **Cost** | Forrester subscription or individual report (~$2,500) |
| **URL** | https://www.forrester.com/research/b2b-marketing/ — verify |

**Why it matters:** Forrester's B2B benchmarks cover pipeline conversion rates, marketing-sourced revenue percentages, and technology investment trends. The "B2B Buyer Journey Survey" is particularly valuable — it tracks how many interactions, stakeholders, and channels are involved in typical B2B purchases. The "average 27 touches across 6+ channels over 6–18 months" finding is Forrester data, and it directly justifies the multi-channel orchestration central to ABM programs. Also covers alignment metrics (SLA attainment between marketing and sales, MQA-to-SAL conversion rates).

---

### 30. 6sense "State of ABM" / ROI of ABM Studies
| Field | Detail |
|-------|--------|
| **Provider** | 6sense |
| **Type** | Annual Research Report |
| **Geo** | 🌍 US |
| **Level** | Practitioner / Data |
| **Cost** | Free (gated download) |
| **URL** | https://6sense.com/resources/reports/ — verify for latest edition |

**Why it matters:** 6sense publishes annual "State of ABM" research based on aggregated platform data from their customer base. Key findings include dark funnel attribution rates (what percentage of pipeline was researching anonymously before contact), buying stage prediction accuracy, and the correlation between intent signal volume and pipeline conversion. While the data is vendor-generated and should be read critically, the scale of the 6sense data set (thousands of B2B companies) makes the aggregate findings directionally reliable. The ROI studies also provide the language for internal investment justification conversations.

---

## Section 6 — Methodologies & Playbooks

### 31. TAL → Engagement → MQA → SAL → SQL Stage Model
| Field | Detail |
|-------|--------|
| **Origin** | Demandbase / SiriusDecisions (now Forrester B2B) synthesis |
| **Type** | Pipeline Stage Methodology |
| **Geo** | 🌍 US |
| **Level** | Operational |
| **URL** | https://www.demandbase.com/blog/mqa-marketing-qualified-account/ — verify |

**Why it matters:** The ABM-native pipeline stage model replaces lead-centric MQL with account-centric MQA. **TAL (Target Account List):** ICP-fit accounts selected for program entry. **Engagement:** account shows first-party signals (web visit, ad click, content download). **MQA (Marketing Qualified Account):** composite score (fit + intent + engagement) crosses threshold — account is "in-market." **SAL (Sales Accepted Lead/Account):** SDR or AE reviews and accepts for active outreach. **SQL (Sales Qualified Lead/Opportunity):** first meaningful sales conversation held, opportunity created. Each stage transition requires explicit criteria; without them, "ABM" becomes relabeled lead gen. Intent data specifically powers the Engagement → MQA transition: it's the signal that tells you an anonymous account crossing your threshold is actually in-market.

---

### 32. Intent-Signal Decay Model
| Field | Detail |
|-------|--------|
| **Origin** | Bombora / Laura Patterson synthesis |
| **Type** | Technical Methodology |
| **Geo** | 🌍 US |
| **Level** | Technical |
| **URL** | https://bombora.com/blog/intent-data-scoring/ — verify |

**Why it matters:** Intent signals have a shelf life. A topic surge showing an account researching "CRM software" is actionable for approximately 30–45 days; a G2 product page visit is actionable for 7–14 days; a form fill on a competitor's site is actionable for 1–3 days. Building a scoring model without decay logic means treating a 60-day-old signal with the same urgency as a same-week signal — this produces false positives and trains SDRs to distrust intent data. The decay model defines the recency weighting in composite account scores and determines the frequency of score recalculation. Essential for any team building their own intent-scoring infrastructure (especially relevant for Russian market where commercial intent feeds are unavailable and proxy signals must be manually sourced and decayed).

---

### 33. ICP Definition Checklist
| Field | Detail |
|-------|--------|
| **Origin** | Common practitioner synthesis (Terminus, Demandbase, Clay) |
| **Type** | Operational Checklist |
| **Geo** | 🌍 US |
| **Level** | Foundational |
| **URL** | https://clay.com/blog/ideal-customer-profile — verify |

**Why it matters:** ICP (Ideal Customer Profile) definition is the first step in any ABM program — without it, intent signals cannot be filtered against a relevant account universe. A complete ICP includes firmographic (industry, employee count, revenue, geography, company age, funding stage), technographic (tech stack, tools in use, cloud vs. on-prem), psychographic (growth vs. optimize mindset, risk tolerance), and behavioral (buying cycle length, typical buying committee composition, preferred channels) dimensions. For Russian market adaptation: firmographic maps directly to ОКВЭД codes + ЕГРЮЛ registry data; technographic requires alternative sources (job postings, Kontur.Fokus); behavioral requires primary research since no panel data exists.

---

### 34. Buying Committee Mapping Methodology
| Field | Detail |
|-------|--------|
| **Origin** | Gartner (CEB "Challenger Sale" research) + ABM practitioner synthesis |
| **Type** | Account Intelligence Methodology |
| **Geo** | 🌍 US |
| **Level** | Advanced |
| **URL** | https://www.gartner.com/en/sales/insights/buying-committees — verify |

**Why it matters:** B2B purchases involve on average 6–10 stakeholders with different roles: Economic Buyer (budget authority), Champion (internal advocate), Users (operational implementers), Influencers (advisory voices), Blockers (risk/compliance/procurement). Buying committee mapping identifies who holds each role at a specific account, what their individual priorities are, and which content / channel / message is appropriate for each. Intent data can be mapped to buying committee stages: a CISO researching "SOC 2 compliance" is a different signal than a VP of Engineering researching "API integration capabilities." Without committee mapping, intent data activation targets the wrong person with the wrong message.

---

### 35. One-to-One Executive Gifting Cadence
| Field | Detail |
|-------|--------|
| **Origin** | Sendoso / Alyce / ABM practitioner playbooks |
| **Type** | Tier-1 ABM Activation Playbook |
| **Geo** | 🌍 US |
| **Level** | Advanced / Tier-1 Specific |
| **URL** | https://www.sendoso.com/resources/ — verify |

**Why it matters:** For Tier-1 (1:1) ABM accounts — typically 5–20 named strategic accounts worth $500K+ ARR each — direct mail and executive gifting are activation tactics that significantly outperform digital-only ABM. The cadence: (1) Intent signal detected → account enters active phase. (2) Research executive's interests, company milestone. (3) Personalized gift (book, experience, donation to their cause) with handwritten note. (4) LinkedIn connection + personalized message same day. (5) Personalized email with business-relevant insight 3 days later. (6) SDR call referencing gift and shared interest. ROI: 10–40% response rates vs. 1–3% for cold outreach, per Sendoso data. Particularly relevant for Russian Tier-1 programs where relationship-based sales culture makes personalized outreach disproportionately effective.

---

### 36. ABM Dark Funnel Identification Playbook
| Field | Detail |
|-------|--------|
| **Origin** | 6sense / G2 / Bombora |
| **Type** | Signal Capture Methodology |
| **Geo** | 🌍 US |
| **Level** | Advanced |
| **URL** | https://6sense.com/blog/dark-funnel/ — verify |

**Why it matters:** The "dark funnel" refers to all buyer research activity that happens before a prospect self-identifies — anonymous web visits, third-party review site research, content consumption via syndication, peer community discussions. Gartner estimates 67%+ of the B2B buyer journey is complete before first vendor contact; 6sense places it higher at 80–90%. Dark funnel identification uses reverse IP lookup, content syndication tags, review site behavioral data (G2, TrustRadius), and third-party intent co-ops (Bombora) to surface anonymous account research. For Russian market: most of these signals are unavailable because the underlying data infrastructure does not exist. Alternative dark funnel proxies include monitoring Habr.com topic discussions, tracking LinkedIn company page followers from Russian IP ranges (where LinkedIn is accessible via VPN), and analyzing inbound organic traffic by company IP.

---

## 🇷🇺 Russian Canon

### RC-1. Илья Балахнин + Paper Planes — B2B Marketing Framework
**Type:** Blog, YouTube, консалтинговая практика  
**URL:** https://paper-planes.ru — verify  
**Why it matters:** Наиболее систематизированный русскоязычный подход к B2B-маркетингу. Балахнин разработал методологию "Маркетинг по данным" — data-driven сегментация клиентов, построение customer journey для корпоративных сегментов. Работы по ценностным предложениям в B2B (B2B Value Matrix) являются ближайшим аналогом ICP-логики для российского рынка. Регулярные видеолекции на YouTube доступны бесплатно.

### RC-2. MegaFon B2B Academy — Обучение корпоративным продажам
**Type:** Корпоративная образовательная программа  
**URL:** https://b2b.megafon.ru/academy — URL requires verification  
**Why it matters:** МегаФон является одним из немногих российских игроков, систематически документирующих B2B GTM-методологию в открытом доступе. Материалы по account-based подходу к корпоративным клиентам телеком-компании отражают реальную практику крупнейших B2B-продавцов в РФ — от федеральных тендеров до enterprise SaaS-продаж.

### RC-3. Kontur.Fokus как Proxy для Firmographic Enrichment
**Type:** Инструмент + методология  
**URL:** https://focus.kontur.ru  
**Why it matters:** В отсутствие Clearbit, ZoomInfo, и Bombora для российского рынка Kontur.Fokus является основным инструментом для firmographic enrichment. Данные ЕГРЮЛ, финансовая отчётность, связанные юридические лица, данные об аффилированных лицах — всё это позволяет строить ICP-скоринг по российским аккаунтам. Kontur Kommersant дополнительно предоставляет данные о тендерах (44-ФЗ, 223-ФЗ), что является уникальным intent-сигналом для B2B-продаж в госсекторе: начало тендерной процедуры — это однозначный in-market сигнал.

### RC-4. TenChat как LinkedIn-Substitute для Professional Network Signals
**Type:** Платформа + методология  
**URL:** https://tenchat.ru  
**Why it matters:** TenChat позиционируется как российский профессиональный нетворк и является наиболее масштабным открытым источником профессиональных данных в РФ после блокировки LinkedIn. Для ABM-программ TenChat полезен как: (1) источник данных о ЛПР (лицах, принимающих решения) в целевых аккаунтах; (2) канал для персонализированного outreach в Tier-1 программах; (3) площадка для мониторинга активности (посты, комментарии) как прокси к профессиональным интересам и болям. Ограничения: значительно меньший охват и активность по сравнению с LinkedIn, слабее представлен enterprise-сегмент.

### RC-5. Нетология — «B2B-маркетинг» курсы
**Type:** Онлайн-курс  
**URL:** https://netology.ru/programs/b2b-marketing — URL requires verification  
**Why it matters:** Нетология является одной из ведущих российских EdTech-платформ, и их курсы по B2B-маркетингу охватывают основные инструменты в российском контексте: email-маркетинг, account-based подход, работу с CRM (amoCRM, Bitrix24), контент-маркетинг для корпоративных клиентов. Программа адаптирована под реалии российского рынка — используемые инструменты, доступные каналы, нормативные ограничения.

### RC-6. Открытые реестры как Intent Data Infrastructure (ЕГРЮЛ + госзакупки)
**Type:** Методология + инструментарий  
**URL:** https://www.gosuslugi.ru/404 (ЕГРЮЛ), https://zakupki.gov.ru (госзакупки)  
**Why it matters:** Для российского рынка систематическое использование открытых государственных реестров является альтернативой commercial intent data: (1) ЕГРЮЛ изменения (регистрация новых юрлиц, смена директора, изменение устава) — firmographic trigger events; (2) Госзакупки (44-ФЗ / 223-ФЗ) — прямой in-market сигнал для компаний, поставляющих государству; (3) СПАРК + Kontur.Fokus — агрегаторы всех открытых данных с удобным API. Методология мониторинга этих сигналов и их интеграции в CRM-приоритизацию является конкурентным преимуществом для любой B2B-команды, работающей на российском рынке.

---

## 🌍 Global Canon

### GC-1. *ABM Is B2B* — Vajre & Spett (see Section 1 #2)
**Core thesis:** ABM is not a tactic — it is the default operating model for B2B. Buying committee orchestration + intent data = modern revenue engine.

### GC-2. TEAM Framework — Terminus (see Section 2 #6)
**Core contribution:** Four-phase structured execution model that created shared vocabulary for ABM program design across marketing, sales, and CS.

### GC-3. 6sense Revenue AI — Dark Funnel + Buying Stage Prediction
**Core contribution:** Operationalized the dark funnel concept at scale. Buying stage prediction (Awareness → Consideration → Decision → Purchase) based on anonymous behavioral signals is now table stakes for enterprise ABM.  
**URL:** https://6sense.com/platform/ — verify

### GC-4. Bombora Intent Data Co-op
**Core contribution:** Created the third-party B2B intent data market. Bombora's co-operative model (800+ B2B content publishers share anonymized behavioral data) is still the largest third-party intent signal set. Understanding Bombora's methodology — topic taxonomy, surge scoring, account-level aggregation — is necessary for evaluating any intent data vendor.  
**URL:** https://bombora.com/about/intent-data/ — verify

### GC-5. Demandbase (Jon Miller) — Account-Based Experience (ABX)
**Core contribution:** Evolved ABM into ABX by adding post-purchase account experience orchestration. The central insight: intent data applies equally to customer success expansion plays as to new logo acquisition. An existing customer showing competitor evaluation intent should trigger retention programs, not just a renewal call.  
**URL:** https://www.demandbase.com/blog/account-based-experience/ — verify

### GC-6. SiriusDecisions (Forrester) Demand Unit Waterfall
**Core contribution:** The most influential pipeline taxonomy in B2B marketing. Replaced the classic funnel with a "demand unit" (buying group) as the primary tracking unit. MQL → Demand Unit Qualified → Sales Qualified → Closed. ABM programs using the Demand Unit Waterfall have a shared language with CFOs and CROs who ask "what is marketing-sourced pipeline?"  
**URL:** https://go.forrester.com/blogs/sirius-decisions-rethinks-the-demand-waterfall/ — URL requires verification

---

## Appendix: 12-Week ABM + Intent Data Learning Path

### Weeks 1–2: Foundations
**Goal:** Build shared vocabulary and conceptual framework before touching any tools.

| Week | Activity | Resource |
|------|----------|----------|
| 1 | Read *ABM Is B2B* (Vajre & Spett) | Book — Section 1 #2 |
| 1 | Watch Paper Planes Балахнин lectures (2 hours) | YouTube — RC-1 |
| 2 | Complete Terminus ABM Academy (free, 6–8 hrs) | Course — Section 3 #14 |
| 2 | Read LinkedIn B2B Institute "5% Problem" report | Report — Section 3 #18 |

**Checkpoint:** Can you define ICP, TAL, MQA, Buying Committee, and explain the Flipped Funnel to a colleague?

---

### Weeks 3–4: Framework Deep Dive
**Goal:** Understand the operational models behind ABM execution.

| Week | Activity | Resource |
|------|----------|----------|
| 3 | Study TEAM Framework in detail (Terminus materials) | Framework — Section 2 #6 |
| 3 | Study Bowtie Funnel (WbD blog + Revenue Architecture excerpts) | Framework — Section 2 #8 |
| 4 | Read *Intent Data* (Laura Patterson) — focus on signal taxonomy + decay model | Book — Section 1 #3 |
| 4 | Complete Demandbase Academy — ABM Certification modules | Course — Section 3 #15 |

**Checkpoint:** Can you design a 3-tier ABM program structure (1:1/1:few/1:many) for a hypothetical B2B company?

---

### Weeks 5–6: Intent Data & Dark Funnel
**Goal:** Understand how intent signals are collected, scored, and activated.

| Week | Activity | Resource |
|------|----------|----------|
| 5 | Complete 6sense University — ABM Fundamentals + Dark Funnel modules | Course — Section 3 #16 |
| 5 | Study Intent-Signal Decay Model | Methodology — Section 6 #32 |
| 6 | Study Account Scoring (ICP fit + intent + engagement composite) | Framework — Section 2 #10 |
| 6 | Read Bombora intent data methodology documentation | GC-4 |

**Checkpoint:** Can you specify the data inputs, scoring formula, and refresh frequency for an account scoring model?

---

### Weeks 7–8: Pipeline Architecture & Measurement
**Goal:** Connect ABM activity to revenue metrics.

| Week | Activity | Resource |
|------|----------|----------|
| 7 | Study TAL → Engagement → MQA → SAL → SQL stage model | Methodology — Section 6 #31 |
| 7 | Read Forrester Demand Unit Waterfall | GC-6 |
| 8 | Study MEDDPICC qualification framework | Framework — Section 2 #11 |
| 8 | Read TOPO/Gartner ABM Benchmark Report (if accessible) or 6sense State of ABM | Benchmarks — Section 5 #27, #30 |

**Checkpoint:** Can you define stage entry/exit criteria for a 5-stage ABM pipeline and map each criterion to a data source?

---

### Weeks 9–10: Activation Playbooks
**Goal:** Learn how ABM programs actually run (SDR activation, gifting cadences, buying-committee plays).

| Week | Activity | Resource |
|------|----------|----------|
| 9 | Study Buying Committee Mapping Methodology | Methodology — Section 6 #34 |
| 9 | Study One-to-One Executive Gifting Cadence | Methodology — Section 6 #35 |
| 10 | Read Bridge Group SDR benchmarks (Trish Bertuzzi) | Blog — Section 4 #24 |
| 10 | Study ABM Dark Funnel Identification Playbook | Methodology — Section 6 #36 |

**Checkpoint:** Can you write a Tier-1 ABM activation sequence for a named account (5-step, multi-channel, personalized to the buying committee)?

---

### Weeks 11–12: Russian Market Adaptation
**Goal:** Translate US-native ABM methodology to Russian market realities.

| Week | Activity | Resource |
|------|----------|----------|
| 11 | Audit Kontur.Fokus API for firmographic enrichment capabilities | RC-3 |
| 11 | Map ОКВЭД taxonomy to ICP definition dimensions | RC-6 |
| 12 | Evaluate TenChat as LinkedIn signal substitute | RC-4 |
| 12 | Design open-registry intent signal monitoring workflow (госзакупки + ЕГРЮЛ) | RC-6 |

**Checkpoint:** Can you write a Russian-market ICP definition using only locally available data sources? Can you design a dark funnel alternative using open registries and Russian professional networks?

---

*Total estimated investment: 80–120 hours over 12 weeks. Resources marked "URL requires verification" should be checked against current vendor websites before accessing — content may have moved or been updated. Russian-market resources (RC series) are subject to availability and regulatory changes.*
