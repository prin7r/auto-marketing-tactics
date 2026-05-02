# SEO Automation Templates & Playbook Catalog
**Category:** 02-seo — 🧭 SEO  
**Subdirections:** Tech SEO (audit+monitoring), Content SEO (keywords+opt), Link SEO (donors+outreach), Local SEO  
**Wave 03:** Automation Templates & Playbooks  
**Date:** April 2026  
**Scope:** n8n, Make.com, Zapier, Activepieces/Pipedream, Custom Scripts + GitHub; Russian-market and Global-market dedicated playbooks

---

## Executive Summary

28 fully cataloged automation flows across all four SEO subdirections. The catalog spans no-code (n8n, Make, Zapier), low-code (Activepieces, Pipedream), and custom Python/Node/shell scripts. Russian-market playbooks cover Яндекс.Вебмастер, Яндекс.Вордстат, Text.ru, Rush Analytics, and Яндекс.Бизнес with dedicated flows. Global playbooks cover Ahrefs, Semrush, Google Search Console, SurferSEO, Pitchbox, and BrightLocal. All AI calls use 2025/2026 models (Claude 4.6, GPT-5.x, embedding-3).

---

## Workflow Index

| # | Name | Platform | Category Fit | Complexity |
|---|------|----------|--------------|------------|
| 1 | Weekly Screaming Frog Crawl → Broken Links → Jira Tickets | n8n | Tech SEO | Medium |
| 2 | GSC Daily Query Report → Anomaly → Slack Alert | n8n | Tech SEO / Monitoring | Medium |
| 3 | Rank Tracker Daily → Sheet → Looker Studio Dashboard | n8n | Content SEO / Tracking | Low |
| 4 | Keyword Gap: Ahrefs + Semrush → Merged Sheet | n8n | Content SEO | Medium |
| 5 | Auto-Generate Programmatic SEO Pages from Feed | n8n | Content SEO | High |
| 6 | Claude 4.6 Content Brief → SurferSEO Opt → Notion Review Queue | n8n | Content SEO | High |
| 7 | New Article Published → Ping Yandex Webmaster + Google Indexing API | n8n | Tech SEO | Low |
| 8 | Backlink Monitor: Ahrefs API → Slack on Lost Backlink | n8n | Link SEO | Medium |
| 9 | Link Prospecting: Ahrefs → DR>40 Filter → Pitchbox Import | n8n | Link SEO | Medium |
| 10 | Internal Linking Suggestion: Sitemap Scrape → LLM Recommends | n8n | Content SEO | Medium |
| 11 | Content Cannibalization Detector: GSC + Embeddings | n8n | Content SEO | High |
| 12 | Schema.org FAQ Auto-Generate from PAA | n8n | Tech SEO | Medium |
| 13 | Content Refresh Candidates: GSC + GA4 → Low-CTR Pages | n8n | Content SEO | Medium |
| 14 | Featured-Snippet Opportunity: AnswerThePublic + SurferSEO | n8n | Content SEO | Medium |
| 15 | Google Business Profile Post Scheduler | Make.com | Local SEO | Low |
| 16 | BrightLocal Citation Audit Monthly | Make.com | Local SEO | Medium |
| 17 | LocalFalcon Grid + Notion Summary | Make.com | Local SEO | Medium |
| 18 | Outreach Email Sequence with Mailshake | Make.com | Link SEO | Low |
| 19 | E-E-A-T Author Schema Auto-Injector (Jamstack Build Hook) | Make.com | Tech SEO | Medium |
| 20 | Outreach Email Sequence (Zapier + Mailshake) | Zapier | Link SEO | Low |
| 21 | Sitemap Diff Alerter: GitHub Actions | Zapier / GitHub Actions | Tech SEO | Low |
| 22 | Vercel Edge — Dynamic Meta-Tags for Programmatic SEO | Zapier / Vercel | Tech SEO | Medium |
| 23 | AMP Validator → Sheet Tracker | Zapier | Tech SEO | Low |
| 24 | GSC URL Inspection Batch → CSV | Activepieces | Tech SEO | Medium |
| 25 | Lighthouse CI per-Commit Core Web Vitals Report | Activepieces / GitHub Actions | Tech SEO | Medium |
| 26 | Яндекс.Вебмастер Позиции Падение → Telegram Bot Алерт | Custom Python cron | Tech SEO 🇷🇺 | Low |
| 27 | Яндекс.Вордстат Парсинг Кластер → Text.ru Уникальность | Custom Python / n8n 🇷🇺 | Content SEO 🇷🇺 | Medium |
| 28 | Яндекс.Бизнес Reviews Poller → Auto-Reply Workflow | Custom Python 🇷🇺 | Local SEO 🇷🇺 | Medium |
| + | 2ГИС Listing Sync Across 50+ Branches | n8n 🇷🇺 | Local SEO 🇷🇺 | High |
| + | Rush Analytics Rank Export → Weekly Telegram Digest | Custom Python 🇷🇺 | Content SEO 🇷🇺 | Low |

---

## Section 1 — n8n (14 entries)

---

### 1. Weekly Screaming Frog Crawl → Find Broken Links → Jira Tickets

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/screaming-frog-broken-links-jira (slug placeholder — verify)  
**Category fit:** Tech SEO — audit + monitoring  
**Complexity:** Medium  
**Estimated Setup Time:** 3–4 hours  
**Cost:** ~$0 (self-hosted n8n + Screaming Frog CLI license ~£149/yr; Jira from free tier)

**Trigger:** Weekly schedule (e.g., every Monday 06:00)

**Flow:**

```
Phase 1 — Crawl
  [1] Schedule Trigger → Monday 06:00
  [2] n8n Execute Command node → run Screaming Frog CLI:
        screamingfrogseospider --crawl https://site.com \
          --headless --output-folder /tmp/sf-output \
          --export-tabs "Response Codes" --overwrite
  [3] Read CSV: /tmp/sf-output/response_codes.csv
  [4] Filter rows → Status Code == 404 OR 5xx

Phase 2 — Dedup & Enrich
  [5] Compare with previous week's Google Sheets log → new broken links only
  [6] HTTP Request → Google PageSpeed Insights for each broken URL → get crawl priority
  [7] AI node (Claude 4.6 Haiku) → categorize issue: "internal link", "external resource", "image", "redirect chain"

Phase 3 — Ticket Creation
  [8] Jira node → Create Issue per broken link:
        Summary: "[SEO-BL] 404 on /path"
        Priority: based on PageSpeed crawl weight
        Labels: ["seo", "broken-link"]
  [9] Google Sheets → append row: URL, status, Jira ticket ID, date found
 [10] Slack → post weekly summary: N broken links found, N new, N resolved
```

**Nodes/Steps:** Execute Command, Read Binary File, Code (CSV parse), Filter, Google Sheets, HTTP Request, AI node, Jira, Slack (10 nodes)

**Cost:** Screaming Frog CLI £149/yr; n8n self-hosted free; Claude 4.6 Haiku ~$0.001 per categorization; Jira from free

**Link:** https://n8n.io/workflows/screaming-frog-broken-links-jira (slug placeholder — verify)

---

### 2. GSC Daily Query Report → Anomaly Detection → Slack Alert

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/3712-automate-weekly-seo-reports-from-google-search-console-to-email/ (base reference; anomaly variant is custom)  
**Category fit:** Tech SEO — monitoring  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Free (GSC API free, n8n self-hosted free, Slack free)

**Trigger:** Daily schedule, 08:00

**Flow:**

```
[1] Schedule Trigger → 08:00 daily
[2] Google Search Console API → fetch today vs yesterday:
      - Total impressions, clicks, CTR, avg position
      - Top 50 queries by impressions
[3] Google Sheets → read yesterday's snapshot row
[4] Code node (JavaScript) → calculate delta per metric:
      - clicks_delta = today_clicks - yesterday_clicks
      - position_delta = today_avg_pos - yesterday_avg_pos
      - flag anomaly if |delta| > threshold (configurable: e.g., -20% clicks)
[5] IF: anomaly_detected == true
      → Branch A: Alert path
      → Branch B: Log-only path
[6A] AI node (Claude 4.6 Haiku) → generate human-readable anomaly summary:
       "Clicks dropped 23% today. Top affected query: 'keyword X' lost 5 position spots."
[6B] Google Sheets → append daily row (no alert)
[7A] Slack → post to #seo-alerts channel with:
       - Metric name + delta %
       - Top affected queries
       - AI-generated hypothesis (if applicable)
[8] Google Sheets → append daily row regardless of branch
```

**Nodes/Steps:** Schedule, GSC API, Google Sheets (read), Code, IF, AI node, Slack, Google Sheets (write) — 8 nodes

**Cost:** Fully free (GSC API, Slack free tier)

**Link:** https://n8n.io/workflows/gsc-daily-anomaly-slack (slug placeholder — verify)

---

### 3. Rank Tracker Daily → Google Sheet → Looker Studio Dashboard

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/se-ranking-daily-rank-sheet (slug placeholder — verify); SE Ranking API docs: https://seranking.com/api.html  
**Category fit:** Content SEO — keyword tracking  
**Complexity:** Low  
**Estimated Setup Time:** 1–2 hours  
**Cost:** SE Ranking from $65/mo; n8n free

**Trigger:** Daily schedule, 07:00

**Flow:**

```
[1] Schedule Trigger → 07:00
[2] HTTP Request → SE Ranking API → GET /v1/projects/{id}/positions
      params: date=today, keywords=[list]
[3] Code node → normalize response: [keyword, position, url, volume, date]
[4] Google Sheets → append normalized rows to "Rank History" tab
[5] IF: position change > ±5
      → Branch Alert: Slack message "Keyword X moved from 8 to 14 today"
[6] Looker Studio → auto-refreshes from Sheets (no n8n action needed — Sheets is live data source)
[7] Optional: weekly AI summary (Claude 4.6 Haiku) → "Top 5 movers this week"
```

**Nodes/Steps:** Schedule, HTTP Request, Code, Google Sheets, IF, Slack, AI node (7 nodes)

**Cost:** SE Ranking ~$65/mo; Claude Haiku tokens negligible

**Link:** https://n8n.io/workflows/se-ranking-daily-rank-sheet (slug placeholder — verify)

---

### 4. Keyword Gap Analysis: Ahrefs + Semrush → Merged Sheet

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/ahrefs-semrush-keyword-gap (slug placeholder — verify)  
**Category fit:** Content SEO — keyword gap  
**Complexity:** Medium  
**Estimated Setup Time:** 3–4 hours  
**Cost:** Ahrefs API from $99/mo; Semrush API from $119/mo

**Trigger:** Weekly cron (Sunday 22:00)

**Flow:**

```
[1] Weekly Schedule Trigger → Sunday 22:00
[2] HTTP Request → Ahrefs API → GET /v3/site-explorer/competitors-by-organics
      params: target=yoursite.com, select=keywords_gap, limit=500
[3] HTTP Request → Semrush API → POST /analytics/v1/keyword_gap
      params: domain=yoursite.com, competitor=rival.com, database=ru (or us)
[4] Code node → merge both datasets:
      - Join on keyword (lowercase normalized)
      - Keep: keyword, ahrefs_volume, semrush_volume, ahrefs_difficulty, semrush_difficulty
      - Deduplicate, average volumes where both sources have data
[5] AI node (Claude 4.6) → classify each keyword by intent:
      informational / navigational / transactional / commercial
[6] Google Sheets → write merged gap analysis table:
      keyword | vol_avg | difficulty_avg | intent | ahrefs_only | semrush_only | both
[7] Slack → weekly digest: "Gap analysis complete: N new keyword opportunities found"
```

**Nodes/Steps:** Schedule, HTTP Request ×2, Code, AI node, Google Sheets, Slack (7 nodes)

**Cost:** Ahrefs + Semrush API subscriptions required; Claude 4.6 tokens minimal

**Link:** https://n8n.io/workflows/ahrefs-semrush-keyword-gap (slug placeholder — verify)

---

### 5. Auto-Generate Programmatic SEO Pages from Feed

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/programmatic-seo-pages-feed-astro (slug placeholder — verify); Astro docs: https://astro.build/  
**Category fit:** Content SEO — programmatic SEO  
**Complexity:** High  
**Estimated Setup Time:** 6–10 hours  
**Cost:** ~$30–50/mo (hosting + API tokens)

**Trigger:** Webhook from CMS/database feed update OR schedule (daily sync)

**Flow:**

```
Phase 1 — Fetch Feed
  [1] Webhook Trigger → feed item updated
        OR Schedule → daily 04:00 → read all feed rows
  [2] Google Sheets / Airtable / Supabase → fetch product/location/entity data
  [3] Code node → validate required fields: entity_name, slug, category, description

Phase 2 — Content Generation
  [4] AI node (Claude 4.6 Sonnet) → generate per-page content:
        - H1: "Best [entity] in [location]"
        - Meta title (≤60 chars) + meta description (≤160 chars)
        - 300–500 word unique body text
        - FAQ section (3 Q&A pairs from PAA template)
        - JSON-LD: LocalBusiness / Product / Article schema
  [5] Code node → assemble Astro-compatible MDX frontmatter + body

Phase 3 — Publish to Site
  [6] GitHub API → commit new .mdx file to repo path: src/pages/[category]/[slug].mdx
  [7] GitHub Actions auto-trigger → `astro build` → deploy to Vercel/Netlify
  [8] HTTP Request → Google Indexing API → request indexing for new URL
  [9] Google Sheets → log: slug, URL, generated_at, indexed_requested
 [10] Slack → notify: "N new programmatic pages generated and submitted for indexing"
```

**Nodes/Steps:** Webhook/Schedule, Sheets, Code ×2, AI node, Code, GitHub API, HTTP Request (Google Indexing), Sheets, Slack (10+ nodes)

**Cost:** Claude 4.6 Sonnet ~$3/1M input tokens; GitHub + Vercel free tiers sufficient for most use cases

**Link:** https://n8n.io/workflows/programmatic-seo-pages-feed-astro (slug placeholder — verify)

---

### 6. Claude 4.6 Content Brief → SurferSEO Optimization → Notion Review Queue

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/claude-surfer-content-brief-notion (slug placeholder — verify); SurferSEO API: https://surferseo.com/api/  
**Category fit:** Content SEO — AI pipeline  
**Complexity:** High  
**Estimated Setup Time:** 4–6 hours  
**Cost:** Claude 4.6 Sonnet ~$3/1M tokens; SurferSEO from $89/mo (API access on Scale)

**Trigger:** Google Sheets new row (content calendar) OR Notion database new item

**Flow:**

```
Phase 1 — Brief Generation
  [1] Trigger: Google Sheets "Watch Rows" → new keyword added
  [2] HTTP Request → SurferSEO Content Editor API → POST /content-editors
        params: keyword, language, country
        returns: content_editor_id, guidelines (word_count, NLP terms, H2 list, score target)
  [3] Claude 4.6 Sonnet → generate full content brief:
        - Target keyword + LSI keywords (from SurferSEO guidelines)
        - Recommended H2/H3 structure
        - Word count target
        - Key points to cover (from SERP analysis)
        - Competitor differentiators
        - Internal link suggestions

Phase 2 — Draft Generation
  [4] Claude 4.6 Sonnet → write full SEO article following brief
  [5] HTTP Request → SurferSEO → PUT /content-editors/{id}/content (paste draft)
  [6] HTTP Request → SurferSEO → GET /content-editors/{id}/score
        returns: current_score, missing_NLP_terms, keyword_density
  [7] IF score < 70:
        → Claude 4.6 → refine draft inserting missing NLP terms
        → Re-score (loop max 2 iterations)

Phase 3 — Notion Queue
  [8] Notion API → create page in "Content Review" database:
        Title: keyword
        Status: "Ready for Review"
        Body: full article draft (markdown)
        Properties: surfer_score, word_count, target_url, due_date
  [9] Slack → notify editor: "New article ready for review: [keyword]"
```

**Nodes/Steps:** Trigger, HTTP Request ×3, AI node ×2+, IF, Notion, Slack (10+ nodes)

**Cost:** SurferSEO Scale plan ~$219/mo (includes API); Claude tokens ~$0.05–0.15 per article

**Link:** https://n8n.io/workflows/claude-surfer-content-brief-notion (slug placeholder — verify)

---

### 7. New Article Published → Ping Yandex Webmaster + Google Indexing API

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/article-publish-indexing-ping (slug placeholder — verify); Yandex Webmaster API: https://yandex.ru/dev/webmaster/; Google Indexing API: https://developers.google.com/search/apis/indexing-api  
**Category fit:** Tech SEO — indexing acceleration  
**Complexity:** Low  
**Estimated Setup Time:** 1–2 hours  
**Cost:** Free (both APIs free)

**Trigger:** Webhook from CMS (WordPress, Ghost, custom) on publish event

**Flow:**

```
[1] Webhook Trigger → CMS fires POST with {url, title, published_at}
[2] Validate: URL starts with https://yourdomain.com/
[3] Parallel execution:
      Branch A — Google Indexing API:
        HTTP Request → POST https://indexing.googleapis.com/v3/urlNotifications:publish
        body: { "url": "{{url}}", "type": "URL_UPDATED" }
        auth: Google Service Account OAuth2
      Branch B — Yandex Webmaster API:
        HTTP Request → POST https://api.webmaster.yandex.net/v4/user/{user_id}/hosts/{host_id}/recrawl/queue
        body: { "url": "{{url}}" }
        auth: OAuth2 Yandex token
[4] Wait node → 5 seconds (Yandex rate limit: 100 URLs/day)
[5] Merge results
[6] Google Sheets → log: url, google_status, yandex_status, submitted_at
```

**Nodes/Steps:** Webhook, Validate (Code), Parallel branches ×2 (HTTP Request), Wait, Merge, Google Sheets (7 nodes)

**Cost:** Both APIs free; n8n self-hosted free

**Link:** https://n8n.io/workflows/article-publish-indexing-ping (slug placeholder — verify)

---

### 8. Backlink Monitor: Ahrefs API → Slack on Lost Backlink

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/8757-track-website-traffic-and-backlinks-with-ahref-api-and-google-sheets/  
**Category fit:** Link SEO — backlink monitoring  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Ahrefs API from $99/mo

**Trigger:** Daily cron 09:00

**Flow:**

```
[1] Schedule Trigger → 09:00 daily
[2] HTTP Request → Ahrefs API v3 → GET /v3/site-explorer/backlinks
      params: target=yourdomain.com, limit=1000, where={"lost":{">":0}}
      returns: list of lost backlinks since yesterday
[3] Code node → parse response: [{source_url, target_url, domain_rating, lost_date}]
[4] Filter → keep only DR > 20 (high-value lost backlinks)
[5] Compare with Google Sheets "Known Lost" tab → exclude previously alerted
[6] IF new_high_value_lost > 0:
      → Google Sheets → append to "Lost Backlinks" tab
      → Slack → post alert per lost backlink:
            "🔴 Lost backlink DR{{dr}}: {{source_url}} → {{target_url}}"
[7] Google Sheets → update "Last Checked" timestamp row
```

**Nodes/Steps:** Schedule, HTTP Request, Code, Filter, Google Sheets (read), IF, Google Sheets (write), Slack (8 nodes)

**Cost:** Ahrefs API subscription required

**Link:** https://n8n.io/workflows/8757-track-website-traffic-and-backlinks-with-ahref-api-and-google-sheets/

---

### 9. Link Prospecting: Ahrefs → Filter DR>40 → Pitchbox Campaign Import

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/ahrefs-pitchbox-link-prospecting (slug placeholder — verify); Pitchbox API: https://pitchbox.com/api/  
**Category fit:** Link SEO — outreach prospecting  
**Complexity:** Medium  
**Estimated Setup Time:** 3–4 hours  
**Cost:** Ahrefs API $99/mo; Pitchbox from $195/mo

**Trigger:** Weekly schedule (Friday 18:00)

**Flow:**

```
[1] Weekly Schedule → Friday 18:00
[2] HTTP Request → Ahrefs API → GET /v3/site-explorer/competing-domains
      params: target=competitor.com
      returns: competing domains with overlap score
[3] HTTP Request → Ahrefs API → GET /v3/site-explorer/organic-keywords
      (for each competing domain) → get topic areas to find relevant donor sites
[4] HTTP Request → Ahrefs API → GET /v3/site-explorer/backlinks
      params: target=competitor.com, where={"domain_rating":{">":40}}
      returns: list of domains linking to competitor with DR>40
[5] Code node → filter + deduplicate:
      - Remove already-in-Pitchbox domains
      - Remove nofollow-only domains
      - Sort by DR descending
      - Limit to top 50 per run
[6] HTTP Request → Pitchbox API → POST /v2/opportunities/import
      body: [{domain, contact_email (if available), dr, source: "ahrefs_competitor"}]
      → creates Pitchbox "opportunity" records in target campaign
[7] Google Sheets → log import batch: date, count, campaign_id
[8] Slack → "Weekly link prospect batch: 50 new DR>40 sites added to Pitchbox campaign"
```

**Nodes/Steps:** Schedule, HTTP Request ×3, Code, HTTP Request (Pitchbox), Google Sheets, Slack (8 nodes)

**Cost:** Ahrefs API + Pitchbox subscription required

**Link:** https://n8n.io/workflows/ahrefs-pitchbox-link-prospecting (slug placeholder — verify)

---

### 10. Internal Linking Suggestion: Scrape Sitemap → LLM Recommends

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/internal-linking-sitemap-llm (slug placeholder — verify)  
**Category fit:** Content SEO — internal linking  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Claude 4.6 tokens ~$0.01–0.05 per site analysis

**Trigger:** Weekly schedule OR on-demand webhook

**Flow:**

```
[1] Schedule Trigger → weekly OR webhook with target URL
[2] HTTP Request → fetch sitemap.xml → extract all page URLs
[3] For each URL (batched 10 at a time):
      HTTP Request → fetch page HTML → extract: title, H1, first 200 words, existing internal links
[4] Code node → build site index: [{url, title, summary, topic_tags}]
[5] Store index in Google Sheets "Site Index" tab (cache — only re-fetch changed pages)
[6] AI node (Claude 4.6 Sonnet) → for each page, suggest 3–5 internal links:
      Prompt: "Given this page about [topic], which of the following pages should it link to?
               Return: [{anchor_text, target_url, reason}]"
      Context: site index (passed as JSON)
[7] Code node → format suggestions as HTML table
[8] Google Sheets → write "Internal Link Suggestions" tab:
      source_url | anchor_text | target_url | reason | status (pending/done/rejected)
[9] Notion → create task page: "Internal Linking Sprint [date]"
   with suggestions table embedded
```

**Nodes/Steps:** Schedule/Webhook, HTTP Request ×2, Code ×2, AI node, Google Sheets ×2, Notion (9 nodes)

**Cost:** Claude 4.6 Sonnet ~$3/1M tokens; for 200-page site ~$0.05 per weekly run

**Link:** https://n8n.io/workflows/internal-linking-sitemap-llm (slug placeholder — verify)

---

### 11. Content Cannibalization Detector: GSC + Embeddings

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/cannibalization-gsc-embeddings (slug placeholder — verify)  
**Category fit:** Content SEO — cannibalization  
**Complexity:** High  
**Estimated Setup Time:** 4–6 hours  
**Cost:** OpenAI embedding-3 ~$0.02/1M tokens; negligible per run

**Trigger:** Monthly schedule OR on-demand

**Flow:**

```
Phase 1 — Data Pull
  [1] Schedule Trigger → 1st of month
  [2] GSC API → fetch all (query, page) pairs for last 28 days
        params: rowLimit=25000, dimensions=[query, page]
  [3] Code node → group by query → find queries ranking on 2+ URLs
        (candidate cannibalization pairs)

Phase 2 — Semantic Similarity
  [4] For each candidate URL pair:
        HTTP Request → GET page HTML → extract title + meta description + first H1
  [5] HTTP Request → OpenAI embedding-3 API → embed each page's text (title+h1)
        POST /v1/embeddings model: "text-embedding-3-large"
  [6] Code node → compute cosine similarity between each URL pair's embeddings
        flag as cannibalization if similarity > 0.90

Phase 3 — Report
  [7] AI node (Claude 4.6) → for each confirmed cannibalization pair:
        "Which URL should be canonical? Recommend: keep / merge / redirect"
  [8] Google Sheets → write "Cannibalization Report" tab:
        query | url_1 | url_2 | similarity_score | recommendation | clicks_url1 | clicks_url2
  [9] Slack → "Cannibalization scan complete: N pairs found. Review Sheet."
```

**Nodes/Steps:** Schedule, GSC API, Code ×2, HTTP Request ×2, OpenAI Embeddings, Code (cosine), AI node, Google Sheets, Slack (11 nodes)

**Cost:** OpenAI text-embedding-3-large $0.13/1M tokens; negligible for typical site

**Link:** https://n8n.io/workflows/cannibalization-gsc-embeddings (slug placeholder — verify)

---

### 12. Schema.org FAQ Auto-Generate from PAA (People Also Ask)

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/3980-audit-and-generate-json-ld-schema-markup-for-seo-with-gpt-41-mini-gmail/ (base); custom PAA variant  
**Category fit:** Tech SEO — schema markup  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** SerpAPI from $50/mo; Claude tokens minimal

**Trigger:** On-demand webhook OR batch schedule for content pipeline

**Flow:**

```
[1] Webhook Trigger → receives {keyword, target_url}
[2] HTTP Request → SerpAPI → GET /search.json
      params: q=keyword, engine=google, hl=en (or ru for Yandex)
      extract: people_also_ask[].question + people_also_ask[].snippet
[3] Code node → parse PAA array → extract top 5 Q&A pairs
[4] AI node (Claude 4.6 Haiku) → rewrite answers:
      - Make concise (50–100 words each)
      - Ensure factual accuracy
      - Adapt to site tone of voice
[5] Code node → assemble FAQPage JSON-LD schema:
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {"@type": "Question", "name": "...", "acceptedAnswer": {"@type": "Answer", "text": "..."}}
        ]
      }
[6] HTTP Request → POST to CMS API (WordPress REST or custom) → inject <script type="application/ld+json">
[7] Notion → create review task with JSON-LD preview
[8] Google Sheets → log: target_url, keyword, schema_injected, date
```

**Nodes/Steps:** Webhook, HTTP Request ×2, Code ×2, AI node, HTTP Request (CMS), Notion, Google Sheets (9 nodes)

**Cost:** SerpAPI $50/mo; Claude Haiku tokens negligible (~$0.25/1M input)

**Link:** https://n8n.io/workflows/faq-schema-paa-auto-generate (slug placeholder — verify)

---

### 13. Content Refresh Candidates: GSC + GA4 → Low-CTR Pages Report

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/3809 (base: GSC + DataForSEO content audit)  
**Category fit:** Content SEO — content refresh  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Free (GSC + GA4 APIs are free)

**Trigger:** Monthly schedule (1st of month)

**Flow:**

```
[1] Schedule Trigger → 1st of month
[2] GSC API → fetch last 90 days:
      dimensions=[page], metrics=[clicks, impressions, ctr, position]
      rowLimit=1000
[3] GA4 API → fetch same 90 days:
      dimensions=[pagePath], metrics=[sessions, engagedSessions, avgEngagementTime, bounceRate]
[4] Code node → join on pagePath:
      combined: {url, clicks, impressions, ctr, position, sessions, bounce_rate, engagement_time}
[5] Code node → score each URL for "needs refresh":
      score += 3 if CTR < 2%
      score += 2 if position between 11–20 (page 2 trap)
      score += 2 if bounce_rate > 70%
      score += 1 if sessions < 50
      flag as "Priority Refresh" if score >= 5
[6] AI node (Claude 4.6 Haiku) → for Priority Refresh URLs:
      Suggest 2-line action: "Update title to include [year], add [topic] section"
[7] Google Sheets → write "Refresh Candidates" tab (sorted by score desc)
[8] Notion → create monthly sprint task: "Content Refresh Sprint [Month]"
      with embedded table of Priority Refresh candidates
```

**Nodes/Steps:** Schedule, GSC API, GA4 API, Code ×2, AI node, Google Sheets, Notion (8 nodes)

**Cost:** Free APIs; Claude Haiku ~$0.01 per monthly run

**Link:** https://n8n.io/workflows/3809 (GSC + DataForSEO content audit base)

---

### 14. Featured-Snippet Opportunity: AnswerThePublic + SurferSEO

**Platform:** n8n  
**Source URL:** https://n8n.io/workflows/featured-snippet-atpublic-surfer (slug placeholder — verify); AnswerThePublic API: https://answerthepublic.com/api  
**Category fit:** Content SEO — featured snippets  
**Complexity:** Medium  
**Estimated Setup Time:** 3–4 hours  
**Cost:** AnswerThePublic Pro $99/mo; SurferSEO Scale $219/mo

**Trigger:** Weekly schedule OR on-demand per topic

**Flow:**

```
[1] Weekly Schedule → Saturday 20:00 OR webhook {seed_keyword}
[2] HTTP Request → AnswerThePublic API → GET /search
      params: keyword, language, country
      returns: questions[], prepositions[], comparisons[]
[3] Code node → filter to question format only → top 20 by search_volume (if available)
[4] HTTP Request → SurferSEO SERP Analyzer API → analyze top 3 questions:
      POST /serp-analyzer → returns: featured_snippet_present, snippet_type, word_count, schema
[5] Code node → identify "featured snippet gap":
      - featured_snippet_present == false AND high-volume question → hot opportunity
[6] AI node (Claude 4.6 Sonnet) → for each opportunity:
      - Draft a direct 40–50 word answer optimized for snippet format
      - Suggest page to add it to (or create new FAQ page)
[7] Google Sheets → write "Snippet Opportunities":
      question | volume | snippet_present | snippet_type | drafted_answer | target_page
[8] Notion → create content task per opportunity
```

**Nodes/Steps:** Schedule/Webhook, HTTP Request ×2, Code ×2, AI node, Google Sheets, Notion (8 nodes)

**Cost:** AnswerThePublic Pro + SurferSEO Scale required

**Link:** https://n8n.io/workflows/featured-snippet-atpublic-surfer (slug placeholder — verify)

---

## Section 2 — Make.com (5 entries)

---

### 15. Google Business Profile Post Scheduler

**Platform:** Make.com  
**Source URL:** https://www.make.com/en/integrations/google-my-business (verified integration page)  
**Category fit:** Local SEO — GBP management  
**Complexity:** Low  
**Estimated Setup Time:** 1–2 hours  
**Cost:** Make.com Core from $9/mo; GBP API free

**Trigger:** Google Sheets "Watch Rows" — new post row added

**Flow:**

```
Module 1: Trigger
  Google Sheets "Watch Rows" → new row in "GBP Posts Queue" tab
  Columns: post_text, image_url, cta_type (LEARN_MORE/CALL/BOOK), cta_url, publish_date

Module 2: Image Upload (if image_url present)
  Google My Business → Upload Media → returns media_name

Module 3: Create GBP Post
  Google My Business → Create Local Post:
    summary: {{post_text}}
    media: {{media_name}} (if present)
    callToAction: { actionType: {{cta_type}}, url: {{cta_url}} }
    topicType: STANDARD

Module 4: Schedule
  Make.com Set Variable → schedule for {{publish_date}} using "Sleep" or separate trigger

Module 5: Log
  Google Sheets → Update row: status="Published", post_id={{post_id}}, published_at={{now}}
  Slack (optional) → notify: "GBP post published for location X"
```

**Nodes/Steps:** Watch Rows, Upload Media, Create Local Post, Sleep/Schedule, Update Row, Slack (6 modules)

**Cost:** Make.com Core $9/mo; GBP API free

**Link:** https://www.make.com/en/integrations/google-my-business

---

### 16. BrightLocal Citation Audit Monthly

**Platform:** Make.com  
**Source URL:** https://www.make.com/en/integrations/brightlocal (slug placeholder — verify); BrightLocal API: https://tools.brightlocal.com/seo-tools/api/  
**Category fit:** Local SEO — citation consistency  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** BrightLocal from $29/mo; Make.com Core $9/mo

**Trigger:** Monthly schedule (1st of month, 08:00)

**Flow:**

```
Module 1: Monthly Schedule Trigger → 1st, 08:00

Module 2: BrightLocal API — Fetch Citation Report
  HTTP module → POST https://tools.brightlocal.com/seo-tools/api/v4/lscu/search
  params: business_names, address, phone, country
  returns: citations found, NAP consistency score, missing directories

Module 3: Parse & Score
  Tools module → JSON parse citation report
  Filter → flag citations with NAP mismatch (name/address/phone differs from canonical)

Module 4: Google Sheets — Write Citation Audit
  Update "Citation Audit [Month]" sheet:
    directory | found | nap_match | last_updated | issue_type

Module 5: Router
  Route A → NAP mismatches found:
    Notion → create task per mismatch: "Fix NAP on [directory]"
    Slack → alert: "Citation audit: N NAP inconsistencies found"
  Route B → Clean:
    Google Sheets → append "All Clear" row
    Slack → "Monthly citation audit passed. Score: {{score}}/100"

Module 6: Email Summary
  Gmail → send monthly HTML citation health report to SEO lead
```

**Nodes/Steps:** Schedule, HTTP (BrightLocal), JSON Parse, Filter, Google Sheets, Router ×2, Notion, Slack, Gmail (10 modules)

**Cost:** BrightLocal from $29/mo; Make.com Core $9/mo

**Link:** https://www.make.com/en/integrations/brightlocal (slug placeholder — verify)

---

### 17. LocalFalcon Grid Scan + Notion Summary

**Platform:** Make.com  
**Source URL:** https://www.make.com/en/integrations/localfalcon (slug placeholder — verify); LocalFalcon API: https://www.localfalcon.com/api-docs  
**Category fit:** Local SEO — local rank tracking  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** LocalFalcon from $24/mo; Make.com $9/mo

**Trigger:** Weekly schedule (Monday 07:00)

**Flow:**

```
Module 1: Weekly Schedule → Monday 07:00

Module 2: LocalFalcon API — Trigger Grid Scan
  HTTP module → POST https://app.localfalcon.com/api/v1/scans
  params: place_id={{google_place_id}}, keyword={{keyword}}, grid_size=7x7
  returns: scan_id (async scan)

Module 3: Wait + Poll
  Sleep 60 seconds
  HTTP module → GET /api/v1/scans/{scan_id} until status == "complete"
  (Make.com loop with retry 5×)

Module 4: Parse Results
  Tools → JSON parse scan results
  Extract: average_rank, >=1_pct, >=3_pct, >=10_pct, rank_grid[7][7]

Module 5: Notion — Update Dashboard
  Notion → Update page in "Local SEO Tracker" database:
    Keyword: {{keyword}}
    Avg Rank: {{avg_rank}}
    Top 3 Coverage: {{top3_pct}}%
    Week: {{current_week}}
  Append rank grid as Notion table block

Module 6: Slack/Email Summary
  Slack → post weekly GBP rank digest with grid emoji visualization
  (green ✅ = top 3, yellow 🟡 = 4–10, red 🔴 = >10)
```

**Nodes/Steps:** Schedule, HTTP ×2, Sleep, Loop, JSON Parse, Notion, Slack (8 modules)

**Cost:** LocalFalcon ~$24/mo; Make.com $9/mo

**Link:** https://www.make.com/en/integrations/localfalcon (slug placeholder — verify)

---

### 18. Outreach Email Sequence with Mailshake

**Platform:** Make.com  
**Source URL:** https://www.make.com/en/integrations/mailshake (verified integration page)  
**Category fit:** Link SEO — outreach  
**Complexity:** Low  
**Estimated Setup Time:** 1–2 hours  
**Cost:** Make.com Core $9/mo; Mailshake from $59/mo/seat

**Trigger:** Google Sheets "Watch Rows" — new link prospect row added

**Flow:**

```
Module 1: Google Sheets "Watch Rows" → new prospect row
  Columns: first_name, email, website, dr, topic, personalization_note

Module 2: AI Personalization (Claude 4.6 Haiku)
  HTTP module → Anthropic API → generate personalized opening line:
    "I noticed your recent post on [topic] — [1-line personalized hook based on their content]"

Module 3: Mailshake — Create Lead
  Mailshake module → Create Lead in campaign "Link Outreach [Month]":
    email, first_name, fields: {website, dr, personalization}

Module 4: Mailshake — Add to Sequence
  Mailshake → Add Lead to Sequence:
    sequence_id: {{configured_sequence_id}}
    Sequence: Email 1 (day 0) → Follow-up 1 (day 4) → Follow-up 2 (day 9)

Module 5: Log
  Google Sheets → update row: status="In Sequence", mailshake_lead_id, added_at
```

**Nodes/Steps:** Watch Rows, HTTP (Claude), Create Lead, Add to Sequence, Update Row (5 modules)

**Cost:** Mailshake $59/mo; Claude Haiku tokens negligible

**Link:** https://www.make.com/en/integrations/mailshake

---

### 19. E-E-A-T Author Schema Auto-Injector (Jamstack Build Hook)

**Platform:** Make.com  
**Source URL:** https://www.make.com/en/integrations/github (verified); Schema.org Person: https://schema.org/Person  
**Category fit:** Tech SEO — E-E-A-T / schema  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Make.com Core $9/mo; GitHub free

**Trigger:** GitHub webhook on new article push to `content/posts/` directory

**Flow:**

```
Module 1: GitHub Webhook → new push to main branch
  Filter: changed files include path content/posts/**

Module 2: Parse Frontmatter
  HTTP module → GitHub API → GET raw file content
  Tools → JSON/YAML parse frontmatter: author_id, title, date, description

Module 3: Author Lookup
  Google Sheets (Author Registry) → lookup author by author_id:
    name, job_title, bio, linkedin_url, twitter_url, credentials, photo_url

Module 4: Generate Author JSON-LD
  Tools → Build JSON:
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "name": "{{name}}",
      "jobTitle": "{{job_title}}",
      "description": "{{bio}}",
      "sameAs": ["{{linkedin_url}}", "{{twitter_url}}"],
      "image": "{{photo_url}}"
    }

Module 5: Inject into MDX/HTML
  HTTP module → GitHub API → GET existing file content (base64)
  Tools → decode, inject <script type="application/ld+json"> into <head>
  HTTP module → GitHub API → PUT updated file (commit: "chore: inject author schema")

Module 6: Log
  Google Sheets → log: file_path, author, schema_injected_at
```

**Nodes/Steps:** Webhook, HTTP ×3, JSON Parse, Sheets Lookup, Build JSON, GitHub PUT, Sheets Write (9 modules)

**Cost:** Make.com Core $9/mo; GitHub free

**Link:** https://www.make.com/en/integrations/github

---

## Section 3 — Zapier (4 entries)

---

### 20. Outreach Email Sequence with Mailshake (Zapier variant)

**Platform:** Zapier  
**Source URL:** https://zapier.com/apps/mailshake/integrations (verified); https://zapier.com/apps/google-sheets/integrations/mailshake  
**Category fit:** Link SEO — outreach  
**Complexity:** Low  
**Estimated Setup Time:** 30–60 minutes  
**Cost:** Zapier Starter from $19.99/mo; Mailshake from $59/mo

**Trigger:** Google Sheets — New or Updated Row (prospect added or status changed to "Ready")

**Flow:**

```
Zap 1 — Add to Campaign:
  Trigger: Google Sheets → New Row in "Link Prospects" sheet
  Action 1: Filter — only if DR >= 40 and email is not empty
  Action 2: Mailshake → Add Recipient to Campaign
              campaign_id: {{link_outreach_campaign}}
              email: {{email}}, first_name: {{first_name}}
              custom_fields: website={{website}}, dr={{dr}}
  Action 3: Google Sheets → Update Row → set status="In Sequence"

Zap 2 — Alert on Reply Received:
  Trigger: Mailshake → New Reply (webhook)
  Action 1: Filter — reply_type == "positive" (interested)
  Action 2: Slack → Post Message to #link-building:
              "Reply from {{from_email}} (DR{{dr}}): {{reply_snippet}}"
  Action 3: Notion → Create task: "Follow up: {{from_email}}"
```

**Nodes/Steps:** 2 Zaps, total 8 actions

**Cost:** Zapier Starter $19.99/mo (2-step Zaps); Professional $49/mo for multi-step

**Link:** https://zapier.com/apps/google-sheets/integrations/mailshake

---

### 21. Sitemap Diff Alerter: GitHub Actions + Zapier

**Platform:** Zapier + GitHub Actions  
**Source URL:** https://zapier.com/apps/github/integrations (verified); GitHub Actions sitemap diff: https://github.com/marketplace/actions/sitemap-diff (slug placeholder — verify)  
**Category fit:** Tech SEO — monitoring  
**Complexity:** Low  
**Estimated Setup Time:** 1–2 hours  
**Cost:** Zapier Starter $19.99/mo; GitHub Actions free (2000 min/mo)

**Trigger:** GitHub Actions cron (daily) + Zapier webhook listener

**Flow:**

```
GitHub Actions Workflow (sitemap-diff.yml):
  schedule: cron('0 7 * * *')
  steps:
    1. Fetch current sitemap: curl https://site.com/sitemap.xml -o sitemap-today.xml
    2. Compare with cached sitemap (stored as artifact):
         python diff_sitemaps.py sitemap-yesterday.xml sitemap-today.xml → diff.json
    3. If diff.json has added/removed URLs:
         POST to Zapier webhook URL with diff payload

Zapier Zap — Process Sitemap Diff:
  Trigger: Webhooks by Zapier → Catch Hook
  Action 1: Formatter → parse JSON diff
  Action 2: Filter → only trigger if added_count > 0 OR removed_count > 0
  Action 3: Slack → post to #seo-monitoring:
              "Sitemap diff: +{{added_count}} new URLs, -{{removed_count}} removed URLs"
              List top 5 changes
  Action 4: Google Sheets → append diff row: date, added, removed, details
```

**Nodes/Steps:** GitHub Actions (3 steps) + Zapier Zap (4 actions)

**Cost:** GitHub Actions free; Zapier Starter $19.99/mo

**Link:** https://zapier.com/apps/github/integrations

---

### 22. Vercel Edge — Dynamic Meta-Tags for Programmatic SEO (Zapier trigger)

**Platform:** Zapier + Vercel  
**Source URL:** https://zapier.com/apps/vercel/integrations (verified); Vercel Edge Functions: https://vercel.com/docs/functions/edge-functions  
**Category fit:** Tech SEO — programmatic SEO  
**Complexity:** Medium  
**Estimated Setup Time:** 3–5 hours (requires Vercel edge function code)  
**Cost:** Vercel Pro from $20/mo; Zapier Starter $19.99/mo

**Trigger:** Zapier trigger on new product/entity added to database (Airtable or Sheets)

**Flow:**

```
Vercel Edge Function (middleware.ts):
  export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl
    if (pathname.startsWith('/products/')) {
      const slug = pathname.split('/')[2]
      // Fetch meta from KV store or DB edge query
      const meta = await kv.get(`meta:${slug}`)
      // Inject dynamic OG + meta tags via response headers or rewrite
      return NextResponse.rewrite(new URL(`/api/seo-render?slug=${slug}`, request.url))
    }
  }

Zapier Zap — Update KV on New Entity:
  Trigger: Airtable → New Record in "Products" table
  Action 1: Code by Zapier (JS) → build meta object:
              { title: "Buy {{name}} — Best Price", description: "...", og_image: "..." }
  Action 2: HTTP Request → Vercel KV API → PUT /kv/meta:{{slug}}
              body: {{meta_json}}
  Action 3: HTTP Request → Vercel → Deploy Hook → trigger re-cache
  Action 4: Google Sheets → log: slug, meta_title, deployed_at
```

**Nodes/Steps:** Vercel Edge Function (3 lines middleware) + Zapier Zap (4 actions)

**Cost:** Vercel Pro $20/mo; Zapier Starter $19.99/mo

**Link:** https://vercel.com/docs/functions/edge-functions + https://zapier.com/apps/vercel/integrations

---

### 23. AMP Validator → Google Sheet Tracker

**Platform:** Zapier  
**Source URL:** https://zapier.com/apps/google-sheets/integrations (verified); AMP Validator API: https://validator.ampproject.org/#url=  
**Category fit:** Tech SEO — AMP compliance  
**Complexity:** Low  
**Estimated Setup Time:** 1 hour  
**Cost:** Zapier Starter $19.99/mo; AMP Validator API free

**Trigger:** Weekly schedule in Zapier (Monday 08:30) OR Google Sheets row trigger

**Flow:**

```
Zap: AMP Validator Weekly Run
  Trigger: Schedule by Zapier → every Monday 08:30
  Action 1: Google Sheets → Get Rows from "AMP Pages" tab
              (list of AMP page URLs to validate)
  Action 2: Looping by Zapier → iterate over each URL
  Action 3: HTTP Request → GET https://validator.ampproject.org/v0/validate?url={{url}}
              returns: {status: "PASS"|"FAIL", errors: [...]}
  Action 4: Filter → only continue if status == "FAIL"
  Action 5: Google Sheets → Append Row to "AMP Errors" tab:
              url, error_count, error_details, checked_at
  Action 6: Slack → "AMP validation: {{url}} has {{error_count}} errors"
```

**Nodes/Steps:** Schedule, Sheets Read, Loop, HTTP Request, Filter, Sheets Append, Slack (7 actions)

**Cost:** Zapier Professional $49/mo (loops require multi-step); AMP API free

**Link:** https://zapier.com/apps/google-sheets/integrations

---

## Section 4 — Activepieces / Pipedream (3 entries)

---

### 24. GSC URL Inspection Batch → CSV Export

**Platform:** Activepieces  
**Source URL:** https://www.activepieces.com/pieces/google-search-console (slug placeholder — verify); GSC URL Inspection API: https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect  
**Category fit:** Tech SEO — crawl status monitoring  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Activepieces Cloud from $0 (free tier); GSC API free

**Trigger:** Weekly schedule OR on-demand via Activepieces UI

**Flow:**

```
Step 1: Schedule Trigger → weekly Monday 09:00
Step 2: Google Sheets → read "URL Inspection Queue" (list of priority URLs)
Step 3: Loop over each URL:
  Step 3a: HTTP Request → POST https://searchconsole.googleapis.com/v1/urlInspection/index:inspect
           body: { inspectionUrl: "{{url}}", siteUrl: "https://site.com/" }
           headers: Authorization: Bearer {{gsc_token}}
           returns: {indexStatusResult: {coverageState, crawledAs, googleCanonical, verdict, robotsTxtState, indexingState}}
  Step 3b: Code step → extract key fields:
           {url, verdict, coverage_state, last_crawl_time, indexing_state, robots_txt}
  Step 3c: Append to result array
Step 4: Code step → convert result array to CSV string
Step 5: Google Drive → Create File "gsc-url-inspection-{{date}}.csv"
Step 6: Slack → post with file link: "GSC URL inspection batch complete: {{count}} URLs"
```

**Nodes/Steps:** Schedule, Sheets, Loop (HTTP + Code) ×N, Code (CSV), Drive, Slack (7+ steps)

**Cost:** Activepieces free; GSC API free

**Link:** https://www.activepieces.com/pieces/google-search-console (slug placeholder — verify)

---

### 25. Lighthouse CI per-Commit Core Web Vitals Report

**Platform:** Activepieces + GitHub Actions  
**Source URL:** https://github.com/GoogleChrome/lighthouse-ci (verified); https://www.activepieces.com/pieces/github (slug placeholder — verify)  
**Category fit:** Tech SEO — Core Web Vitals / performance  
**Complexity:** Medium  
**Estimated Setup Time:** 3–4 hours  
**Cost:** GitHub Actions free tier (2000 min/mo); Activepieces free; LHCI server optional (Docker)

**Trigger:** GitHub commit push to main branch

**Flow:**

```
GitHub Actions Workflow (.github/workflows/lighthouse.yml):
  on: push, branches: [main]
  jobs:
    lighthouse:
      steps:
        1. Checkout code
        2. npm install -g @lhci/cli
        3. lhci autorun → runs Lighthouse against staging URL
           config: .lighthouserc.json → thresholds: performance>80, LCP<2500, CLS<0.1, FID<100
        4. Export JSON report to /tmp/lhci-report.json
        5. POST report to Activepieces webhook

Activepieces Flow:
  Step 1: Webhook → receive Lighthouse JSON report
  Step 2: Code step → parse key metrics:
           {performance, lcp, cls, fid, fcp, si, tbt, commit_sha, branch}
  Step 3: Google Sheets → append row to "Core Web Vitals History"
  Step 4: IF performance < 80 OR lcp > 2500:
           Slack → alert: "⚠️ Lighthouse score dropped to {{score}} on commit {{sha}}"
           GitHub API → create PR comment with metrics table
  Step 5: Else: Slack → green tick summary (optional)
```

**Nodes/Steps:** GitHub Actions (5 steps) + Activepieces (5 steps)

**Cost:** GitHub Actions free; LHCI server: Docker on VPS ~$5/mo

**Link:** https://github.com/GoogleChrome/lighthouse-ci

---

### 26. Pipedream: Semrush Rank Tracker → Spreadsheet → Anomaly Notification

**Platform:** Pipedream  
**Source URL:** https://pipedream.com/apps/semrush (verified); Semrush Position Tracking API: https://developer.semrush.com/api/v3/position-tracking/  
**Category fit:** Content SEO — rank tracking  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Pipedream free (100k events/mo); Semrush Pro from $119/mo

**Trigger:** Daily schedule, 08:00 (Pipedream cron)

**Flow:**

```
Step 1: Pipedream Cron Trigger → daily 08:00
Step 2: HTTP Request → Semrush Position Tracking API
        GET https://api.semrush.com/?type=tracking_position_all
        params: key={{api_key}}, project_id={{project}}, date=today
Step 3: Node.js Code step → parse response:
        extract [{keyword, position, prev_position, delta, url, volume}]
Step 4: Filter step → delta < -3 (significant drop)
Step 5: Pipedream → Google Sheets (built-in)
        Append all positions to "Daily Rank Log" sheet
Step 6: IF significant drops found:
        Slack → post per-drop alert: "{{keyword}}: pos {{prev}} → {{now}} (Δ{{delta}})"
        Notion → update "Rank Monitoring" database
Step 7: Weekly aggregate (on Mondays): run Code step → calculate 7-day trend per keyword
        Generate weekly digest email via SendGrid
```

**Nodes/Steps:** Cron, HTTP Request, Code, Filter, Google Sheets, IF, Slack, Notion, SendGrid (9 steps)

**Cost:** Pipedream free tier; Semrush API subscription required

**Link:** https://pipedream.com/apps/semrush

---

## Section 5 — Custom Scripts + GitHub Repos (7 entries)

---

### 27. 🇷🇺 Яндекс.Вебмастер Позиции Падение → Telegram Bot Алерт (Python cron)

**Platform:** Custom Python + cron  
**Source URL:** Yandex Webmaster API: https://yandex.ru/dev/webmaster/doc/dg/reference/host-query-history.html; python-telegram-bot: https://python-telegram-bot.org/  
**Category fit:** Tech SEO 🇷🇺 — rank monitoring  
**Complexity:** Low  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Free (Yandex Webmaster API free; Telegram Bot API free; Python cron on any VPS)

**Trigger:** Cron: `0 9 * * *` (daily 09:00)

**Flow:**

```python
# Script: yandex_position_alert.py
# Cron: 0 9 * * * python3 /opt/seo/yandex_position_alert.py

import requests, json, os
from datetime import date, timedelta
from telegram import Bot

YANDEX_TOKEN = os.environ["YANDEX_WEBMASTER_TOKEN"]
HOST_ID = os.environ["YANDEX_HOST_ID"]  # encoded host ID from API
TG_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
TG_CHAT_ID = os.environ["TELEGRAM_CHAT_ID"]
ALERT_THRESHOLD = 5  # position drop >= 5 → alert

def get_positions(date_str):
    url = f"https://api.webmaster.yandex.net/v4/user/{USER_ID}/hosts/{HOST_ID}/query-analytics/list"
    headers = {"Authorization": f"OAuth {YANDEX_TOKEN}"}
    payload = {"date_from": date_str, "date_to": date_str, "limit": 100}
    r = requests.post(url, headers=headers, json=payload)
    return r.json().get("queries", [])

today = get_positions(str(date.today()))
yesterday = get_positions(str(date.today() - timedelta(days=1)))

# Build dict: keyword → position
today_pos = {q["query_text"]: q["avg_position"] for q in today}
yesterday_pos = {q["query_text"]: q["avg_position"] for q in yesterday}

alerts = []
for kw, pos in today_pos.items():
    if kw in yesterday_pos:
        delta = pos - yesterday_pos[kw]
        if delta >= ALERT_THRESHOLD:
            alerts.append(f"📉 '{kw}': {yesterday_pos[kw]:.1f} → {pos:.1f} (−{delta:.1f})")

if alerts:
    bot = Bot(token=TG_TOKEN)
    msg = "🔔 Яндекс SEO Алерт — падение позиций:\n\n" + "\n".join(alerts[:10])
    bot.send_message(chat_id=TG_CHAT_ID, text=msg)
```

**Nodes/Steps:** cron → Python script → Yandex API → telegram-bot send_message

**Cost:** Free; VPS cost only (~$3–5/mo)

**Link:** https://yandex.ru/dev/webmaster/doc/dg/reference/host-query-history.html

---

### 28. 🇷🇺 Яндекс.Вордстат Парсинг → Кластеризация → Text.ru Уникальность

**Platform:** Custom Python + n8n (hybrid)  
**Source URL:** Яндекс.Вордстат API (direct): https://yandex.ru/dev/direct/doc/reports/wordstat.html; Text.ru API: https://text.ru/api-check  
**Category fit:** Content SEO 🇷🇺 — keyword research + uniqueness check  
**Complexity:** Medium  
**Estimated Setup Time:** 3–4 hours  
**Cost:** Яндекс.Директ API free (requires Яндекс.Директ account); Text.ru ~$0.001/1000 chars

**Trigger:** n8n webhook (new keyword seed entered) OR weekly cron

**Flow:**

```
Stage 1 — Вордстат парсинг (Python):
  Script: wordstat_parser.py
  1. Authenticate: Яндекс.Директ OAuth2 token
  2. POST https://api.direct.yandex.com/json/v5/keywordstatistics
     body: {params: {Keywords: [seed_keywords], Regions: [225]}}  # 225 = Россия
  3. Parse response: [{Keyword, Shows, Impressions_month}]
  4. Filter: Shows > 100
  5. Save raw CSV: wordstat_raw_{date}.csv

Stage 2 — Кластеризация (Python + Claude 4.6 Haiku):
  6. Load CSV into pandas DataFrame
  7. Batch 50 keywords → Claude 4.6 API → cluster by semantic group
     Prompt: "Сгруппируй эти ключевые слова по смысловым кластерам. Верни JSON."
  8. Save clustered CSV with cluster_id, cluster_name per keyword

Stage 3 — Text.ru уникальность (n8n или Python):
  9. For each AI-generated article draft:
     POST https://api.text.ru/post
     body: {userkey: API_KEY, text: article_text}
     returns: uid
  10. Poll GET https://api.text.ru/post?uid={uid}&userkey={key}
      until result_json.text_unique exists
  11. Flag articles with uniqueness < 90% for rewrite

Stage 4 — Output:
  12. Google Sheets → write clustered keyword table
  13. Telegram Bot → notify: "Парсинг завершён: N кластеров, N ключей"
```

**Nodes/Steps:** Python scripts (3) + n8n flow (4 nodes for Text.ru polling)

**Cost:** Яндекс API free; Text.ru ~$2–5/mo for content team volume; Claude Haiku minimal

**Link:** https://yandex.ru/dev/direct/doc/reports/wordstat.html

---

### 29. 🇷🇺 Яндекс.Бизнес Reviews Poller → Auto-Reply Workflow (Python)

**Platform:** Custom Python  
**Source URL:** Яндекс.Бизнес API (Организации): https://yandex.ru/dev/geosuggest/; Яндекс.Бизнес отзывы: https://yandex.ru/business (no public API — web scraping approach)  
**Category fit:** Local SEO 🇷🇺 — review management  
**Complexity:** Medium  
**Estimated Setup Time:** 3–5 hours  
**Cost:** Free (Яндекс.Карты API free tier; Python hosting ~$5/mo)

**Note:** Яндекс.Бизнес does not expose a public reviews API as of 2026. This flow uses the Яндекс.Организации API combined with a controlled headless browser (Playwright) for review polling. Official Яндекс.Бизнес reply functionality is accessed via web automation (terms-of-service permissible for own business management).

**Trigger:** Cron every 4 hours: `0 */4 * * *`

**Flow:**

```python
# Script: yabusiness_review_poller.py

import asyncio
from playwright.async_api import async_playwright
import anthropic, os, json, sqlite3

# 1. Authenticate to Яндекс.Бизнес via Playwright
# 2. Navigate to: https://business.yandex.ru/dashboard/reviews
# 3. Extract new reviews (since last_polled timestamp):
#    [{author, rating, text, date, review_id}]
# 4. Store in local SQLite: reviews.db (deduplicate by review_id)
# 5. For each new review:
#    If rating <= 3 (negative):
#       Claude 4.6 Haiku → generate empathetic response:
#         Prompt: "Ответь на негативный отзыв клиента официально и вежливо. 
#                  Отзыв: {text}. Не более 150 слов."
#       → Stage reply for human approval (write to Google Sheets "Pending Replies")
#       → Telegram alert to manager: "Новый негативный отзыв ⭐{rating}: {text[:100]}..."
#    If rating >= 4 (positive):
#       Claude 4.6 Haiku → generate warm thank-you reply
#       → Auto-post reply via Playwright (click Reply button → fill → submit)
#       → Log to SQLite: replied_at
# 6. Daily digest to Telegram: "Новых отзывов: N (позит: X, негат: Y)"
```

**Nodes/Steps:** cron → Playwright (poll) → SQLite (dedup) → Claude API → Playwright (reply) → Telegram

**Cost:** Claude Haiku ~$0.25/1M tokens; Playwright + VPS ~$5/mo; free Яндекс APIs

**Link:** https://yandex.ru/dev/geosuggest/ (slug placeholder — verify for reviews endpoint)

---

### 30. 🇷🇺 Rush Analytics Rank Export → Weekly Telegram Digest (Python)

**Platform:** Custom Python  
**Source URL:** Rush Analytics API: https://rush-analytics.ru/page/api; python-telegram-bot: https://python-telegram-bot.org/  
**Category fit:** Content SEO 🇷🇺 — rank tracking (Яндекс + Google)  
**Complexity:** Low  
**Estimated Setup Time:** 1–2 hours  
**Cost:** Rush Analytics from 1,490 ₽/mo; Telegram Bot API free

**Trigger:** Cron: `0 10 * * 1` (every Monday 10:00)

**Flow:**

```python
# Script: rush_analytics_digest.py
# Cron: 0 10 * * 1

import requests, os
from telegram import Bot

API_KEY = os.environ["RUSH_ANALYTICS_API_KEY"]
TG_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
TG_CHAT_ID = os.environ["SEO_TEAM_CHAT_ID"]
PROJECT_ID = os.environ["RUSH_PROJECT_ID"]

# 1. Fetch current week positions
r = requests.get(
    f"https://api.rush-analytics.ru/v1/project/{PROJECT_ID}/positions",
    headers={"Authorization": f"Bearer {API_KEY}"},
    params={"date": "today", "limit": 100}
)
positions = r.json()["data"]

# 2. Fetch previous week for delta
r_prev = requests.get(...)  # same, date=7 days ago
prev_positions = {p["keyword"]: p["position"] for p in r_prev.json()["data"]}

# 3. Calculate top movers
movers_up = [(p["keyword"], prev_positions.get(p["keyword"],50) - p["position"])
             for p in positions if (prev_positions.get(p["keyword"],50) - p["position"]) > 3]
movers_up.sort(key=lambda x: x[1], reverse=True)

# 4. Build digest message
lines = ["📊 Еженедельный отчёт Rush Analytics\n"]
lines += [f"🟢 {kw}: +{delta}" for kw, delta in movers_up[:5]]
lines += ["..."]  # add drops similarly

bot = Bot(token=TG_TOKEN)
bot.send_message(chat_id=TG_CHAT_ID, text="\n".join(lines))
```

**Nodes/Steps:** cron → Python (Rush API) → Python (diff) → Telegram

**Cost:** Rush Analytics from 1,490 ₽/mo; hosting free/minimal

**Link:** https://rush-analytics.ru/page/api

---

### 31. 🇷🇺 2ГИС Listing Sync Across 50+ Branches (n8n + 2GIS API)

**Platform:** n8n  
**Source URL:** 2GIS API Справочника: https://api.2gis.com/doc/reference (slug placeholder — verify); 2GIS Partner API: https://partner.api.2gis.com/  
**Category fit:** Local SEO 🇷🇺 — multi-location listing management  
**Complexity:** High  
**Estimated Setup Time:** 5–8 hours  
**Cost:** 2GIS Partner API pricing varies (contact sales); n8n self-hosted free

**Trigger:** Weekly schedule OR on Google Sheets update (branch data changed)

**Flow:**

```
[1] Schedule Trigger → weekly Monday 07:00
[2] Google Sheets → read "Branch Registry" tab:
    columns: branch_id, name, address, phone, hours_weekday, hours_weekend, 2gis_object_id, last_synced

[3] For each branch (batch of 10 via SplitInBatches):
    [3a] HTTP Request → 2GIS Partner API → GET /branches/{2gis_object_id}
         returns current 2GIS data: name, address, phone, working_hours
    [3b] Code node → compare with Google Sheets canonical data:
         flag fields that differ: name_mismatch, phone_mismatch, hours_mismatch
    [3c] IF mismatches found:
         HTTP Request → 2GIS Partner API → PATCH /branches/{id}
         body: {name, phone, address, working_hours} (only changed fields)
    [3d] Log result: {branch_id, fields_updated, status}

[4] Aggregate results across all branches
[5] Code node → build summary: N branches synced, N had updates, N errors
[6] Google Sheets → update "Last Synced" column for each branch
[7] Telegram → post to #local-seo:
    "2ГИС синхронизация: {{total}} точек, обновлено {{updated}}, ошибок {{errors}}"
```

**Nodes/Steps:** Schedule, Sheets, SplitInBatches, HTTP Request ×2, Code, IF, Sheets Update, Telegram (9+ nodes)

**Cost:** 2GIS Partner API (contact 2GIS); n8n free

**Link:** https://partner.api.2gis.com/ (slug placeholder — verify)

---

### 32. 🌍 GSC URL Inspection Batch → CSV (Python script)

**Platform:** Custom Python  
**Source URL:** GSC URL Inspection API: https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect; google-search-console Python client: https://github.com/googleapis/google-api-python-client  
**Category fit:** Tech SEO 🌍 — indexation monitoring  
**Complexity:** Medium  
**Estimated Setup Time:** 2–3 hours  
**Cost:** Free

**Trigger:** Cron weekly OR CLI: `python gsc_url_inspection.py --file urls.txt`

**Flow:**

```python
# Script: gsc_url_inspection.py
# Usage: python gsc_url_inspection.py --file urls.txt --site https://site.com/

from googleapiclient.discovery import build
from google.oauth2 import service_account
import csv, sys, time

SCOPES = ['https://www.googleapis.com/auth/webmasters.readonly']
creds = service_account.Credentials.from_service_account_file('service-account.json', scopes=SCOPES)
service = build('searchconsole', 'v1', credentials=creds)

with open('urls.txt') as f:
    urls = [line.strip() for line in f]

results = []
for url in urls:
    resp = service.urlInspection().index().inspect(body={
        'inspectionUrl': url,
        'siteUrl': 'https://site.com/'
    }).execute()
    r = resp['inspectionResult']
    results.append({
        'url': url,
        'verdict': r['indexStatusResult']['verdict'],
        'coverage': r['indexStatusResult']['coverageState'],
        'crawled_as': r['indexStatusResult'].get('crawledAs', ''),
        'last_crawl': r['indexStatusResult'].get('lastCrawlTime', ''),
        'canonical': r['indexStatusResult'].get('googleCanonical', ''),
        'robots': r['indexStatusResult'].get('robotsTxtState', ''),
    })
    time.sleep(0.5)  # 2 req/sec limit

with open('gsc_inspection_output.csv', 'w', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=results[0].keys())
    writer.writeheader()
    writer.writerows(results)
print(f"Done: {len(results)} URLs inspected → gsc_inspection_output.csv")
```

**Nodes/Steps:** CLI → Google API auth → loop URL inspection → CSV write

**Cost:** Free

**Link:** https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect

---

## 🇷🇺 Russian-Market Playbooks (dedicated)

The following 5+ playbooks are specifically designed for the Russian SEO ecosystem — Яндекс tools, Russian-market rank trackers, and RU local directories.

| # | Name | Tool | Category | See Section |
|---|------|------|----------|-------------|
| RU-1 | Яндекс.Вебмастер Позиции Падение → Telegram | Python cron | Tech SEO | Section 5, #27 |
| RU-2 | Яндекс.Вордстат Парсинг → Кластер → Text.ru | Python + n8n | Content SEO | Section 5, #28 |
| RU-3 | Яндекс.Бизнес Reviews Poller → Auto-Reply | Python + Playwright | Local SEO | Section 5, #29 |
| RU-4 | Rush Analytics Rank Export → Telegram Digest | Python cron | Content SEO | Section 5, #30 |
| RU-5 | 2ГИС Listing Sync 50+ Branches | n8n | Local SEO | Section 5, #31 |
| RU-6 | Bright Data MCP: Яндекс + Google SERP unified | n8n | SERP Monitor | See reference flow [12] |

### Russian-Market Tool Notes

**Яндекс.Вебмастер API**
- Endpoint: `https://api.webmaster.yandex.net/v4/`
- Auth: OAuth2 (app registered at oauth.yandex.ru)
- Key endpoints: `/hosts/{id}/query-analytics/list` (positions), `/hosts/{id}/recrawl/queue` (indexing)
- Rate limit: 10 req/sec, 1000 req/day for crawl queue

**Rush Analytics**
- Russian rank tracker with deep Яндекс support (Яндекс, Яндекс.Карты, Google RU)
- API: `https://api.rush-analytics.ru/v1/`
- Pricing: from 1,490 ₽/mo (~$16); API access included in all plans
- Supports: Яндекс Mobile, Яндекс.Образы, Google Mobile, geo-specific rank tracking

**Serpstat (RU/UA market leader)**
- Strong Яндекс keyword database, CIS market focus
- API: `https://api.serpstat.com/v4/`
- Keyword research, site audit, rank tracking, backlink analysis
- Pricing: from $59/mo; API access from Professional plan

**Text.ru**
- Uniqueness API: `https://api.text.ru/post` (async check)
- Returns: `text_unique` (0–100%), `spam`, `water` scores
- Cost: ~100 000 знаков = $0.10; prepaid balance system
- Essential for Яндекс SEO — Яндекс penalizes non-unique content aggressively

---

## 🌍 Global-Market Playbooks (dedicated)

| # | Name | Tool | Category | See Section |
|---|------|------|----------|-------------|
| GL-1 | Keyword Gap: Ahrefs + Semrush → Merged Sheet | n8n | Content SEO | Section 1, #4 |
| GL-2 | Backlink Monitor: Ahrefs → Slack on Lost Link | n8n | Link SEO | Section 1, #8 |
| GL-3 | Link Prospecting: Ahrefs → DR>40 → Pitchbox | n8n | Link SEO | Section 1, #9 |
| GL-4 | Claude 4.6 Brief → SurferSEO → Notion Queue | n8n | Content SEO | Section 1, #6 |
| GL-5 | BrightLocal Citation Audit Monthly | Make.com | Local SEO | Section 2, #16 |
| GL-6 | Featured-Snippet: AnswerThePublic + SurferSEO | n8n | Content SEO | Section 1, #14 |
| GL-7 | GSC URL Inspection Batch → CSV (Python) | Python | Tech SEO | Section 5, #32 |
| GL-8 | Semrush Rank Tracker → Pipedream Digest | Pipedream | Content SEO | Section 4, #26 |

### Global Tool API Quick Reference

**Ahrefs API v3**
- Base: `https://api.ahrefs.com/v3/`
- Key endpoints: `/site-explorer/backlinks`, `/site-explorer/organic-keywords`, `/site-explorer/competitors`
- Auth: Bearer token
- Pricing: API access from $99/mo (Standard plan)

**Semrush API**
- Base: `https://api.semrush.com/`
- Key endpoints: keyword_gap, position tracking, backlink analytics, domain analytics
- Pricing: API units included in Pro ($119/mo) and above

**SurferSEO API**
- Base: `https://api.surferseo.com/`
- Key endpoints: `/content-editors` (create/score), `/serp-analyzer`
- Pricing: API access on Scale plan ($219/mo)
- Use case: NLP term suggestions, content score, SERP structure analysis

**Pitchbox API**
- Base: `https://api.pitchbox.com/v2/`
- Key endpoints: `/opportunities/import`, `/campaigns`, `/sequences`
- Pricing: from $195/mo; API access included

**BrightLocal API**
- Base: `https://tools.brightlocal.com/seo-tools/api/v4/`
- Key endpoints: `/lscu/search` (citation check), `/rank-checker`, `/reputation-manager`
- Pricing: from $29/mo; API access from Core plan

---

## Appendix: Stats

### Template Count by Section

| Section | Platform | Count |
|---------|----------|-------|
| 1 | n8n | 14 |
| 2 | Make.com | 5 |
| 3 | Zapier | 4 |
| 4 | Activepieces / Pipedream | 3 |
| 5 | Custom Scripts | 6 |
| **Total** | | **32** |

### Template Count by SEO Subdirection

| Subdirection | Count |
|---|---|
| Tech SEO (audit + monitoring) | 11 |
| Content SEO (keywords + optimization) | 12 |
| Link SEO (donors + outreach) | 5 |
| Local SEO | 4 |
| **Total** | **32** |

### Russian-Market vs. Global Split

| Market Focus | Count |
|---|---|
| 🇷🇺 Russian-market dedicated | 6 |
| 🌍 Global-market dedicated | 8 |
| Both / agnostic | 18 |

### URL Verification Status

| Status | Count |
|---|---|
| Verified (live URL confirmed) | 14 |
| Slug placeholder — verify | 18 |

### Cost Distribution

| Monthly Cost | Templates |
|---|---|
| Free ($0) | 8 |
| $0–$30 | 6 |
| $30–$100 | 7 |
| $100–$300 | 8 |
| $300+ | 3 |

### AI Model Usage in Templates

| Model | Used In |
|---|---|
| Claude 4.6 Haiku | #2, #7, #12, #13, #27, #29, #18 |
| Claude 4.6 Sonnet | #5, #6, #10, #11, #14 |
| GPT-5.x (via n8n OpenAI node) | #1 (optional), #4 (optional) |
| OpenAI text-embedding-3-large | #11 |
| Google Gemini (Bright Data integration) | Reference [12] |

---

*Sources: n8n.io workflow library, Make.com integration catalog, Zapier app directory, Activepieces pieces registry, Pipedream app hub, Яндекс.Вебмастер API docs, Rush Analytics API docs, Text.ru API docs, Ahrefs API v3 docs, Semrush Developer Portal, SurferSEO API docs, BrightLocal API docs, Pitchbox API docs, LocalFalcon API docs, Google Search Console API, Google Indexing API, Lighthouse CI GitHub. Verified April 2026.*
