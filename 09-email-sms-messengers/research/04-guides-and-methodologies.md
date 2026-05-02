# Email / SMS / Messengers — Guides, Methodologies & Frameworks
## Wave 04: Expert Resources for Email-Nurturing, SMS, Messengers & Push
**Category:** 09-email-sms-messengers  
**Date:** April 2026  
**Scope:** 30 guides/frameworks/courses across 8 sections

---

## Overview

Email, SMS, push, and messenger channels share a defining characteristic that separates them from every other marketing surface: **the marketer controls the delivery mechanism, but the inbox provider or OS controls access**. Deliverability is not a feature — it is the invisible gatekeeper that determines whether any methodology reaches an audience at all. A technically perfect nurture sequence running on a domain with poor sender reputation or missing DKIM/DMARC authentication never lands in the primary inbox; the playbook is irrelevant. This cluster of direct channels therefore demands a dual literacy: message strategy on top, and authentication + reputation management underneath. The two are inseparable, and every serious practitioner framework listed below addresses both layers, even when its primary focus is copy or segmentation.

The measurement landscape of direct channels was permanently restructured by two external shocks. Apple's Mail Privacy Protection (MPP), introduced in iOS 15 (2021) and now covering roughly 55–60% of all email opens, pre-fetches tracking pixels regardless of human intent, making open rate an unreliable engagement signal for any list with significant Apple Mail share. Simultaneously, Google and Yahoo's February 2024 bulk-sender enforcement mandated SPF + DKIM + DMARC authentication, one-click unsubscribe (RFC 8058), and a spam-complaint ceiling of 0.3% for all senders above 5,000 messages/day — turning what were best practices into binary compliance requirements. Any methodology that treats open rate as a primary KPI or ignores authentication is now operationally obsolete. The frameworks in this file reflect the post-MPP, post-February-2024 reality, with deliverability and click/reply-based metrics as the new measurement floor.

---

## Section 1 — Books

### 1. "Email Marketing Rules" (Chad White, 4th edition)
| Field | Value |
|-------|-------|
| **Type** | Book |
| **Author** | Chad White (Research Director, Oracle Marketing Consulting) |
| **Geo** | 🌍 Global |
| **Level** | Intermediate–Advanced |
| **Time** | ~8–10 hours |
| **Cost** | ~$40 print / ~$25 Kindle |
| **URL** | https://emailmarketingrules.com — verify edition year on Amazon |

**Why it matters:** The most comprehensive single-volume reference for permission-based email marketing. Chad White codified 150+ rules across list building, permission practices, design, deliverability, and engagement strategy. The 2024 edition incorporates post-MPP measurement reframing, Gmail/Yahoo Feb 2024 requirements, and BIMI adoption as a sender-reputation signal. Rule-based structure makes it usable as a checklist rather than linear reading. Canonical reference for teams establishing program standards.

---

### 2. "The Rebel's Guide to Email Marketing" (DJ Waldow & Jason Falls)
| Field | Value |
|-------|-------|
| **Type** | Book |
| **Author** | DJ Waldow, Jason Falls |
| **Geo** | 🌍 Global |
| **Level** | Beginner–Intermediate |
| **Time** | ~6 hours |
| **Cost** | ~$25 print |
| **URL** | https://www.djwaldow.com/book — verify current availability |

**Why it matters:** Contrarian framework for cutting through conventional email wisdom. Waldow's core argument: "best practices" are starting points, not rules — test everything, including sacred cows like send frequency, list segmentation, and unsubscribe placement. Best for practitioners who have executed the basics and need a framework for systematic experimentation. Covers B2C and B2B use cases with equal depth.

---

### 3. "Newsletter Ninja" (Tammi Labrecque)
| Field | Value |
|-------|-------|
| **Type** | Book |
| **Author** | Tammi Labrecque |
| **Geo** | 🌍 Global (author focus: fiction/creator economy; principles universal) |
| **Level** | Beginner–Intermediate |
| **Time** | ~4 hours |
| **Cost** | ~$15 Kindle |
| **URL** | https://www.newsletterninja.net — verify on Amazon |

**Why it matters:** The best available framework for building an engaged subscriber list that survives deliverability filters. Labrecque's "reader psychology" approach — writing for the individual reader rather than the aggregate list — produces the engagement signals (replies, clicks, saves) that inbox providers use as positive reputation indicators. Her re-engagement and re-permission sequences are directly applicable to any retention-focused email program, not just creator newsletters.

---

### 4. "Subscribed" (Tien Tzuo with Gabe Weisert)
| Field | Value |
|-------|-------|
| **Type** | Book |
| **Author** | Tien Tzuo (CEO, Zuora) |
| **Geo** | 🌍 Global |
| **Level** | Strategic / Executive |
| **Time** | ~7 hours |
| **Cost** | ~$28 print |
| **URL** | https://www.subscribed.com — verify on Amazon |

**Why it matters:** Not an email tactics book — a subscription economy framework that reframes why email nurturing exists. Tzuo's argument that "you don't own products, you cultivate relationships" provides the strategic rationale for why nurture sequences, lifecycle automation, and re-permission campaigns are investment priorities rather than maintenance costs. Essential reading for program owners making budget and architecture decisions. The direct-channel email sequence is the operational arm of what Tzuo describes at business-model level.

---

### 5. "Million Dollar Weekend" (Noah Kagan) — newsletters angle
| Field | Value |
|-------|-------|
| **Type** | Book |
| **Author** | Noah Kagan (founder, AppSumo) |
| **Geo** | 🌍 Global |
| **Level** | Beginner–Intermediate |
| **Time** | ~5 hours |
| **Cost** | ~$20 print |
| **URL** | https://noahkagan.com/million-dollar-weekend — verify on Amazon |

**Why it matters:** Kagan built AppSumo's 7-figure email list as a core growth asset. The book's newsletter-building chapter presents his "ask 100 people" validation → email capture → 3-email welcome sequence methodology, adapted for modern consent flows. Relevant specifically for list-building from zero: Kagan's "coffee shop email" tactic (direct, personal, low-production) outperforms polished HTML templates for early subscriber acquisition. Complements technical deliverability guides with audience psychology.

---

### 6. "Эффективный e-mail маркетинг" (Иван Ильин) — RU
| Field | Value |
|-------|-------|
| **Type** | Book |
| **Author** | Иван Ильин |
| **Geo** | 🇷🇺 Russia |
| **Level** | Beginner–Intermediate |
| **Time** | ~5 hours |
| **Cost** | ~500–800 ₽ |
| **URL** | URL — verify on Litres.ru or Ozon |

**Why it matters:** The most-cited Russian-language practitioner book on email marketing. Covers list growth, segmentation, automation sequences, and RuNet-specific deliverability (Mail.ru, Yandex.Mail sender requirements). Includes российская regulatory context (152-ФЗ, Закон о рекламе) integrated with operational methodology. Used as a primary reference in Unisender and Mindbox onboarding curricula.

---

## Section 2 — Frameworks

### 7. Gmail / Yahoo February 2024 Bulk-Sender Requirements (Compliance Floor)
| Field | Value |
|-------|-------|
| **Type** | Regulatory Framework |
| **Author** | Google, Yahoo |
| **Geo** | 🌍 Global (enforced for all senders to Gmail/Yahoo inboxes) |
| **Level** | All levels (mandatory compliance) |
| **URL** | https://support.google.com/mail/answer/81126 (Google) — verify; https://senders.yahooinc.com — verify |

**Why it matters:** Since February 1, 2024, all senders of 5,000+ messages/day to Gmail must: (1) authenticate with SPF + DKIM (aligned) + DMARC (at minimum `p=none`), (2) enable one-click unsubscribe (RFC 8058) with list-unsubscribe-post header, (3) maintain spam-complaint rate below 0.10% (warning) / 0.30% (suspension threshold) as measured in Google Postmaster Tools. Yahoo enforces the same requirements. Non-compliance results in bulk mail delivery or outright rejection. This is now the **absolute floor** for any email program — not a best practice but a binary gate.

---

### 8. Deliverability "Triple-Check" Framework (DKIM/SPF/DMARC + BIMI + List Hygiene + Engagement)
| Field | Value |
|-------|-------|
| **Type** | Technical Framework |
| **Author** | Litmus / Return Path / industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate–Advanced |
| **URL** | https://www.litmus.com/blog/email-deliverability — verify |

**Why it matters:** Four-layer authentication and reputation stack. Layer 1: SPF (authorized sending IPs), DKIM (cryptographic message signing, 2048-bit recommended), DMARC (policy: none → quarantine → reject progression). Layer 2: BIMI (Brand Indicators for Message Identification) — verified logo displayed in Gmail/Yahoo inbox, requires VMC certificate; increases positive engagement signals. Layer 3: List hygiene — quarterly removal of hard bounces, 6-month non-openers (with re-engagement campaign first), role addresses (info@, admin@). Layer 4: Engagement seeding — genuine click/reply activity in first 30 days after list acquisition trains inbox provider filters. All four layers must be active simultaneously for elite inbox placement (>90%).

---

### 9. Post-iOS MPP Open-Rate Reframing (Post-2021 Measurement Standard)
| Field | Value |
|-------|-------|
| **Type** | Measurement Framework |
| **Author** | Litmus, Klaviyo, industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **URL** | https://www.litmus.com/blog/apple-mail-privacy-protection-impact — verify |

**Why it matters:** Apple MPP pre-fetches tracking pixels in Mail.app regardless of human interaction, inflating open rates by 20–30pp for lists with high Apple Mail share (check via email client reports in your ESP). Post-MPP measurement stack: replace open rate with **click rate** (primary engagement KPI), **click-to-open rate** (CTOR — filters to actual opens), **conversion rate**, **revenue per email**, and **list growth/churn**. For deliverability, use **Google Postmaster Tools spam rate** and **inbox placement testing** (GlockApps, Mail-Tester) rather than open rate as a proxy for inbox placement. Segmentation that relied on open-based activity scoring must be rebuilt on click + conversion signals.

---

### 10. RFM Segmentation Model for Email (Recency / Frequency / Monetary)
| Field | Value |
|-------|-------|
| **Type** | Segmentation Framework |
| **Author** | Industry standard (Bain & Company origin; ESP implementations by Klaviyo, Braze) |
| **Geo** | 🌍 Global |
| **Level** | Intermediate–Advanced |
| **URL** | https://www.klaviyo.com/blog/rfm-analysis — verify |

**Why it matters:** RFM scores each subscriber on three axes — recency of last purchase/engagement, frequency of interactions, monetary value — and produces segments (Champions, Loyal, At-Risk, Lost) that map directly to email treatment tracks. Applied to email: Champions receive VIP early-access sequences; At-Risk receive win-back automations; Lost receive re-permission campaigns before suppression. Klaviyo's predictive CLV builds on RFM. For non-ecommerce: adapt to engagement signals (recent click = R, click frequency = F, conversion value = M). RFM prevents the single-segment blast that kills deliverability by mailing inactive addresses.

---

### 11. Double Opt-In + Re-Permission Playbook
| Field | Value |
|-------|-------|
| **Type** | Permission Framework |
| **Author** | Mailchimp / AWeber / industry synthesis |
| **Geo** | 🌍 Global + 🇷🇺 Russia (152-ФЗ context) |
| **Level** | Beginner–Intermediate |
| **URL** | https://mailchimp.com/help/about-double-opt-in — verify |

**Why it matters:** Double opt-in (DOI) reduces spam complaints by 30–50% vs. single opt-in, improves list quality, and provides documented consent evidence (critical for GDPR/152-ФЗ). Re-permission campaign design: after 6 months of inactivity, send 2–3 emails asking subscribers to explicitly confirm they want to continue receiving messages. Confirmed reactivations join a clean active segment; non-responders are suppressed (not deleted — retained for compliance audit trail). Typical re-permission conversion: 15–30% of dormant list. The remaining suppressed contacts improve average engagement rates, positively affecting inbox placement across the entire program.

---

### 12. Triggered vs. Scheduled Campaigns Matrix
| Field | Value |
|-------|-------|
| **Type** | Campaign Architecture Framework |
| **Author** | Marketo / HubSpot / industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **URL** | https://www.hubspot.com/marketing/email-marketing — verify |

**Why it matters:** Distinguishes two campaign types with different optimization levers. **Triggered** (behavioral): welcome series, abandoned cart, post-purchase, re-engagement, transactional — fire on specific user actions; highest open/click rates (3–5x scheduled benchmarks); optimized by trigger accuracy and sequence timing. **Scheduled** (broadcast): newsletters, promotions, announcements — fire on calendar; optimized by send-time optimization, segmentation depth, and cadence. Mixing the two in a single automation track degrades both. The matrix maps use case → campaign type → primary metric → optimization lever, preventing misapplication (e.g., using scheduled cadence logic for a triggered win-back and over-mailing churned users).

---

### 13. Welcome Series 7-Touch Blueprint
| Field | Value |
|-------|-------|
| **Type** | Sequence Methodology |
| **Author** | Klaviyo / Drip / industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **URL** | https://www.klaviyo.com/blog/welcome-email-series — verify |

**Why it matters:** The welcome series generates the highest engagement rates of any email type (average open rate 50–60% vs 20–25% for standard campaigns) because subscriber intent is at its peak at sign-up. 7-touch structure: (1) Immediate welcome + set expectations; (2) Day 2 — origin story / brand values; (3) Day 4 — best content / product highlights; (4) Day 7 — social proof / testimonials; (5) Day 10 — educational value / how-to; (6) Day 14 — soft offer / incentive; (7) Day 21 — direct ask / next step CTA. Each touch trains inbox provider filters with positive engagement. Skipping the welcome series and launching cold subscribers directly into broadcast campaigns is the most common program architecture error.

---

### 14. WhatsApp "24-Hour Window" + Template Message Policy (WhatsApp Business API)
| Field | Value |
|-------|-------|
| **Type** | Platform Compliance Framework |
| **Author** | Meta (WhatsApp) |
| **Geo** | 🌍 Global + 🇷🇺 Russia |
| **Level** | Intermediate–Advanced |
| **URL** | https://developers.facebook.com/docs/whatsapp/messaging-limits — verify |

**Why it matters:** WhatsApp Business API operates on a fundamentally different consent and timing model than email. **Session messages** (free-form) can only be sent within 24 hours of the last user-initiated message. **Template messages** (pre-approved HSMs) can be sent outside the 24-hour window but require WhatsApp's pre-approval of each template — approval takes 24–72 hours and can be rejected for promotional content that violates guidelines. **Quality rating** (High/Medium/Low) tracks user block/report rates; Low quality triggers messaging limits and eventual number suspension. For RU market: WhatsApp has 85%+ smartphone penetration — higher than Telegram for mass-market B2C — making API compliance critical for CRM automation.

---

### 15. SMS STOP-Word Compliance + Message Length Economy
| Field | Value |
|-------|-------|
| **Type** | Channel Compliance + Optimization Framework |
| **Author** | CTIA (US) / industry synthesis; RU — Роскомнадзор / Закон о рекламе |
| **Geo** | 🌍 Global + 🇷🇺 Russia |
| **Level** | Intermediate |
| **URL** | https://www.ctia.org/the-wireless-industry/industry-commitments/messaging-principles-and-best-practices — verify |

**Why it matters:** SMS has the highest open rate of any direct channel (98% within 3 minutes) but the most severe compliance and cost constraints. CTIA (US) and equivalent RU regulations mandate: opt-in documentation, STOP keyword honored within 24 hours, sender identification in every message, no late-night sends (8 AM–9 PM local). **Message length economy**: single SMS = 160 chars (GSM-7) or 70 chars (Unicode/Russian); concatenated messages multiply carrier cost. RU-specific: ERID маркировка (Electronic Registration ID for advertising) is mandatory for promotional SMS in Russia since 2023 — each promotional message must carry an ERID token obtained from ОРД (operator рекламных данных). Failure = fine up to 500,000 ₽.

---

### 16. ERID Маркировка для Промо SMS/Push (РФ)
| Field | Value |
|-------|-------|
| **Type** | Regulatory Compliance Framework |
| **Author** | Роскомнадзор / ОРД operators |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate–Advanced |
| **URL** | https://www.reklama.rs.gov.ru — verify; https://ord.vk.com — ВК ОРД verify |

**Why it matters:** Federal Law 347-ФЗ (amendment to Закон о рекламе) effective September 1, 2023, requires all digital advertising — including promotional email, SMS, and push notifications — to carry a unique ERID (Единый реестр интернет-рекламы) token. Workflow: (1) Register campaign in an accredited ОРД (ВК ОРД, Яндекс ОРД, OZON ОРД, etc.); (2) Receive ERID token; (3) Embed token in message body (SMS: "Erid: XXXXXX", push: in notification body or metadata); (4) Submit post-campaign reporting to ОРД within 30 days. Non-compliance: Роскомнадзор fines for legal entities up to 500,000 ₽ per violation. Applies to any commercial message, including transactional if it contains promotional elements.

---

## Section 3 — Courses

### 17. Litmus Email Design Conference + Course Catalog
| Field | Value |
|-------|-------|
| **Type** | Conference + Online Course |
| **Author** | Litmus |
| **Geo** | 🌍 Global |
| **Level** | All levels |
| **Time** | 2 days (conf) / 4–8 hrs per course |
| **Cost** | Conference ~$1,200–$1,800 / courses included with Litmus subscription |
| **URL** | https://litmus.com/conference — verify |

**Why it matters:** The premier email marketing conference, covering design, deliverability, accessibility, automation, and analytics. Litmus's course catalog includes Email Deliverability Masterclass, Advanced A/B Testing, and Post-MPP Analytics courses — all taught by practitioners managing 8–9-figure email programs. Conference sessions are recorded and available post-event. Litmus Academy certificates are recognized credentials in email marketing hiring.

---

### 18. Klaviyo Academy (Email + SMS + Segmentation)
| Field | Value |
|-------|-------|
| **Type** | Online Course Platform |
| **Author** | Klaviyo |
| **Geo** | 🌍 Global |
| **Level** | Beginner–Advanced (tiered) |
| **Time** | 20–40 hours full curriculum |
| **Cost** | Free |
| **URL** | https://academy.klaviyo.com — verify |

**Why it matters:** Klaviyo Academy is the most comprehensive free curriculum for lifecycle email + SMS marketing, covering platform mechanics, segmentation, flows (automations), A/B testing, and deliverability. Includes Klaviyo Certification (Product Certified, Email Marketing Certified) which doubles as practical methodology training. Particularly strong on post-iOS measurement, predictive analytics, and abandoned cart sequence design. Relevant even for non-Klaviyo users — methodology transfers across ESPs.

---

### 19. HubSpot Email Marketing Certification
| Field | Value |
|-------|-------|
| **Type** | Online Course + Certification |
| **Author** | HubSpot Academy |
| **Geo** | 🌍 Global |
| **Level** | Beginner–Intermediate |
| **Time** | ~4–5 hours |
| **Cost** | Free |
| **URL** | https://academy.hubspot.com/courses/email-marketing — verify |

**Why it matters:** HubSpot's email certification covers nurture strategy, contact segmentation, automation workflows, A/B testing discipline, and deliverability fundamentals. Strong on the inbound methodology integration — email as a tool within a broader content + lead-nurturing ecosystem rather than standalone channel. Widely recognized credential. Updated annually; 2024–2025 edition incorporates Gmail Feb 2024 compliance module and MPP-adjusted analytics approach.

---

### 20. Copyhackers "Inbox Lovers" (Tarzan Kay)
| Field | Value |
|-------|-------|
| **Type** | Online Course |
| **Author** | Tarzan Kay / Copyhackers |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Time** | ~6–8 hours |
| **Cost** | ~$297–$497 (verify current pricing) |
| **URL** | https://copyhackers.com/course/inbox-lovers — verify |

**Why it matters:** Copywriting-focused course for email sequences with emphasis on making subscribers actually read and reply. Tarzan Kay's methodology centers on "relationship email" — high-personal-voice copy that generates the reply and click signals inbox providers use for positive reputation scoring. Particularly strong on welcome sequence copy, re-engagement email voice, and the "soap opera sequence" story-arc structure for nurture. Complements technical deliverability training with the human voice layer.

---

### 21. Unisender Академия (Email + SMS + Мессенджеры) — RU
| Field | Value |
|-------|-------|
| **Type** | Online Course Platform + Blog |
| **Author** | Unisender |
| **Geo** | 🇷🇺 Russia |
| **Level** | Beginner–Intermediate |
| **Time** | 10–20 hours |
| **Cost** | Free (most content) |
| **URL** | https://www.unisender.com/ru/support/category/email-marketing/ — verify; https://www.unisender.com/ru/blog/ |

**Why it matters:** Unisender's academy is the most comprehensive free Russian-language educational resource for email + SMS + мессенджер marketing. Covers technical setup (SPF/DKIM for RuNet providers — Mail.ru, Yandex.Mail have their own postmaster tools), list management under 152-ФЗ, ERID маркировка для SMS, and RuNet-specific deliverability data (Mail.ru spam filter behaviors differ significantly from Gmail). Unisender's annual "Состояние email-маркетинга в России" report is the primary RU-market benchmark source.

---

### 22. Mindbox Academy (Email Automation + CRM + Push) — RU
| Field | Value |
|-------|-------|
| **Type** | Online Course + Certification |
| **Author** | Mindbox |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate–Advanced |
| **Time** | 15–25 hours |
| **Cost** | Free (Mindbox customers) / paid access for others (verify) |
| **URL** | https://mindbox.ru/knowledge/ — verify |

**Why it matters:** Mindbox Academy covers advanced CRM + email automation specifically for Russian e-commerce and retail, including multi-channel cascade logic (email → push → SMS → мессенджер), RFM segmentation implementation, and ERID workflow integration. Mindbox Journal (mindbox.ru/blog) publishes case studies from Lamoda, Лента, М.Видео with real funnel data. Most practical advanced-level Russian-language resource for CDP + email program integration.

---

## Section 4 — Blogs & People

### 23. Litmus Blog
| Field | Value |
|-------|-------|
| **Type** | Blog |
| **Geo** | 🌍 Global |
| **Focus** | Deliverability, design, analytics, accessibility |
| **URL** | https://litmus.com/blog |

**Why it matters:** Industry's primary deliverability and design reference. Litmus's annual "State of Email" report (free) is the authoritative global benchmark. Particularly strong on inbox rendering across 90+ clients, dark mode compatibility, and post-MPP analytics methodology. Key authors: Jason Rodriguez (design), Chad White (strategy), Bettina Specht (deliverability).

---

### 24. Chad White — Email Marketing Rules Blog
| Field | Value |
|-------|-------|
| **Type** | Blog / Newsletter |
| **Author** | Chad White |
| **Geo** | 🌍 Global |
| **URL** | https://emailmarketingrules.com/blog — verify |

**Why it matters:** Chad White is the most cited email marketing researcher in the industry. His blog translates inbox provider policy changes (Gmail/Yahoo Feb 2024, Apple MPP) into actionable program adjustments within days of announcements. Subscribe to his newsletter for real-time regulatory updates — faster and more accurate than ESP help documentation.

---

### 25. Jeanne Jennings — Email Optimization Shop
| Field | Value |
|-------|-------|
| **Type** | Blog / Consulting Resource |
| **Author** | Jeanne Jennings |
| **Geo** | 🌍 Global |
| **URL** | https://emailoptimization.com — verify |

**Why it matters:** Jeanne Jennings has audited 500+ enterprise email programs and published the findings. Her blog is the primary reference for email program auditing frameworks — list quality, template rendering, automation logic errors, and metrics reporting gaps. Her "Email Swipe File" case study library documents what works with before/after data from real programs.

---

### 26. DJ Waldow — Email Evangelist
| Field | Value |
|-------|-------|
| **Type** | Blog / Speaking |
| **Author** | DJ Waldow |
| **Geo** | 🌍 Global |
| **URL** | https://www.djwaldow.com — verify |

**Why it matters:** Waldow is the industry's most vocal proponent of testing conventional wisdom rather than accepting it. His "Rebel" framework specifically targets over-automation and under-personalization. Key contribution: the "email autopsy" methodology — analyzing campaigns that underperformed to extract causal variables, not just observational correlations.

---

### 27. Really Good Emails — Inspiration Library
| Field | Value |
|-------|-------|
| **Type** | Curated Design Library |
| **Author** | Really Good Emails team |
| **Geo** | 🌍 Global |
| **URL** | https://reallygoodemails.com |

**Why it matters:** The industry standard curated library of email design, copywriting, and structure. Searchable by category (welcome, abandoned cart, re-engagement, transactional, newsletter). Each example is annotated with what works. Primary reference for email design teams and copywriters building templates. The RGE "Swipe File" approach (collect → annotate → adapt) is the fastest path from zero to effective email design without reinventing patterns already proven at scale.

---

### 28. Unisender Блог — RU
| Field | Value |
|-------|-------|
| **Type** | Blog |
| **Geo** | 🇷🇺 Russia |
| **Focus** | Email, SMS, мессенджеры, push — RuNet practice |
| **URL** | https://www.unisender.com/ru/blog/ |

**Why it matters:** Most comprehensive Russian-language email marketing blog, covering RuNet-specific topics: Mail.ru postmaster tools, Yandex.Mail deliverability factors, ВКонтакте Business Messages, 152-ФЗ compliance checklists, and ERID workflow guides. Unisender publishes annual "Состояние email-маркетинга в России" with open/click/unsubscribe benchmarks segmented by industry and company size — the primary RU-market benchmark source.

---

### 29. Mindbox Journal — RU
| Field | Value |
|-------|-------|
| **Type** | Case Study Blog |
| **Geo** | 🇷🇺 Russia |
| **Focus** | CDP-driven email/push automation, ecommerce CRM |
| **URL** | https://mindbox.ru/blog/ — verify |

**Why it matters:** Mindbox publishes detailed case studies from major Russian retailers (Lamoda, Лента, М.Видео, Детский Мир) with actual funnel metrics, segmentation logic, and automation architecture. Most rigorous available evidence base for what works in Russian ecommerce email/push programs. Also covers multi-channel cascade (email → push → SMS sequence design) with real conversion lift data.

---

### 30. eSputnik Blog — RU/UA
| Field | Value |
|-------|-------|
| **Type** | Blog |
| **Geo** | 🇷🇺 Russia / 🌍 Global |
| **Focus** | Automation, omnichannel, triggered campaigns |
| **URL** | https://esputnik.com/blog — verify |

**Why it matters:** eSputnik's blog covers advanced triggered automation design, multi-channel cascade orchestration, and AMP for Email implementation. Their "email automation tree" templates and Telegram bot integration guides are the most detailed publicly available documentation for building complex multi-channel sequences. Strong technical depth relative to most ESP blogs.

---

## Section 5 — Benchmarks

### 31. Klaviyo Email & SMS Benchmark Report (Annual)
| Field | Value |
|-------|-------|
| **Type** | Industry Benchmark Report |
| **Author** | Klaviyo |
| **Geo** | 🌍 Global |
| **Cost** | Free |
| **URL** | https://www.klaviyo.com/resources/benchmark-report — verify |

**Why it matters:** Based on 130,000+ Klaviyo accounts sending 300+ billion emails. Segmented by industry (apparel, food, health, B2B services) and message type (campaign vs. flow). Covers open rate (with MPP caveat), click rate, conversion rate, revenue per recipient, unsubscribe rate. Post-MPP: Klaviyo now reports click rate and placed-order rate as primary benchmarks, with open rate flagged as unreliable for Apple Mail subscribers. The industry standard ecommerce email benchmark source.

---

### 32. Omnisend Email + SMS Marketing Statistics (Annual)
| Field | Value |
|-------|-------|
| **Type** | Benchmark Report |
| **Author** | Omnisend |
| **Geo** | 🌍 Global (ecommerce focus) |
| **Cost** | Free |
| **URL** | https://www.omnisend.com/resources/reports/ — verify |

**Why it matters:** Omnisend's annual report covers email, SMS, and push notification benchmarks simultaneously — the only multi-channel benchmark covering all three. Key finding: SMS click rate (8–10%) is 5–8x email click rate; push notification click rate (2–4%) is highest for time-sensitive transactional messages. Includes automation vs. campaign comparison: automated flows generate 3x the revenue per recipient of broadcast campaigns. Essential for multi-channel program prioritization.

---

### 33. Unisender "Состояние email-маркетинга в России" (Annual) — RU
| Field | Value |
|-------|-------|
| **Type** | Industry Benchmark Report |
| **Author** | Unisender |
| **Geo** | 🇷🇺 Russia |
| **Cost** | Free |
| **URL** | https://www.unisender.com/ru/email-marketing-russia/ — verify annual edition |

**Why it matters:** The only authoritative annual benchmark for email marketing in the Russian market. Segmented by industry, list size, and send frequency. Covers Mail.ru and Yandex.Mail inbox placement rates (structurally different from Gmail benchmarks), unsubscribe rates by segment, and automation adoption rate among Russian companies. 2024/2025 edition includes ERID compliance adoption data and post-2022 channel shift data (WhatsApp vs. Telegram vs. ВКонтакте Business Messages).

---

### 34. SendGrid / Twilio Email Deliverability and Sender Reputation Report
| Field | Value |
|-------|-------|
| **Type** | Deliverability Benchmark |
| **Author** | SendGrid / Twilio |
| **Geo** | 🌍 Global |
| **Cost** | Free |
| **URL** | https://sendgrid.com/resource/email-deliverability-101/ — verify |

**Why it matters:** SendGrid processes 100+ billion emails/month, providing the largest deliverability dataset outside of inbox providers themselves. Their annual deliverability report includes inbox placement rates by provider (Gmail, Outlook, Yahoo, Mail.ru), spam filter behavior changes, and sender reputation scoring methodology. Key metric: Gmail's "Promotions" tab placement vs. Primary inbox placement by engagement segment — critical for program architecture decisions.

---

## Section 6 — Methodologies

### 35. Abandoned-Cart Sequence Methodology (Klaviyo 3-Email Standard)
| Field | Value |
|-------|-------|
| **Type** | Automation Sequence Methodology |
| **Author** | Klaviyo / industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **URL** | https://www.klaviyo.com/blog/abandoned-cart-emails — verify |

**Why it matters:** Abandoned cart is the highest-ROI automation for ecommerce — average 5–10% recovery rate on abandoned revenue. Klaviyo's validated 3-email structure: (1) 1 hour post-abandonment — product reminder, no discount, urgency from scarcity if applicable; (2) 24 hours — social proof (reviews/ratings) + value reinforcement; (3) 72 hours — incentive (10–15% discount or free shipping) as last resort. Key rule: discount in email 1 trains customers to always abandon cart for incentive — never lead with discount. Post-MPP: trigger on browse/add-to-cart events, not open-of-prior-email, to maintain trigger accuracy after pixel inflation.

---

### 36. Win-Back 90-Day Playbook
| Field | Value |
|-------|-------|
| **Type** | Retention Sequence Methodology |
| **Author** | Braze / Klaviyo / industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **URL** | https://www.braze.com/resources/articles/win-back-email-best-practices — verify |

**Why it matters:** Subscribers who haven't engaged in 90 days represent a deliverability risk (increasing spam report probability) and a suppression opportunity. 90-day win-back structure: (1) Day 0 — "We miss you" with best recent content/offers; (2) Day 7 — "Is this still useful?" with explicit value restatement; (3) Day 14 — "Last chance" with explicit re-permission ask ("click to stay subscribed"); (4) Day 21 — suppress non-responders. Suppression is not deletion — maintain audit record. Programs that regularly execute win-back report 15–25% improvement in overall list engagement rates and measurable inbox placement improvement within 30 days of suppressing non-responders.

---

### 37. Deliverability Troubleshooting Tree
| Field | Value |
|-------|-------|
| **Type** | Diagnostic Methodology |
| **Author** | Postmaster Tools / GlockApps / industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate–Advanced |
| **URL** | https://postmaster.google.com — Google Postmaster Tools; https://glockapps.com — verify |

**Why it matters:** Structured decision tree for diagnosing inbox placement degradation. Diagnostic sequence: (1) Check Google Postmaster Tools — domain reputation (High/Medium/Low/Bad) and spam rate; (2) Check SPF/DKIM/DMARC alignment via MXToolbox or dmarcanalyzer.com; (3) Run inbox placement test via GlockApps (tests to 90+ mailbox providers simultaneously) or Mail-Tester (free, quick check); (4) Check blacklists via MXToolbox blacklist lookup; (5) Audit list hygiene — bounce rate, complaint rate, inactive percentage; (6) Review content — spam trigger words, image-to-text ratio, link density. Each failure node maps to a specific remediation action. Without this tree, most practitioners either over-diagnose (blaming content when authentication is the root cause) or under-diagnose (fixing authentication while ignoring a suppressed-but-still-mailed inactive segment).

---

### 38. Multi-Channel Cadence: Email → Push → SMS → Messenger
| Field | Value |
|-------|-------|
| **Type** | Orchestration Framework |
| **Author** | Braze / Mindbox / industry synthesis |
| **Geo** | 🌍 Global + 🇷🇺 Russia |
| **Level** | Advanced |
| **URL** | https://www.braze.com/resources/articles/multichannel-messaging-strategy — verify |

**Why it matters:** Multi-channel cascade design: trigger event (purchase, sign-up, abandonment) → check channel preference → route to primary channel. Standard cascade for Russian ecommerce: (1) Email — rich content, highest detail, lowest per-message cost; (2) 24 hours no open/click → Push notification — short, urgent, time-sensitive; (3) 48 hours no action → SMS — highest open rate, reserve for high-value events (order confirmation, shipping, major promotions); (4) If opted-in to WhatsApp/Telegram → send session message or pre-approved template. Key rule: don't use all channels simultaneously — each additional channel touch should fire only on non-response to prior channel. Channel preference data (explicit or inferred) overrides cascade logic.

---

### 39. Telegram Bot Conversation Design — Bot Builder Principles
| Field | Value |
|-------|-------|
| **Type** | Channel Design Framework |
| **Author** | Telegram / industry synthesis (Chatfuel, BotKube) |
| **Geo** | 🌍 Global + 🇷🇺 Russia (Telegram dominant) |
| **Level** | Intermediate |
| **URL** | https://core.telegram.org/bots — verify; https://chatfuel.com/blog — verify |

**Why it matters:** Telegram has 900M+ MAU and in Russia functions as a primary direct channel (87% smartphone penetration). Bot conversation design differs from email: no inbox provider gatekeeper, but Telegram's own spam detection blocks bots that send unsolicited messages or experience high block rates. Core principles: (1) Explicit opt-in via /start command — never send without user initiation; (2) Structured menu navigation (inline keyboard buttons) for guided journeys vs. free-text for open support; (3) Message frequency caps (2–3 per week maximum for promotional content); (4) Rich media (inline images, documents, voice) for engagement without leaving platform; (5) Webhook-based triggers for behavioral automation (abandoned cart, order status, re-engagement). Telegram broadcast channels (канал) have different mechanics than bot DMs — both require separate permission and engagement strategies.

---

### 40. List-Hygiene Quarterly Review Protocol
| Field | Value |
|-------|-------|
| **Type** | Operational Methodology |
| **Author** | Return Path / Validity / industry synthesis |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **URL** | https://www.validity.com/resource-center/email-list-hygiene-guide/ — verify |

**Why it matters:** Quarterly list hygiene prevents deliverability degradation from accumulating inactive, invalid, and spam-trap addresses. Quarterly review checklist: (1) Remove all hard bounces (zero tolerance); (2) Run soft-bounce addresses through re-validation (Lead Magic, NeverBounce, ZeroBounce); (3) Identify role addresses (info@, admin@, support@) — suppress or segment separately; (4) Run win-back campaign on 90-day inactive segment; (5) Suppress non-responders to win-back; (6) Check for spam trap hits via Validity/Return Path seed list monitoring; (7) Update suppression list across all sending domains. Programs executing quarterly hygiene maintain list quality scores 30–40% above programs doing annual hygiene only.

---

### 41. Inbox Placement Testing Protocol (GlockApps / Mail-Tester)
| Field | Value |
|-------|-------|
| **Type** | Quality Assurance Methodology |
| **Author** | GlockApps / Mail-Tester |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **URL** | https://glockapps.com — verify; https://www.mail-tester.com |

**Why it matters:** Post-MPP, open rate cannot be used as inbox placement proxy. Inbox placement testing sends a test email to a panel of seed addresses at 90+ inbox providers (Gmail, Outlook, Yahoo, Mail.ru, Yandex.Mail, Apple Mail) and reports exact inbox/spam/missing placement. GlockApps provides this as a service with per-campaign reporting. Mail-Tester provides a free quick-check against spam filters and authentication validation. Protocol: test before every major campaign launch and after any infrastructure change (new domain, new IP, template change). Minimum testing cadence: weekly for high-volume programs, before major promotional sends for all programs.

---

## 🇷🇺 Russian Canon

| # | Resource | Type | Why Essential |
|---|----------|------|---------------|
| 1 | Unisender Академия + Блог | Course + Blog | Primary RU-language curriculum; RuNet deliverability specifics (Mail.ru, Yandex.Mail) |
| 2 | Mindbox Academy + Journal | Course + Case Studies | Advanced CDP/CRM integration; Russian ecommerce case studies with real metrics |
| 3 | "Эффективный e-mail маркетинг" (Иван Ильин) | Book | Primary RU practitioner reference; 152-ФЗ integrated |
| 4 | ERID Маркировка Framework (347-ФЗ) | Regulatory | Mandatory for all promotional SMS/Push/Email in RU; fines up to 500k ₽ |
| 5 | Unisender "Состояние email-маркетинга в России" | Benchmark | Only authoritative annual RU email benchmark; Mail.ru/Yandex placement data |
| 6 | eSputnik Blog | Blog | Multi-channel cascade design; Telegram bot integration; AMP for Email |
| 7 | SMS STOP-Word + ERID Compliance (Закон о рекламе) | Compliance | SMS ERID token + STOP keyword mandatory; RU operator requirements |

---

## 🌍 Global Canon

| # | Resource | Type | Why Essential |
|---|----------|------|---------------|
| 1 | Gmail/Yahoo Feb 2024 Bulk-Sender Requirements | Regulatory | Binary compliance floor; SPF+DKIM+DMARC+one-click-unsub mandatory |
| 2 | "Email Marketing Rules" (Chad White, 2024) | Book | 150+ rules; post-MPP edition; canonical program reference |
| 3 | Deliverability Triple-Check Framework | Technical | Authentication + BIMI + hygiene + engagement — four-layer stack |
| 4 | Klaviyo Email & SMS Benchmark Report | Benchmark | 300B+ emails; post-MPP measurement; click rate as primary metric |
| 5 | Post-iOS MPP Open-Rate Reframing | Measurement | Foundational: rebuilds measurement stack for Apple Mail-heavy lists |
| 6 | Litmus Blog + Annual State of Email | Blog + Report | Industry standard deliverability/design reference; 90+ client rendering data |
| 7 | Welcome Series 7-Touch Blueprint | Methodology | Highest-ROI automation; trains inbox filters with positive engagement |
| 8 | Abandoned-Cart Sequence (Klaviyo 3-Email) | Methodology | 5–10% revenue recovery; validated structure with post-MPP trigger logic |

---

## Appendix: 12-Week Learning Path

**Goal:** Build a deliverability-first, multi-channel direct marketing program with email, SMS, push, and messenger automation, compliant for both global and Russian markets.

### Phase 1 — Foundation: Compliance + Authentication (Weeks 1–2)

**Week 1 — Regulatory Floor**
- Read: Gmail/Yahoo Feb 2024 Bulk-Sender Requirements (Section 2, #7) — 2 hours
- Read: ERID Маркировка framework for RU market (Section 2, #16) — 2 hours
- Read: SMS STOP-Word Compliance (Section 2, #15) — 1 hour
- Action: Audit current sending domains for SPF/DKIM/DMARC using MXToolbox; run Mail-Tester on one campaign

**Week 2 — Authentication Setup**
- Study: Deliverability Triple-Check Framework (#8) — 2 hours
- Course: HubSpot Email Marketing Certification (#19) — 4–5 hours (covers authentication basics)
- Action: Implement DMARC `p=quarantine` on all sending domains; set up Google Postmaster Tools monitoring; register ОРД account for ERID (RU programs)

### Phase 2 — Strategy: Books + Permission Frameworks (Weeks 3–5)

**Week 3**
- Read: "Email Marketing Rules" (Chad White) — focus on permission and list building sections — 4 hours
- Study: Double Opt-In + Re-Permission Playbook (#11) — 1 hour
- Action: Audit current opt-in flow for DOI compliance; design re-permission sequence for inactive segment

**Week 4**
- Read: "Newsletter Ninja" (Tammi Labrecque) — full — 4 hours
- Study: Welcome Series 7-Touch Blueprint (#13) — 2 hours
- Action: Build or rebuild welcome series with 7-touch structure and engagement-training design

**Week 5**
- Read: "Subscribed" (Tien Tzuo) — strategic context — 4 hours
- Study: Triggered vs. Scheduled Campaigns Matrix (#12) — 1 hour
- Action: Map all current automations to triggered vs. scheduled taxonomy; identify misclassified sequences

### Phase 3 — Measurement: Post-MPP Analytics + Benchmarks (Weeks 6–7)

**Week 6**
- Study: Post-iOS MPP Open-Rate Reframing (#9) — 1 hour
- Review: Klaviyo Benchmark Report (#31) and Omnisend Multi-Channel Benchmarks (#32) — 3 hours
- Action: Rebuild dashboard with click rate, CTOR, conversion rate, revenue per email as primary metrics; remove open rate from A/B test decision criteria

**Week 7 (RU market)**
- Study: Unisender "Состояние email-маркетинга в России" (#33) — 2 hours
- Review: Mindbox Journal case studies for RU ecommerce benchmarks (#29) — 2 hours
- Action: Set Russian market-specific KPI targets using Unisender data; identify Mail.ru/Yandex.Mail inbox placement gaps

### Phase 4 — Automation: Sequences + Multi-Channel (Weeks 8–10)

**Week 8 — Core Sequences**
- Study: Abandoned-Cart Sequence Methodology (#35) — 2 hours
- Study: Win-Back 90-Day Playbook (#36) — 1 hour
- Action: Build or audit abandoned cart (3-email, discount-last) and win-back (4-touch) automations

**Week 9 — Multi-Channel**
- Study: Multi-Channel Cadence Framework (#38) — 2 hours
- Study: WhatsApp 24-Hour Window Policy (#14) — 1 hour
- Study: Telegram Bot Conversation Design (#39) — 2 hours
- Action: Map full channel cascade for primary customer journeys; implement channel-preference suppression logic

**Week 10 — RFM + Segmentation**
- Study: RFM Segmentation Framework (#10) — 2 hours
- Course: Klaviyo Academy segmentation modules (#18) — 4 hours
- Action: Implement RFM scoring; create treatment tracks for Champions, At-Risk, and Lost segments

### Phase 5 — Optimization: Hygiene + Testing (Weeks 11–12)

**Week 11 — Hygiene + Deliverability**
- Study: List-Hygiene Quarterly Review Protocol (#40) — 1 hour
- Study: Deliverability Troubleshooting Tree (#37) — 2 hours
- Tool: Run GlockApps inbox placement test on primary campaign template
- Action: Execute first quarterly hygiene pass; suppress 90-day inactives post-win-back; check all blacklists

**Week 12 — Advanced Copywriting + Program Audit**
- Course: Copyhackers Inbox Lovers (Tarzan Kay) (#20) — 6–8 hours
- Study: Litmus Blog — read 5 most recent deliverability articles (#23)
- Action: Audit full program against Chad White's "Email Marketing Rules" checklist; document gaps; create 90-day improvement backlog

---

### Benchmark Reference Table (Post-MPP Standards)

| Metric | Below Average | Average | Good | Elite |
|--------|--------------|---------|------|-------|
| Click Rate (campaign) | <1% | 1–2% | 2–4% | 4%+ |
| Click-to-Open Rate | <8% | 8–12% | 12–18% | 18%+ |
| Automated Flow Click Rate | <3% | 3–5% | 5–8% | 8%+ |
| Unsubscribe Rate | >0.5% | 0.2–0.5% | 0.1–0.2% | <0.1% |
| Spam Complaint Rate | >0.3% | 0.1–0.3% | 0.05–0.1% | <0.05% |
| SMS Click Rate | <3% | 3–5% | 5–8% | 8%+ |
| Inbox Placement Rate | <70% | 70–80% | 80–90% | 90%+ |

---

## Sources Index

- [Gmail Bulk Sender Requirements — Google](https://support.google.com/mail/answer/81126) — verify
- [Yahoo Sender Requirements — Yahoo](https://senders.yahooinc.com) — verify
- [Email Deliverability 101 — Litmus](https://litmus.com/blog/email-deliverability) — verify
- [Apple MPP Impact — Litmus](https://www.litmus.com/blog/apple-mail-privacy-protection-impact) — verify
- [RFM Analysis Guide — Klaviyo](https://www.klaviyo.com/blog/rfm-analysis) — verify
- [Double Opt-In — Mailchimp](https://mailchimp.com/help/about-double-opt-in) — verify
- [Welcome Series — Klaviyo](https://www.klaviyo.com/blog/welcome-email-series) — verify
- [WhatsApp Business API Messaging Limits — Meta](https://developers.facebook.com/docs/whatsapp/messaging-limits) — verify
- [CTIA SMS Best Practices](https://www.ctia.org/the-wireless-industry/industry-commitments/messaging-principles-and-best-practices) — verify
- [ERID/ОРД — Роскомнадзор](https://www.reklama.rs.gov.ru) — verify
- [Email Marketing Rules — Chad White](https://emailmarketingrules.com)
- [Rebel's Guide to Email Marketing — DJ Waldow](https://www.djwaldow.com/book) — verify
- [Newsletter Ninja — Tammi Labrecque](https://www.newsletterninja.net) — verify
- [Subscribed — Tien Tzuo](https://www.subscribed.com) — verify
- [Million Dollar Weekend — Noah Kagan](https://noahkagan.com/million-dollar-weekend) — verify
- [Litmus Conference](https://litmus.com/conference) — verify
- [Klaviyo Academy](https://academy.klaviyo.com) — verify
- [HubSpot Email Marketing Certification](https://academy.hubspot.com/courses/email-marketing) — verify
- [Copyhackers Inbox Lovers](https://copyhackers.com/course/inbox-lovers) — verify
- [Unisender Академия](https://www.unisender.com/ru/support/category/email-marketing/) — verify
- [Mindbox Knowledge](https://mindbox.ru/knowledge/) — verify
- [Litmus Blog](https://litmus.com/blog)
- [Email Marketing Rules Blog — Chad White](https://emailmarketingrules.com/blog) — verify
- [Email Optimization Shop — Jeanne Jennings](https://emailoptimization.com) — verify
- [Really Good Emails](https://reallygoodemails.com)
- [Unisender Блог](https://www.unisender.com/ru/blog/)
- [Mindbox Journal](https://mindbox.ru/blog/) — verify
- [eSputnik Blog](https://esputnik.com/blog) — verify
- [Klaviyo Benchmark Report](https://www.klaviyo.com/resources/benchmark-report) — verify
- [Omnisend Reports](https://www.omnisend.com/resources/reports/) — verify
- [Unisender Состояние email-маркетинга в России](https://www.unisender.com/ru/email-marketing-russia/) — verify
- [SendGrid Deliverability Guide](https://sendgrid.com/resource/email-deliverability-101/) — verify
- [Abandoned Cart Emails — Klaviyo](https://www.klaviyo.com/blog/abandoned-cart-emails) — verify
- [Win-Back Email Best Practices — Braze](https://www.braze.com/resources/articles/win-back-email-best-practices) — verify
- [Google Postmaster Tools](https://postmaster.google.com)
- [GlockApps Inbox Placement](https://glockapps.com) — verify
- [Mail-Tester](https://www.mail-tester.com)
- [Multichannel Messaging — Braze](https://www.braze.com/resources/articles/multichannel-messaging-strategy) — verify
- [Telegram Bots API](https://core.telegram.org/bots)
- [List Hygiene Guide — Validity](https://www.validity.com/resource-center/email-list-hygiene-guide/) — verify
