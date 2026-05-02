# Expert Promotion / Thought Leadership — Architecture Variants (Wave 05)

**Date:** April 2026
**Context:** Expert/founder thought-leadership promotion, B2B and consumer markets
**Markets:** Russia (primary), Global (secondary)
**Based on research:** files 01–04 (tools, platforms, automation templates, methodologies)

---

## Overview

Thought-leadership publishing is not a single channel — it is an architecture. The
choice of stack determines where your expertise lands, how fast it compounds, what
budget you need, and which audiences you can reach. This document catalogues 12
distinct expert-promotion architectures from the ultra-lean solo-founder blog to the
corporate multi-channel content machine, including two deep RU-market variants built
around VC.ru, Habr, and Telegram that operate where X/Reddit have no meaningful
Russian reach.

Each variant is assessed on six axes (1–5 scale):

| Axis | What it measures |
|------|-----------------|
| **Reach** | Max attainable audience size in 12 months |
| **Velocity** | Speed of first traction / first inbound lead |
| **Cost** | Inverse of monthly spend (5 = cheapest) |
| **Production Quality** | Perceived production value of output |
| **Evergreen Value** | Shelf-life of content (SEO / indexed / archival) |
| **Lead-gen Link** | How directly the stack converts attention → qualified pipeline |

---

## Decision Matrix

| # | Name | Monthly Cost | Market Focus | Reach | Velocity | Cost | Prod. Quality | Evergreen | Lead-gen |
|---|------|-------------|-------------|-------|----------|------|--------------|-----------|----------|
| 1 | Solo-Founder Substack + Twitter | $30–80 (2026) | Global | 3 | 4 | 5 | 2 | 4 | 3 |
| 2 | LinkedIn B2B Executive Brand | $80–250 (2026) | Global B2B | 3 | 5 | 4 | 3 | 2 | 5 |
| 3 | Podcast-First Thought Leader | $150–350 (2026) | Global | 4 | 2 | 3 | 5 | 4 | 3 |
| 4 | YouTube Channel Scale-Up | $200–600 (2026) | Global | 5 | 2 | 3 | 5 | 5 | 3 |
| 5 | 🇷🇺 VC.ru + Habr + Telegram | ₽8K–20K ($90–220)(2026) | Russia | 4 | 4 | 4 | 3 | 4 | 4 |
| 6 | Twitter/X "Ship-30-Daily" Writer | $60–180 (2026) | Global | 3 | 5 | 4 | 2 | 1 | 3 |
| 7 | Webinar-to-Consult Funnel | $200–500 (2026) | Global B2B | 2 | 4 | 3 | 4 | 2 | 5 |
| 8 | Multi-Channel AI Repurpose Engine | $300–800 (2026) | Global | 5 | 3 | 2 | 4 | 4 | 4 |
| 9 | Reddit + HackerNews Tech Founder | $20–60 (2026) | Global Tech | 3 | 3 | 5 | 2 | 3 | 3 |
| 10 | Expert Course Creator | $250–700 (2026) | Global | 4 | 1 | 2 | 4 | 5 | 4 |
| 11 | 🇷🇺 Coach/Expert TenChat-First | ₽5K–12K ($55–135)(2026) | Russia | 3 | 5 | 4 | 2 | 2 | 5 |
| 12 | Corporate B2B Content Marketing Team | $1,500–5,000 (2026) | Global B2B | 5 | 2 | 1 | 5 | 5 | 4 |

---

## Variant 1: Solo-Founder Substack + Twitter

### Best For

Independent founders, solopreneurs, and consultants who want to build a personal
thought-leadership brand on a tight budget with minimal tooling overhead. Ideal for
writers comfortable with 1–2 long-form posts per week and a daily/weekly Twitter
presence. Works well for SaaS builders, indie hackers, and "build-in-public"
narratives.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Long-form | Substack | Newsletter + blog SEO base |
| Short-form scheduling | Typefully | Twitter/X thread composer + analytics |
| Video snippets | Loom | Quick async explainer clips embedded in Substack posts |
| Graphics | Canva (Pro) | Cover images, quote cards, carousel previews |
| Email list | ConvertKit (now Kit) | Automation, segmentation, sequences beyond Substack |
| AI drafting | Claude Sonnet 4.6 | First-draft generation, repurposing long-form → thread |
| Analytics | Substack built-in + Typefully Analytics | Open rates, thread impressions, subscriber growth |

### Data Flow

```
Idea (Notes / Voice memo)
        │
        ▼
Claude Sonnet 4.6 — long-form draft outline
        │
        ▼
Writer edits in Substack editor
        │
        ├──► Publish to Substack (email blast + SEO page)
        │
        ├──► Typefully — repurpose key insight → Twitter thread
        │         └──► Scheduled posting queue (peak hours)
        │
        ├──► Canva — pull 3 quote graphics from article
        │         └──► Twitter image posts + Substack cover
        │
        └──► Loom — 3-min walkthrough video embedded in post
                   └──► Twitter video tweet → drives Substack CTR
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Substack (free tier up to $0 revenue) | $0 |
| Typefully Pro | $19/mo |
| Canva Pro | $15/mo |
| ConvertKit Creator (up to 1K subs free) | $0–$29/mo |
| Loom Starter | $0 (free tier) |
| Claude Sonnet 4.6 (API, ~200K tokens/mo) | ~$5–10/mo |
| **Total** | **$30–73/mo (2026)** |

### Pros

- Extremely low cost — viable at day 1 with zero audience
- Substack's discovery algorithm provides organic subscriber growth
- Twitter threads as top-of-funnel → Substack conversion loop is proven
- Evergreen SEO value via Substack web pages indexed by Google
- Full ownership of email list (unlike pure social-only stacks)

### Cons

- Slow compounding — meaningful results take 6–12 months
- Heavy dependence on personal writing discipline; no team redundancy
- Twitter reach is algorithmically volatile (platform risk)
- Canva graphics look "template-ish" unless designer-skilled
- No native webinar or high-intent lead capture

### Not For

- Companies needing rapid pipeline from day 30
- Non-writers who prefer video-first formats
- Russian-primary market (Substack has minimal RU discovery)

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 3/5 | 4/5 | 5/5 | 2/5 | 4/5 | 3/5 |

---

## Variant 2: LinkedIn B2B Executive Brand

### Best For

B2B founders, C-suite executives, consultants, and agency owners selling to
enterprise or mid-market buyers. LinkedIn is the primary decision-maker channel for
B2B purchases globally. Best when average deal size > $5K and buyers are VP/Director
level.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Primary channel | LinkedIn (organic) | Posts, articles, newsletters, DMs |
| Content planning | Notion | Editorial calendar, brief templates, topic bank |
| Scheduling + analytics | Taplio | LinkedIn-specific scheduler, analytics, lead tracking |
| Multi-channel distribution | Buffer | Reposts to Twitter/X, Facebook page |
| Webinar hosting | Zoom Webinar | Monthly/quarterly live events for pipeline |
| Email list | HubSpot Free / ConvertKit | Nurture sequences for webinar attendees |
| AI drafting | Claude Opus 4.7 | Long-form LinkedIn article drafts, post hooks |
| Short clips | Loom or Descript | Recorded explainer snippets posted as native video |
| CRM | HubSpot CRM Free | Contact enrichment, deal pipeline from warm inbound |

### Data Flow

```
Strategic topic (Notion brief)
        │
        ▼
Claude Opus 4.7 — draft LinkedIn article (1,500–2,500 words)
        │
        ▼
Writer edits + personal anecdote injection
        │
        ├──► LinkedIn Article (SEO indexed, newsletter push)
        │
        ├──► Taplio — schedule 5 derivative posts this week
        │         └──► Hook post → Insight post → Stat post
        │                   → Question post → Story post
        │
        ├──► Buffer — cross-post best-performing post to Twitter/X
        │
        ├──► Monthly Zoom Webinar (invite list from article CTAs)
        │         └──► Recording → Descript → clip → native video post
        │
        └──► HubSpot — webinar attendees → 5-email nurture → Calendly
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| LinkedIn (free; Sales Nav optional) | $0–$100/mo |
| Taplio | $49/mo |
| Buffer Essentials | $12/mo |
| Zoom Webinar (up to 100 attendees) | $79/mo (or $0 with Zoom free + third-party form) |
| HubSpot Free CRM | $0 |
| Notion (Personal Pro) | $10/mo |
| Claude Opus 4.7 (API, ~300K tokens/mo) | ~$30–50/mo |
| **Total** | **$80–250/mo (2026)** |

### Pros

- Highest direct B2B lead-gen conversion of any organic channel
- LinkedIn algorithm strongly favors native content over links
- Taplio provides competitor post inspiration + best-time scheduling
- Webinar funnel creates high-intent MQLs at very low CAC
- HubSpot CRM closes the attribution loop from post → deal

### Cons

- LinkedIn organic reach is declining (2024–2026 trend); paid boosts often needed
- Requires consistent 5+ posts/week for algorithm visibility
- No meaningful Russian-market penetration via LinkedIn
- Zoom Webinar requires pre-promotion to fill registrations
- Content style tends toward "corporate" — authenticity is hard to maintain at scale

### Not For

- Consumer products or B2C brands
- Russian-primary market founders
- Technical founders who dislike self-promotion writing

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 3/5 | 5/5 | 4/5 | 3/5 | 2/5 | 5/5 |

---

## Variant 3: Podcast-First Thought Leader

### Best For

Thought leaders who are better speakers than writers. Ideal for consultants,
researchers, operators, and founders with a long professional network willing to
appear as guests. Podcast audience is slower to build but far more loyal (weekly
listening cadence). Best for B2B service providers where trust is the primary
purchase driver.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Recording | Riverside.fm | Studio-quality remote recording (up to 4K video) |
| Editing | Descript | AI-powered audio/video editing, transcript-based cuts |
| Hosting + distribution | Captivate.fm | Podcast RSS, Spotify/Apple/Google distribution |
| Analytics | Chartable | Cross-platform listener analytics, attribution |
| Show notes + blog | Claude Sonnet 4.6 | Auto-generate show notes, key quotes, article from transcript |
| Social clips | Opus Clip | AI finds best 60-second clips → Shorts / Reels / TikTok |
| Newsletter | Beehiiv | Weekly episode digest + subscriber monetization |
| Booking guests | Podchaser Pro / Calendly | Guest discovery + scheduling |
| CRM | ConvertKit | Listener → subscriber → client pipeline |

### Data Flow

```
Guest booked (Calendly) — researched via Podchaser/LinkedIn
        │
        ▼
Record via Riverside.fm (video + audio, separate tracks)
        │
        ▼
Descript — transcript → remove filler words → cut to 40 min
        │
        ├──► Export audio → Captivate.fm → auto-distribute to all platforms
        │
        ├──► Claude Sonnet 4.6 (transcript input)
        │         └──► 800-word show notes + 5 key insights blog post
        │         └──► 3 Twitter/X thread angles → Typefully queue
        │
        ├──► Opus Clip — 5 best clips (45–90s) → YouTube Shorts / Instagram Reels
        │
        └──► Beehiiv — weekly email: episode summary + CTA to consult call
                   └──► ConvertKit tag "podcast-listener" → drip sequence
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Riverside.fm Creator | $19/mo |
| Descript Creator | $24/mo |
| Captivate.fm Growth | $49/mo |
| Chartable (free tier) | $0 |
| Beehiiv Scale | $42/mo |
| Opus Clip Starter | $19/mo |
| Claude Sonnet 4.6 (API) | ~$10–15/mo |
| **Total** | **$163–168/mo (2026)** |

### Pros

- Highest trust-building format — 45-minute episodes create intimate relationships
- One recording → repurposed across 5+ formats (blog, clips, newsletter, threads)
- Guest appearances generate cross-promotion to guest's audience
- Captivate/Chartable provide first-party attribution for ROI tracking
- Evergreen library compounds over years (catalog SEO)

### Cons

- Slow to build (6–18 months to meaningful listenership)
- Guest booking and scheduling is operationally heavy
- Production workflow is complex (recording → edit → publish = 3–5 hours/episode)
- Low native lead capture — requires email nurture bridge
- Podcast discovery algorithms are opaque and hard to influence

### Not For

- Teams needing fast pipeline (< 90 days)
- Solo founders without time for weekly episode production
- Russian market (podcast consumption is lower vs. video/Telegram)

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 4/5 | 2/5 | 3/5 | 5/5 | 4/5 | 3/5 |

---

## Variant 4: YouTube Channel Scale-Up

### Best For

Founders, educators, and consultants with a complex knowledge domain that benefits
from long-form visual explanation (SaaS, dev tools, investing, product design,
analytics). YouTube is the world's second-largest search engine — content here
compounds for years. Best suited for teams willing to invest 6–12 months before
meaningful returns.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Primary channel | YouTube Studio | Channel management, analytics, A/B thumbnails |
| SEO / keyword research | VidIQ Pro | Video SEO, competitor analysis, keyword scores |
| Editing (fast) | CapCut (desktop) | Quick edits, B-roll, captions, effects |
| Editing (voice-driven) | Descript | Transcript-based edit, filler removal, Studio Sound |
| Monetization | Patreon | Member-exclusive content, community layer |
| Courses | Thinkific | Self-paced courses from YouTube content |
| AI script writing | Claude Opus 4.7 | Script outlines, SEO-optimized titles, descriptions |
| Shorts repurpose | Opus Clip | Auto-clips from long-form → YouTube Shorts |
| Newsletter | Beehiiv | Subscriber nurture + video digests |
| Thumbnail design | Canva Pro + Midjourney | High-CTR thumbnails |

### Data Flow

```
VidIQ keyword research → topic with >10K monthly searches
        │
        ▼
Claude Opus 4.7 — scripted outline (hook + 3 acts + CTA)
        │
        ▼
Filming (camera/screen record) + B-roll
        │
        ▼
Descript (transcript edit, filler removal, Studio Sound EQ)
        │
        ├──► CapCut — final polish, captions, music, color grade
        │
        ├──► YouTube Studio upload: VidIQ-optimized title/description/tags
        │         ├──► A/B thumbnail test (YouTube Studio built-in)
        │         └──► Chapters, cards, end screens → retain viewers
        │
        ├──► Opus Clip — 3× 60-second Shorts from video → auto-upload
        │
        ├──► Beehiiv — weekly "new video" email blast to subscribers
        │
        ├──► Patreon — extended cut / Q&A session for members ($5/mo tier)
        │
        └──► Thinkific — every 8–10 videos → package as paid mini-course ($97–297)
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| YouTube Studio (free) | $0 |
| VidIQ Pro | $25/mo |
| CapCut Pro | $10/mo |
| Descript Creator | $24/mo |
| Beehiiv Scale | $42/mo |
| Opus Clip Starter | $19/mo |
| Thinkific Basic | $49/mo |
| Canva Pro | $15/mo |
| Claude Opus 4.7 (API, ~500K tokens) | $50–75/mo |
| Patreon (5% of earnings) | variable |
| **Total** | **$234–259/mo base (2026)** |

### Pros

- Strongest long-term compounding of any format — videos rank for years
- YouTube's recommendation engine provides free organic discovery
- Multiple revenue streams (ads, Patreon, courses, sponsorships)
- Shorts feed the main channel algorithm and attract younger demographics
- VidIQ keyword data makes every video a strategic asset

### Cons

- Highest production time investment (4–8 hours per long-form video)
- Requires on-camera comfort or skilled screen-recording setup
- Results lag 6–12 months; no shortcut to 1,000 subscribers
- Algorithm changes can erase momentum (happened in 2023, 2025)
- High ongoing cost vs. text-only stacks

### Not For

- Camera-shy founders
- Businesses needing pipeline within 60 days
- Topics with fewer than 500 monthly searches (too narrow for YouTube)

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 5/5 | 2/5 | 3/5 | 5/5 | 5/5 | 3/5 |

---

## Variant 5: 🇷🇺 VC.ru + Habr + Telegram Channels

### Best For

Russian-market founders, product managers, and tech/business experts who need
authoritative reach within the Russian internet ecosystem. This stack is purpose-built
for a market where X/Twitter has fragmented reach, Reddit is essentially absent, and
LinkedIn is used sparingly. VC.ru is the default business-media platform; Habr is the
canonical tech-expert forum; Telegram is the primary professional communication layer.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Business/startup media | VC.ru | Long-form expert articles, company blog, case studies |
| Tech/dev expert platform | Habr (Хабр) | Technical articles, tutorials, deep analysis |
| Owned channel | Telegram Channel (собственный) | Owned audience, daily/weekly posts, announcements |
| Aggregator/cross-post | Teletype.in | Web-version of Telegram posts (indexed by Yandex) |
| Discovery/distribution | Яндекс.Дзен (Zen.yandex.ru) | Yandex algorithmic feed, mainstream reach |
| AI drafting | YandexGPT 5 + Claude Sonnet 4.6 | Russian-language drafts, SEO-friendly rewrite |
| Newsletter (RU) | Unisender / SendPulse | Email digest to Telegram-overflow subscribers |
| Analytics | Яндекс.Метрика | Web analytics for Teletype / personal site |
| CRM | AmoCRM / Bitrix24 | Russian-hosted CRM, Telegram bot integrations |
| Repurpose scheduler | SMMplanner / Postmypost | Multi-channel Telegram + VK scheduling |

### Data Flow

```
Topic research (Яндекс.Вордстат + Habr statistics)
        │
        ▼
YandexGPT 5 — structural draft in Russian (SEO-optimized)
        │
        ▼
Author deep edit — adds proprietary data, case studies, opinions
        │
        ├──► VC.ru — publish as expert column (500–3,000 words)
        │         └──► VC.ru author page → subscriber notifications
        │
        ├──► Habr — technical variant of same article
        │         └──► Habr karma = community credibility signal
        │
        ├──► Telegram Channel (author's own) — 3-5 teasers / week
        │         ├──► Teletype post — full text (Yandex-indexed)
        │         └──► Яндекс.Дзен cross-post (mainstream algorithm)
        │
        ├──► SMMplanner — repurpose into 3 shorter Telegram posts
        │         └──► Post in relevant Telegram communities (chat, not channel)
        │
        └──► AmoCRM — inbound DMs from article CTAs → CRM pipeline
                   └──► Unisender drip sequence for warm leads
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| VC.ru (бесплатная публикация) | ₽0 |
| Habr (базовый аккаунт) | ₽0 |
| Teletype (бесплатно) | ₽0 |
| Яндекс.Дзен (бесплатно) | ₽0 |
| Telegram (бесплатно) | ₽0 |
| SMMplanner / Postmypost | ₽1,200–2,500/mo |
| YandexGPT 5 (API, ~500K tokens) | ₽2,000–4,000/mo |
| Claude Sonnet 4.6 (API, для проверки/перевода) | ~$10/mo |
| AmoCRM Base | ₽999/mo/пользователь |
| Unisender (до 1K писем) | ₽0–500/mo |
| Яндекс.Метрика | ₽0 |
| **Итого** | **₽4,200–8,000/mo (~$50–90) (2026)** |

### Pros

- Native to Russian internet culture — no "foreign platform" disadvantage
- VC.ru and Habr articles are indexed by Yandex with high domain authority → strong SEO
- Telegram channel ownership = zero-algorithm reach to subscribers
- Яндекс.Дзен provides algorithmic discovery to mainstream Russian audience
- Payment infrastructure fully Russian (YooMoney, Tinkoff, SBP)
- Habr community feedback improves article quality and credibility

### Cons

- VC.ru editorial team moderates articles — low-quality or promo posts get blocked
- Habr karma system requires initial investment (quality posts to earn credibility)
- Telegram channel growth requires active seeding (cross-posting, paid promo in other channels)
- Limited global reach — content stays within RuNet by default
- Яндекс.Дзен algorithm is opaque and favors sensational/viral framing

### Not For

- Global-primary market brands
- Technical content in English for international developer communities
- Founders who cannot write in Russian fluently

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 4/5 | 4/5 | 4/5 | 3/5 | 4/5 | 4/5 |

---

## Variant 6: Twitter/X "Ship-30-Daily" Writer

### Best For

Founders, creators, and consultants who want the fastest possible feedback loop on
ideas and can commit to daily short-form writing. Ship 30 (the methodology) means
30 posts in 30 days to build the writing habit and algorithmic momentum simultaneously.
Best for people building an audience before they have a product, or "atomic essayists"
who crystallize big ideas in 280–2,000 characters.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Primary channel | Twitter/X | Daily posts, threads, replies, quote-posts |
| Thread composer | TweetHunter | Viral thread templates, analytics, AI hooks |
| Scheduling | Typefully | Visual thread composition, A/B scheduling |
| Newsletter link | Substack (free) | Content archive + email capture from Twitter |
| Growth mechanic | Beehiiv referral program | Subscriber-refers-subscriber growth loop |
| AI hooks | Claude Haiku 4.5 | Generate 20 hook variants for each tweet |
| Analytics | TweetHunter Analytics | Engagement heatmaps, best-time analysis |
| DM automation | Hypefury (optional) | Auto-DM new followers with resource link |

### Data Flow

```
Daily idea seed (voice note or Notion quick capture)
        │
        ▼
Claude Haiku 4.5 — 10 hook variants for one insight
        │
        ▼
Writer picks best hook → Typefully thread builder
        │
        ├──► 3-tweet thread + 1 standalone post scheduled/day
        │         └──► TweetHunter: optimal time slot (audience-specific)
        │
        ├──► Best-performing thread → expand to Substack newsletter essay
        │         └──► Twitter CTA: "Full essay for subscribers →"
        │
        ├──► Beehiiv referral — every newsletter CTA includes referral link
        │         └──► Subscribers refer subscribers for digital rewards
        │
        └──► Hypefury — new followers auto-receive "Start here" DM
                   └──► Links to Substack + Calendly (discovery call)
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Twitter/X Blue (for algorithm boost) | $11/mo |
| TweetHunter | $49/mo |
| Typefully Pro | $19/mo |
| Substack (free tier) | $0 |
| Beehiiv Launch (free) | $0 |
| Hypefury Basic | $16/mo |
| Claude Haiku 4.5 (API, ~1M tokens/mo) | ~$5–10/mo |
| **Total** | **$100–105/mo (2026)** |

### Pros

- Fastest feedback loop of any format — post performance known within 2 hours
- Daily discipline compounds: 30 posts = 30 data points → algorithmic learning
- TweetHunter's "Inspiration Feed" surfaces viral patterns in your niche
- Low production cost — text-only, no video/recording equipment needed
- Substack bridge creates email ownership from Twitter followers

### Cons

- Twitter/X is a fragmented platform in 2026 — algorithm rewards controversial content
- Zero evergreen value — tweets disappear from feeds within 48 hours
- Beehiiv referral requires critical mass (>500 subs) to trigger flywheel
- Daily writing discipline fails without strong accountability structure
- Blocked / limited reach in Russia without VPN (platform fragmentation)

### Not For

- Teams marketing to Russian-primary audience
- Founders who dislike the Twitter culture / attention economy mechanics
- Businesses with long sales cycles where quick-fire posts erode positioning

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 3/5 | 5/5 | 4/5 | 2/5 | 1/5 | 3/5 |

---

## Variant 7: Webinar-to-Consult Funnel

### Best For

Consultants, coaches, agencies, and B2B SaaS companies with a complex product that
benefits from live demonstration and Q&A. The webinar funnel converts better than any
async content format because it creates real-time interaction, social proof, and urgency.
Best when average deal size > $2K and buyers need education before purchase.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Webinar platform | Demio | Automated and live webinars, registration pages |
| Live backup / large events | Zoom Webinar | High-capacity live events, recording |
| Sales intelligence | Gong | Call recording + conversation analysis on follow-up calls |
| CRM + nurture | HubSpot | Contact management, lead scoring, email sequences |
| Booking | Calendly | Self-serve discovery call booking (post-webinar CTA) |
| Registration promo | LinkedIn + Email | Driving registrations via LinkedIn posts + HubSpot emails |
| AI replay summaries | Claude Sonnet 4.6 | Webinar transcript → key-point email to non-attendees |
| Landing pages | Webflow / Carrd | Standalone registration + replay pages |
| Follow-up sequences | HubSpot Sequences | Attendee → 5-email → call booked |

### Data Flow

```
Topic selected (based on top ICP pain point)
        │
        ▼
Registration page built (Demio or Webflow + Demio embed)
        │
        ▼
Promotion: LinkedIn posts + HubSpot email blast (3 weeks out)
        │
        ▼
Live webinar (45–60 min: 30 min teaching + 15 min Q&A + 5 min CTA)
        │
        ├──► Demio — auto-replay available to registrants
        │
        ├──► Claude Sonnet 4.6 (transcript → 500-word summary + 5 key insights)
        │         └──► HubSpot email to non-attendees: "You missed this…"
        │
        ├──► Gong — analyze follow-up calls for objection patterns
        │
        ├──► HubSpot — attendees scored:
        │         Score 80+ → Calendly link → discovery call
        │         Score 50–79 → 5-email nurture → re-invite next webinar
        │         Score <50 → monthly newsletter only
        │
        └──► Replay clips (3 × 90s) → LinkedIn native video posts
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Demio Growth (up to 150 attendees) | $83/mo (billed annually) |
| Zoom Webinar 100 (backup / large events) | $79/mo |
| HubSpot Starter CRM Suite | $50/mo |
| Gong (per seat, ~2 salespeople) | $200–300/mo |
| Calendly Teams | $20/mo |
| Claude Sonnet 4.6 (API) | ~$10/mo |
| **Total** | **$442–542/mo (2026)** (Gong optional: ~$180–220 without) |

### Pros

- Highest conversion rate of any content format for high-ticket offers (10–25% show→lead)
- Demio automation allows "evergreen" webinar funnels running 24/7
- Gong conversation intelligence dramatically improves follow-up call closing rate
- HubSpot lead scoring eliminates wasted sales calls on cold prospects
- Replay strategy turns one event into 3 months of content assets

### Cons

- Operationally intensive: topic research, slide creation, promotion, live hosting, follow-up
- Gong cost is high for small teams (often optional for solos)
- Webinar fatigue is real in 2026 — registration-to-show rates have dropped to 20–35%
- LinkedIn promotion reach is insufficient without paid ads or large following
- Content is not evergreen — webinars need refreshing every 6–12 months

### Not For

- B2C or low-ticket offers (economics don't support the stack cost)
- Founders who dislike live presenting
- Early-stage companies with no email list to fill registrations

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 2/5 | 4/5 | 3/5 | 4/5 | 2/5 | 5/5 |

---

## Variant 8: Multi-Channel AI Repurpose Engine

### Best For

Founders, agencies, or content teams who produce one strong anchor piece per week
(long-form video, podcast episode, or detailed article) and want to maximize
distribution across all channels with minimal incremental labor. This stack uses AI to
"clone" one asset into 10+ format-native pieces automatically.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Anchor content | Long-form video or podcast episode | Primary raw asset (60–90 min) |
| Transcript + edit | Descript | Studio-quality edit, transcript, SRT |
| AI repurposing | Opus Clip Pro | Auto-clips → YouTube Shorts, Reels, TikTok |
| Multi-channel post | Ayrshare | Post to 10+ platforms via single API |
| Scheduling | Buffer Analyze | Queue management, cross-platform analytics |
| Long-form text AI | Claude Opus 4.7 | Transcript → blog post → newsletter → LinkedIn article |
| Short-form text AI | Claude Haiku 4.5 | Transcript → 20 tweet hooks, 5 carousel captions |
| Image generation | Midjourney / DALL-E 4 | Article covers, carousel backgrounds |
| Email delivery | Beehiiv | Newsletter with full repurposed article |
| Analytics | Ayrshare Analytics + Beehiiv | Cross-channel performance unified |
| CRM bridge | Zapier → HubSpot | High-engagement followers → CRM pipeline |

### Data Flow

```
Anchor episode recorded (Riverside.fm or in-person camera)
        │
        ▼
Descript — transcript + edited video export (4K + 720p web)
        │
        ├──► Claude Opus 4.7 (full transcript as context):
        │         ├──► 2,000-word blog post (SEO-optimized)
        │         ├──► 800-word LinkedIn article (narrative-first)
        │         ├──► 600-word newsletter essay (Beehiiv-ready)
        │         └──► 5 Reddit-style detailed comment angles
        │
        ├──► Claude Haiku 4.5 (summary + key quotes):
        │         ├──► 20 Twitter/X hook variants
        │         ├──► 5 Instagram carousel caption sets
        │         └──► 3 TikTok video hook scripts
        │
        ├──► Opus Clip Pro — auto-identify top 8 clips (45–90s each)
        │         └──► Export with auto-captions → Shorts/Reels/TikTok
        │
        ├──► Ayrshare — distribute to Twitter, LinkedIn, Instagram,
        │         Facebook, TikTok, YouTube Shorts simultaneously
        │
        ├──► Beehiiv — newsletter publish + subscriber push notification
        │
        └──► Zapier trigger: if post engagement > threshold
                   → HubSpot contact created with source tag
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Descript Creator | $24/mo |
| Opus Clip Pro | $49/mo |
| Ayrshare Agency | $99/mo |
| Buffer Analyze | $35/mo |
| Claude Opus 4.7 (API, ~1M tokens/mo) | $100–150/mo |
| Claude Haiku 4.5 (API, ~2M tokens/mo) | $15–20/mo |
| Beehiiv Scale | $42/mo |
| Zapier Starter | $20/mo |
| **Total** | **$384–439/mo (2026)** |

### Pros

- Maximum distribution leverage from one anchor asset
- AI repurposing reduces post-production labor to < 2 hours per episode
- Ayrshare's unified API eliminates 8+ separate scheduling tools
- Opus Clip's AI clip selection (powered by its own model) achieves 85%+ accuracy
- Beehiiv newsletter builds owned audience independent of platform algorithms

### Cons

- High monthly cost requires 3+ pieces of anchor content/month to justify
- AI-generated text requires significant human editing to avoid "repurposed content" feel
- Ayrshare's cross-platform reach is still limited by each platform's algorithm
- Managing 10+ channels simultaneously creates brand-consistency risk
- Claude Opus 4.7 cost scales with context length — long transcripts are expensive

### Not For

- Solo founders without at least 4 hours/week for content production
- Teams producing fewer than 2 anchor pieces per month
- Very early-stage companies with no brand guidelines

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 5/5 | 3/5 | 2/5 | 4/5 | 4/5 | 4/5 |

---

## Variant 9: Reddit + HackerNews Tech Founder

### Best For

Technical founders, open-source maintainers, developer-tool builders, and AI
researchers who want credibility with a highly skeptical, highly influential technical
audience. Reddit (r/programming, r/SaaS, r/startups, r/MachineLearning) and HackerNews
"Show HN" / "Ask HN" posts can drive thousands of signups in 24 hours. This stack is
for earned attention, not bought attention.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Technical discussion | Reddit (targeted subreddits) | Long-form comment authority, Show/Tell posts |
| Tech community | Hacker News (news.ycombinator.com) | "Show HN" launches, "Ask HN" advice posts |
| Code credibility | GitHub (public repos) | Open-source as proof-of-work, stars as social proof |
| Long-form home | Substack or personal blog (Hugo/Astro) | Deep technical essays (3,000–8,000 words) |
| Short-form | Twitter/X | Real-time reactions, thread summaries |
| AI drafting | Claude Opus 4.7 | Long-form technical essays, HN post narrative structure |
| Analytics | Fathom / Plausible | Privacy-first web analytics for blog |
| Email capture | ConvertKit | Blog → newsletter subscriber capture |
| Community monitoring | F5Bot | Alert on Reddit/HN mentions of your company/product |

### Data Flow

```
Build something interesting / have a contrarian insight
        │
        ▼
Write GitHub repo README (Claude Opus 4.7 assist)
        │
        ├──► "Show HN: [Your project]" post on HackerNews
        │         └──► Respond to EVERY comment within 4 hours
        │
        ├──► Reddit "Show r/SaaS" or targeted technical subreddit
        │         └──► Genuine value-first framing ("What I learned building X")
        │
        ├──► Twitter/X thread: "I just shipped X. Here's what I learned:"
        │         └──► Pin to profile
        │
        ├──► Claude Opus 4.7 — long-form essay from learnings
        │         └──► Substack / Hugo blog post (3,000–5,000 words)
        │         └──► SEO-optimized: targets "how to build X" queries
        │
        ├──► F5Bot — monitor for brand/product mentions on Reddit/HN
        │         └──► Author responds with helpful context (not promo)
        │
        └──► ConvertKit — blog CTA captures "notify me of future posts"
                   └──► 3-email welcome sequence → product waitlist CTA
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Reddit (free; Reddit Pro optional) | $0–$100/mo |
| Hacker News (free) | $0 |
| GitHub (free public repos) | $0 |
| Substack or Hugo (self-hosted) | $0–$12/mo (hosting) |
| Fathom Analytics | $14/mo |
| ConvertKit Creator (free up to 1K subs) | $0–$29/mo |
| F5Bot (free) | $0 |
| Claude Opus 4.7 (API, ~300K tokens/mo) | ~$30–40/mo |
| **Total** | **$44–95/mo (2026)** |

### Pros

- Lowest cost of any multi-platform stack
- HackerNews "front page" can generate 2,000–10,000 visitors in 24 hours
- GitHub stars are a durable social proof signal for developer audiences
- Technical essays have longest shelf life of any format (5–10 year relevance)
- Reddit community engagement builds real relationships with future customers

### Cons

- Reddit and HN communities aggressively downvote anything resembling promotion
- Requires genuine technical substance — AI-fluff content is immediately flagged
- HN success is probabilistic — timing, title framing, and luck all matter
- Zero Russian-market traction (Reddit/HN are English-only effectively)
- Lead capture from this stack is weak — email rates from blog are 0.5–2%

### Not For

- Non-technical products or services
- Russian-primary market
- Companies requiring predictable, repeatable pipeline (too high variance)

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 3/5 | 3/5 | 5/5 | 2/5 | 3/5 | 3/5 |

---

## Variant 10: Expert Course Creator

### Best For

Subject-matter experts with deep, teachable knowledge who want to productize their
expertise into a scalable income stream. This stack turns thought leadership into a
curriculum, which then amplifies thought leadership credibility recursively. Best for
consultants with $100K+ in service revenue who want to add a $50K–$300K passive-income
stream.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Course platform | Kajabi or Teachable | Course hosting, drip content, community, affiliate program |
| Email marketing | ConvertKit | Subscriber segmentation, course launch sequences |
| LinkedIn | LinkedIn (organic) | Free traffic to course landing page |
| YouTube | YouTube | Free long-form content → course upsell |
| Live Q&A | Zoom | Weekly office hours for paid students |
| Payment | Stripe | Direct payment, payment plans, Stripe Tax |
| AI curriculum design | Claude Opus 4.7 | Module outlines, lesson scripts, workbook prompts |
| Video production | Loom + CapCut | Record lessons, light editing |
| Community | Kajabi Community or Circle.so | Student cohort engagement, peer accountability |
| Affiliates | Kajabi built-in | Partner/influencer referral program (20–40% commission) |

### Data Flow

```
Identify top 3 client transformation outcomes
        │
        ▼
Claude Opus 4.7 — 8-module curriculum outline (learning outcomes per module)
        │
        ▼
Record 40–60 video lessons (Loom → CapCut for light polish)
        │
        ▼
Upload to Kajabi: drip schedule, quizzes, workbooks
        │
        ├──► YouTube — 5 free "preview" lessons as full videos
        │         └──► End screen CTA → course landing page
        │
        ├──► LinkedIn posts — "What I teach my clients about X" series
        │         └──► Each post has link to free webinar → course funnel
        │
        ├──► ConvertKit — 7-day free mini-course sequence
        │         └──► Day 7 → course pitch email + bonuses deadline
        │
        ├──► Zoom weekly office hours (for paid students)
        │         └──► Recording → Kajabi community resource library
        │
        ├──► Kajabi Affiliate — recruit 10 affiliates (students + partners)
        │         └──► Each affiliate sends 1 buyer/mo = $2,970 extra revenue
        │
        └──► Stripe — handle individual + cohort payment, international, plans
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Kajabi Growth | $199/mo |
| ConvertKit Creator Pro | $59/mo |
| Circle.so (if not using Kajabi Community) | $49/mo |
| CapCut Pro | $10/mo |
| Claude Opus 4.7 (API, ~400K tokens/mo) | $40–60/mo |
| Zoom Pro | $15/mo |
| Stripe fees (2.9% + $0.30 per transaction) | variable |
| **Total** | **$323–392/mo + Stripe (2026)** |

### Pros

- Course revenue is the highest-margin product a thought leader can sell
- Kajabi's built-in affiliate program creates a sales force from students
- YouTube free-lesson strategy turns subscribers into paying students organically
- ConvertKit mini-course sequence is the highest-converting email funnel type
- Kajabi Community reduces churn and creates word-of-mouth referrals

### Cons

- Course creation requires 100–200 hours of upfront investment
- Kajabi is expensive and locks content in their platform
- YouTube growth to course-purchasing scale takes 12–24 months minimum
- ConvertKit sequences need A/B testing to optimize conversion (3–6 month process)
- Affiliate program requires active management and recruitment

### Not For

- Founders without a clear, teachable transformation
- Companies where IP cannot be shared publicly
- Operators who need revenue in the next 30–60 days

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 4/5 | 1/5 | 2/5 | 4/5 | 5/5 | 4/5 |

---

## Variant 11: 🇷🇺 Coach/Expert TenChat-First

### Best For

Russian business coaches, consultants, HR professionals, and personal-brand experts
targeting corporate and SMB decision-makers via Russia's business-specific social
network. TenChat is purpose-built as a "LinkedIn for Russia" with verified business
profiles, algorithm amplification for quality content, and integration with Russian
payment and legal systems. This is the fastest lead-gen stack in the Russian B2B
expert market as of 2026.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| Primary channel | TenChat | Business social network, expert posts, DMs |
| Owned audience | Telegram Channel | Daily/weekly content, direct subscriber ownership |
| Algorithmic discovery | Яндекс.Дзен | Mainstream Russian audience via Yandex feed |
| Guest authority | VC.ru (гостевые публикации) | Credibility via established business media |
| AI drafting | YandexGPT 5 + Claude Sonnet 4.6 | Russian-language posts, article drafts |
| Scheduling | SMMplanner | TenChat + Telegram + VK multi-schedule |
| Email/lead capture | GetResponse RU / Unisender | Russian-hosted email marketing |
| Video content | Яндекс.Видео / RuTube | Short-form video for Яндекс.Дзен feed |
| CRM | AmoCRM | Russian-hosted, TenChat webhook integrations available |
| Payment | ЮКасса / Tinkoff Acquiring | Course / consultation payments (Russian payment rails) |

### Data Flow

```
Expert insight or case study (voice note → YandexGPT 5 → draft)
        │
        ▼
Author deep edit + personal story injection
        │
        ├──► TenChat post (500–1,000 слов) — "buzz" algorithm boost
        │         └──► CTA: "Подпишитесь на мой Telegram для разборов"
        │
        ├──► Telegram Channel — short teaser + link to TenChat
        │         └──► Full post in Telegram (owned audience no algorithm)
        │
        ├──► SMMplanner → VK личная страница (secondary)
        │
        ├──► VC.ru — раз в 2 недели: развёрнутая колонка по теме экспертизы
        │         └──► VC.ru CTA → Telegram channel subscribe
        │
        ├──► Яндекс.Дзен — repurpose article (Claude Sonnet 4.6 rewrite)
        │         └──► Short 3-minute video (iPhone + Яндекс.Видео)
        │
        ├──► Входящие DM в TenChat → AmoCRM (ручной перенос или webhook)
        │         └──► Unisender: 5-letter drip → консультация CTA
        │
        └──► ЮКасса / Tinkoff Acquiring — оплата разборов / мини-курсов
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| TenChat (бесплатно, Premium — опционально) | ₽0–990/mo |
| Telegram (бесплатно) | ₽0 |
| Яндекс.Дзен (бесплатно) | ₽0 |
| VC.ru гостевые публикации (бесплатно) | ₽0 |
| SMMplanner Старт | ₽990/mo |
| YandexGPT 5 (API, ~500K токенов) | ₽2,000–3,500/mo |
| Claude Sonnet 4.6 (для VC.ru статей) | ~₽900/mo ($10) |
| Unisender (до 1K писем) | ₽500/mo |
| AmoCRM Base (1 пользователь) | ₽999/mo |
| ЮКасса (1.9–3.5% от транзакций) | переменная |
| **Итого** | **₽5,389–6,879/mo (~$60–77) (2026)** |

### Pros

- TenChat algorithm aggressively promotes quality expert content — high organic reach for new accounts
- TenChat verified profiles create instant trust signal (ФНС integration)
- Full Russian payment rail integration — zero friction for RU customers
- Telegram channel ownership hedges against any platform algorithm change
- VC.ru guest columns provide "media kit" credibility for offline deals
- Lowest cost of any RU-market stack with credible multi-channel presence

### Cons

- TenChat audience is predominantly Russian-speaking — no global reach
- TenChat "buzz" algorithm is still being tuned (2025–2026) — growth can be inconsistent
- Яндекс.Дзен favors emotional/personal content over analytical B2B content
- Lead quality varies — requires manual CRM triage (many low-budget tire-kickers)
- AmoCRM webhook for TenChat requires custom setup (no native integration as of Q1 2026)

### Not For

- Global-market brands
- Technical/dev audience (use Habr-based variant instead)
- Teams requiring LinkedIn-style professional network parity for European/US prospects

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 3/5 | 5/5 | 4/5 | 2/5 | 2/5 | 5/5 |

---

## Variant 12: Corporate B2B Content Marketing Team

### Best For

Companies with a dedicated marketing team (3+ people), annual revenue > $1M, and a
need for a scalable, brand-consistent, SEO-compound content program. This is the
"enterprise" tier — headless CMS, marketing automation, ABM intent data, and a
multi-writer content operation. Best for SaaS, professional services, and technology
companies targeting enterprise buyers.

### Stack

| Layer | Tool | Role |
|-------|------|------|
| CMS | Contentful (headless) | Content modeling, multi-author workflow, CDN delivery |
| LinkedIn Pages | LinkedIn Company Page + Showcase Pages | Brand authority, thought-leadership posts from company account |
| Company blog | Custom (Next.js + Contentful API) or HubSpot Blog | SEO-indexed long-form content hub |
| SEO intelligence | SEMRush Business | Keyword tracking, competitive gap analysis, site audit |
| ABM intent | 6sense or Demandbase | Account-level intent scoring → prioritize outbound from content readers |
| Marketing automation | HubSpot Marketing Pro | Email sequences, lead scoring, attribution, MQL definition |
| Social scheduling | Sprout Social | Multi-channel scheduling, approval workflows, team analytics |
| AI content | Claude Opus 4.7 | First-draft generation, SEO brief execution, content scaling |
| PR/media | Muck Rack | Journalist outreach, media monitoring, earned media |
| Webinar | ON24 or Demio | Branded webinar series with ABM-level analytics |
| Video | Wistia | Gated video content with HubSpot sync |
| Design system | Figma + Canva Brand Kit | Templates for writers to stay on-brand |

### Data Flow

```
SEMRush — monthly content gap analysis → editorial calendar (12 weeks ahead)
        │
        ▼
Content brief (SEMRush + 6sense intent clusters) → Notion template
        │
        ▼
Claude Opus 4.7 — SEO-optimized draft (2,000–4,000 words)
        │
        ▼
Editorial review (Content Manager) + subject-matter-expert input
        │
        ├──► Contentful CMS — published to company blog (Next.js)
        │         └──► SEMRush rank tracking + monthly traffic review
        │
        ├──► HubSpot — blog reader → progressive profiling → MQL scoring
        │         └──► 6sense: if account visits 3+ pages → SDR notified
        │
        ├──► Sprout Social — derivative LinkedIn posts (5/week from each blog)
        │         └──► LinkedIn Company Page + 3 executive personal pages
        │
        ├──► ON24 Webinar Series — quarterly "State of [Industry]" report launch
        │         └──► HubSpot: all registrants → sales-ready MQL tier
        │
        ├──► Muck Rack — pitch data from report to 15 journalists/quarter
        │         └──► Earned media → HubSpot UTM tracking
        │
        ├──► Wistia — gated video series (email required to watch)
        │         └──► HubSpot form sync → automatic lead creation
        │
        └──► 6sense + HubSpot — top 50 accounts by intent → SDR queue
                   └──► Personalized outreach referencing specific content consumed
```

### Cost (2026)

| Item | Monthly Cost |
|------|-------------|
| Contentful Growth | $300/mo |
| SEMRush Business | $499/mo |
| 6sense Team | $1,000–2,000/mo |
| HubSpot Marketing Pro (5 seats) | $800/mo |
| Sprout Social Advanced | $299/mo |
| ON24 (per event) | $500–1,000/event |
| Muck Rack | $500/mo |
| Wistia Plus | $79/mo |
| Claude Opus 4.7 (API, ~2M tokens/mo) | $200–300/mo |
| **Total** | **$4,177–5,777/mo (2026)** |

### Pros

- Most scalable architecture — supports 20+ blog posts/month with 3-person team
- 6sense intent data eliminates cold outreach — SDRs only call accounts already engaged
- SEMRush-driven strategy compounds over 24–36 months into significant organic traffic
- HubSpot attribution closes the loop from blog post to closed-won revenue
- Muck Rack earned media creates credibility that paid media cannot buy

### Cons

- $4K–6K/month is prohibitive for companies under $2M ARR
- Requires dedicated content marketing manager + at least one writer
- 6sense onboarding takes 3–6 months to produce reliable intent signals
- Contentful headless CMS requires engineering to maintain the front-end
- ROI visibility is slow — typically 9–18 months to measurable SEO-driven pipeline

### Not For

- Startups, solopreneurs, or bootstrapped companies
- Russian-primary market (most tools have no RU localization or payment support)
- Teams without a dedicated content marketing function

### 6-Axis Scores

| Reach | Velocity | Cost | Production Quality | Evergreen Value | Lead-gen Link |
|-------|----------|------|--------------------|----------------|---------------|
| 5/5 | 2/5 | 1/5 | 5/5 | 5/5 | 4/5 |

---

## Comparison Table

| # | Name | Monthly Cost | Setup Time | Team Size | Market | Best Channel |
|---|------|-------------|-----------|-----------|--------|-------------|
| 1 | Solo-Founder Substack + Twitter | $30–80 | 2–4 h | 1 | Global | Newsletter |
| 2 | LinkedIn B2B Executive Brand | $80–250 | 4–8 h | 1–2 | Global B2B | LinkedIn |
| 3 | Podcast-First Thought Leader | $150–350 | 8–20 h | 1–2 | Global | Audio/SEO |
| 4 | YouTube Channel Scale-Up | $200–600 | 20–40 h | 1–3 | Global | YouTube |
| 5 | 🇷🇺 VC.ru + Habr + Telegram | ₽8K–20K | 4–8 h | 1–2 | Russia | Telegram |
| 6 | Twitter/X Ship-30-Daily | $100–105 | 1–2 h | 1 | Global | Twitter/X |
| 7 | Webinar-to-Consult Funnel | $200–500 | 10–20 h | 1–2 | Global B2B | Webinar |
| 8 | Multi-Channel AI Repurpose | $384–439 | 8–16 h | 1–3 | Global | Multi |
| 9 | Reddit + HackerNews Tech | $44–95 | 2–4 h | 1 | Global Tech | Blog/HN |
| 10 | Expert Course Creator | $323–392 | 100–200 h | 1–2 | Global | Kajabi |
| 11 | 🇷🇺 TenChat-First Coach | ₽5K–12K | 2–4 h | 1 | Russia | TenChat |
| 12 | Corporate B2B Content Team | $4,177–5,777 | 60–120 h | 3–8 | Global B2B | Blog SEO |

### Full Scoring Matrix

| # | Name | Reach | Velocity | Cost | Prod. Q | Evergreen | Lead-gen | TOTAL /30 |
|---|------|-------|----------|------|---------|-----------|----------|-----------|
| 1 | Substack + Twitter | 3 | 4 | 5 | 2 | 4 | 3 | **21** |
| 2 | LinkedIn B2B Exec | 3 | 5 | 4 | 3 | 2 | 5 | **22** |
| 3 | Podcast-First | 4 | 2 | 3 | 5 | 4 | 3 | **21** |
| 4 | YouTube Scale-Up | 5 | 2 | 3 | 5 | 5 | 3 | **23** |
| 5 | 🇷🇺 VC.ru+Habr+TG | 4 | 4 | 4 | 3 | 4 | 4 | **23** |
| 6 | Ship-30-Daily | 3 | 5 | 4 | 2 | 1 | 3 | **18** |
| 7 | Webinar-to-Consult | 2 | 4 | 3 | 4 | 2 | 5 | **20** |
| 8 | AI Repurpose Engine | 5 | 3 | 2 | 4 | 4 | 4 | **22** |
| 9 | Reddit + HN Tech | 3 | 3 | 5 | 2 | 3 | 3 | **19** |
| 10 | Course Creator | 4 | 1 | 2 | 4 | 5 | 4 | **20** |
| 11 | 🇷🇺 TenChat Coach | 3 | 5 | 4 | 2 | 2 | 5 | **21** |
| 12 | Corporate B2B Team | 5 | 2 | 1 | 5 | 5 | 4 | **22** |

**Highest scored:** YouTube Scale-Up and 🇷🇺 VC.ru+Habr+Telegram (both 23/30) — strongest balanced architecture.
**Fastest lead-gen velocity:** LinkedIn B2B Exec, Ship-30-Daily, TenChat Coach (velocity = 5/5).
**Cheapest with real impact:** Substack+Twitter, Reddit+HN Tech ($30–95/mo, 19–21 points).

---

## Selection Guide

### By Goal

| Primary Goal | Top Variant | Runner-Up |
|-------------|-------------|-----------|
| Build email list fastest | 1. Substack + Twitter | 6. Ship-30-Daily |
| Close B2B deals in 60 days | 2. LinkedIn Exec or 7. Webinar | 11. TenChat (RU) |
| Build 10-year content asset | 4. YouTube or 10. Course Creator | 3. Podcast-First |
| Russian market dominance | 5. VC.ru+Habr+TG or 11. TenChat | combo of both |
| Maximum reach, any budget | 12. Corporate Team | 8. AI Repurpose Engine |
| Zero budget, technical founder | 9. Reddit+HN | 1. Substack+Twitter |
| Productize expertise fast | 10. Course Creator | 7. Webinar Funnel |
| One person, global audience | 8. AI Repurpose Engine | 4. YouTube |

### By Stage

| Stage | Recommended Variants |
|-------|---------------------|
| Pre-product ($0 revenue) | 1, 6, 9 |
| Early traction ($10K–$100K ARR) | 2, 5, 11 |
| Growth ($100K–$1M ARR) | 3, 7, 8 |
| Scale ($1M+ ARR) | 4, 10, 12 |

### By Market

| Market | Top Choices |
|--------|------------|
| Russia only | 5 (VC.ru+Habr+TG), 11 (TenChat) |
| Russia + CIS | 5 + 11 combined (60% Telegram, 40% TenChat) |
| Global B2B | 2 (LinkedIn), 7 (Webinar), 12 (Corporate) |
| Global B2C / developer | 4 (YouTube), 9 (Reddit+HN), 1 (Substack) |
| Both markets | 8 (AI Repurpose, split content by language) |

### By Budget

| Monthly Budget | Best Fit |
|---------------|----------|
| < $50 / < ₽5K | 1 (Substack+Twitter), 9 (Reddit+HN) |
| $50–200 / ₽5K–18K | 2 (LinkedIn), 5 (RU stack), 6 (Ship-30), 11 (TenChat) |
| $200–500 | 3 (Podcast), 7 (Webinar), 8 (AI Repurpose) |
| $500–1,500 | 4 (YouTube), 10 (Course) |
| $1,500+ | 12 (Corporate Team) |

---

## 🇷🇺 Russian-Market Deep Picks

### Why the Russian Market Needs a Dedicated Stack

X/Twitter has fragmented reach in Russia since 2022 (Roskomnadzor slow-down,
mass migration to Telegram). Reddit has essentially no Russian audience. LinkedIn is
used by Russian professionals interacting with international counterparts but is not a
primary thought-leadership channel domestically. The dominant Russian expert-promotion
ecosystem in 2026 is:

1. **Telegram** — owned channel is the primary distribution asset. No algorithm. Direct
   reach to subscribers. Telegram Premium users see 0 ads. Telegram Business allows
   basic CRM integration. Monthly active users in Russia: 85M+ (Q1 2026).

2. **VC.ru** — the canonical Russian business media platform. Editorial quality gate
   filters spam; passing it confers legitimacy. Domain authority high enough that VC.ru
   articles rank #1–3 on Yandex for branded searches within 48 hours of publication.
   Guest columns are free. "Компания" (company blog) tab available for corporate accounts.

3. **Habr (Хабр)** — the canonical Russian tech/developer community. Karma-gated,
   meaning high-quality articles get promoted. A high-karma Habr author is considered
   the Russian equivalent of a conference keynote speaker in developer circles.

4. **TenChat** — fastest-growing Russian business social network with Yandex algorithm
   partnership. "Зевс" algorithm selects top expert content for recommendation to
   non-followers. Verified business profiles via ФНС data. Growing C-suite audience.

5. **Яндекс.Дзен** — algorithmic content feed integrated into Yandex Browser, Yandex
   main page, and Яндекс.Почта. Access to 50M+ monthly users who are not active
   on professional networks. Works well for educational/how-to content.

### Recommended RU Hybrid Playbook

For maximum Russian-market coverage with a 2-person team:

```
WEEK 1-4 (FOUNDATION):
  Telegram channel launched + first 10 "pillar" posts
  TenChat profile verified + 5 expert posts + 50 connections
  VC.ru author account + 1 column published

WEEK 5-8 (AMPLIFICATION):
  Habr account → first technical article (karma building)
  Яндекс.Дзен publication channel activated
  SMMplanner automation: TG + TenChat + VK weekly schedule

MONTH 3-6 (SCALE):
  Telegram: 1 post/day, 2K+ subscribers target
  TenChat: "Зевс" algorithm appearances = organic reach spikes
  VC.ru: 2 columns/month (data-driven, proprietary cases)
  Habr: monthly deep-dive article (karma ≥ 50 = hub status)
  AmoCRM: DM → pipeline management
  Unisender: monthly digest email to captured leads

TOOLS:
  YandexGPT 5 — drafts in native Russian (no translation artifacts)
  Claude Sonnet 4.6 — structural editing, VC.ru/Habr long-form polish
  SMMplanner — scheduling across all RU platforms
  AmoCRM — CRM with native RU integrations
  ЮКасса — monetization via Russian payment rails
```

**Monthly cost: ₽7,000–12,000 / $78–135 (2026)**

**Expected results (6 months):**
- Telegram: 1,500–5,000 subscribers (organic + cross-channel promotion)
- TenChat: 500–2,000 followers, 3–8 "Зевс" algorithm boosts
- VC.ru: 12 published columns, author page authority
- Habr: karma 25–75, 3–5 articles in hub top
- Pipeline: 5–20 inbound warm leads/month (depending on niche)

---

## 🌍 Global-Market Deep Picks

### The Global Expert Compounding Stack (12-Month View)

For founders targeting English-speaking global markets, the highest long-term ROI
architecture combines three compounding assets:

1. **YouTube as the SEO base** — Videos indexed by Google + YouTube search. A 3,000-view
   video from 2 years ago still sends 50 visits/day. The library compounds.

2. **Newsletter as the owned asset** — Beehiiv or Substack. Algorithm-independent.
   10,000 engaged subscribers is worth more than 100,000 Twitter followers.

3. **LinkedIn as the B2B distribution layer** — Articles and posts from YouTube/newsletter
   repurposed for the professional decision-maker audience. Taplio + Buffer for efficiency.

The AI Repurpose Engine (Variant 8) is the operational backbone that connects these
three. One anchor YouTube video per week generates: 1 blog post, 1 newsletter issue,
3 LinkedIn posts, 5 Twitter threads, 8 Shorts clips.

### Recommended Global Hybrid Playbook

```
ANCHOR: YouTube video (1×/week, 15–45 min)
        │
        ▼ Descript transcript
        │
        ├── Claude Opus 4.7 → blog post → company site/Substack (SEO)
        ├── Claude Haiku 4.5 → 20 hook variants → Typefully queue
        ├── Opus Clip → 8 Shorts clips → YouTube Shorts + Reels
        ├── Beehiiv newsletter → 6,000+ subscribers weekly email
        └── Taplio → LinkedIn article + 3 derived LinkedIn posts
                └── Buffer → Twitter/X cross-post of top LinkedIn post

LEAD CAPTURE:
  YouTube description → "Free resource" → ConvertKit landing page
  LinkedIn post CTA → Calendly (discovery call, B2B offers)
  Beehiiv referral → subscriber-refers-subscriber flywheel

MONETIZATION (after 10K subscribers):
  Kajabi mini-course ($297) → promoted to newsletter segment
  Patreon "members" ($9/mo) → exclusive deep-dives
  Sponsorships → after 5K YouTube subscribers

TOOLS:
  Riverside.fm — recording
  Descript — editing
  Claude Opus 4.7 — long-form repurposing
  Claude Haiku 4.5 — short-form hooks (cost-efficient)
  Opus Clip Pro — video clips
  Ayrshare — unified posting API
  Beehiiv Scale — newsletter
  Typefully — Twitter scheduling
  Taplio — LinkedIn scheduling
  VidIQ — YouTube SEO

MONTHLY COST: $450–600 (2026)
```

**Expected results (12 months, consistent execution):**
- YouTube: 2,000–8,000 subscribers (SEO-driven growth)
- Newsletter: 3,000–12,000 subscribers
- LinkedIn followers: 1,500–5,000
- Twitter followers: 800–3,000
- Inbound leads/month: 5–25 (depends on niche price point)
- Course revenue: $5,000–30,000/year (after 6-month runway to first launch)

---

*Last updated: April 2026. Tool pricing reflects current plans; verify at vendor sites before budgeting.*
