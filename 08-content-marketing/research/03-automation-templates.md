# Automation Templates & Playbooks — Content Marketing
## 📰 КОНТЕНТ-МАРКЕТИНГ — Wave 03: Automation Catalog (30+ Flows)

**Research Date:** April 2026
**Scope:** n8n, Make.com, Zapier, custom Python, AI pipelines, platform-native automations
**Subdirections:** Планирование, Текст, Визуал, Дистрибуция, Аналитика, UGC
**Target Platforms:** Blog/CMS, Social (RU + Global), Video, Audio, Review platforms

---

## Executive Summary

Content marketing automation in 2026 covers the full lifecycle: ideation → production → distribution → analytics → UGC harvesting. The stack has converged around three orchestration layers: **n8n** (self-hosted, API-first), **Make.com** (visual, event-driven), and **Zapier** (SaaS glue). AI quality has reached a point where Claude Sonnet 4.6 / Haiku 4.5 can produce publish-ready drafts; HeyGen and Opus Clip handle video repurposing with no manual editing. Russian-market pipelines require Yandex-flavored variants (YandexGPT 5, Text.ru antiplag, Dzen RSS bridge, Flamp/Яндекс.Карты review hooks).

**Key counts:** 34 templates documented across 8 sections.

---

## Section 1 — n8n (12 Flows)

---

### N8N-01: AI Article Generator — Brief → Claude 4.6 Outline → SurferSEO → Notion Draft

**Subdirection:** Текст / Планирование
**Complexity:** Advanced | **Setup:** 45–60 min | **Nodes:** ~18

**Description:**
Accepts a brief form submission (Typeform webhook), sends the topic + target keyword to Claude Sonnet 4.6 for a structured outline, scores the outline against SurferSEO Content Editor via API, then refines section headings, generates the full draft with Claude 4.6 (Haiku 4.5 for supporting paragraphs to cut cost), and saves the result as a Notion page in the editorial database with status `draft`.

**Step-by-Step:**
1. Webhook — Typeform brief submitted (title, keyword, audience, tone)
2. Claude Sonnet 4.6 — generate H2/H3 outline + meta description
3. SurferSEO Content Editor API — score outline, return missing NLP terms
4. Claude Sonnet 4.6 — rewrite outline with NLP terms injected
5. Claude Haiku 4.5 — write each section body (parallel branches per H2)
6. Merge node — reassemble full article HTML
7. Notion API — create page in `Content Calendar` DB, status = `Draft`
8. Slack notification — `#content-team` channel, article title + Notion link

**Tools:** Typeform · Claude Sonnet 4.6 / Haiku 4.5 · SurferSEO API · Notion API · Slack

```
[Typeform Webhook] → [Claude 4.6: Outline] → [SurferSEO: Score]
  → [Claude 4.6: Enrich Outline] → [Split: Per H2]
  → [Claude Haiku 4.5: Write Section] → [Merge] → [Notion: Create Page]
  → [Slack: Notify]
```

---

### N8N-02: Content Calendar Auto-Assign — Notion DB → Owner + Due-Date Slack Ping

**Subdirection:** Планирование
**Complexity:** Medium | **Setup:** 20–30 min | **Nodes:** ~10

**Description:**
A daily cron scans the Notion `Content Calendar` database for items with `status = Planned` and no assigned owner. Based on content type (article, video, carousel), it assigns the relevant owner from a lookup table, sets a due date (publish date minus 5 working days), updates the Notion record, and sends a Slack DM to the assignee.

**Step-by-Step:**
1. Cron — runs daily 09:00
2. Notion: Query DB — filter `Status = Planned AND Owner IS EMPTY`
3. Function node — calculate due date (publish_date − 5 working days)
4. Lookup node — map content_type → owner Slack ID
5. Notion: Update Page — set Owner + Due Date fields
6. Slack: Send DM — assignment message with Notion link

**Tools:** Notion API · Slack

```
[Cron] → [Notion: Query Unassigned] → [Function: Calc Due Date]
  → [Map: Content Type → Owner] → [Notion: Update] → [Slack: DM Owner]
```

---

### N8N-03: Blog-to-Multiplatform Repurposing — Twitter Thread + LinkedIn + Instagram Carousel

**Subdirection:** Дистрибуция / Текст
**Complexity:** Advanced | **Setup:** 40–55 min | **Nodes:** ~16

**Description:**
Triggered when a WordPress post is published (webhook). Sends the article to Claude Sonnet 4.6 to generate: (a) a 7-tweet thread with hook + takeaways + CTA, (b) a LinkedIn long-form post (800 words), (c) 5 carousel slide texts. Canva API renders the carousel slides using a brand template. Ayrshare schedules all three to their respective platforms.

**Step-by-Step:**
1. WordPress Publish webhook → extract title + content + URL
2. Claude Sonnet 4.6 (parallel) — generate Twitter thread / LinkedIn post / carousel texts
3. Canva API — render carousel slides from brand template + generated texts
4. Ayrshare — schedule Twitter thread (today +1h), LinkedIn (today +2h), Instagram (today +4h)
5. Notion: Log — record repurposed assets in tracking DB

**Tools:** WordPress · Claude Sonnet 4.6 · Canva API · Ayrshare

```
[WordPress Webhook] → [Claude 4.6 parallel branches]
  ├─ [Twitter thread] → [Ayrshare: schedule X]
  ├─ [LinkedIn post] → [Ayrshare: schedule LinkedIn]
  └─ [Carousel texts] → [Canva API: render] → [Ayrshare: schedule Instagram]
[Merge] → [Notion: Log Assets]
```

---

### N8N-04: Short-Form Video — Blog Post → Script → HeyGen Avatar Video

**Subdirection:** Визуал / Дистрибуция
**Complexity:** Advanced | **Setup:** 50–70 min | **Nodes:** ~14

**Description:**
Converts a published blog post into a 60-second vertical video using a HeyGen AI avatar. The article is compressed into a spoken-word script by Claude Haiku 4.5, sent to HeyGen's Video Generation API, polled for completion, then uploaded to an S3 bucket and scheduled to TikTok/Reels via Ayrshare.

**Step-by-Step:**
1. Notion: Watch DB — new page with `status = Published` triggers flow
2. HTTP GET — fetch article content from WordPress/Ghost URL
3. Claude Haiku 4.5 — compress to 150-word 60-second script + hook sentence
4. HeyGen API: Create Video — avatar ID, script, background, aspect ratio 9:16
5. Wait / Poll — HeyGen webhook callback (video_id completed)
6. HTTP GET — download video MP4 from HeyGen CDN
7. AWS S3 — upload to media bucket
8. Ayrshare — schedule to TikTok + Instagram Reels (next morning 08:00)
9. Slack — notify social team with S3 link + post IDs

**Tools:** Notion · WordPress · Claude Haiku 4.5 · HeyGen API · AWS S3 · Ayrshare · Slack

---

### N8N-05: Telegram Channel Autoposter — New Blog Post → Telegram Post

**Subdirection:** Дистрибуция
**Complexity:** Easy | **Setup:** 15–20 min | **Nodes:** ~6

**Description:**
Every time a new post is published to the CMS (WordPress or Ghost), this workflow extracts the title, first paragraph, featured image URL, and canonical link, then formats a Telegram message with emoji header and "Читать →" CTA button, posting it to the channel via Bot API.

**Step-by-Step:**
1. RSS Feed Trigger — poll CMS feed every 15 min
2. Filter — only items newer than last run timestamp
3. HTTP GET — fetch featured image URL from post meta
4. Function — format Telegram message (title + excerpt + link button)
5. Telegram Bot API: Send Message — channel `@yourchannel`, parse_mode HTML, inline keyboard

**Tools:** RSS · Telegram Bot API

---

### N8N-06: Case Study Auto-Draft — CRM Closed Deals → Claude 4.6 → Notion

**Subdirection:** Текст
**Complexity:** Advanced | **Setup:** 35–50 min | **Nodes:** ~12

**Description:**
When a deal is marked `Closed Won` in HubSpot/Pipedrive, the workflow fetches deal properties (company, industry, challenge, result, revenue impact), crafts a structured prompt for Claude Sonnet 4.6 to produce a 600-word case study (Problem / Solution / Result format), and saves the draft in Notion under `Content / Case Studies` with status `Awaiting Client Approval`.

**Step-by-Step:**
1. HubSpot webhook — `deal.propertyChange` where `dealstage = closedwon`
2. HubSpot API — fetch company name, industry, deal value, notes
3. Claude Sonnet 4.6 — generate case study draft (problem/solution/results/quote placeholder)
4. Notion: Create Page — in `Case Studies` DB, status = `Awaiting Approval`
5. Email (Gmail node) — send approval request to Account Manager

**Tools:** HubSpot · Claude Sonnet 4.6 · Notion · Gmail

---

### N8N-07: Evergreen Content Refresh — Oldest Top Page → Claude Review → Rewrite Queue

**Subdirection:** Текст / Аналитика
**Complexity:** Advanced | **Setup:** 40–60 min | **Nodes:** ~15

**Description:**
Weekly cron fetches the 5 oldest "top 10 organic" pages from Google Search Console (via GSC API), checks their last-modified date, sends each article to Claude Sonnet 4.6 for a freshness audit (outdated stats, dead links, missing 2025–2026 data), and creates a Notion task for content team if freshness score < 70.

**Step-by-Step:**
1. Cron — weekly Sunday 22:00
2. GSC API — fetch top 20 pages by clicks last 90 days
3. Filter — pages last updated > 6 months ago
4. WordPress API — fetch current post content
5. Claude Sonnet 4.6 — score freshness (0–100), list outdated items
6. If score < 70 → Notion task created with Claude's audit notes
7. Slack — weekly digest to `#seo` channel

**Tools:** Google Search Console API · WordPress · Claude Sonnet 4.6 · Notion · Slack

---

### N8N-08: FAQ Schema from Transcripts — Webinar → Claude → FAQPage JSON-LD

**Subdirection:** Текст / Аналитика
**Complexity:** Medium | **Setup:** 25–35 min | **Nodes:** ~10

**Description:**
After a Zoom/YouTube webinar recording is processed by Whisper (via OpenAI Audio API), the transcript is sent to Claude Sonnet 4.6 which extracts the top 8–12 Q&A pairs. The workflow outputs `FAQPage` JSON-LD structured data and patches the corresponding WordPress post via REST API, boosting rich-snippet eligibility.

**Step-by-Step:**
1. Google Drive Trigger — new `.mp4` or `.mp3` in `/Webinars/` folder
2. OpenAI Whisper API — transcribe audio to text
3. Claude Sonnet 4.6 — extract FAQ pairs (question + concise answer)
4. Function — build FAQPage JSON-LD schema
5. WordPress REST API — PATCH post meta `_yoast_wpseo_schema` with JSON-LD

**Tools:** Google Drive · OpenAI Whisper · Claude Sonnet 4.6 · WordPress

---

### N8N-09: Hotjar Session → Content Insight → Update Queue

**Subdirection:** Аналитика
**Complexity:** Advanced | **Setup:** 45–60 min | **Nodes:** ~14

**Description:**
Hotjar Heatmaps & Recordings API surfaces pages with high rage-click or exit-scroll rates. The workflow fetches these signals daily, identifies the problematic page section (via heatmap X/Y coordinate clustering), creates a Jira/Linear ticket with Claude-generated content improvement suggestion, and adds the page to a Notion `Content Update Queue`.

**Step-by-Step:**
1. Cron — daily 08:00
2. Hotjar API — fetch heatmap report for top 10 landing pages
3. Filter — pages with rage_click_rate > 5% OR scroll_depth < 40%
4. Claude Haiku 4.5 — suggest content fix based on UX signal description
5. Linear: Create Issue — with priority Medium, tag `content-ux`
6. Notion: Add to Update Queue — page URL + insight + suggested fix

**Tools:** Hotjar API · Claude Haiku 4.5 · Linear · Notion

---

### N8N-10: Competitor Content Tracker — Ahrefs Top Pages → Notion Table

**Subdirection:** Аналитика / Планирование
**Complexity:** Medium | **Setup:** 30–45 min | **Nodes:** ~10

**Description:**
Weekly cron queries Ahrefs Data API for the top 20 new/moved pages for 5 competitor domains. New entries not yet in the Notion `Competitor Intelligence` DB are inserted with traffic estimate, keyword, URL, and a Claude Haiku 4.5 one-line content angle summary.

**Step-by-Step:**
1. Cron — every Monday 07:00
2. Ahrefs API (loop over 5 domains) — `top_pages` endpoint, filter `new_in_top10`
3. Notion: Query — deduplicate against existing entries
4. Claude Haiku 4.5 — one-line angle summary per new page
5. Notion: Create DB entries — URL, domain, traffic est., keyword, angle

**Tools:** Ahrefs Data API · Claude Haiku 4.5 · Notion

---

### N8N-11: Content Performance Alert — GA4 → Slack if Viral

**Subdirection:** Аналитика
**Complexity:** Easy | **Setup:** 15–20 min | **Nodes:** ~7

**Description:**
Runs every 4 hours, queries GA4 Data API for pageviews delta. If any single article gains > 5,000 sessions in 4 hours (viral threshold), posts a Slack alert to `#content-wins` with the article title, current sessions, traffic source breakdown, and a link to the GA4 report.

**Step-by-Step:**
1. Cron — every 4 hours
2. GA4 Data API — sessions by page, last 4h vs previous 4h
3. Filter — delta > 5,000 sessions
4. Function — format Slack blocks with chart data
5. Slack: Post — `#content-wins`

**Tools:** GA4 Data API · Slack

---

### N8N-12: Headline A/B Test Rotator — Unbounce + Split Test

**Subdirection:** Аналитика
**Complexity:** Medium | **Setup:** 25–35 min | **Nodes:** ~9

**Description:**
Manages A/B headline tests across landing pages. Reads active test configurations from a Google Sheet (page ID, variant A text, variant B text, start date, end date). After the test window closes, queries Unbounce Analytics API for conversion rates per variant, picks the winner, updates the Unbounce page via API to use the winning headline, and logs result to the Sheet.

**Step-by-Step:**
1. Cron — daily 09:00
2. Google Sheets — read tests where end_date = today
3. Unbounce API — fetch conversion rates per variant
4. Function — compare variant A vs B, pick winner
5. Unbounce API: Update Page — set winning headline
6. Google Sheets — log winner, CVR delta

**Tools:** Unbounce API · GA4 · Google Sheets

---

## Section 2 — Make.com (6 Flows)

---

### MAKE-01: Brief-to-Publish Pipeline — Notion Brief → AI Write → Editor Review → Ghost Publish

**Subdirection:** Текст
**Complexity:** Advanced | **Setup:** 60–90 min | **Modules:** ~20

**Description:**
Full editorial pipeline triggered when a Notion brief page moves to status `Ready to Write`. Make.com fetches the brief, calls Claude Sonnet 4.6 to generate the article, sends a review link via email, waits for editor approval (webhook on Notion status change to `Approved`), then publishes to Ghost CMS with tags and meta.

**Step-by-Step:**
1. Notion: Watch Records — status = `Ready to Write`
2. Notion: Get Record — fetch brief fields (title, keyword, audience, angle)
3. Claude Sonnet 4.6 HTTP module — generate 1,200-word article
4. Google Docs — create review document, share with editor
5. Email (Gmail) — send review link with Notion brief URL
6. Wait module — pause until Notion status changes to `Approved`
7. Ghost Admin API — create post (draft → published), set featured image, tags
8. Slack — notify `#content` with Ghost post URL

**Tools:** Notion · Claude Sonnet 4.6 · Google Docs · Gmail · Ghost Admin API · Slack

---

### MAKE-02: Content Calendar Auto-Populate — Holiday Events CSV → Notion

**Subdirection:** Планирование
**Complexity:** Easy | **Setup:** 20–30 min | **Modules:** ~8

**Description:**
Once a year (January 1 cron), reads a CSV of annual marketing holidays and events (International Days, Russian federal holidays, industry events), filters for the current year, and batch-creates Notion content calendar entries with suggested content type and assigned team.

**Step-by-Step:**
1. Cron — Jan 1, 09:00
2. Google Drive — read `marketing-holidays-{year}.csv`
3. CSV Parser — split rows into objects
4. Filter — only events relevant to brand categories
5. Notion: Create Pages (bulk) — date, event name, suggested content type, owner

**Tools:** Google Drive · Notion

---

### MAKE-03: Repurposing — Podcast Episode → Blog Post (Whisper → Claude → WordPress)

**Subdirection:** Текст
**Complexity:** Advanced | **Setup:** 40–55 min | **Modules:** ~14

**Description:**
Watches an Anchor/RSS feed for new podcast episodes. Downloads the MP3, sends to OpenAI Whisper for transcription, passes the transcript to Claude Sonnet 4.6 for a structured blog post (intro + 4 sections + key quotes + CTA), generates a DALL-E 3 featured image, and publishes to WordPress.

**Step-by-Step:**
1. RSS Watch — new podcast episode detected
2. HTTP: Download MP3 from episode URL
3. OpenAI Whisper API — transcribe to text
4. Claude Sonnet 4.6 — write blog post from transcript
5. DALL-E 3 API — generate featured image from episode title
6. WordPress: Upload Image
7. WordPress: Create Post — publish with featured image + transcript accordion

**Tools:** RSS · OpenAI Whisper · Claude Sonnet 4.6 · DALL-E 3 · WordPress

---

### MAKE-04: Translation Localizer — RU Blog → EN via DeepL + GPT-5.x Post-Edit

**Subdirection:** Текст / Дистрибуция
**Complexity:** Medium | **Setup:** 30–45 min | **Modules:** ~12

**Description:**
Triggered when a Russian WordPress post reaches `status = Published`. Sends the HTML content to DeepL API for a first-pass translation to English, then asks GPT-5 mini to post-edit for naturalness, SEO keyword localization, and cultural relevance. Publishes the EN version to the WordPress `.com` subdomain or a separate EN site.

**Step-by-Step:**
1. WordPress Webhook — post published, language = RU
2. DeepL API — translate HTML body (preserve tags)
3. GPT-5 mini — post-edit: fix awkward phrasing, adapt cultural references
4. WordPress (EN site): Create Post — slug-en, language = EN, same category mapping

**Tools:** WordPress · DeepL API · GPT-5 mini · WordPress (EN)

---

### MAKE-05: Press Release → Blog + Social Cross-Post Multi

**Subdirection:** Текст / Дистрибуция
**Complexity:** Medium | **Setup:** 30–40 min | **Modules:** ~11

**Description:**
When a PR team uploads a press release PDF to Google Drive `/Press-Releases/`, Make.com extracts text, rewrites it as a blog post via Claude Haiku 4.5 (newsworthy angle for readers vs journalists), publishes to WordPress, and simultaneously posts shortened versions to LinkedIn, X/Twitter (thread), and Telegram channel.

**Step-by-Step:**
1. Google Drive: Watch Folder — new PDF in `/Press-Releases/`
2. Google Drive: Download + Parse PDF text
3. Claude Haiku 4.5 — rewrite as blog post
4. Claude Haiku 4.5 — generate Twitter thread + LinkedIn post + Telegram message
5. WordPress: Publish post
6. Ayrshare: Post to X + LinkedIn
7. Telegram Bot API: Post to channel

**Tools:** Google Drive · Claude Haiku 4.5 · WordPress · Ayrshare · Telegram Bot API

---

### MAKE-06: Webinar Slide → Social Carousel Generator

**Subdirection:** Визуал / Дистрибуция
**Complexity:** Advanced | **Setup:** 50–70 min | **Modules:** ~15

**Description:**
After a webinar, the presenter uploads slide deck PDF to Google Drive. Make.com converts slides to PNG images (via Cloudmersive), uses Claude Haiku 4.5 to extract the key takeaway from each slide, generates caption text, then assembles an Instagram carousel via Canva API using a branded template. Final carousel is scheduled via Ayrshare.

**Step-by-Step:**
1. Google Drive: Watch Folder — new PDF in `/Webinar-Slides/`
2. Cloudmersive API — convert PDF pages to PNG
3. Claude Haiku 4.5 — extract key takeaway per slide (vision input)
4. Filter — select top 7 slides by content quality score
5. Canva API — render each slide as branded carousel frame
6. Canva API — export carousel ZIP
7. Ayrshare — schedule Instagram carousel post

**Tools:** Google Drive · Cloudmersive · Claude Haiku 4.5 (vision) · Canva API · Ayrshare

---

## Section 3 — Zapier (5 Flows)

---

### ZAP-01: Trustpilot Review Router — Negative → Zendesk Ticket; Positive → Instagram UGC

**Subdirection:** UGC / Аналитика
**Complexity:** Medium | **Setup:** 20–30 min

**Description:**
Zapier's Trustpilot trigger fires on every new review. Reviews rated 1–3 stars are routed to Zendesk as a new ticket with the review text, reviewer name, and a Claude Haiku 4.5-generated empathy reply draft. Reviews rated 4–5 stars are tagged as UGC candidates and added to a Notion `UGC Vault` DB with Instagram repost eligibility flag.

**Step-by-Step:**
1. Trustpilot: New Review trigger
2. Filter: rating ≤ 3 → Zendesk: Create Ticket + Claude Haiku 4.5 draft reply
3. Filter: rating ≥ 4 → Notion: Add to UGC Vault (reviewer, text, rating, date)
4. Slack: Notify `#reviews` in both cases

**Tools:** Trustpilot · Zendesk · Claude Haiku 4.5 · Notion · Slack

---

### ZAP-02: UGC Collection — Yotpo → Auto-Tag → Shopify Site Display

**Subdirection:** UGC
**Complexity:** Medium | **Setup:** 25–35 min

**Description:**
Triggers on new Yotpo photo reviews. Zapier checks if the review includes a product photo (has_photos = true), assigns content tags (lifestyle / unboxing / testimonial) via a Claude Haiku 4.5 classifier, updates the Yotpo review record with tags via API, and fires a Shopify webhook that refreshes the on-site UGC gallery widget.

**Step-by-Step:**
1. Yotpo: New Review trigger — filter `has_photos = true`
2. Claude Haiku 4.5 — classify review photo type
3. Yotpo API: Update Review — add tag
4. Shopify: Trigger gallery refresh webhook

**Tools:** Yotpo · Claude Haiku 4.5 · Shopify

---

### ZAP-03: SEO Meta Description Auto-Generator — New Post Draft → Claude → Yoast

**Subdirection:** Текст
**Complexity:** Easy | **Setup:** 15–20 min

**Description:**
When a new WordPress post is saved as Draft, Zapier calls Claude Haiku 4.5 with the post title + first 200 words to generate a 155-character SEO meta description and an Open Graph description. Both are written back to WordPress post meta fields `_yoast_wpseo_metadesc` and `_yoast_wpseo_opengraph_description`.

**Step-by-Step:**
1. WordPress: New Draft Post trigger
2. Claude Haiku 4.5 — generate meta description (≤155 chars) + OG description
3. WordPress: Update Post — patch meta fields

**Tools:** WordPress · Claude Haiku 4.5 · Yoast SEO (via WP meta)

---

### ZAP-04: Grammarly/LanguageTool Auto-QA on Draft Submit

**Subdirection:** Текст
**Complexity:** Easy | **Setup:** 15–25 min

**Description:**
When a writer moves a Notion page from `Writing` to `In Review`, Zapier fetches the page content, sends it to LanguageTool API for grammar/style analysis, and posts a Slack thread on the content page with the top 5 issues found and their corrections. No edits are made automatically — it's a QA nudge to the editor.

**Step-by-Step:**
1. Notion: Updated Page trigger — status changed to `In Review`
2. Notion: Get Page Content
3. LanguageTool API — grammar + style check
4. Filter — top 5 issues by severity
5. Slack: Post Thread in `#content-review` with issue list

**Tools:** Notion · LanguageTool API · Slack

---

### ZAP-05: Notion Content DB → Airtable Mirror (Bidirectional Sync)

**Subdirection:** Планирование
**Complexity:** Medium | **Setup:** 30–45 min

**Description:**
Keeps Notion `Content Calendar` DB and Airtable `Editorial Tracker` base in sync. Zapier handles two Zaps: (a) Notion page updated → upsert Airtable record, (b) Airtable record updated → update Notion page. Uses external ID field `notion_id` stored in Airtable for deduplication. Prevents infinite loops via `last_synced_by` field.

**Step-by-Step (Zap A — Notion → Airtable):**
1. Notion: Updated Page trigger
2. Skip if `last_synced_by = airtable` (loop guard)
3. Airtable: Search Record by `notion_id`
4. If found → Airtable: Update Record; else → Create Record
5. Notion: Update Page `last_synced_by = notion`

**Zap B:** mirrors the same logic from Airtable → Notion.

**Tools:** Notion · Airtable

---

## Section 4 — AI Content Pipelines (LLM + Image + Video) (7 Flows)

---

### AI-01: Image Generation from Article Keyword — DALL-E 3 / Replicate SDXL → Featured Image + OG Image

**Subdirection:** Визуал
**Complexity:** Medium | **Setup:** 25–40 min

**Description:**
When a new article draft is created in Notion, extracts the focus keyword and title, passes them to Claude Haiku 4.5 to generate an art-direction prompt (cinematic, brand colors, no text), calls DALL-E 3 for 1792×1024 featured image, calls Replicate SDXL for 1200×630 OG image, uploads both to Cloudinary, and stores the CDN URLs back in the Notion record.

**Step-by-Step:**
1. Notion: Watch DB — new Draft page
2. Claude Haiku 4.5 — generate image art-direction prompt
3. DALL-E 3 API (1792×1024) — featured image generation
4. Replicate SDXL API (1200×630) — OG image generation
5. Cloudinary Upload — both images, add tag `article:{notion_id}`
6. Notion: Update Page — `featured_image_url` + `og_image_url`

**Tools:** Notion · Claude Haiku 4.5 · DALL-E 3 · Replicate SDXL · Cloudinary

---

### AI-02: Image Alt-Text Auto-Generator — Claude Vision

**Subdirection:** Визуал / Текст
**Complexity:** Easy | **Setup:** 15–20 min

**Description:**
Batch-processes WordPress media library images with missing alt texts. Runs weekly via Python script (see Python section for implementation). Claude Sonnet 4.6 Vision receives the image URL and returns a descriptive, SEO-optimized alt text (max 125 chars), which is patched back to WordPress via REST API.

**Step-by-Step:**
1. WordPress Media API — list attachments where `alt_text = ""`
2. For each image: Claude Sonnet 4.6 Vision — generate alt text
3. WordPress Media API: Update attachment `alt_text`

**Tools:** WordPress · Claude Sonnet 4.6 (vision)

---

### AI-03: Multi-Platform Scheduler — Ayrshare Unified API (5 Platforms)

**Subdirection:** Дистрибуция
**Complexity:** Easy | **Setup:** 10–15 min (Ayrshare account required)

**Description:**
Ayrshare's single `/post` endpoint publishes to X/Twitter, LinkedIn, Instagram, Facebook, and Telegram simultaneously. This flow accepts a prepared post object (text + media URL + scheduled_time) from any upstream workflow (n8n, Make.com, or direct Python) and dispatches it via one API call. Supports platform-specific overrides (e.g., different caption length for Instagram vs Twitter).

**API Call:**
```json
POST https://app.ayrshare.com/api/post
{
  "post": "Article title + excerpt + link",
  "platforms": ["twitter", "linkedin", "instagram", "facebook", "telegram"],
  "scheduleDate": "2026-04-19T08:00:00Z",
  "instagramOptions": { "reels": false },
  "mediaUrls": ["https://cdn.example.com/og-image.jpg"]
}
```

**Tools:** Ayrshare API

---

### AI-04: Video Captions + Subtitles — Opus Clip + Submagic

**Subdirection:** Визуал / Дистрибуция
**Complexity:** Medium | **Setup:** 20–30 min

**Description:**
Long-form video (webinar, interview) is uploaded to Opus Clip via API. Opus Clip auto-identifies the 5 most viral clips (1–3 min each), adds animated captions. Clips are then sent to Submagic API for stylized subtitle rendering (brand font, color-coded keywords). Outputs are uploaded to S3 and scheduled via Ayrshare for TikTok, Reels, YouTube Shorts.

**Step-by-Step:**
1. Google Drive: New video file in `/Long-form/`
2. Opus Clip API: Upload + Process — returns clip timestamps + scores
3. Submagic API: Add stylized captions to each clip
4. S3: Store final MP4s
5. Ayrshare: Schedule clips across TikTok + Reels + Shorts

**Tools:** Opus Clip API · Submagic API · AWS S3 · Ayrshare

---

### AI-05: Internal Linking Suggestion — Embeddings Similarity

**Subdirection:** Текст / Аналитика
**Complexity:** Advanced | **Setup:** See Python-03

**Description:**
Uses OpenAI `text-embedding-3-large` to embed every published article. When a new draft is saved to Notion, the workflow computes cosine similarity between the new article and the embeddings corpus, identifies the top 5 contextually similar existing articles, and posts linking suggestions as Notion comments on the draft. Prevents orphan pages and improves topical authority.

**Step-by-Step:**
1. Notion: Watch DB — new Draft page
2. Fetch article content
3. OpenAI Embeddings API — embed new article text
4. Pinecone/pgvector — cosine similarity search against existing article corpus
5. Filter — top 5 matches, similarity > 0.75
6. Notion: Add Comment — list of suggested internal links with anchor text suggestion

**Tools:** Notion · OpenAI text-embedding-3-large · Pinecone · Claude Haiku 4.5 (anchor text)

---

### AI-06: Reddit Thread Scraper → Content Ideas

**Subdirection:** Планирование
**Complexity:** Medium | **Setup:** See Python-05 for backend; n8n wrapper optional

**Description:**
Scrapes top weekly threads from 3–5 target subreddits via PRAW (Python Reddit API Wrapper). Claude Sonnet 4.6 categorizes each thread by pain point / question type and rates its content idea potential (1–10). High-scoring ideas (≥ 7) are auto-created as Notion content briefs with the Reddit thread as source and a pre-populated audience insight section.

**Tools:** PRAW · Claude Sonnet 4.6 · Notion

---

### AI-07: Competitor Blog RSS Aggregator + Claude Categorize

**Subdirection:** Аналитика / Планирование
**Complexity:** Medium | **Setup:** 20–30 min

**Description:**
Aggregates RSS feeds from 10 competitor blogs into a unified reading list. Claude Haiku 4.5 classifies each new item by topic (SEO / AI tools / case study / product update / thought leadership) and assigns a competitive relevance score. High-relevance items are added to a Notion `Competitive Intelligence` DB; a weekly digest is Slack-posted to `#content-strategy`.

**Step-by-Step (n8n or Python cron):**
1. RSS Feed nodes (×10 competitors) — poll every 6h
2. Merge all items → deduplicate by URL
3. Claude Haiku 4.5 — classify topic + relevance score
4. Filter — score ≥ 6
5. Notion: Upsert record
6. Cron Sunday: aggregate weekly → Slack digest

**Tools:** RSS · Claude Haiku 4.5 · Notion · Slack

---

## Section 5 — Platform-Native (WordPress, Ghost, Contentful, Notion) (4 Flows)

---

### PLATFORM-01: Ghost + Claude Pipeline — Notion Brief → Ghost Publish with Tag Routing

**Subdirection:** Текст
**Complexity:** Advanced | **Setup:** 45–60 min

**Description:**
End-to-end pipeline using Ghost Admin API and Ghost Content API. Notion serves as the brief/approval layer; Ghost is the publishing destination. Claude Sonnet 4.6 writes the article body. A tag-based routing rule in Ghost Webhooks auto-posts to newsletters (Ghost email) for articles tagged `newsletter`, and to Members-only for articles tagged `premium`.

**Step-by-Step:**
1. Notion: Brief approved (status → `Approved`)
2. n8n: fetch brief → Claude Sonnet 4.6 write article
3. Ghost Admin API: Create Post — status `draft`, tags from brief
4. Ghost Admin API: Publish Post — triggers Ghost tag-based routing
5. Ghost Email Newsletter — auto-sent to subscribers for `newsletter` tag

**Tools:** Notion · Claude Sonnet 4.6 · Ghost Admin API · Ghost Email

---

### PLATFORM-02: WordPress Auto-Tag + Related Posts on Publish

**Subdirection:** Текст / Дистрибуция
**Complexity:** Easy | **Setup:** 10–15 min (plugin-based)

**Description:**
Using the REST API and a lightweight plugin (or n8n webhook), calls Claude Haiku 4.5 on each new post to generate 5 category-consistent tags not already in the post. Tags are written back via WordPress REST. The RelatedPosts plugin is configured to use these tags for sidebar recommendations, improving session depth.

**Tools:** WordPress REST API · Claude Haiku 4.5

---

### PLATFORM-03: Contentful Entry → Netlify Deploy + Slack Notify

**Subdirection:** Дистрибуция
**Complexity:** Easy | **Setup:** 15–20 min

**Description:**
Native Contentful webhook triggers a Netlify build hook when a content entry transitions to `Published`. Slack notification is sent via Netlify's built-in notification system. No external orchestration needed — fully platform-native. Suitable for JAMstack marketing sites where content editors work in Contentful.

**Tools:** Contentful Webhooks · Netlify Build Hooks · Slack (Netlify native)

---

### PLATFORM-04: Notion Content DB → Weekly Editorial Meeting Brief

**Subdirection:** Планирование
**Complexity:** Easy | **Setup:** 15–20 min

**Description:**
Every Friday at 16:00, an n8n workflow queries Notion `Content Calendar` for the next 2 weeks of planned content, groups by author, formats a Markdown brief, and posts it to a Notion page titled `Editorial Brief WW{nn}`. Also sends a Slack message with a summary table (columns: title, author, due date, status).

**Tools:** Notion · Slack

---

## Section 6 — Custom Python (6 Scripts)

---

### PY-01: SEO Meta Description Auto-Generator

**Subdirection:** Текст
**Language:** Python 3.12 | **Trigger:** Cron (daily) or CLI

**Description:**
Queries WordPress REST API for posts with missing or short meta descriptions (`_yoast_wpseo_metadesc` empty or < 50 chars). For each post, sends the title + first paragraph to Claude Haiku 4.5 (batch via Anthropic SDK). Writes the generated meta description back to WordPress via REST API. Logs processed post IDs and character counts to CSV.

**Key Libraries:** `anthropic` · `requests` · `python-wordpress-xmlrpc` (or REST)

**Core Logic:**
```python
import anthropic
client = anthropic.Anthropic()

def generate_meta(title: str, excerpt: str) -> str:
    response = client.messages.create(
        model="claude-haiku-4-5",
        messages=[{
            "role": "user",
            "content": f"Write a 145-155 character SEO meta description for:\nTitle: {title}\nExcerpt: {excerpt}"
        }]
    )
    return response.content[0].text.strip()[:155]
```

**Model:** Claude Haiku 4.5 (cost-optimized for bulk)

---

### PY-02: Podcast Episode → Blog Post (Whisper + Claude → WordPress)

**Subdirection:** Текст
**Language:** Python 3.12

**Description:**
Downloads a podcast MP3 from a given feed URL, transcribes via OpenAI Whisper API, then sends the transcript to Claude Sonnet 4.6 with a prompt to produce a structured blog post (intro + 3–5 H2 sections + CTA). Generates a DALL-E 3 featured image from episode title. Publishes to WordPress via REST API.

**Key Libraries:** `openai` · `anthropic` · `feedparser` · `requests`

---

### PY-03: Internal Linking Suggestion via Embeddings

**Subdirection:** Текст / Аналитика
**Language:** Python 3.12

**Description:**
Loads all published WordPress posts, embeds each with OpenAI `text-embedding-3-large`, stores in a local SQLite vector store (or Pinecone). For each new draft post, computes cosine similarity against the corpus and returns the top 5 linking candidates with suggested anchor text. Outputs a Markdown report saved to `/reports/internal-links-{date}.md`.

**Key Libraries:** `openai` · `numpy` · `sqlite3` (or `pinecone-client`) · `requests`

---

### PY-04: Competitor Blog RSS Aggregator + Claude Categorize

**Subdirection:** Аналитика
**Language:** Python 3.12

**Description:**
Uses `feedparser` to poll competitor RSS feeds. Each new item's title + description is classified by Claude Haiku 4.5 (topic category, relevance score 1–10). Results above threshold are upserted to a SQLite DB and optionally synced to Notion via API. Runs as a daily cron with deduplication by entry URL hash.

**Key Libraries:** `feedparser` · `anthropic` · `sqlite3` · `hashlib`

---

### PY-05: Reddit Thread Scraper → Content Ideas

**Subdirection:** Планирование
**Language:** Python 3.12

**Description:**
Uses PRAW to pull top weekly posts from target subreddits (e.g., r/marketing, r/content_marketing, r/SEO). Each thread title + top comment is passed to Claude Sonnet 4.6 for pain-point extraction and content idea generation. Ideas scored ≥ 7 are posted to Notion as content briefs. Reddit thread URL stored as source attribution.

**Key Libraries:** `praw` · `anthropic` · `notion-client`

---

### PY-06: Image Alt-Text Batch Processor

**Subdirection:** Визуал
**Language:** Python 3.12

**Description:**
Fetches all WordPress media library images with empty alt text via REST API. For each image, downloads a thumbnail, sends to Claude Sonnet 4.6 Vision via `messages` API with the image as base64, receives a descriptive alt text (≤125 chars, SEO-optimized). Patches WordPress media record. Includes dry-run mode (`--dry-run`) to preview changes before applying.

**Key Libraries:** `anthropic` · `requests` · `Pillow`

**Model:** Claude Sonnet 4.6 (vision) for quality; switch to Haiku 4.5 for large batches (>500 images).

---

## Russian-Market Playbooks (8 Flows)

---

### RU-01: Yandex GPT 5 + Translate Pipeline — RU Content Production

**Subdirection:** Текст
**Description:**
Produces Russian-language articles using YandexGPT 5 (via Yandex Cloud ML SDK) for initial generation and Yandex Translate API for EN→RU localization of research content. The pipeline: English source material → Yandex Translate → YandexGPT 5 enrich/rewrite → Text.ru antiplagiarism check → if score < 90% clean → Dzen/VK publish. Uses `yandex-cloud` Python SDK.

**Tools:** YandexGPT 5 · Yandex Translate API · Text.ru API · n8n HTTP nodes

---

### RU-02: VC.ru Cross-Post (Manual Trigger) + Habr Auto via RSS Bridge

**Subdirection:** Дистрибуция
**Description:**
VC.ru does not provide a public write API — cross-posting is semi-automated: n8n prepares a formatted draft and opens a browser-automation step (Playwright) to paste into VC.ru editor. Habr supports RSS-based syndication: a WordPress-to-RSS adapter formats posts as Habr-compatible Atom feed; Habr's "Import RSS" feature in company blog settings auto-ingests new articles every 6 hours.

**Setup Notes:**
- VC.ru: n8n prepares HTML draft → Playwright auto-fills editor (fragile, check after VC.ru UI changes)
- Habr: One-time RSS import URL registration in Habr company blog settings

**Tools:** n8n · Playwright · WordPress RSS · Habr RSS Import

---

### RU-03: Dzen Auto-Post via RSS/Telegram Bridge

**Subdirection:** Дистрибуция
**Description:**
Яндекс Дзен supports RSS-based channel population for publisher accounts. The automation: WordPress publishes post → WordPress RSS feed updates → Dzen checks RSS (Dzen's own crawler, ~hourly). For channels without RSS import, a Telegram bot bridge is used: new WordPress post → Telegram channel with `#zen` tag → third-party Dzen-Telegram connector (e.g., Dzen.ru Telegram publisher bot). Fallback: Dzen Open API (available for verified channels) via n8n HTTP Request.

**Tools:** WordPress RSS · Dzen RSS Import · Telegram Bot API · n8n

---

### RU-04: Text.ru Antiplagiarism Check on Draft

**Subdirection:** Текст
**Description:**
Before publishing, sends article text to Text.ru API (`/api/v1/text/add` → poll `/api/v1/text/{uid}/seo` + `/plagiarism`). If uniqueness score < 85%, the article is flagged in Notion with the score and sent back to writer with `status = Needs Rewrite`. Integrated into the editorial pipeline as a mandatory pre-publish gate (n8n or Make.com node).

**Text.ru API Steps:**
1. POST `/api/v1/text/add` — submit text, get UID
2. Poll `/api/v1/text/{uid}` until `text_unique` field populated (~30–120s)
3. If `text_unique < 85` → Notion flag + Slack alert

**Tools:** Text.ru API · Notion · Slack

---

### RU-05: Flamp/2GIS UGC Collection → Site Testimonials

**Subdirection:** UGC
**Description:**
Flamp (2GIS reviews platform) provides a widget API and review feed. Automation: Flamp API polls new reviews for the business location daily. Reviews rated ≥ 4 stars are fetched, classified by Claude Haiku 4.5 (product praise / service praise / price praise), and inserted into a WordPress custom post type `testimonial` for display on the site. Low-rated reviews go to CRM as service tickets.

**Tools:** Flamp API (2GIS) · Claude Haiku 4.5 · WordPress CPT · CRM webhook

---

### RU-06: Яндекс.Карты Reviews → Site + CRM

**Subdirection:** UGC / Аналитика
**Description:**
Яндекс.Бизнес API (formerly Яндекс.Карты for business) exposes a `/reviews` endpoint. Daily cron: fetch new reviews → GigaChat Lite generates empathy reply draft for negative reviews → Zendesk/Bitrix24 ticket created. Positive reviews (≥ 4 stars) are formatted into site testimonial blocks and pushed to WordPress. Monthly report of rating dynamics sent to `#reputation` Slack channel.

**Tools:** Яндекс.Бизнес API · GigaChat Lite · Zendesk/Bitrix24 · WordPress · Slack

---

### RU-07: VKontakte Content Autoposter

**Subdirection:** Дистрибуция
**Description:**
n8n VK node (community wall.post method) posts new blog articles to VK community wall. Workflow: WordPress publish webhook → Claude Haiku 4.5 generates VK-optimized post text (shorter, more casual tone, Cyrillic-friendly) → VK API: wall.post with photo attachment (featured image uploaded via VK API photos.getWallUploadServer). Scheduled for optimal VK engagement window (18:00–21:00 MSK).

**Tools:** VK API · Claude Haiku 4.5 · WordPress · n8n

---

### RU-08: Yandex.Translate Batch for RU Team

**Subdirection:** Текст
**Description:**
Provides RU-language content team with a batch translation tool for research materials (EN PDFs, competitor articles). Python script wraps Yandex Cloud Translate API v2, accepts a folder of `.txt`/`.md` files, translates to Russian, saves outputs to `/translated/`. Used as a pre-processing step before YandexGPT 5 enrichment. Includes glossary support (brand terms kept in EN).

**Key Libraries:** `yandexcloud` (Python SDK) · `google-auth` (for SA credentials)

**Tools:** Yandex Cloud Translate API v2 · Python

---

## Global-Market Playbooks (7 Flows)

---

### GL-01: Claude + Ayrshare Unified Distribution

**Subdirection:** Дистрибуция
**Description:**
The canonical global distribution playbook. Claude Sonnet 4.6 generates platform-optimized variants of each piece of content: Twitter thread (280-char tweets), LinkedIn article intro (200 words), Instagram caption (150 chars + hashtags), Facebook post (400 words), Pinterest description. All variants are dispatched via a single Ayrshare `/post` call with `platformSpecific` overrides. Scheduling respects audience time zones (US EST / EU CET) configured per platform in Ayrshare profile.

**Tools:** Claude Sonnet 4.6 · Ayrshare API

---

### GL-02: HeyGen AI Avatar Video Production Pipeline

**Subdirection:** Визуал / Дистрибуция
**Description:**
Full video production pipeline for thought-leadership content. Blog post → Claude Haiku 4.5 script → HeyGen API creates avatar video (English/Spanish/French locales supported). HeyGen's translation feature auto-dubs the video to 3 languages. Localized videos uploaded to YouTube via YouTube Data API v3 with translated titles/descriptions generated by Claude Haiku 4.5. Shorts (< 60s) dispatched to Ayrshare for TikTok/Reels/Shorts.

**Tools:** Claude Haiku 4.5 · HeyGen API · YouTube Data API v3 · Ayrshare

---

### GL-03: Replicate SDXL Featured Image Pipeline

**Subdirection:** Визуал
**Description:**
Cost-efficient featured image generation at scale using Replicate's SDXL API. For each article, Claude Haiku 4.5 generates an art-direction prompt (no text in image, brand color palette, photorealistic style). SDXL via Replicate API produces 1536×1024 featured images and 1200×630 OG images. Images stored in Cloudinary with auto-optimization (WebP conversion, CDN delivery). Replicate cost: ~$0.006/image vs DALL-E 3 ~$0.04/image.

**Tools:** Claude Haiku 4.5 · Replicate SDXL · Cloudinary

---

### GL-04: Opus Clip + Submagic Short-Form Video Factory

**Subdirection:** Визуал / Дистрибуция
**Description:**
Processes long-form video content (webinars, interviews, YouTube videos) into 5–10 short-form clips per session. Opus Clip's AI identifies viral moments, adds animated captions. Submagic API enhances with branded subtitle styling and keyword highlights. Clips are scored by Opus Clip's virality predictor; only clips scoring > 70 proceed to distribution. Final pipeline: HeyGen dubbing (optional) → Ayrshare multi-platform dispatch.

**Monthly capacity estimate:** 4 long-form videos → ~40 short-form clips → ~8 high-quality clips published.

**Tools:** Opus Clip API · Submagic API · HeyGen API (optional dubbing) · Ayrshare

---

### GL-05: Yotpo Review Widgets + UGC Amplification

**Subdirection:** UGC
**Description:**
Yotpo's API-first platform enables automated UGC amplification. Flow: new photo review received → Yotpo API auto-tags (AI tagger built-in) → Claude Haiku 4.5 classifies product category + sentiment → if sentiment = positive AND has_photo → Yotpo Social Push API queues for Instagram push (requires Yotpo Instagram integration). Weekly Yotpo Analytics API report → Google Looker Studio dashboard refresh.

**Tools:** Yotpo API · Claude Haiku 4.5 · Instagram Graph API (via Yotpo) · Looker Studio

---

### GL-06: Ghost + Claude Full Editorial Pipeline

**Subdirection:** Текст / Дистрибуция
**Description:**
Ghost-native editorial automation. Notion brief approved → n8n fetches brief → Claude Sonnet 4.6 writes article → Ghost Admin API creates draft → Ghost Webhooks fire on publish → downstream: (a) Ghost Email Newsletter to subscribers, (b) Ayrshare social distribution, (c) Intercom in-app message to active free-trial users. Ghost's built-in membership + newsletter stack eliminates need for Mailchimp.

**Ghost API Endpoints used:**
- `POST /ghost/api/admin/posts/` — create
- `PUT /ghost/api/admin/posts/{id}/` — update status to published
- Webhooks: `post.published`

**Tools:** Notion · Claude Sonnet 4.6 · Ghost Admin API · Ayrshare · Intercom

---

### GL-07: Content Analytics Dashboard — GA4 + Hotjar → Looker Studio

**Subdirection:** Аналитика
**Description:**
Template configuration for a unified content performance dashboard. GA4 BigQuery export feeds into Looker Studio. Hotjar heatmap scores (via Hotjar API + custom connector) overlay on page performance. Dashboard pages: (1) Traffic by content type, (2) Top articles by scroll depth, (3) Conversion attribution by content, (4) Monthly content ROI. Refresh: daily via GA4 BigQuery scheduled query + Hotjar API cron.

**Setup Components:**
- GA4 → BigQuery export (native, enable in GA4 admin)
- BigQuery → Looker Studio data source (native connector)
- Hotjar API → Cloud Function → BigQuery table → Looker Studio (custom query)

**Tools:** GA4 · BigQuery · Hotjar API · Google Cloud Functions · Looker Studio

---

## Appendix: Stats

| Section | Count | Subdirections Covered |
|---|---|---|
| n8n | 12 | Текст, Планирование, Визуал, Дистрибуция, Аналитика |
| Make.com | 6 | Текст, Планирование, Визуал, Дистрибуция |
| Zapier | 5 | Текст, Дистрибуция, UGC, Аналитика, Планирование |
| AI Pipelines | 7 | Визуал, Текст, Дистрибуция, Аналитика |
| Platform-Native | 4 | Текст, Дистрибуция, Планирование |
| Custom Python | 6 | Текст, Аналитика, Визуал, Планирование |
| Russian-Market | 8 | All 6 subdirections (RU-specific tools) |
| Global-Market | 7 | All 6 subdirections (global tools) |
| **TOTAL** | **34** | **Full coverage** |

**AI Models Used (no legacy models):**
- Claude Sonnet 4.6 — article writing, case studies, complex prompts
- Claude Haiku 4.5 — classification, meta descriptions, short-form generation, vision
- GPT-5 mini — translation post-editing, light text tasks
- YandexGPT 5 — Russian-language generation
- GigaChat Lite — Russian review replies
- DALL-E 3 — featured images (OpenAI hosted)
- Replicate SDXL — featured images (cost-optimized)
- OpenAI text-embedding-3-large — semantic similarity

**Automation Platforms:** n8n · Make.com · Zapier · Custom Python 3.12

**Key Integrations:** Ayrshare · HeyGen · Opus Clip · Submagic · Canva API · Yotpo · Flamp · Text.ru · Яндекс.Бизнес · Ghost · Notion · Contentful · WordPress · Cloudinary · Pinecone · SurferSEO · Hotjar · GA4

**Coverage Gaps (known):**
- TikTok native API (region-restricted; Ayrshare proxy used instead)
- VC.ru write API (not public; browser automation fallback)
- Яндекс Дзен write API (available only for verified large publishers; RSS fallback for others)
- Substack (no public API; manual cross-post only)
