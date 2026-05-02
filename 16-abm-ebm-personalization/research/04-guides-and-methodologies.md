# ABM / EBM / Personalization — Guides, Methodologies & Frameworks
## Comprehensive Research Report: Wave 04
**Category:** 16 — ABM / EBM / Personalization  
**Subdirections:** Account-Based Marketing (ABM), Experimentation / A/B Testing (EBM), Personalization  
**Date:** April 2026  
**Scope:** 30 entries across 8 sections + 12-week learning path

---

## Overview

The ABM–Experimentation–Personalization triad forms a **precision marketing triangle**: ABM narrows focus to the accounts worth winning, experimentation validates which messages and mechanics actually move those accounts, and personalization operationalizes the resulting signal at scale. Together they replace the spray-and-pray volume logic that dominated digital marketing through the 2010s with a compounding flywheel — each experiment tightens personalization, each personalization deepens account engagement, each account win raises the bar for the next ICP revision. The books and frameworks catalogued here span statistical theory (Kohavi, Box), behavioral economics (Lewis), practitioner playbooks (Vajre, Miller), and product-analytics methodology (Thomke), making this the reference layer that sits beneath every tool in waves 01–03.

Experimentation is fundamentally a **truth-finding discipline**, not an optimization hack. Ron Kohavi's core thesis — that most product intuitions are wrong, and only controlled experiments can tell you which ones — applies directly to ABM creative, personalization rule engines, and intent-signal scoring models. Kohavi's "Twyman's Law" (any surprising result is probably an instrumentation bug) is especially relevant in ABM contexts where sample sizes are small and account-level attribution is noisy. On the ABM side, the shift from 1:many to 1:1 orchestration is not a matter of degree but of operating model: a 1:1 ABM motion requires dedicated content, executive sponsorship, and a defined account plan — it cannot be synthesized from a mass-email tool with a first-name merge tag. The frameworks below give practitioners the vocabulary and decision criteria to choose the right tier, validate the right hypothesis, and instrument the right metric.

> **Note on Google Optimize:** Google Optimize was sunset on **September 30, 2023**. Any reference to it in older resources should be treated as obsolete. Successors in the market include VWO, Optimizely, Statsig, LaunchDarkly Experimentation, and AB Tasty.

---

## Section 1 — Books

| # | Title | Type | Author | Geo | Level | Time | Cost | Why It Matters |
|---|-------|------|--------|-----|-------|------|------|----------------|
| 1 | ABM is B2B | Book | Sangram Vajre & Eric Spett | Global | Intermediate | 5–6 h | ~$20 | The canonical manifesto for the ABM category; defines the TEAM framework (Target, Engage, Activate, Measure) and argues ABM is not a tactic but an operating model shift |
| 2 | Account-Based Marketing for Dummies | Book | Sangram Vajre | Global | Beginner | 4–5 h | ~$18 | Practical entry point; covers account selection, ICP construction, tiering (1:1 / 1:few / 1:many), and cross-functional alignment required for ABM success |
| 3 | Trustworthy Online Controlled Experiments | Book | Ron Kohavi, Diane Tang, Ya Xu | Global | Advanced | 12–15 h | ~$55 | The experimentation bible; OEC design, SRM detection, CUPED, Twyman's Law, guardrail metrics — every practitioner doing A/B or multivariate work must read this |
| 4 | Experimentation Works | Book | Stefan Thomke | Global | Intermediate | 6–8 h | ~$30 | Harvard Business School perspective on building a culture of experimentation; emphasizes that experiment velocity, not individual test outcomes, drives competitive advantage |
| 5 | The Undoing Project | Book | Michael Lewis | Global | Beginner | 7–9 h | ~$15 | Biography of Kahneman & Tversky; provides behavioral-economics grounding for understanding why personalization works, why control groups are essential, and why human priors mislead |
| 6 | Statistics for Experimenters | Book | Box, Hunter & Hunter | Global | Advanced | 20+ h | ~$95 | Statistical foundation for designed experiments; DOE, factorial designs, response-surface methods — essential for teams running multi-variable personalization experiments at scale |
| 7 | Conversion Optimization | Book | Khalid Saleh & Ayat Shukairy | Global | Intermediate | 6–8 h | ~$30 | Practitioner guide to CRO methodology; covers experiment design, hypothesis frameworks, and the psychology of website personalization — bridges experimentation theory with web practice |
| 8 | You Should Test That! | Book | Chris Goward | Global | Intermediate | 5–7 h | ~$25 | LIFT Model (Value, Relevance, Clarity, Anxiety, Distraction, Urgency) for hypothesis generation; strong on prioritization frameworks for experimentation roadmaps |
| 9 | Personalization at Scale | Ebook | Dynamic Yield (now Mastercard) | Global | Intermediate | 2–3 h | Free | Practitioner ebook covering the One-to-One → One-to-Many → Predictive personalization spectrum; URL — verify at dynamicyield.com/resources |

---

## Section 2 — Frameworks

### 2.1 Kohavi's OEC (Overall Evaluation Criterion)
- **Author:** Ron Kohavi (ex-Microsoft, ex-Airbnb)
- **Core idea:** Every experiment must declare a single primary metric (OEC) before launch. The OEC must be measurable short-term but causally linked to long-term business value (e.g., session engagement predicts retention). Composite OECs combining multiple sub-metrics require explicit weights agreed upon pre-experiment.
- **Why it matters:** Teams without a pre-declared OEC engage in metric-shopping after the fact — the root cause of most false-positive experiment conclusions in ABM and personalization programs.

### 2.2 Statistical Power Analysis (power=0.8, α=0.05)
- **Standard:** Cohen's conventions; Type I error rate 5%, Type II error rate 20%
- **For ABM/personalization:** Small account pools (n < 500 target accounts) make standard 80% power extremely hard to achieve; teams must either accept lower sensitivity or run sequential tests
- **Practical output:** Minimum detectable effect (MDE) calculator tells you how many accounts / sessions you need before launching; prevents underpowered tests that produce noisy winners

### 2.3 CUPED (Controlled-experiment Using Pre-Experiment Data)
- **Origin:** Deng et al. (Microsoft Research, 2013); popularized by Kohavi
- **Core idea:** Use pre-experiment covariate (same metric, prior period) to reduce variance and increase statistical sensitivity — typically 30–50% variance reduction with no sample-size cost
- **ABM application:** Use prior-quarter engagement score as covariate; dramatically reduces the number of accounts needed to reach significance

### 2.4 Sequential Testing (mSPRT)
- **Reference:** Johari et al. (Stanford); implemented in Optimizely Stats Engine, Statsig
- **Core idea:** Mixture Sequential Probability Ratio Test allows peeking at results without inflating Type I error — eliminates the "don't peek" rule that frustrates ABM teams with long sales cycles
- **Trade-off:** Slightly lower power than fixed-horizon tests; best when experiment duration is unpredictable (enterprise deal cycles)

### 2.5 Multi-Armed Bandit vs. A/B
- **Decision rule:** Use A/B (fixed horizon) when you need to *learn* which variant is better for future decisions. Use bandit (Thompson sampling / UCB) when you need to *earn* while learning and can accept lower statistical rigor — e.g., dynamic personalization content on a high-traffic page
- **ABM caveat:** With < 200 target accounts, bandits are statistically inappropriate; use staged rollout instead

### 2.6 Personalization OMP Model (One-to-One / One-to-Many / Predictive)
- **Tiers:**
  - *One-to-One:* Individual user behavioral rules (visited pricing page 3x → show case study); requires session data + rules engine
  - *One-to-Many:* Segment-based (industry = FinTech → show compliance messaging); requires segmentation layer
  - *Predictive:* ML model scores affinity for content/offer; requires historical conversion data (typically 10K+ sessions/variant)
- **Entry point:** Most B2B companies should start at One-to-Many; One-to-One without sufficient data produces overfit rules

### 2.7 ABM Tiering Model (1:1 / 1:Few / 1:Many)
- **Tier 1 (1:1):** 5–50 named strategic accounts; dedicated content, executive sponsor, custom landing pages, direct sales motion; highest CAC, highest LTV
- **Tier 2 (1:Few):** 50–500 accounts clustered by vertical/persona/pain; templated but personalized content; coordinated sales + marketing plays
- **Tier 3 (1:Many):** 500+ accounts; programmatic ads, intent-triggered nurture, ABM-lite; volume play, lowest touch
- **Key principle:** Never mix tiers in a single program; measurement frameworks differ (Tier 1 = account plan milestones; Tier 3 = pipeline influenced)

### 2.8 ICP + Intent + Engagement Account Scoring
- **Layers:**
  1. *Fit score:* ICP match (industry, firmographics, tech stack, revenue) — static
  2. *Intent score:* Bombora/G2/TechTarget topic surge, job postings, competitor review activity — dynamic
  3. *Engagement score:* Website visits, content downloads, email opens, event attendance — behavioral
- **Composite score** triggers tier assignment and sales handoff SLA; accounts crossing threshold enter Tier 1/2 orchestration

### 2.9 Regression Discontinuity for Non-Random ABM Analysis
- **Use case:** When randomized assignment is impossible (e.g., you ran ABM for all enterprise accounts in Q1; need to measure lift vs. non-ABM mid-market)
- **Mechanism:** Exploit a score threshold (e.g., all accounts above ICP score 70 received ABM treatment) as a quasi-experimental cutoff; compare accounts just above vs. just below the threshold
- **Limitation:** Requires enough accounts near the cutoff; strong assumption that accounts don't manipulate their score to receive treatment

### 2.10 Ron Kohavi's "Twyman's Law"
- **Principle:** "Any statistic that appears interesting or unusual is almost certainly wrong." The more surprising a result, the higher the prior probability it is a bug (instrumentation, SRM, assignment error) rather than a real effect.
- **ABM implication:** When a personalization variant shows +40% pipeline influence in a 30-account test, investigate the data pipeline before celebrating. Verify SRM (sample-ratio mismatch), check assignment logs, validate attribution window.

---

## Section 3 — Courses

| # | Course | Platform | Author / Provider | Geo | Level | Duration | Cost | Why It Matters |
|---|--------|----------|-------------------|-----|-------|----------|------|----------------|
| 1 | A/B Testing by Google | Udacity | Google / Udacity | Global | Intermediate | 4 weeks | Free | Industry-standard intro to controlled experiments; covers hypothesis framing, statistical significance, practical significance, and experiment design — required baseline for all EBM practitioners |
| 2 | Experimentation in Data Science | Coursera | Various (Duke, UW) | Global | Intermediate | 6–8 weeks | ~$50/mo | Covers DOE, causal inference, regression discontinuity, and A/B methodology; strong statistical rigor; URL — verify current offering at coursera.org/search?query=experimentation |
| 3 | CXL Institute Experimentation Track | CXL | Peep Laja / Multiple experts | Global | Advanced | 40+ hours | ~$299/mo | The highest-quality practitioner-level experimentation curriculum; covers hypothesis research, test prioritization (PIE/ICE), stats for CRO, and personalization strategy |
| 4 | Optimizely Academy | Optimizely | Optimizely | Global | Beginner–Advanced | Self-paced | Free | Platform-specific but methodology-rich; covers feature flags, gradual rollout, stats engine (sequential testing), and experiment program management |
| 5 | Statsig Learning Center | Statsig | Statsig | Global | Intermediate | Self-paced | Free | Modern experiment platform with excellent documentation on CUPED, SRM detection, and power analysis; URL — verify at statsig.com/blog |
| 6 | 6sense University | 6sense | 6sense | Global | Beginner–Intermediate | Self-paced | Free (customers) | ABM-specific curriculum covering intent data, account scoring, buyer journey stages, and 6sense platform orchestration; best for teams adopting predictive ABM |
| 7 | Demandbase Academy | Demandbase | Demandbase | Global | Beginner–Intermediate | Self-paced | Free (customers) | Covers ABM strategy, account selection, advertising, and measurement; strong on ABM program design regardless of platform |
| 8 | Terminus ABM Certification | Terminus | Terminus | Global | Beginner | 4–6 hours | Free | Practical ABM certification; covers account targeting, multi-channel orchestration (email, display, chat), and ABM measurement frameworks |
| 9 | GoPractice A/B Simulator | GoPractice | Ilya Krasinsky | RU/Global | Intermediate | 3–4 weeks | ~$199 | Interactive simulator for A/B test decision-making; teaches when to stop tests, how to read results, and how to avoid common statistical errors in product/marketing context |
| 10 | Karpov.Courses A/B Simulator | Karpov.Courses | Karpov.Courses team | RU | Intermediate | 4 weeks | ~3,000–6,000 RUB | Russian-language practitioner simulator; hands-on with synthetic datasets, covers power analysis, T-test, Mann-Whitney, bootstrap; best RU option for analysts |

---

## Section 4 — Blogs & People

| # | Name / Blog | Role | Geo | Why Follow |
|---|------------|------|-----|-----------|
| 1 | **Ron Kohavi** (linkedin.com/in/ronnyk) | ex-Microsoft Experimentation Platform, ex-Airbnb; author of the experimentation bible | Global | The world's foremost practitioner on large-scale controlled experiments; his LinkedIn posts on Twyman's Law, SRM, and OEC design are primary sources, not summaries |
| 2 | **Evan Miller** (evanmiller.org) | Independent statistician | Global | Statistical tools for A/B testing practitioners (evanmiller.org/ab-testing); his chi-squared and sequential probability calculators are used by thousands of teams; "How Not to Run an A/B Test" is required reading |
| 3 | **Georgi Georgiev** (analytics-toolkit.com) | CRO statistician, CEO Analytics Toolkit | Global | Deep-dive posts on sequential testing, experiment duration, and Type I/II error in marketing contexts; one of the few practitioners who bridges academic stats and CRO practice |
| 4 | **Peep Laja** (peeplaja.com; wynter.com) | Founder CXL, Wynter | Global | The highest-signal voice on B2B positioning research and message testing; Wynter connects hypothesis research (what messages resonate) with experimentation (what converts); blog at cxl.com/blog |
| 5 | **Craig Sullivan** (@optimiseordie) | CRO consultant | Global | Practitioner-level content on experiment quality, hypothesis research, and the gap between tool proficiency and methodology rigor; Twitter/X is primary channel |
| 6 | **Sangram Vajre** (sangramvajre.com) | Co-founder Terminus, author ABM is B2B | Global | The defining voice of the ABM category; podcast "MOVE" covers GTM strategy including ABM orchestration, category creation, and revenue alignment |
| 7 | **Jon Miller** (linkedin.com/in/jonmiller2) | Co-founder Marketo, co-founder Engagio (acq. Demandbase) | Global | Built two ABM platforms from scratch; his "Big 5 ABM Metrics" framework (account engagement, pipeline influenced, win rate, deal velocity, ACV) is the measurement standard |
| 8 | **Patrick Campbell** (profitwell.com/recur) | ex-CEO ProfitWell (acq. Paddle) | Global | The leading voice on B2B SaaS personalization by pricing tier, packaging, and willingness-to-pay segmentation; Recur podcast archives are a personalization MBA |
| 9 | **Ivan Zamesin** (Mercury, t.me/zamesin) | Product analytics, Mercury | RU | The highest-quality Russian-language voice on product experimentation; Telegram channel covers hypothesis design, metric selection, and common A/B errors in Russian product context |
| 10 | **Retail Rocket Blog** (retailrocket.ru/blog) | E-commerce personalization platform | RU | Best Russian-language source for on-site personalization case studies; publishes controlled experiment results with Russian e-commerce benchmarks; URL — verify at retailrocket.ru/blog |

---

## Section 5 — Benchmarks

| # | Source | Metric Type | Key Finding | Recency | URL |
|---|--------|------------|-------------|---------|-----|
| 1 | **CXL / Peep Laja — A/B Test Win Rates** | Experiment win rates by industry | Only 10–20% of A/B tests produce statistically significant winners; e-commerce wins ~20%, B2B SaaS wins ~12%; most teams are underpowered | 2024–2025 | cxl.com/blog/ab-testing-statistics — URL verify |
| 2 | **Statsig "Experiment Velocity" Benchmarks** | Experiments per team per quarter | Top-quartile tech companies run 50+ experiments/quarter; median is 3–5; velocity (not win-rate) predicts long-term product/GTM performance | 2025 | statsig.com/blog — URL verify |
| 3 | **Dynamic Yield Personalization Benchmark Report** | Personalization impact by segment type | Behavioral personalization (session-based) outperforms demographic segmentation by 2–4x on CTR; predictive segments add 15–25% lift over rule-based | 2024–2025 | dynamicyield.com/resources — URL verify |
| 4 | **6sense ABM Maturity Model** | ABM program stages | Orgs at "Scale" maturity (stage 4) achieve 2x pipeline coverage and 28% higher win rates vs. "Emerging" (stage 1); maturity correlates with sales+marketing alignment score | 2025 | 6sense.com/resources — URL verify |
| 5 | **Mutiny Personalization Impact Reports** | Web personalization lift on B2B pipeline | 1:1 website personalization for target accounts drives 30–60% lift in engagement and 15–25% lift in demo requests vs. generic experience | 2024–2025 | mutinyhq.com/resources — URL verify |
| 6 | **Retail Rocket E-commerce Personalization (RU)** | Russian e-commerce personalization ROI | Product recommendation personalization drives +16–22% RPV (revenue per visitor) in Russian e-commerce; trigger email personalization converts at 4–7x vs. mass blast | 2023–2025 | retailrocket.ru/blog — URL verify |

---

## Section 6 — Methodologies

### 6.1 Experiment Hypothesis Template (H0 / H1 / OEC)
```
IF [change to experience / segment / message]
THEN [target metric] will [increase/decrease] by [MDE]%
BECAUSE [behavioral/psychological mechanism]
FOR [user segment / account tier]
WITH [minimum sample: N accounts / N sessions over X weeks]
OEC: [primary metric + guardrail metrics]
```
- Pre-register the hypothesis in your experiment management tool before any data is collected. Teams that write hypotheses after seeing early results inflate false-positive rates by 3–5x.

### 6.2 Pre-Registration Discipline
- Borrow from academic RCT practice: declare H0, H1, OEC, sample size, analysis window, and stopping criteria *before* experiment launch
- Tools: Statsig experiment plans, Optimizely hypothesis log, or a shared Google Doc with a timestamp
- **Effect on false positives:** Pre-registered experiments reduce false discovery rate from ~30% to ~5% at α=0.05; critical for ABM programs where account-pool sizes tempt premature stopping

### 6.3 CUPED Implementation for Analytics Stacks
- **Step 1:** Identify pre-experiment covariate (same metric, 4–8 weeks before experiment start)
- **Step 2:** Compute covariate coefficient θ = Cov(Y, X) / Var(X) using pre-experiment data
- **Step 3:** Compute adjusted metric Y' = Y − θ(X − E[X])
- **Step 4:** Run standard t-test on Y' instead of Y
- **Tools:** Statsig (built-in), Optimizely (built-in), or custom Python/R script; Snowflake / BigQuery query pattern available at statsig.com/blog/cuped — URL verify

### 6.4 Sample-Ratio Mismatch (SRM) Detector
- **What it is:** An SRM occurs when the observed ratio of control:treatment visitors differs from the intended ratio by more than chance (p < 0.01 by chi-squared test)
- **Why it matters:** SRM indicates an assignment or logging bug; the experiment result is invalid and must be discarded
- **Check:** Run χ²(observed counts, expected counts) on day 1 of every experiment; automate in your analytics pipeline
- **Common causes in ABM:** CDN caching, bot traffic, cookie deletion, account-level assignment collisions

### 6.5 Gradual Rollout Math (10 → 50 → 100 with Guardrails)
- **Phase 1 (10%):** Monitor crash rate, latency, and primary OEC guardrails for 24–48h; threshold = no > 2σ degradation
- **Phase 2 (50%):** Statistical power sufficient to detect MDE for medium-effect experiments; run for full business cycle (7 days minimum for B2B weekly patterns)
- **Phase 3 (100%):** After significance reached or confidence interval acceptable; feature flag → cleanup ticket opened on same day
- **Kill-switch expiry:** Feature flags without expiry date accumulate as technical debt; set 90-day max TTL on all experiment flags

### 6.6 ABM Tier-1 Playbook (1:1 Dedicated Motion)
- **Account plan components:** Executive sponsor (internal), champion map, whitespace analysis, 90-day engagement roadmap, custom value hypothesis
- **Content requirements:** Custom landing page, personalized executive brief, relevant case study (same industry + use case), dedicated SDR/AE pod
- **Measurement:** Account engagement score (weekly), buying committee breadth (# unique contacts engaged), pipeline stage velocity, executive relationship health
- **Failure mode:** Running Tier-1 motion for > 50 accounts; quality collapses above that threshold without dedicated headcount

### 6.7 Personalization Segment Hierarchy
```
Level 1 — Industry (highest leverage, lowest data requirement)
  → FinTech | Healthcare | Manufacturing | Retail | ...
Level 2 — Role/Persona
  → Economic buyer | Technical evaluator | Champion | End user
Level 3 — Behavioral
  → Pricing-page visitor | Competitor-comparison visitor | Case-study reader
Level 4 — Predictive (requires ML + sufficient history)
  → Propensity-to-buy model | Churn-risk model | Expansion-signal model
```
- Rule: Start at Level 1–2 using CMS rules. Only invest in Level 3–4 when Level 1–2 segments are validated and produce measurable lift.

### 6.8 Feature-Flag → Gradual Rollout → Experiment Pipeline
```
[Dev] Feature behind flag (off by default)
  → [QA] 1% canary (internal + beta users)
    → [Gradual Rollout] 10% → 50% → 100% (no hypothesis, monitoring only)
      → [Experiment] Holdback (5–10% control group retained) for causal measurement
        → [Cleanup] Flag removed within 90 days of 100% rollout
```
- Key discipline: Distinguish rollout (risk management) from experiment (causal inference); confusing them produces invalid results

### 6.9 Flocktory On-Site Trigger Blueprint (RU)
- **Platform:** Flocktory (Russian on-site personalization + trigger marketing platform)
- **Trigger types:** Exit-intent overlay, scroll-depth offer, time-on-page popup, cart-abandonment lightbox, post-purchase referral
- **Experiment pattern:** A/B test trigger condition (e.g., scroll 60% vs. scroll 80%) before personalizing the offer content; isolate variables
- **Russian e-commerce benchmark:** Exit-intent triggers recover 3–7% of abandoning visitors; requires proper control group to measure net lift (not gross conversion)

---

## 🇷🇺 Russian Canon

> **RU ABM Market Gap:** Account-Based Marketing as a formal discipline is significantly underdeveloped in the Russian B2B market as of 2026. Most Russian B2B marketing operates at the 1:many programmatic level; true 1:1 ABM with dedicated account plans, executive sponsorship, and custom content is practiced by fewer than 5% of B2B companies. This gap represents both an adoption opportunity and a research deficit — the resources below are the best available but are substantially thinner than the global canon.

| # | Resource | Type | Author | Level | Cost | Notes |
|---|----------|------|--------|-------|------|-------|
| 1 | **Karpov.Courses A/B Симулятор** | Course | Karpov.Courses team | Intermediate | ~3,000–6,000 RUB | Best RU-language hands-on A/B curriculum; covers power analysis, frequentist and bootstrap methods, synthetic datasets; url — karpov.courses — verify current offering |
| 2 | **GoPractice Симулятор** | Course/Simulator | Ilya Krasinsky | Intermediate | ~$199 | Bilingual (RU/EN); interactive decision-making for A/B tests in product and marketing; the closest RU equivalent to Udacity's A/B Testing course |
| 3 | **Retail Rocket Publications** | Blog/Reports | Retail Rocket | Intermediate | Free | Russian e-commerce personalization benchmarks; controlled experiment results; the only RU source with real holdback-group measurements for on-site personalization |
| 4 | **Ivan Zamesin / Mercury Telegram** | Blog | Ivan Zamesin | Intermediate | Free | t.me/zamesin — URL verify; highest-signal RU-language content on experiment design, OEC choice, and common A/B errors; essential for RU product/marketing analytics teams |
| 5 | **HungryMe / A/B-тесты в маркетинге** | Blog/Materials | HungryMe team | Beginner–Intermediate | Free | Russian-language practitioner materials on A/B testing in marketing and product; URL — hungrymarketers.ru — verify current availability |
| 6 | **Yandex.Практикум A/B Analysis** | Course | Yandex | Intermediate | ~5,000–15,000 RUB | Part of Yandex's data analyst track; covers A/B test analysis with Python, statistical significance, and business metric interpretation; most RU-accessible entry point for analysts |

---

## 🌍 Global Canon

| # | Resource | Type | Author | Level | Why It's Foundational |
|---|----------|------|--------|-------|----------------------|
| 1 | **"Trustworthy Online Controlled Experiments"** | Book | Kohavi, Tang, Xu | Advanced | The single most comprehensive treatment of large-scale A/B testing; every metric, method, and pitfall documented with real Microsoft/Google/LinkedIn data |
| 2 | **Ron Kohavi's Papers & LinkedIn** | Papers/Posts | Ron Kohavi | Advanced | Primary sources on CUPED, SRM, OEC, and Twyman's Law; cite these, not blog summaries |
| 3 | **evanmiller.org — "How Not to Run an A/B Test"** | Article | Evan Miller | Intermediate | The seminal article on peeking bias and sequential testing; URL — evanmiller.org/how-not-to-run-an-ab-test.html |
| 4 | **CXL Blog — Experimentation** | Blog | Peep Laja / CXL contributors | Intermediate–Advanced | The highest-quality practitioner corpus on CRO experimentation; covers hypothesis research, test prioritization, and stats without oversimplifying |
| 5 | **"ABM is B2B"** | Book | Sangram Vajre & Eric Spett | Intermediate | Defines the ABM operating model; the TEAM framework is the most widely adopted ABM methodology in enterprise B2B marketing |
| 6 | **Jon Miller's "Big 5 ABM Metrics"** | Framework/Posts | Jon Miller | Intermediate | Account engagement, pipeline influenced, win rate, deal velocity, ACV — the standard measurement vocabulary for ABM programs; search LinkedIn for Jon Miller ABM metrics |
| 7 | **Statsig Learning Center** | Documentation | Statsig | Intermediate | Best publicly available documentation on CUPED, SRM, sequential testing, and experiment program design; more accessible than Kohavi's book for practitioners |
| 8 | **Optimizely Stats Engine White Paper** | White Paper | Optimizely Research | Advanced | Documents the mSPRT-based sequential testing approach used in Optimizely's platform; URL — optimizely.com/resources — verify |

---

## Appendix: 12-Week Learning Path

**Goal:** Practitioner proficiency across all three subdirections — ABM tier design, experiment methodology, and personalization architecture.

**Prerequisites:** Familiarity with B2B marketing funnels; basic statistics (mean, variance, hypothesis testing concepts).

---

### Weeks 1–2: Foundations — Experimentation Literacy
- **Primary:** Udacity A/B Testing by Google (free, ~4 weeks part-time — compress to 2 weeks at full focus)
- **Supplement:** Evan Miller — "How Not to Run an A/B Test" (30 min read); Kohavi paper "Trustworthy Analysis of Online A/B Tests" (free on arxiv — URL verify)
- **Deliverable:** Write 3 experiment hypotheses using the H0/H1/OEC template for your current marketing program
- **RU option:** Start Karpov.Courses A/B Simulator in parallel

### Weeks 3–4: Statistical Depth
- **Primary:** "Trustworthy Online Controlled Experiments" — Chapters 1–8 (OEC, SRM, power analysis, CUPED)
- **Supplement:** Statsig Learning Center — CUPED and SRM documentation
- **Exercise:** Implement SRM detector in Python/SQL on your experiment data; run CUPED on one past A/B test to see variance reduction
- **Deliverable:** Experiment design checklist with SRM check, power calculation, and pre-registration template

### Weeks 5–6: ABM Strategy & Tiering
- **Primary:** "ABM is B2B" (Vajre/Spett) — full read
- **Supplement:** Demandbase Academy or 6sense University (free, 4–6 hours)
- **Exercise:** Score your top 50 accounts on Fit + Intent + Engagement; assign to tiers; design Tier-1 account plan for one strategic account
- **Deliverable:** Account scoring model (spreadsheet) + Tier-1 playbook template for your segment

### Weeks 7–8: Personalization Architecture
- **Primary:** "Personalization at Scale" (Dynamic Yield ebook) + CXL Personalization content
- **Supplement:** Mutiny case studies; Retail Rocket blog (RU) for e-commerce benchmarks
- **Exercise:** Map your website/email personalization to the OMP hierarchy (Level 1–4 segment model); identify which levels you currently operate at vs. where opportunity lies
- **Deliverable:** Personalization audit — current state vs. target state with prioritized implementation roadmap

### Weeks 9–10: Advanced Methodology
- **Primary:** Peep Laja's CXL Experimentation track (or selected CXL modules on hypothesis research and test prioritization)
- **Supplement:** "Experimentation Works" (Thomke) — Chapters on building experiment culture; Georgi Georgiev on sequential testing (analytics-toolkit.com blog)
- **Exercise:** PIE/ICE score your current personalization backlog; run a CUPED-adjusted re-analysis on your last 3 experiments
- **Deliverable:** Experiment velocity target + program design doc (hypothesis log, review cadence, learning repository)

### Weeks 11–12: Integration & Measurement
- **Primary:** Jon Miller's ABM Metrics framework (LinkedIn articles); Kohavi's "Twyman's Law" applications in GTM context
- **Supplement:** Statsig "Experiment Velocity" benchmarks; Dynamic Yield benchmark report
- **Exercise:** Build a unified dashboard connecting ABM account engagement → experiment win rates → personalization lift → pipeline metrics; instrument Twyman's Law checks into your reporting process
- **Deliverable:** Measurement framework document connecting ABM, experimentation, and personalization KPIs to revenue outcomes; present to leadership as the operating model for a precision-marketing motion

---

**Ongoing (post-week 12):**
- Monthly: Re-read Kohavi LinkedIn for new findings on experiment design
- Quarterly: Review CXL win-rate benchmarks; update experiment MDE targets
- Annually: Re-assess ABM tier assignments as account base grows; validate personalization segment lift with holdback groups

---

## Sources

- [ABM is B2B — Vajre & Spett (Amazon)](https://www.amazon.com/ABM-B2B-Business-Account-Based-Marketing/dp/1119650837)
- [Account-Based Marketing for Dummies — Vajre (Amazon)](https://www.amazon.com/Account-Based-Marketing-Dummies-Sangram-Vajre/dp/1119224853)
- [Trustworthy Online Controlled Experiments — Kohavi et al. (Amazon)](https://www.amazon.com/Trustworthy-Online-Controlled-Experiments-Practical/dp/1108724264)
- [Experimentation Works — Thomke (Amazon)](https://www.amazon.com/Experimentation-Works-Surprising-Power-Business/dp/163369710X)
- [The Undoing Project — Lewis (Amazon)](https://www.amazon.com/Undoing-Project-Friendship-Changed-Minds/dp/0393354776)
- [Statistics for Experimenters — Box, Hunter & Hunter (Amazon)](https://www.amazon.com/Statistics-Experimenters-Design-Innovation-Discovery/dp/0471718130)
- [Conversion Optimization — Saleh & Shukairy (Amazon)](https://www.amazon.com/Conversion-Optimization-Art-Science-Customers/dp/1449377564)
- [You Should Test That! — Goward (Amazon)](https://www.amazon.com/Should-Test-That-Conversion-Optimization/dp/1118301307)
- [Personalization at Scale — Dynamic Yield ebook](https://www.dynamicyield.com/resources) — URL verify
- [How Not to Run an A/B Test — Evan Miller](https://www.evanmiller.org/how-not-to-run-an-ab-test.html)
- [Udacity A/B Testing by Google](https://www.udacity.com/course/ab-testing--ud257)
- [CXL Institute Experimentation Track](https://cxl.com/institute/programs/growth-marketing/)
- [Optimizely Academy](https://academy.optimizely.com/) — URL verify
- [Statsig Learning Center](https://statsig.com/blog) — URL verify
- [6sense University](https://6sense.com/resources/) — URL verify
- [Demandbase Academy](https://www.demandbase.com/resources/) — URL verify
- [Terminus ABM Certification](https://terminus.com/abm-resources/) — URL verify
- [GoPractice Simulator](https://gopractice.io/)
- [Karpov.Courses A/B Simulator](https://karpov.courses/) — URL verify current offering
- [Yandex.Практикум Data Analyst Track](https://practicum.yandex.ru/) — URL verify
- [Ron Kohavi LinkedIn](https://www.linkedin.com/in/ronnyk/)
- [Georgi Georgiev — Analytics Toolkit](https://www.analytics-toolkit.com/blog/)
- [Peep Laja — CXL Blog](https://cxl.com/blog/)
- [Jon Miller — LinkedIn](https://www.linkedin.com/in/jonmiller2/)
- [Ivan Zamesin — Telegram](https://t.me/zamesin) — URL verify
- [Retail Rocket Blog (RU)](https://retailrocket.ru/blog/) — URL verify
- [Mutiny Personalization Reports](https://www.mutinyhq.com/resources) — URL verify
- [Statsig Experiment Velocity Benchmarks](https://statsig.com/blog) — URL verify
- [Dynamic Yield Personalization Benchmark](https://www.dynamicyield.com/resources) — URL verify
- [6sense ABM Maturity Model](https://6sense.com/resources/) — URL verify
- [Optimizely Stats Engine White Paper](https://www.optimizely.com/optimization-glossary/stats-engine/) — URL verify
