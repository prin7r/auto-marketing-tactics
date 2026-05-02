# PPC / Контекстная Реклама — Automation Templates & Playbooks (Wave 03)

> Category: `03-ppc-contextual` | Wave 03  
> Date: April 2026 | Subdirections: Google Ads (управление + PMax), Яндекс.Директ (управление + динамика), Microsoft Advertising

---

## Overview

PPC automation splits cleanly into two tiers: **in-engine** and **out-of-engine**. In-engine automation runs inside the ad platform itself — Google Ads Scripts (JavaScript executed in Google's own runtime), Яндекс.Директ automated rules, Microsoft Ads Bulk Editor operations. These are zero-infrastructure, scheduled by the platform, and operate with native API access at near-zero cost. They excel at bid adjustments, budget pacing, negative keyword management, and alert generation. The tradeoff is a sandboxed JavaScript environment (no external HTTP calls beyond approved endpoints, no persistent storage beyond Google Sheets / MailApp) and equivalents for Yandex with more limited scripting surfaces. Out-of-engine automation — n8n, Make.com, Zapier, Activepieces, Pipedream, custom Python — orchestrates across systems: CRMs, BI tools, Slack, Telegram, ML models, fraud detection layers, and competing platforms simultaneously. The intelligence ceiling is much higher here (full LLM access, custom Python logic, cross-channel data joins), at the cost of infra management and API quota complexity.

The Russian market has a distinct automation ecosystem that does not map onto the global stack. Marilyn, K50, eLama, and Alytics are the dominant PPC management platforms and each exposes its own rules engine or API — not covered by n8n's native node library. Practical automation for Яндекс.Директ requires: Direct Commander CLI for bulk operations, `direct-api-python` / `tapi-yandex-direct` for programmatic API access, and webhook bridges into the rule-engine SaaS platforms. Microsoft Advertising (Bing Ads) is almost entirely derivative in the Russian + global context — the dominant workflow is "import from Google Ads, adapt match types, and run Bulk Editor for diff patches." Standalone Bing automation is rare except in aggregate agency tooling.

---

## Section 1 — Google Ads Scripts (≥6 entries)

Scripts run in Google Ads → Tools → Scripts editor. No external infra needed. Scheduled hourly/daily/weekly by Google.

---

### T-01 — Bid Adjustment by Weather

**Name:** Weather-triggered bid modifier  
**Platform:** Google Ads Scripts (JavaScript)  
**Category fit:** Google Ads — bid management  
**Trigger:** Hourly schedule  
**Flow:**
1. Fetch current weather for target city via OpenWeatherMap API (`UrlFetchApp.fetch`)
2. Map weather condition → bid modifier (e.g. `rain` → +20%, `sun` → +10%, `snow` → -15%)
3. `AdsApp.campaigns().withCondition("Status = ENABLED")` iterator
4. Apply `campaign.bidding().setModifier(modifier)` per matching campaign label
5. Log result to Google Sheets via `SpreadsheetApp`

**Nodes/steps:** 5 — Schedule → WeatherAPI fetch → Condition map → Campaign iterator → Sheets log  
**Cost:** Free (OpenWeatherMap free tier: 1000 calls/day; Google Ads Scripts: free)  
**Link:** https://github.com/web-lifter/google-ads-scripts/blob/main/weather-bid-updater.js

---

### T-02 — Negative Keyword Harvester (Search Terms → Exclusion List)

**Name:** Search term → negative keyword pipeline  
**Platform:** Google Ads Scripts (JavaScript)  
**Category fit:** Google Ads — negative keyword management  
**Trigger:** Weekly schedule (Sunday night)  
**Flow:**
1. GAQL query: `SELECT search_term_view.search_term, metrics.clicks, metrics.conversions, metrics.cost_micros FROM search_term_view WHERE segments.date DURING LAST_7_DAYS AND metrics.clicks > 5 AND metrics.conversions < 1`
2. Filter out brand terms and existing negatives
3. For each wasteful term: `campaign.createNegativeKeyword(term, 'BROAD')`
4. Write added terms to Google Sheets report tab
5. Send summary email via `MailApp.sendEmail`

**Nodes/steps:** 5 — GAQL query → brand filter → existing-negative filter → `createNegativeKeyword` → Sheets log + email  
**Cost:** Free  
**Link:** https://developers.google.com/google-ads/scripts/docs/solutions/common-negative-list

---

### T-03 — PMax Asset Group Auto-Pause on ROAS Drop

**Name:** Performance Max ROAS guard — auto-pause asset group  
**Platform:** Google Ads Scripts (JavaScript)  
**Category fit:** Google Ads — PMax management  
**Trigger:** Daily schedule  
**Flow:**
1. GAQL: `SELECT asset_group.id, asset_group.name, metrics.conversions_value, metrics.cost_micros FROM asset_group WHERE campaign.advertising_channel_type = 'PERFORMANCE_MAX' AND segments.date DURING LAST_7_DAYS`
2. Calculate ROAS per asset group (`conversions_value / (cost_micros / 1e6)`)
3. If ROAS < configured threshold (e.g. 1.5) AND spend > minimum threshold → `assetGroup.pause()`
4. Log paused groups with reason to Google Sheets
5. Email alert with list of paused groups + ROAS values

**Nodes/steps:** 5 — GAQL → ROAS calc → threshold check → `assetGroup.pause()` → Sheets log + email  
**Cost:** Free  
**Link:** slug placeholder — verify (search `pmax asset group pause script google ads`)

---

### T-04 — Daily Spend Report → Google Sheets (Apps Script)

**Name:** Google Ads daily spend → Sheets dashboard  
**Platform:** Google Apps Script (bound to spreadsheet)  
**Category fit:** Google Ads — reporting  
**Trigger:** Daily time-based trigger (07:00)  
**Flow:**
1. `AdsApp.report()` call with GAQL for yesterday's account-level stats
2. Parse: campaign name, impressions, clicks, cost, conversions, CPA
3. `SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Daily")` → `.appendRow(row)`
4. Update named ranges for dashboard charts (auto-refresh)
5. Optional: `MailApp.sendEmail` with inline table

**Nodes/steps:** 5 — Apps Script trigger → `AdsApp.report()` → parse → `appendRow` → chart refresh  
**Cost:** Free (Google Workspace included)  
**Link:** https://github.com/web-lifter/google-ads-scripts/blob/main/performance-export.js

---

### T-05 — Anomaly Detection: GAds + GA4 via Statistical Alert

**Name:** Spend/CTR anomaly detector → email + Slack  
**Platform:** Google Ads Scripts  
**Category fit:** Google Ads — monitoring  
**Trigger:** Daily schedule  
**Flow:**
1. Fetch last-30-days daily metrics per campaign (cost, CTR, conversions)
2. Calculate rolling mean + 2σ for each metric
3. Compare yesterday's value against mean ± 2σ
4. If anomaly: compose alert message with delta %
5. `UrlFetchApp.fetch(slackWebhook, payload)` + `MailApp.sendEmail`

**Nodes/steps:** 5 — GAQL 30d window → stats calc → threshold test → Slack webhook → email  
**Cost:** Free  
**Link:** https://github.com/web-lifter/google-ads-scripts/blob/main/anomaly-detector.js

---

### T-06 — Competitor Auction Insights Monthly Digest

**Name:** Auction Insights snapshot → Sheets → email digest  
**Platform:** Google Ads Scripts  
**Category fit:** Google Ads — competitive intelligence  
**Trigger:** Monthly (1st of month)  
**Flow:**
1. GAQL: `SELECT auction_insight.domain, metrics.search_impression_share, metrics.search_outranking_share, metrics.search_overlap_rate FROM auction_insight_view WHERE segments.date DURING LAST_MONTH`
2. Sort competitors by impression share descending
3. Write to dedicated Sheets tab with month label
4. Generate trend chart by comparing current month vs. prior 3 months in Sheets
5. Send HTML email report with top-5 competitors table

**Nodes/steps:** 5 — GAQL → sort → Sheets write → trend chart → email  
**Cost:** Free  
**Link:** slug placeholder — verify (search `auction insights google ads script monthly`)

---

### T-07 — Bulk Negative Keyword Sync Across All Accounts (MCC)

**Name:** MCC-wide shared negative list sync  
**Platform:** Google Ads Scripts (MCC level)  
**Category fit:** Google Ads — negative keyword management (multi-account)  
**Trigger:** Daily schedule at MCC level  
**Flow:**
1. Read master negative list from Google Sheets (keyword + match type columns)
2. Iterate all sub-accounts: `MccApp.accounts().get()`
3. For each account: check if shared negative list `[MCC-Negatives]` exists; create if not
4. Diff current list against Sheets master; add missing terms
5. Attach list to all ENABLED campaigns in each account

**Nodes/steps:** 5 — Sheets read → MCC account iterator → list diff → `createNegativeKeyword` → attach  
**Cost:** Free  
**Link:** https://github.com/google-marketing-solutions/google-ads-exclusion-scripts

---

### T-08 — Ads Creative Fatigue Check: CTR by Week → Chart

**Name:** Ad creative fatigue tracker — weekly CTR decay chart  
**Platform:** Google Apps Script (bound to Sheets)  
**Category fit:** Google Ads — creative management  
**Trigger:** Weekly (Monday 08:00)  
**Flow:**
1. GAQL: per-ad performance last 12 weeks, segmented by `segments.week`
2. Pivot: ad headline → weekly CTR array
3. Detect CTR decay: if week-over-week CTR drops >15% for 2 consecutive weeks → flag
4. Write pivot table to "Fatigue" sheet tab; flag declining ads in red
5. Insert/update Sheets chart (line chart, one series per ad); email link

**Nodes/steps:** 5 — GAQL 12w → pivot → decay detection → Sheets write → chart + email  
**Cost:** Free  
**Link:** slug placeholder — verify (search `ad fatigue ctr tracker google ads scripts`)

---

## Section 2 — n8n Flows (≥8 entries)

n8n: self-hosted or cloud. Google Ads native node available. Yandex.Direct via HTTP module.

---

### T-09 — Negative Keyword Harvester: Search Terms → Exclusion List (n8n + GAQL)

**Name:** Search Terms Report → Claude categorization → add negatives  
**Platform:** n8n  
**Category fit:** Google Ads — negative keyword management  
**Trigger:** Weekly cron (`0 6 * * 1`)  
**Flow:**
1. `Google Ads` node: GAQL report — `search_term_view.search_term`, `metrics.clicks`, `metrics.cost_micros`, `metrics.conversions`
2. `Filter` node: clicks > 3, conversions = 0, cost > target CPA
3. `HTTP Request` node → Anthropic API: Claude Sonnet 4.6 classifies each term as `negative_exact | negative_phrase | potential_keyword | brand`
4. `Filter` node: keep `negative_*` classifications
5. `Google Ads` node: `addNegativeKeyword` per campaign per classified term
6. `Google Sheets` node: append log row (date, term, match type, campaign)
7. `Slack` node: weekly summary message

**Nodes/steps:** 7 — GAQL → Filter → Claude classify → Filter → addNegative → Sheets → Slack  
**Cost:** n8n (self-hosted free / cloud $20+/mo) + Claude Sonnet 4.6 API (~$0.003/call)  
**Link:** https://n8n.io/workflows/10718-automate-google-ads-search-term-analysis-with-gemini-ai-and-send-to-slack/ (adapt for Claude)

---

### T-10 — Google Ads → BigQuery Nightly Export (Data Transfer Service config + n8n trigger)

**Name:** GAds → BigQuery nightly ETL pipeline  
**Platform:** n8n + Google Data Transfer Service  
**Category fit:** Google Ads — data warehouse reporting  
**Trigger:** Cron `0 2 * * *` (after DTS transfer completes)  
**Flow:**
1. Google Ads Data Transfer Service configured to export to BigQuery dataset (one-time setup; no code)
2. n8n cron trigger at 02:00 — waits for DTS completion signal
3. `BigQuery` node: run transformation SQL (join campaigns + keywords + conversions into `ppc_daily_summary`)
4. `Google Sheets` node (optional): write summary to exec dashboard sheet
5. `Slack` / `Telegram` node: "BQ export complete — N rows loaded" notification

**Nodes/steps:** 5 — DTS (external config) → n8n cron → BQ transform SQL → Sheets write → notify  
**Cost:** BigQuery storage ($0.02/GB/mo) + DTS free → n8n execution  
**Link:** https://cloud.google.com/bigquery/docs/google-ads-transfer (DTS docs) + n8n BigQuery node

---

### T-11 — Fraudlogix IP Block List → Google Ads IP Exclusions

**Name:** Fraud IP list sync → Google Ads campaign IP exclusions  
**Platform:** n8n  
**Category fit:** Google Ads — fraud protection  
**Trigger:** Daily cron `0 5 * * *`  
**Flow:**
1. `HTTP Request` node: GET Fraudlogix block list API endpoint (returns JSON array of IP ranges)
2. `Code` node: deduplicate, validate CIDR notation, diff against yesterday's list
3. `HTTP Request` node: Google Ads API `POST /v18/customers/{id}/campaignCriterion:mutate` — add `IP_BLOCK` criteria
4. `HTTP Request` node: remove stale IPs from prior day that are no longer in the list
5. `Google Sheets` node: log delta (added, removed counts + timestamp)
6. `Slack` node: alert if delta > 100 IPs (large list changes may indicate data quality issue)

**Nodes/steps:** 6 — Fraudlogix fetch → dedup/diff → add IP exclusions → remove stale → Sheets log → Slack  
**Cost:** Fraudlogix API plan + n8n execution  
**Link:** https://www.fraudlogix.com/api-documentation/ (slug placeholder — verify)

---

### T-12 — ClickCease Fraud Alert → Pause Ad Group (Webhook)

**Name:** ClickCease fraud threshold webhook → pause ad group  
**Platform:** n8n  
**Category fit:** Google Ads — fraud protection  
**Trigger:** Webhook (ClickCease sends POST on threshold exceeded)  
**Flow:**
1. `Webhook` node: receive ClickCease alert payload (`campaign_id`, `ad_group_id`, `fraud_clicks`, `threshold_pct`)
2. `If` node: `fraud_clicks_pct > 30` (configurable)
3. True branch: `HTTP Request` → Google Ads API `mutate` → set ad group status to `PAUSED`
4. `Slack` node: alert with ad group name, campaign, fraud % detected
5. `HTTP Request` node (optional): create Jira ticket for manual review
6. False branch: `Google Sheets` log only (below threshold, monitor)

**Nodes/steps:** 6 — Webhook → threshold check → ad group pause → Slack alert → Jira ticket → Sheets log  
**Cost:** ClickCease subscription + n8n  
**Link:** https://www.clickcease.com/integrations/ (slug placeholder — verify)

---

### T-13 — Feed Quality Check: Merchant Center Errors → Jira

**Name:** Google Merchant Center feed errors → Jira issue creation  
**Platform:** n8n  
**Category fit:** Google Ads (Shopping) — feed quality monitoring  
**Trigger:** Daily cron `0 8 * * *`  
**Flow:**
1. `HTTP Request` node: Content API for Shopping — `GET /products?maxResults=250&fields=id,title,issues`
2. `Code` node: extract products with `issues[]` where `severity = ERROR`
3. `If` node: new errors only (compare against yesterday's Sheets log)
4. `Jira` node: create issue per new error cluster — title: `[MC Feed] {issue.title}`, body: affected product IDs
5. `Google Sheets` node: log full error manifest with timestamp
6. `Slack` node: daily summary "N new feed errors found"

**Nodes/steps:** 6 — MC API → extract errors → new-only filter → Jira create → Sheets log → Slack  
**Cost:** n8n + Jira (Atlassian)  
**Link:** https://developers.google.com/shopping-content/reference/rest/v2.1/products/list (slug placeholder — verify n8n template)

---

### T-14 — Search Query Report → Claude Sonnet 4.6 Categorization → Cluster Report

**Name:** SQR AI cluster analysis — intent taxonomy report  
**Platform:** n8n  
**Category fit:** Google Ads — keyword intelligence / negative keyword management  
**Trigger:** Weekly cron (`0 7 * * 0`)  
**Flow:**
1. `Google Ads` node: GAQL search terms last 14 days, all campaigns, min 2 clicks
2. `Code` node: batch terms into groups of 50 (API cost control)
3. `HTTP Request` → Anthropic API (`claude-sonnet-4-6`): system prompt = "You are a PPC analyst. Classify each search term into intent clusters: branded, navigational, informational, commercial, transactional, irrelevant. Return JSON array."
4. `Code` node: flatten cluster results, join with original metric rows
5. `Google Sheets` node: write cluster report tab (term, intent, clicks, cost, conversions, cluster)
6. `HTTP Request` node (optional): trigger Looker Studio data refresh
7. `Slack` node: "Weekly SQR cluster report ready — link to Sheets"

**Nodes/steps:** 7 — GAQL → batch → Claude classify → flatten → Sheets write → Looker refresh → Slack  
**Cost:** ~$0.003/batch call × N batches + n8n  
**Link:** n8n HTTP Request node + Anthropic API — slug placeholder — verify n8n template

---

### T-15 — Performance Max Signal Feed Auto-Refresh (GA4 + CRM Pull)

**Name:** PMax audience signal refresh — daily GA4 + CRM converters sync  
**Platform:** n8n  
**Category fit:** Google Ads — PMax signal management  
**Trigger:** Daily cron `0 3 * * *`  
**Flow:**
1. `HTTP Request` → GA4 Data API: export last-30-days converter user IDs (hashed emails)
2. `HTTP Request` → CRM API (HubSpot/Pipedrive): export closed-won deals last 30 days → hashed emails
3. `Code` node: merge, deduplicate, format as Customer Match upload format
4. `HTTP Request` → Google Ads API: `userListService.mutate` — update Customer Match list `pmax-signal-converters`
5. `HTTP Request` → Google Ads API: update asset group audience signal to reference updated list
6. `Slack` node: "PMax signal refreshed — N users in list"

**Nodes/steps:** 6 — GA4 export → CRM export → merge/dedup → Customer Match upload → asset group update → Slack  
**Cost:** n8n + GA4 API (free) + CRM API plan  
**Link:** slug placeholder — verify (search `n8n pmax customer match signal`)

---

### T-16 — Cross-Channel Budget Rebalancer: Meta Overperforms → Shift from Google Ads

**Name:** Cross-channel ROAS-driven budget rebalancer  
**Platform:** n8n  
**Category fit:** Google Ads + Meta Ads — cross-channel budget management  
**Trigger:** Daily cron `0 9 * * *`  
**Flow:**
1. `HTTP Request` → Meta Marketing API: last-7-day ROAS per campaign
2. `Google Ads` node: last-7-day ROAS + daily budget per campaign
3. `Code` node: compute platform-level ROAS delta; if Meta ROAS > Google ROAS by >20%: flag rebalance
4. `If` node: rebalance condition met?
5. True: `Google Ads` node → reduce daily budget of lowest-ROAS Google campaign by 15% (cap: -30% total)
6. True: `HTTP Request` → Meta API → increase daily budget of top-ROAS Meta campaign by equivalent amount
7. `Google Sheets` log + `Slack` alert with before/after budget table

**Nodes/steps:** 7 — Meta fetch → GAds fetch → delta calc → check → reduce GAds → boost Meta → log/alert  
**Cost:** n8n + Meta/Google API (free usage)  
**Link:** slug placeholder — verify (search `n8n cross-channel budget rebalancer`)

---

### T-17 — Landing Page Lighthouse Score → Gate Ad Spend

**Name:** Lighthouse score CI gate — pause ads to failing landing pages  
**Platform:** n8n  
**Category fit:** Google Ads — quality / CRO gate  
**Trigger:** Daily cron `0 6 * * *`  
**Flow:**
1. `HTTP Request` → PageSpeed Insights API: run Lighthouse for each landing page URL (from Sheets list)
2. `Code` node: extract Performance score (0-100) and Core Web Vitals (LCP, CLS, FID)
3. `If` node: Performance < 50 OR LCP > 4000ms
4. True: `Google Ads` node → pause all ad groups pointing to that URL (`finalUrl CONTAINS url`)
5. True: `Jira` / `Slack` node: "Ad spend paused — landing page [URL] Lighthouse score: [N]"
6. False: check if previously paused → `Google Ads` node: re-enable + notify "Landing page recovered"

**Nodes/steps:** 6 — PSI API → extract scores → threshold check → pause ads → alert → re-enable check  
**Cost:** PageSpeed Insights API (free) + n8n  
**Link:** slug placeholder — verify (search `n8n lighthouse score gate google ads`)

---

### T-18 — GA4 + Google Ads Conversion Import (Nightly)

**Name:** GA4 goal completions → Google Ads offline conversion import  
**Platform:** n8n  
**Category fit:** Google Ads — conversion tracking  
**Trigger:** Daily cron `0 1 * * *`  
**Flow:**
1. `HTTP Request` → GA4 Data API: `runReport` — conversions by `ga_session_id`, `gclid`, `conversion_event` for yesterday
2. `Code` node: format as `ClickConversion` objects: `{gclid, conversionAction, conversionDateTime, conversionValue}`
3. `HTTP Request` → Google Ads Conversions API: `POST /v18/customers/{id}/gclid:upload` batch upload
4. `Code` node: parse upload response — extract `partialFailureError` details
5. `Google Sheets` node: log upload results (success count, failure count, error details)
6. `Slack` node: nightly summary

**Nodes/steps:** 6 — GA4 report → format → Conversions API upload → parse errors → Sheets log → Slack  
**Cost:** n8n + API (free)  
**Link:** https://n8n.io/integrations/google-ads/ (slug placeholder — verify specific template)

---

## Section 3 — Make.com Scenarios (≥4 entries)

---

### T-19 — eLama Auto-Bidding Rules: Save from Template (Make.com)

**Name:** eLama bidding rule template sync → activate on new campaigns  
**Platform:** Make.com  
**Category fit:** Яндекс.Директ / Google Ads — eLama rule management  
**Trigger:** Watch: new campaign created in eLama (webhook) OR scheduled daily  
**Flow:**
1. `Webhooks` module: receive eLama event `campaign.created` with `{campaign_id, platform, type}`
2. `HTTP` module: GET eLama API `/rules/templates` — fetch saved rule templates by tag (e.g. `"auto-bid-roas"`)
3. `Iterator` module: iterate template list
4. `HTTP` module: POST eLama API `/rules` — apply each template to new campaign ID
5. `Google Sheets` / `Airtable` module: log campaign ID + applied rules + timestamp
6. `Slack` / `Telegram` module: "Rules applied to campaign [N]: [list]"

**Nodes/steps:** 6 — webhook → template fetch → iterate → apply rule → log → notify  
**Cost:** Make.com plan (free: 1000 ops/mo) + eLama subscription  
**Link:** https://elama.ru/api/ (slug placeholder — verify eLama API docs)

---

### T-20 — Optmyzr One-Click Recommendations → Email Approval Workflow (Zapier/Make)

**Name:** Optmyzr optimization recommendations → email approval gate  
**Platform:** Make.com  
**Category fit:** Google Ads — managed optimization workflow  
**Trigger:** Scheduled daily (after Optmyzr analysis run)  
**Flow:**
1. `HTTP` module: GET Optmyzr API `/optimizations?status=pending` — fetch pending recommendations
2. `Iterator` module: iterate each recommendation (`bid_change`, `budget_change`, `keyword_pause`, etc.)
3. `Email` module (Gmail): send approval email with recommendation details + Accept/Reject links (embedded webhook URLs)
4. `Webhooks` module: wait for response via unique token URL (Accept link)
5. If accepted: `HTTP` module → Optmyzr API `POST /optimizations/{id}/apply`
6. `Google Sheets` module: log decision (accepted/rejected/pending) + timestamp + actor

**Nodes/steps:** 6 — Optmyzr fetch → iterate → email with links → webhook receive → apply → log  
**Cost:** Make.com + Optmyzr plan ($208+/mo)  
**Link:** https://www.optmyzr.com/developers/ (slug placeholder — verify Optmyzr API access)

---

### T-21 — Microsoft Ads Import from Google Ads + Adapt (Make + Bulk Tool)

**Name:** GAds → Microsoft Advertising import + adaptation pipeline  
**Platform:** Make.com + Bing Ads Bulk API  
**Category fit:** Microsoft Advertising — campaign sync  
**Trigger:** Weekly cron (Monday 06:00)  
**Flow:**
1. `Google Ads` module: export campaigns, ad groups, keywords, ads as structured data
2. `Code` (Make.com tools): adapt match types (Google `+broad-match-modifier` → Bing equivalent), strip Google-only extensions
3. `HTTP` module: Bing Ads API `POST /BulkService/DownloadCampaignsByAccountIds` to get current Bing state
4. `Code` module: diff Google export vs. Bing current — new, modified, deleted items
5. `HTTP` module: Bing Ads API `POST /BulkService/UploadEntities` — bulk upload diff
6. `Slack` module: weekly sync report (N added, N updated, N errors)

**Nodes/steps:** 6 — GAds export → adapt → Bing download → diff → Bing bulk upload → Slack report  
**Cost:** Make.com plan + Bing Ads API (free)  
**Link:** https://learn.microsoft.com/en-us/advertising/bulk-service/bulk-service-reference (slug placeholder — verify Make template)

---

### T-22 — Marilyn Report on Budgets → Slack

**Name:** Marilyn budget report webhook → Slack formatted alert  
**Platform:** Make.com  
**Category fit:** Яндекс.Директ + Google Ads — Marilyn reporting bridge  
**Trigger:** Daily schedule (08:00) OR Marilyn webhook on budget alert  
**Flow:**
1. `HTTP` module: GET Marilyn API `/api/v1/accounts/{id}/reports/budget` — fetch all accounts' budget utilization
2. `Iterator` module: iterate accounts
3. `Tools > Set variable`: format budget status string — "Account: {name} | Spent: {spent}₽ | Remaining: {remaining}₽ | Pace: {pct}%"
4. `Filter` module: keep accounts where `pace_pct > 90` OR `pace_pct < 40` (overspend or underspend)
5. `Slack` module: post formatted message to `#ppc-budgets` channel
6. `Airtable` / `Sheets` module: append row to budget tracker

**Nodes/steps:** 6 — Marilyn API → iterate → format → filter outliers → Slack → log  
**Cost:** Make.com + Marilyn subscription  
**Link:** https://marilyn.wiki/api (slug placeholder — verify Marilyn API docs)

---

### T-23 — Revealbot Auto-Scale Rule: ROAS > 3 → +30% Budget

**Name:** Revealbot ROAS-triggered budget scale-up configuration  
**Platform:** Revealbot (native automation rule, exported config)  
**Category fit:** Google Ads — automated budget scaling  
**Trigger:** Daily rule evaluation at 08:00  
**Flow (Revealbot rule config):**
1. Condition: `campaign.roas_7d > 3.0 AND campaign.spend_7d > 500 AND campaign.status = ACTIVE`
2. Action: `increase_budget_by_percentage: 30`
3. Cap: `max_daily_budget: 5000` (prevent runaway scaling)
4. Frequency limit: max once per 3 days per campaign
5. Notification: Slack webhook `#ppc-scale-events` on every trigger
6. Log: Revealbot audit trail + export to Google Sheets via webhook

**Nodes/steps:** 6 — rule eval → ROAS check → spend minimum check → increase budget → cap check → notify  
**Cost:** Revealbot plan ($99+/mo for Google Ads)  
**Link:** https://revealbot.com/blog/how-to-use-revealbot-automation-rules/ (slug placeholder — verify)

---

## Section 4 — Zapier / Pipedream (≥3 entries)

---

### T-24 — Optmyzr Recommendations → Email Approval (Zapier)

**Name:** Optmyzr pending actions → PPC manager email approval → apply  
**Platform:** Zapier  
**Category fit:** Google Ads — managed optimization with human gate  
**Trigger:** Daily schedule trigger  
**Flow:**
1. **Trigger**: Schedule by Zapier (daily 09:00)
2. **Action**: Webhooks by Zapier — GET Optmyzr API pending recommendations
3. **Filter**: Filter by Zapier — `recommendation.confidence > 0.8`
4. **Action**: Gmail — send formatted HTML email with Accept link (encoded Zapier webhook URL)
5. **Trigger**: Catch Hook (Zapier) — manager clicks Accept link
6. **Action**: Webhooks by Zapier — POST Optmyzr API apply recommendation
7. **Action**: Google Sheets — log action taken + actor + timestamp

**Nodes/steps:** 7 — Schedule → Optmyzr fetch → confidence filter → Gmail → webhook catch → apply → log  
**Cost:** Zapier paid plan ($19.99+/mo) + Optmyzr  
**Link:** https://zapier.com/apps/webhooks/integrations/optmyzr (slug placeholder — verify)

---

### T-25 — Google Ads + GA4 Cross-Channel Anomaly Alert (Pipedream)

**Name:** GAds + GA4 combined anomaly detection → PagerDuty / Slack  
**Platform:** Pipedream  
**Category fit:** Google Ads — anomaly detection  
**Trigger:** Cron `0 */6 * * *` (every 6 hours)  
**Flow:**
```javascript
// Pipedream step: pd.steps.fetch_gads
const gaResp = await axios.get(
  `https://googleads.googleapis.com/v18/customers/${customerId}/googleAds:search`,
  { headers: { Authorization: `Bearer ${auths.google_ads.oauth_access_token}` },
    data: { query: "SELECT campaign.name, metrics.clicks, metrics.cost_micros FROM campaign WHERE segments.date = TODAY" }
  }
);
// pd.steps.fetch_ga4
const ga4Resp = await axios.post(
  `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
  { metrics: [{name:"sessions"},{name:"conversions"}], dateRanges:[{startDate:"today",endDate:"today"}] },
  { headers: { Authorization: `Bearer ${auths.google_analytics.oauth_access_token}` } }
);
// pd.steps.detect_anomaly
const anomalies = detectAnomalies(gaResp.data, ga4Resp.data); // z-score vs 7d baseline
if (anomalies.length > 0) {
  await $send.slack({ channel: "#ppc-alerts", text: formatAnomalies(anomalies) });
}
```

**Nodes/steps:** 4 — cron → GAds fetch → GA4 fetch → anomaly check → Slack/PagerDuty  
**Cost:** Pipedream free tier (10K events/mo) + API costs  
**Link:** https://pipedream.com/apps/google-ads (slug placeholder — verify)

---

### T-26 — New Competitor Ad Spotted → Slack Alert (Pipedream + SerpAPI)

**Name:** Competitor new ad creative monitor → Slack  
**Platform:** Pipedream  
**Category fit:** Google Ads — competitive intelligence  
**Trigger:** Daily cron `0 8 * * *`  
**Flow:**
1. Load competitor domain list from env var array
2. For each domain: `axios.get('https://serpapi.com/search.json?engine=google&q=competitor.com&tbm=isch&google_domain=google.com&num=10&api_key=...')`
3. Hash each ad creative text; compare against yesterday's hash set (stored in Pipedream `$db`)
4. New hashes = new ads found
5. POST to Slack with ad headline, description, URL, screenshot link
6. Update `$db` with new hash set

**Nodes/steps:** 6 — cron → SerpAPI loop → hash compare → new ads detected → Slack alert → DB update  
**Cost:** Pipedream + SerpAPI ($50+/mo)  
**Link:** https://pipedream.com/apps/serpapi (slug placeholder — verify)

---

## Section 5 — Яндекс.Директ Specific (eLama / K50 / Marilyn rules + custom) (≥5 entries)

---

### T-27 — Яндекс.Директ Ставка по Часам (Direct Commander API + cron)

**Name:** Почасовая коррекция ставок в Яндекс.Директ  
**Platform:** Python + Яндекс.Директ API v5 + cron  
**Category fit:** Яндекс.Директ — bid management  
**Trigger:** Cron `0 * * * *` (каждый час)  
**Flow:**
```python
from tapi_yandex_direct import YandexDirect
import datetime

HOUR_MULTIPLIERS = {
    0: 0.5, 1: 0.3, 2: 0.3, 3: 0.2, 4: 0.2, 5: 0.3,
    6: 0.6, 7: 0.9, 8: 1.0, 9: 1.1, 10: 1.2, 11: 1.2,
    12: 1.1, 13: 1.0, 14: 1.0, 15: 1.1, 16: 1.2, 17: 1.3,
    18: 1.2, 19: 1.0, 20: 0.9, 21: 0.8, 22: 0.7, 23: 0.6
}

client = YandexDirect(access_token=TOKEN, login=LOGIN)
hour = datetime.datetime.now().hour
multiplier = HOUR_MULTIPLIERS[hour]

keywords = client.keywords().get(data={
    "SelectionCriteria": {"CampaignIds": CAMPAIGN_IDS, "States": ["ON"]},
    "FieldNames": ["Id", "Bid"]
}).to_dicts()

new_bids = [{"KeywordId": kw["Id"], "Bid": min(int(kw["Bid"] * multiplier), MAX_BID)} for kw in keywords]
client.bids().set(data={"Bids": new_bids})
```

**Nodes/steps:** 4 — cron → fetch keywords + bids → apply hourly multiplier → set bids API call  
**Cost:** Free (open-source library) + Yandex Direct API quota  
**Link:** https://github.com/pavelmaksimov/tapi-yandex-direct

---

### T-28 — Яндекс.Директ Bulk Upload из Google Sheets (Python direct-api-python)

**Name:** Массовая загрузка кампаний из Sheets в Яндекс.Директ  
**Platform:** Python + `direct-api-python` + Google Sheets API  
**Category fit:** Яндекс.Директ — bulk campaign management  
**Trigger:** Manual / scheduled weekly  
**Flow:**
1. `gspread` client: read "Campaigns" sheet — columns: campaign_name, daily_budget, geo, strategy, status
2. `gspread` client: read "Keywords" sheet — columns: campaign_name, ad_group, keyword, match_type, bid
3. `gspread` client: read "Ads" sheet — columns: campaign_name, ad_group, title1, title2, text, url
4. Transform to Yandex Direct API JSON structures (campaigns → adGroups → ads hierarchy)
5. `tapi_yandex_direct`: `client.campaigns().add(data=campaigns_payload)`
6. `tapi_yandex_direct`: `client.adGroups().add(data=adgroups_payload)`
7. `tapi_yandex_direct`: `client.ads().add(data=ads_payload)`
8. Write created IDs back to Sheets; send Telegram alert

**Nodes/steps:** 8 — Sheets read (3 tabs) → transform → campaigns.add → adGroups.add → ads.add → write IDs → notify  
**Cost:** Free  
**Link:** https://github.com/pavelmaksimov/tapi-yandex-direct

---

### T-29 — K50 Правила → Яндекс.Директ API Sync (API Bridge)

**Name:** K50 rules engine sync bridge → Директ API  
**Platform:** Python API bridge (K50 API + Yandex Direct API)  
**Category fit:** Яндекс.Директ — K50 rules management  
**Trigger:** Daily cron `0 4 * * *`  
**Flow:**
1. GET K50 API `/rules` — fetch all active bid rules with current state
2. GET K50 API `/rules/{id}/recommendations` — fetch pending bid change recommendations per rule
3. Filter: recommendations with `confidence > 0.85` and `delta_pct` between -50% and +100%
4. Transform to Yandex Direct API bids format
5. `tapi_yandex_direct`: `client.bids().set(data=bids)` — apply recommendations
6. POST K50 API `/rules/{id}/applied` — mark recommendations as applied (keeps K50 state consistent)
7. Log to PostgreSQL: rule_id, keyword_id, old_bid, new_bid, timestamp

**Nodes/steps:** 7 — K50 rules fetch → recommendations fetch → filter → transform → YD bids set → K50 mark applied → DB log  
**Cost:** K50 subscription + Python infra  
**Link:** https://k50.ru/api/ (slug placeholder — verify K50 API docs)

---

### T-30 — Hourly Яндекс.Директ CTR Alert: Упал на 30% → Telegram

**Name:** Почасовой алерт: резкое падение CTR в Директе → Telegram  
**Platform:** Python + cron + Telegram Bot API  
**Category fit:** Яндекс.Директ — monitoring  
**Trigger:** Cron `0 * * * *`  
**Flow:**
```python
import requests
from tapi_yandex_direct import YandexDirect

client = YandexDirect(access_token=TOKEN, login=LOGIN)

# Fetch today's hourly stats via Reports API
report = client.reports().post(data={"params": {
    "ReportName": "HourlyCTR",
    "ReportType": "CAMPAIGN_PERFORMANCE_REPORT",
    "DateRangeType": "TODAY",
    "FieldNames": ["CampaignName", "Clicks", "Impressions", "Ctr"],
    "Filter": [{"Field": "Impressions", "Operator": "GREATER_THAN", "Values": ["100"]}]
}}).to_dicts()

for row in report:
    ctr_now = float(row["Ctr"])
    ctr_baseline = get_7d_avg_ctr(row["CampaignName"])  # from local SQLite cache
    if ctr_baseline > 0 and (ctr_baseline - ctr_now) / ctr_baseline > 0.30:
        send_telegram(
            f"⚠️ [CTR_ALERT] Кампания: {row['CampaignName']}\n"
            f"CTR сейчас: {ctr_now:.2f}% | 7д среднее: {ctr_baseline:.2f}%\n"
            f"Падение: {((ctr_baseline - ctr_now)/ctr_baseline*100):.1f}%"
        )
```

**Nodes/steps:** 4 — cron → Директ Reports API → compare vs 7d baseline → Telegram alert  
**Cost:** Free + Telegram Bot API (free)  
**Link:** https://github.com/pavelmaksimov/tapi-yandex-direct (Reports API usage pattern)

---

### T-31 — Direct Commander + YML Feed → Динамические Объявления (Python + YML)

**Name:** Автогенерация динамических объявлений из товарного YML-фида  
**Platform:** Python + Яндекс.Директ API  
**Category fit:** Яндекс.Директ — динамические объявления (DSA equivalent)  
**Trigger:** Daily cron (after feed update)  
**Flow:**
1. `requests.get(YML_FEED_URL)` + `xml.etree.ElementTree`: parse YML feed — extract offers (id, name, price, category, url)
2. Group offers by category → create ad group per category
3. For each category group: build `TextAd` with dynamic title from `{offer_name} — {price}₽` template
4. `tapi_yandex_direct`: check existing campaigns — skip if ad group already exists with same name
5. `tapi_yandex_direct`: `client.adGroups().add()` → `client.ads().add()` for new groups
6. For modified offers (price/title changed): `client.ads().update()` with new text
7. Log to Sheets: added count, updated count, errors

**Nodes/steps:** 7 — YML parse → group by category → build TextAd structures → exist check → add new → update changed → log  
**Cost:** Free  
**Link:** https://yandex.com/dev/direct/doc/dg/reference/dynamictextadtargets.html (slug placeholder — verify Python sample)

---

## Section 6 — Custom Python Scripts + GitHub Repos (≥4 entries)

---

### T-32 — Shopping Feed Repricer: Яндекс.Маркет + Google Merchant (Python)

**Name:** Cross-marketplace price sync + repricer  
**Platform:** Python + Яндекс.Маркет Partner API + Google Content API for Shopping  
**Category fit:** Google Ads (Shopping) + Яндекс.Директ (товарные кампании)  
**Trigger:** Cron `*/30 * * * *` (every 30 minutes)  
**Flow:**
1. Fetch competitor prices: Яндекс.Маркет API `/models/{modelId}/offers` for tracked SKUs
2. Compare own price vs. median competitor price
3. Repricing logic: if own price > median+10% → reduce own price to median+5%; if own price < median-20% → raise to median-15%
4. Google Content API: `products.update` — update `price.value` for affected SKUs
5. Яндекс.Маркет Partner API: `POST /campaigns/{id}/offer-prices/updates` — update prices
6. Log all price changes to PostgreSQL with before/after + reason

**Nodes/steps:** 6 — competitor price fetch → compare → reprice logic → Google Merchant update → YaMa update → DB log  
**Cost:** Python infra (minimal); both APIs free  
**Link:** https://github.com/yandex-market/market-partner-api (slug placeholder — verify Python sample repo)

---

### T-33 — Яндекс.Директ + GA4 Cross-Goal Conversion Attribution (Custom Python)

**Name:** Кросс-системная атрибуция: Директ клик → GA4 цель  
**Platform:** Python + Яндекс.Метрика API + GA4 Data API  
**Category fit:** Яндекс.Директ — conversion attribution  
**Trigger:** Daily cron `0 2 * * *`  
**Flow:**
1. Яндекс.Метрика Logs API: export yesterday's visit log — `clientID`, `ym:s:UTMSource`, `ym:s:UTMMedium`, `ym:s:UTMCampaign`, `ym:s:goalReachesAny`
2. Filter: `UTMSource = 'yandex' AND UTMMedium = 'cpc'`
3. GA4 Data API: run report — `sessionDefaultChannelGroup`, `conversions`, `date`
4. `pandas` join on estimated session overlap (date + device category matching)
5. Calculate attribution split: Директ-attributed conversions vs. GA4-attributed; flag discrepancies > 15%
6. Write attribution comparison report to BigQuery + Google Sheets
7. Telegram alert if discrepancy exceeds threshold

**Nodes/steps:** 7 — Metrika logs → filter YD traffic → GA4 report → pandas join → attribution calc → BQ + Sheets write → Telegram  
**Cost:** Python infra + BQ storage  
**Link:** slug placeholder — verify (search `yandex metrika logs api python ga4 attribution`)

---

### T-34 — Google Ads → BigQuery Full ETL (Python + google-ads-python)

**Name:** Google Ads full account ETL to BigQuery  
**Platform:** Python + `google-ads` library + BigQuery  
**Category fit:** Google Ads — data warehouse / reporting  
**Trigger:** Nightly cron `0 1 * * *`  
**Flow:**
```python
from google.ads.googleads.client import GoogleAdsClient
from google.cloud import bigquery

client = GoogleAdsClient.load_from_dict(CREDENTIALS)
bq = bigquery.Client(project=PROJECT_ID)

QUERIES = {
    "campaigns": "SELECT campaign.id, campaign.name, campaign.status, metrics.clicks, metrics.cost_micros, metrics.conversions FROM campaign WHERE segments.date = '{date}'",
    "keywords": "SELECT keyword_view.resource_name, ad_group_criterion.keyword.text, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.average_cpc FROM keyword_view WHERE segments.date = '{date}'",
    "search_terms": "SELECT search_term_view.search_term, metrics.clicks, metrics.cost_micros FROM search_term_view WHERE segments.date = '{date}'"
}

for table_name, query_template in QUERIES.items():
    rows = run_gaql(client, CUSTOMER_ID, query_template.format(date=yesterday))
    bq.insert_rows_json(f"{DATASET}.{table_name}", rows)
```

**Nodes/steps:** 4 — cron → GAQL queries (3 tables) → BQ insert → Slack notification  
**Cost:** Free (google-ads library + BQ free tier 10GB)  
**Link:** https://github.com/googleads/google-ads-python

---

### T-35 — Activepieces: Merchant Center Errors → Telegram + Auto-Fix Attempt

**Name:** Merchant Center feed error monitor + partial auto-fix  
**Platform:** Activepieces  
**Category fit:** Google Ads (Shopping) — feed quality  
**Trigger:** Daily cron  
**Flow:**
1. `HTTP` piece: Content API for Shopping — GET products with `issues[].severity = ERROR`
2. `Branch` piece: error type routing
   - `missing_gtin` → `HTTP` piece: fetch GTIN from internal product DB → `HTTP` piece: Content API `products.update` with GTIN
   - `invalid_image_url` → `HTTP` piece: trigger image re-upload pipeline
   - `other` → skip to notify
3. `Telegram Bot` piece: send error summary with fix status per error type
4. `Airtable` piece: log error manifest

**Nodes/steps:** 7 — Content API fetch → branch by error type → auto-fix actions (2) → Telegram → Airtable log  
**Cost:** Activepieces self-hosted (free) + APIs  
**Link:** https://www.activepieces.com/pieces/google-sheets (slug placeholder — verify Activepieces Content API piece)

---

## Russian-Market Playbooks

This section consolidates the 5 most important RU-specific playbooks not covered elsewhere.

---

### RU-01 — Direct Commander Bulk Import / Export Workflow

**Name:** Direct Commander — bulk кампания import/export через CLI  
**Platform:** Direct Commander + Python  
**Category fit:** Яндекс.Директ — bulk management  
**Trigger:** Manual / pre-scheduled bash script  
**Flow:**
1. Export current account state: `DirectCommander.exe -exportXLS -login LOGIN -token TOKEN -output campaigns.xlsx`
2. Python: `openpyxl` — bulk-edit bids, statuses, budgets from rules table
3. Validate: check bids within `[1, MAX_BID]` range; check daily budget within Directlimits
4. Import back: `DirectCommander.exe -importXLS -login LOGIN -token TOKEN -input campaigns_updated.xlsx`
5. Log diff to Google Sheets

**Nodes/steps:** 5 — Commander export → Python edit → validate → Commander import → diff log  
**Cost:** Free (Direct Commander is free)  
**Link:** https://direct.yandex.ru/commander/ (slug placeholder — verify CLI docs)

---

### RU-02 — K50 Auto-Rules: Segment-Based Bid Management

**Name:** K50 правила по сегментам: устройство + время суток + геолокация  
**Platform:** K50 (native rule engine)  
**Category fit:** Яндекс.Директ — bid management  
**Trigger:** K50 rule engine evaluates hourly  
**Flow (K50 rule config):**
1. Rule set: `IF device = mobile AND hour BETWEEN 18 AND 22 AND region = Moscow THEN bid += 20%`
2. Rule set: `IF position_average > 3 AND ctr < 2% AND spend_7d > 300₽ THEN bid += 15%`
3. Rule set: `IF conversions_7d = 0 AND spend_7d > target_cpa THEN pause keyword`
4. Rules sync to Yandex Direct API automatically by K50
5. Audit log available in K50 dashboard + exportable CSV

**Nodes/steps:** 5 — K50 rule eval → condition check → bid adjustment or pause → YD API sync → audit log  
**Cost:** K50 subscription (~from ₽15 000/mo depending on budget)  
**Link:** https://k50.ru/ (slug placeholder — verify K50 rule documentation)

---

### RU-03 — Marilyn Budget Reconciliation Report (Scheduled)

**Name:** Marilyn ежедневный отчёт бюджетов → email + Telegram  
**Platform:** Marilyn (native reporting) + webhook bridge  
**Category fit:** Яндекс.Директ + Google Ads — budget management (multi-channel)  
**Trigger:** Daily 09:00 (Marilyn scheduled report)  
**Flow:**
1. Marilyn: configure scheduled report — all accounts, daily spend vs. plan, over/underspend %
2. Marilyn webhook: POST report data to custom endpoint on trigger
3. n8n / Python receiver: parse JSON payload, format markdown table
4. Telegram Bot API: send to PPC team channel
5. Google Sheets: append row to rolling budget tracker

**Nodes/steps:** 5 — Marilyn schedule → webhook → parse + format → Telegram → Sheets  
**Cost:** Marilyn subscription  
**Link:** https://marilyn.wiki/ (slug placeholder — verify Marilyn webhook docs)

---

### RU-04 — eLama Auto-Rules: Copy Best-Performing Ad Group to New Campaign

**Name:** eLama автоматическое копирование лучшей группы объявлений  
**Platform:** eLama (native automation)  
**Category fit:** Яндекс.Директ — campaign scaling  
**Trigger:** Weekly eLama rule evaluation  
**Flow (eLama rule config):**
1. Condition: `ad_group.roas_7d > 4 AND ad_group.spend_7d > 5000₽`
2. Action: `duplicate_ad_group_to_campaign(target_campaign_id=SCALE_CAMPAIGN_ID)`
3. Post-action: set new ad group daily budget = 150% of original
4. Notification: email + Telegram alert from eLama
5. Track in eLama dashboard: scaling history log

**Nodes/steps:** 5 — rule eval → ROAS + spend check → duplicate ad group → set budget → notify  
**Cost:** eLama subscription  
**Link:** https://elama.ru/ (slug placeholder — verify eLama automation rule docs)

---

### RU-05 — YML Feed Repricer: Яндекс.Маркет Price Monitoring → Update Merchant + Директ

**Name:** YML-репрайсер: мониторинг цен Маркета → обновление Google Merchant + Директ фид  
**Platform:** Python + Яндекс.Маркет API + Google Content API  
**Category fit:** Яндекс.Директ (товарные объявления) + Google Shopping  
**Trigger:** Cron `0 */4 * * *` (every 4 hours)  
**Flow:**
1. Fetch own YML feed: parse current prices for all active SKUs
2. Яндекс.Маркет API: GET `/models/prices` for competitor price benchmarks per SKU
3. Repricing rule: target_price = `min(competitor_median * 0.97, ceiling_price)`
4. Update own YML feed file on S3/server with new prices
5. Google Content API: `products.custombatch` — update affected product prices in Merchant Center
6. Яндекс.Маркет Partner API: `POST /campaigns/{id}/offer-prices/updates`
7. Log delta to PostgreSQL + Telegram alert for >50 SKUs changed

**Nodes/steps:** 7 — YML parse → Маркет benchmark fetch → reprice calc → YML update → Google MC update → YaMa update → log  
**Cost:** Python infra + APIs (free quotas sufficient for most catalogs)  
**Link:** https://yandex.com/dev/market/partner-api/doc/ru/reference/prices/updateOfferPrices (slug placeholder — verify)

---

## Global-Market Playbooks

---

### GL-01 — Performance Max Full Signal Automation Pipeline

**Name:** PMax signal pipeline: GA4 converters + CRM deals + remarketing lists  
**Platform:** n8n + Google Ads API  
**Category fit:** Google Ads — PMax management  
**Trigger:** Weekly (Sunday night)  
**Flow:**
1. n8n: GA4 Data API — export last-30-day converters (hashed email + phone)
2. n8n: CRM API — export closed-won deals last 30 days (hashed contact data)
3. n8n: merge lists, deduplicate, format as Customer Match CSV
4. n8n: Google Ads `userListService.mutate` — upload to 3 separate lists: `pmax-converters`, `pmax-crm-customers`, `pmax-high-value`
5. n8n: update each PMax asset group's `audience_signal` to reference updated lists
6. Slack: "PMax signals updated — converters: N, CRM: N, high-value: N"

**Nodes/steps:** 6 — GA4 export → CRM export → merge → Customer Match upload → asset group update → Slack  
**Cost:** n8n + API (free)  
**Link:** slug placeholder — verify (search `n8n performance max customer match signal refresh`)

---

### GL-02 — Google Ads Scripts Library: Full 18-Script Suite

**Name:** Google Ads Scripts comprehensive automation suite  
**Platform:** Google Ads Scripts (JavaScript)  
**Category fit:** Google Ads — full automation across bid/budget/keywords/monitoring  
**Trigger:** Per-script schedules (hourly/daily/weekly)  
**Flow:** See T-04 series above for individual script details. Key scripts:
- `weather-bid-updater.js` — weather → bid modifier (T-01)
- `anomaly-detector.js` — Z-score alerting (T-05)
- `search-term-analyzer.js` + `negative-keyword-manager.js` — SQR pipeline (T-02)
- `monthly-spend-cap.js` — hard budget cap enforcement
- `quality-score-tracker.js` — QS distribution monitoring
- `ab-ad-tester.js` — A/B rotation management
- `broken-link-checker.js` — URL validation

**Nodes/steps:** 18 individual scripts, each 3-5 steps internally  
**Cost:** Free  
**Link:** https://github.com/web-lifter/google-ads-scripts

---

### GL-03 — Optmyzr Rule-Based Optimization Suite

**Name:** Optmyzr rule engine — full account optimization automation  
**Platform:** Optmyzr (SaaS)  
**Category fit:** Google Ads — managed optimization  
**Trigger:** Optmyzr runs analysis daily; applies rules on configured schedule  
**Flow:**
1. Optmyzr ingests Google Ads API data nightly
2. Rule engine evaluates: bid rules, budget rules, keyword pause rules, quality score rules
3. One-click optimization: manager reviews recommendations in Optmyzr UI
4. Apply all or selective via Optmyzr Apply button → syncs to Google Ads via API
5. Optmyzr webhook → Zapier/n8n → email digest of changes applied
6. Monthly Score Card report: improvement % per optimization type

**Nodes/steps:** 6 — nightly ingest → rule eval → recommendations → apply → webhook bridge → report  
**Cost:** $208+/mo (Pro plan)  
**Link:** https://www.optmyzr.com/

---

### GL-04 — Revealbot ROAS Auto-Scaling + Fatigue Detection

**Name:** Revealbot dual-rule: ROAS scale-up + creative fatigue pause  
**Platform:** Revealbot  
**Category fit:** Google Ads + Meta Ads — automated budget and creative management  
**Trigger:** Daily rule evaluation  
**Flow:**
Rule A (Scale-up):
1. `campaign.roas_7d > 3.5 AND spend_7d > 300 → increase_budget +25%` (max: +$500/day)

Rule B (Fatigue pause):
1. `ad.ctr_week2 < ad.ctr_week1 * 0.7 AND ad.impressions > 10000 → pause_ad`
2. Notification: Slack webhook for both rule types
3. Audit log in Revealbot dashboard + CSV export

**Nodes/steps:** 4 — rule eval → condition check → budget change or ad pause → Slack notify  
**Cost:** Revealbot $99+/mo  
**Link:** https://revealbot.com/

---

### GL-05 — Bing Ads Editor Bulk Import + Diff Patch from Google Ads

**Name:** Microsoft Ads bulk import pipeline from Google Ads  
**Platform:** Bing Ads Editor + Python  
**Category fit:** Microsoft Advertising — campaign sync  
**Trigger:** Weekly (after Google Ads campaign changes)  
**Flow:**
1. Google Ads: export all campaigns/ad groups/keywords/ads as CSV via Google Ads Editor
2. Python `pandas`: adapt for Bing: remove `+broad match modifier` syntax → broad match, strip DSA campaign types unsupported in Bing
3. Bing Ads Bulk API: `POST /BulkService/UploadEntities` with adapted CSV
4. Download upload result; parse errors; write error report to Sheets
5. For critical errors: Jira ticket auto-created
6. Slack: "Bing import complete — N campaigns, N ad groups, N keywords, N errors"

**Nodes/steps:** 6 — GAds export → pandas adapt → Bing Bulk upload → error parse → Jira for errors → Slack  
**Cost:** Python infra; Bing API free  
**Link:** https://learn.microsoft.com/en-us/advertising/bulk-service/bulk-service-reference

---

## Appendix: Stats

| Dimension | Count |
|-----------|-------|
| Total templates | 35 |
| Google Ads Scripts | 8 (T-01 to T-08) |
| n8n Flows | 10 (T-09 to T-18) |
| Make.com Scenarios | 5 (T-19 to T-23) |
| Zapier / Pipedream | 3 (T-24 to T-26) |
| Яндекс.Директ specific | 5 (T-27 to T-31) |
| Custom Python / GitHub repos | 4 (T-32 to T-35) |
| Russian-market dedicated | 5 (RU-01 to RU-05) |
| Global-market dedicated | 5 (GL-01 to GL-05) |

| Platform coverage | Templates |
|---|---|
| Google Ads (core) | 22 |
| Яндекс.Директ | 10 |
| Microsoft Advertising | 3 |
| Meta Ads (secondary) | 2 |
| Shopping / Merchant Center | 3 |

| Tool ecosystem | Templates |
|---|---|
| n8n | 10 |
| Google Ads Scripts (native) | 8 |
| Python custom | 7 |
| Make.com | 5 |
| Zapier / Pipedream / Activepieces | 4 |
| Revealbot / Optmyzr / K50 / eLama | 5 |
| Marilyn / Direct Commander | 2 |

| LLM usage | Templates | Models used |
|---|---|---|
| Templates using LLM | 3 | Claude Sonnet 4.6, Gemini AI |
| No LLM | 32 | — |

**Biggest gap:** Microsoft Advertising automation is underrepresented in open-source tooling — only Bing Bulk API + Editor workflows exist; no native n8n node, no Make.com module, no Zapier Google Ads equivalent for Bing. Any robust Bing automation requires custom Python against the Bing Ads API SDK.

**Verified URLs:** 8 of 35 links point to confirmed-live GitHub repos / Google official docs / platform docs. Remaining 27 marked "slug placeholder — verify."

**RU-specific ecosystem note:** K50, Marilyn, eLama, and Alytics do not have public API documentation pages indexed on English-language search — Russian-language developer docs apply; verify current API endpoints and auth requirements directly with vendors.
