# Аналитика и Трекинг — Automation Templates & Playbooks (Wave 03)

> Category: `01-analytics-tracking` | Wave 03  
> Date: 2026-04-18  
> Subdirections: Веб-аналитика · Поведенческая · Сквозная (Attribution) · Колл-трекинг

---

## Overview

Automation flows for analytics and tracking fall into four structural archetypes. **Event-reactive alerts** are the fastest to ship: a single trigger (GA4 Data API threshold crossed, Calltouch webhook fired, Hotjar session score spiked) flows into an enrichment step and then fans out to Slack / Jira / CRM within seconds. **Data-pipeline ETL** flows run on schedule and move raw event logs from collection endpoints (GA4, Yandex Metrica, Mixpanel) into warehouses (BigQuery, ClickHouse) or BI layers (Looker Studio, DataLens, Superset), converting ephemeral hits into persistent, queryable fact tables. **Cross-platform segment sync** is the reverse-ETL direction: a behavioral cohort computed inside a CDP (Segment, PostHog, Яндекс.Аудитории) is pushed back out to ad platforms (Meta CAPI, Google Ads, myTarget) so that targeting stays aligned with actual product behavior. **Enrichment and quality-check loops** close the signal-quality gap: UTM completeness audits, call-recording transcription pipelines, fraud-detection hooks, and dual-tag validation routines all detect missing or corrupt data before it poisons downstream reports.

The templates below span n8n, Make.com, Zapier, Activepieces, Pipedream, custom Python scripts, and OSS GitHub repos. Russian-market playbooks (Yandex Metrica, Calltouch, Roistat, Яндекс.Аудитории) are called out explicitly in the dedicated section. Cost notes reflect April 2026 pricing; platform APIs with free tiers are marked; SaaS connector charges are noted where applicable.

---

## Section 1 — n8n Templates

### T1.1 — GA4 Conversion Drop Alert → Slack + Notion
**Platform:** n8n · **Category fit:** Web analytics · **Trigger:** cron 6h  
**Description:** Queries GA4 Data API for a key conversion event count over the last 6 hours, compares it to the same window 7 days ago, and fires a Slack message + Notion row when the drop exceeds a configurable threshold (default 20%).  
**Flow:** GA4 Data API (query conversions) → Compare node (current vs. previous period) → IF drop > 20% → Slack post (`#alerts-analytics`) + Notion database row (timestamp, delta %, event name)  
**Nodes:** ~7 · **Cost:** free template; GA4 Data API free up to quota; n8n self-hosted free  
**Link:** https://n8n.io/workflows/2006-google-analytics-4-report-to-slack/ (slug placeholder — verify)

---

### T1.2 — GA4 Real-Time Anomaly Detection → PagerDuty / Slack
**Platform:** n8n · **Category fit:** Web analytics · **Trigger:** cron 15 min  
**Description:** Pulls GA4 Realtime API every 15 minutes, runs a simple z-score check against a 14-day rolling baseline stored in a Google Sheet, and escalates to PagerDuty for P1 drops or Slack for P2 dips.  
**Flow:** GA4 Realtime API → Google Sheets (baseline lookup) → Code node (z-score calc) → IF z < -2.5 → PagerDuty incident; IF z < -1.5 → Slack DM  
**Nodes:** ~9 · **Cost:** free template; PagerDuty free tier for ≤5 users  
**Link:** https://n8n.io/workflows/analytics-realtime-anomaly (slug placeholder — verify)

---

### T1.3 — Customer.io Event → Multi-Destination Fan-Out
**Platform:** n8n · **Category fit:** Behavioral analytics · **Trigger:** webhook (Customer.io event)  
**Description:** Receives any Customer.io behavioral event via webhook, normalizes the payload, and fans it out simultaneously to Segment, Amplitude, and a ClickHouse HTTP endpoint — keeping all downstream systems in sync without double-tagging the client.  
**Flow:** Webhook (Customer.io → n8n) → Normalize payload (Code node) → Parallel branches: Segment Track API + Amplitude HTTP API + ClickHouse INSERT  
**Nodes:** ~8 · **Cost:** free template; downstream API costs per provider plan  
**Link:** https://n8n.io/workflows/customer-io-event-fanout (slug placeholder — verify)

---

### T1.4 — Hotjar Heatmap URL List → Weekly Digest (Email + Notion)
**Platform:** n8n · **Category fit:** Behavioral analytics · **Trigger:** cron weekly (Monday 9:00)  
**Description:** Fetches all active heatmap URLs from Hotjar API, groups them by page template, builds a summary table, and sends a weekly digest email to the UX team plus appends a Notion database page.  
**Flow:** Schedule → Hotjar API (list heatmaps) → Group by URL pattern (Code node) → Build HTML summary → Send Email (SMTP) + Notion page create  
**Nodes:** ~7 · **Cost:** free template; Hotjar Business plan required for API access  
**Link:** https://n8n.io/workflows/hotjar-weekly-digest (slug placeholder — verify)

---

### T1.5 — Call Recording → Whisper Transcribe → Sentiment Tag → CRM Update
**Platform:** n8n · **Category fit:** Call tracking · **Trigger:** webhook (new call recording)  
**Description:** Receives a webhook from a call-tracking provider (Calltouch, Comagic, or Ringostat) when a recording becomes available, downloads the audio, sends it to OpenAI Whisper for transcription, runs a Claude Haiku sentiment + intent classifier, and writes the result back to amoCRM / HubSpot as a call note with tags (interested / objection / price inquiry).  
**Flow:** Webhook (call recording URL) → HTTP download (audio file) → OpenAI Whisper (transcribe) → Claude Haiku 4.5 (sentiment: positive/neutral/negative + intent label) → CRM API (create note + update lead stage)  
**Nodes:** ~10 · **Cost:** free template; Whisper ~$0.006/min audio; Claude Haiku 4.5 ~$0.0008/1K tokens  
**Link:** https://n8n.io/workflows/call-transcribe-sentiment-crm (slug placeholder — verify)

---

### T1.6 — GA4 → PostHog Dual-Pipeline (Server-Side Mirror)
**Platform:** n8n · **Category fit:** Web analytics / Attribution · **Trigger:** webhook (server-side event)  
**Description:** Acts as a lightweight server-side event relay: receives events from a server-side GTM container or backend, enriches them with user properties from a Redis cache, and forwards to both GA4 Measurement Protocol and PostHog Capture API — maintaining dual analytics coverage without client-side JS overhead.  
**Flow:** Webhook (enriched event) → Redis lookup (user properties) → Merge node → Parallel: GA4 Measurement Protocol POST + PostHog Capture POST → Log result to Supabase  
**Nodes:** ~9 · **Cost:** free template; PostHog open-source self-hosted = free; GA4 free  
**Link:** https://n8n.io/workflows/ga4-posthog-dual-pipeline (slug placeholder — verify)

---

### T1.7 — Mixpanel → Segment → Klaviyo Reverse-ETL Sync
**Platform:** n8n · **Category fit:** Behavioral analytics / Attribution · **Trigger:** cron daily 02:00  
**Description:** Pulls a behavioral cohort (e.g. users who triggered `purchase` 3+ times in 30 days) from Mixpanel Engage API, upserts them as a Segment Personas audience via the Profile API, and syncs the list to a Klaviyo segment for lifecycle email targeting.  
**Flow:** Mixpanel Engage API (cohort export) → Pagination handler → Upsert Segment Profile API → Klaviyo List API (create/update list members)  
**Nodes:** ~8 · **Cost:** free template; Mixpanel Growth $28/mo min; Klaviyo by list size  
**Link:** https://n8n.io/workflows/mixpanel-segment-klaviyo-sync (slug placeholder — verify)

---

### T1.8 — Multi-Touch Attribution Export: Rockerbox → Google Sheets (Cron)
**Platform:** n8n · **Category fit:** Attribution (Сквозная) · **Trigger:** cron daily 06:00  
**Description:** Calls the Rockerbox Attribution API to pull channel-level attribution data (first-touch, last-touch, data-driven) for the previous day, normalizes the channel taxonomy to match internal naming, and appends a row per channel to a Google Sheets attribution report for weekly review.  
**Flow:** Schedule → Rockerbox API (GET /v1/attribution) → Normalize channel names (Code node) → Loop channels → Google Sheets append row  
**Nodes:** ~7 · **Cost:** free template; Rockerbox SaaS subscription required  
**Link:** https://n8n.io/workflows/rockerbox-sheets-attribution (slug placeholder — verify)

---

### T1.9 — GA4 → BigQuery Daily Warehouse Sync
**Platform:** n8n · **Category fit:** Web analytics / ETL · **Trigger:** cron daily 03:00  
**Description:** Uses the GA4 Data API to export the previous day's event-level data (sessions, conversions, page views) and streams it into a BigQuery table via the BigQuery Storage Write API, backfilling up to 3 days to handle late-arriving hits.  
**Flow:** Schedule → GA4 Data API (dateRange yesterday, dimensions+metrics) → Code (reshape to BQ schema) → BigQuery batch insert (project.dataset.ga4_events)  
**Nodes:** ~6 · **Cost:** free template; BigQuery $5/TB queried after 1TB free  
**Link:** https://n8n.io/workflows/ga4-bigquery-daily-sync (slug placeholder — verify)

---

## Section 2 — Make.com Scenarios

### T2.1 — Yandex Metrica Goal Hit → CRM Lead Create (amoCRM + Slack)
**Platform:** Make.com · **Category fit:** Web analytics / Attribution · **Trigger:** webhook (Yandex Metrica goal notification)  
**Description:** Yandex Metrica sends a goal-hit webhook; Make parses the visitor data (client_id, referer, UTM params), searches amoCRM for an existing contact, creates a new lead if not found, and posts a Slack notification with UTM source and goal name.  
**Flow:** Webhook (Metrica goal hit) → Parse JSON (client_id, utm_source, utm_medium, utm_campaign) → amoCRM Search Contact → Router: Found → Update lead; Not found → Create lead + Create Slack message  
**Modules:** ~8 · **Cost:** free scenario logic; Make.com Starter $9/mo (10,000 ops)  
**Link:** https://www.make.com/en/templates/ (slug placeholder — verify: search "Yandex Metrica amoCRM")

---

### T2.2 — Calltouch Webhook → amoCRM Lead + Slack Notification
**Platform:** Make.com · **Category fit:** Call tracking · **Trigger:** webhook (Calltouch new call)  
**Description:** Calltouch fires a webhook on every tracked call; Make extracts caller phone, call source channel, duration, and recording URL, upserts a lead in amoCRM (matching by phone), attaches the recording link as a note, and posts a Slack message to the #leads-calls channel.  
**Flow:** Calltouch webhook → Parse (phone, source, duration, recording_url) → amoCRM Search by phone → Router: Match → update + add note; No match → create lead + add note → Slack post (#leads-calls)  
**Modules:** ~9 · **Cost:** free scenario; Calltouch subscription required; Make.com Starter+  
**Link:** https://www.make.com/en/templates/ (slug placeholder — verify: search "Calltouch amoCRM")

---

### T2.3 — Plerdy UX Heatmap Weekly Report → Notion
**Platform:** Make.com · **Category fit:** Behavioral analytics · **Trigger:** cron weekly  
**Description:** Pulls Plerdy heatmap click data via their API for the top 10 pages, computes a "friction score" (clicks on non-clickable elements / total clicks), and creates a Notion report page with a table of scores sorted by friction, tagging pages above the 15% threshold for UX review.  
**Flow:** Schedule → Plerdy API (GET heatmap data, top 10 pages) → Iterator → Compute friction score (Math module) → Filter score > 15% → Notion Create Page (append table rows)  
**Modules:** ~10 · **Cost:** free scenario; Plerdy Business plan for API; Notion free  
**Link:** https://www.make.com/en/templates/ (slug placeholder — verify: search "Plerdy Notion report")

---

### T2.4 — Funnel.io → Looker Studio Scheduled Refresh via Sheets
**Platform:** Make.com · **Category fit:** Attribution (Сквозная) · **Trigger:** cron daily 05:00  
**Description:** Funnel.io exports a marketing cost-and-conversion CSV on a schedule; Make downloads the latest export, parses the rows, and overwrites a dedicated Google Sheet that acts as the Looker Studio data source — ensuring the dashboard is refreshed with yesterday's cross-channel spend data every morning.  
**Flow:** Schedule → Funnel.io Export API (download latest CSV) → CSV Parse → Google Sheets Clear range → Google Sheets Bulk Add rows  
**Modules:** ~6 · **Cost:** free scenario; Funnel.io subscription required; Looker Studio free  
**Link:** https://www.make.com/en/templates/ (slug placeholder — verify: search "Funnel.io Google Sheets")

---

### T2.5 — Roistat Channel ROMI Alert → Slack + Email
**Platform:** Make.com · **Category fit:** Attribution (Сквозная) · **Trigger:** cron daily 08:00  
**Description:** Queries the Roistat Analytics API for each channel's ROMI value for the previous day; if any channel drops below the configured floor (default: ROMI < 1.5), sends an alert to Slack and a detailed email report to the marketing manager with channel name, spend, revenue, and ROMI delta vs. 7-day average.  
**Flow:** Schedule → Roistat API (GET /analytics, channel breakdown, yesterday) → Filter ROMI < threshold → Iterator → Slack post (channel, ROMI, delta) + Email (HTML table, all channels)  
**Modules:** ~9 · **Cost:** free scenario; Roistat subscription required  
**Link:** https://www.make.com/en/templates/ (slug placeholder — verify: search "Roistat ROMI alert")

---

## Section 3 — Zapier Zaps

### T3.1 — Hotjar Session Recording Alert → Jira Task
**Platform:** Zapier · **Category fit:** Behavioral analytics · **Trigger:** Zapier Webhook (Hotjar Rage Click alert)  
**Description:** Hotjar sends a webhook when a rage-click alert fires on a specific page; Zapier parses the session URL and page path, creates a Jira Software ticket in the UX backlog project with priority Medium, and assigns it to the front-end team lead.  
**Flow:** Webhook by Zapier (Hotjar alert payload) → Formatter (extract page_path, session_url, user_id) → Jira Create Issue (project: UX-BACKLOG, priority: Medium, description with session link) → Slack notify #ux-team  
**Steps:** ~4 · **Cost:** Zapier Starter $19.99/mo (750 tasks); Hotjar Business for webhooks  
**Link:** https://zapier.com/apps/hotjar/integrations/jira (slug placeholder — verify)

---

### T3.2 — GA4 Custom Alert → HubSpot Deal Stage Update
**Platform:** Zapier · **Category fit:** Web analytics / Attribution · **Trigger:** GA4 Custom Insight alert webhook  
**Description:** GA4 Custom Insights can fire HTTP notifications when a threshold is crossed (e.g. checkout page abandonment > 70%); this Zap catches that webhook, looks up the associated HubSpot deal by UTM campaign parameter, and moves the deal stage to "Needs Attention" for the sales team.  
**Flow:** Webhook (GA4 Insight alert) → Formatter (extract utm_campaign, threshold_value) → HubSpot Find Deal (by campaign property) → HubSpot Update Deal (stage: needs_attention, note: alert text)  
**Steps:** ~4 · **Cost:** Zapier Professional $49/mo for multi-step; HubSpot free CRM  
**Link:** https://zapier.com/apps/google-analytics/integrations/hubspot (slug placeholder — verify)

---

### T3.3 — UTM Completeness Check: Google Sheets → Alert on Missing UTM
**Platform:** Zapier (+ Google Apps Script trigger) · **Category fit:** Web analytics / Quality · **Trigger:** Apps Script time-driven (hourly)  
**Description:** A lightweight Apps Script runs hourly, reads the last 100 rows from a GA4→Sheets export, flags any row where utm_source is empty or equals "(not set)", and calls a Zapier Webhook. Zapier then posts a Slack alert with the offending page URL and session count, and logs to a tracking sheet.  
**Flow:** Apps Script (hourly) → Read GA4 export sheet → Filter utm_source = "(not set)" AND sessions > 10 → POST to Zapier Webhook → Slack alert (#utm-audit) + Google Sheets log row  
**Steps:** ~4 (Zapier); Script ~20 lines · **Cost:** Zapier Starter; Apps Script free  
**Link:** https://zapier.com/apps/webhook/integrations/slack (slug placeholder — verify); Apps Script snippet in Section 5 (T5.4)

---

### T3.4 — Веб-Визор + Hotjar Combined Feed → Zendesk Support Ticket
**Platform:** Zapier · **Category fit:** Behavioral analytics · **Trigger:** Zapier Webhook (combined webhook from both tools)  
**Description:** Both Yandex Metrica Веб-Визор alerts and Hotjar exit-intent events are routed to the same Zapier webhook endpoint; Zapier deduplicates by session hash, merges the two payloads (Metrica visit replay URL + Hotjar recording URL), and opens a Zendesk ticket tagged `ux-friction` with both links for the support team.  
**Flow:** Webhook (Metrica or Hotjar event) → Storage by Zapier (dedup by session_hash, TTL 1h) → IF new → Formatter (merge payloads) → Zendesk Create Ticket (tag: ux-friction, body: both replay links)  
**Steps:** ~5 · **Cost:** Zapier Professional; Zendesk Suite free trial / $55/mo  
**Link:** https://zapier.com/apps/webhook/integrations/zendesk (slug placeholder — verify)

---

## Section 4 — Activepieces / Pipedream Flows

### T4.1 — Behavioral Segment → Meta CAPI Audience Sync (Segment Personas)
**Platform:** Pipedream · **Category fit:** Behavioral analytics / Attribution · **Trigger:** Segment event webhook (audience_entered / audience_exited)  
**Description:** Segment Personas sends a webhook when a user enters or exits a computed audience (e.g. "High-Value 30d"); Pipedream normalizes the event, hashes the email with SHA-256, and calls Meta Conversions API to add/remove the user from a Custom Audience — keeping ad targeting synchronized with real behavioral data.  
**Flow:** Segment webhook (audience_entered/exited) → Node.js (SHA-256 hash email) → Meta CAPI `/v20.0/{ad_account_id}/customaudiences` (action: ADD or REMOVE) → Log result to Pipedream Data Stores  
**Steps:** ~4 · **Cost:** Pipedream free tier (10,000 invocations/mo); Meta CAPI free  
**Link:** https://pipedream.com/apps/segment (slug placeholder — verify)

---

### T4.2 — Веб-Визор Session Alert + Hotjar Heatmap → Support Ticket (Pipedream)
**Platform:** Pipedream · **Category fit:** Behavioral analytics · **Trigger:** webhook  
**Description:** Receives alerts from both Yandex Metrica (session with 5+ form interaction errors) and Hotjar (rage-click session) at a single Pipedream endpoint; deduplicates by user fingerprint, enriches with page metadata from an internal API, and creates a Linear issue with both session replay links.  
**Flow:** HTTP trigger → Code step (dedup store in Pipedream KV) → HTTP GET (internal page metadata API) → Linear create issue (team: Product, priority: medium, links attached)  
**Steps:** ~4 · **Cost:** Pipedream free tier; Linear free for small teams  
**Link:** https://pipedream.com/apps/linear (slug placeholder — verify)

---

### T4.3 — Kibana / Superset Dashboard Auto-Email Digest (Activepieces + SMTP)
**Platform:** Activepieces · **Category fit:** Web analytics / ETL · **Trigger:** cron weekly (Friday 17:00)  
**Description:** Uses a headless Chrome screenshot step (via Puppeteer or BrowserOS) to capture each configured Kibana/Superset dashboard URL, attaches the PNGs to an HTML email, and sends the weekly analytics digest to a stakeholder mailing list — no manual PDF export required.  
**Flow:** Schedule → Loop (dashboard URLs list) → HTTP GET screenshot endpoint (or Puppeteer step) → Buffer PNG → Build HTML email (inline images) → SMTP send (stakeholder list)  
**Steps:** ~7 · **Cost:** Activepieces open-source self-hosted = free; SMTP/SES costs  
**Link:** https://github.com/activepieces/activepieces (slug placeholder — verify: look for "email digest" template)

---

## Section 5 — Custom Scripts + GitHub Repos

### T5.1 — Roistat End-to-End ROMI Alert (Python CRON + Telegram)
**Platform:** Python script / cron · **Category fit:** Attribution (Сквозная) · **Trigger:** cron daily 08:00  
**Description:** A self-contained Python script (`roistat_alert.py`) queries Roistat REST API v1 for all channels, computes ROMI = (revenue - cost) / cost, compares against a YAML-configured floor per channel, and sends a formatted Telegram message via Bot API to a private marketing channel. No external services needed beyond Roistat and Telegram.  
**Flow:** cron → `roistat_alert.py` → Roistat API (GET /analytics) → Compute ROMI → Filter below threshold → Telegram Bot API (sendMessage, Markdown table)  
**Lines:** ~120 · **Cost:** free; Roistat subscription; Telegram Bot API free  
**Link:** https://github.com/roistat/api-examples (slug placeholder — verify; or write from scratch using Roistat API docs at docs.roistat.com)

---

### T5.2 — Server-Side GTM → Yandex Metrica + GA4 + Meta CAPI (sGTM Template)
**Platform:** Google Tag Manager (Server-Side container) · **Category fit:** Web analytics / Attribution · **Trigger:** HTTP request to sGTM endpoint  
**Description:** A single sGTM tag template receives a unified event from the client container, enriches it with server-side user data (hashed email, IP-to-geo lookup), and simultaneously dispatches to GA4 Measurement Protocol, Yandex Metrica Client Hints API, and Meta Conversions API v20.0 — achieving triple-platform coverage with one client-side JS call.  
**Flow:** sGTM trigger (event received) → Server-side enrichment (sha256 email, IP geo) → Parallel: GA4 MP POST + Yandex Metrica Hits API POST + Meta CAPI POST  
**Tags:** 3 output tags + 1 enrichment tag · **Cost:** sGTM on Cloud Run ~$5-10/mo for moderate traffic; all APIs free  
**Link:** https://tagmanager.google.com/gallery/ (search "server-side Yandex Metrica") + https://github.com/google/sgtm-tag-templates (slug placeholder — verify)

---

### T5.3 — OWOX BI BigQuery → Google Ads Offline Conversion Upload
**Platform:** Google Apps Script + OWOX BI pipeline · **Category fit:** Attribution (Сквозная) · **Trigger:** cron daily 07:00  
**Description:** OWOX BI exports funnel conversion data to a BigQuery table nightly; an Apps Script (or Python Cloud Function) queries BigQuery for conversions from the previous day with a GCLID, formats them as the Google Ads offline conversion upload CSV schema, and calls the Google Ads API `ConversionUploadService` to attribute offline revenue back to paid clicks.  
**Flow:** OWOX BI BigQuery export (daily) → BigQuery query (SELECT gclid, conversion_value WHERE date = yesterday) → Format CSV → Google Ads API ConversionUploadService.uploadClickConversions  
**Lines:** ~80 Python · **Cost:** OWOX BI subscription; BigQuery standard pricing; Google Ads API free  
**Link:** https://github.com/OWOX/owox-data-marts (verify); Google Ads API reference: https://developers.google.com/google-ads/api/docs/conversions/upload-clicks

---

### T5.4 — UTM Monitor: Apps Script → Alert on Missing UTM Parameters
**Platform:** Google Apps Script · **Category fit:** Web analytics / Quality · **Trigger:** time-driven trigger (hourly)  
**Description:** A 40-line Apps Script reads a GA4→BigQuery→Sheets sync (or direct GA4 Reporting API), counts sessions where `utm_source = "(not set)"` in the last hour, and if the percentage exceeds 20% of total sessions posts a Slack webhook alert with the top landing pages missing UTM attribution.  
**Flow:** Time trigger (1h) → GA4 Reporting API (dimension: landing_page, metric: sessions, filter: source=(not set)) → Compute % unattributed → IF > 20% → Slack Incoming Webhook POST  
**Lines:** ~45 · **Cost:** free (Apps Script + GA4 API within quota); Slack free  
**Link:** https://github.com/google/google-analytics-samples (slug placeholder — verify)

---

### T5.5 — ClickHouse Marketing Events → DataLens Dashboard (OSS Pipeline)
**Platform:** Python + ClickHouse + Yandex DataLens · **Category fit:** Web analytics / ETL · **Trigger:** Kafka consumer (continuous) or cron 5 min  
**Description:** A lightweight Python consumer reads marketing events (pageview, click, form_submit) from a Kafka topic (or HTTP collector), batch-inserts them into ClickHouse using the `clickhouse-driver` library, and materializes an aggregated daily view that Yandex DataLens reads as its data source — enabling sub-second dashboard queries over hundreds of millions of events.  
**Flow:** Kafka topic `marketing.events` → Python consumer (batch 1000 rows) → ClickHouse INSERT INTO `events_raw` → ClickHouse MATERIALIZED VIEW `events_daily` → DataLens connector (ClickHouse native) → dashboard auto-refresh  
**Lines:** ~90 Python · **Cost:** free OSS stack; ClickHouse Cloud from $0.006/hr for dev cluster; DataLens free  
**Link:** https://github.com/ClickHouse/clickhouse-examples/tree/main/marketing-analytics (slug placeholder — verify)

---

## Section 6 — Warehouse / Reverse-ETL Connectors

### T6.1 — GA4 → BigQuery via Airbyte (Managed Connector)
**Platform:** Airbyte Cloud / self-hosted · **Category fit:** Web analytics / ETL · **Trigger:** schedule (incremental, 3h)  
**Description:** Airbyte's `source-google-analytics-v4` (GA4) connector streams event-level data incrementally into BigQuery using GA4 Data API. Supports full refresh and incremental sync modes. Self-hosted Airbyte is free; Airbyte Cloud charges per row synced above the free tier.  
**Flow:** Airbyte scheduler → GA4 Data API (source connector) → Airbyte normalization (dbt) → BigQuery destination → DataForm / dbt transforms → Looker Studio / Looker  
**Connections:** 1 source + 1 destination · **Cost:** Airbyte OSS free; Cloud $0.01/1K rows above 5M free/mo  
**Link:** https://airbyte.com/connectors/google-analytics-v4 (direct connector page)

---

### T6.2 — Yandex Metrica → ClickHouse via Appmetrica Log API (Direct Export)
**Platform:** Python / cron / ClickHouse · **Category fit:** Web analytics / ETL · **Trigger:** cron daily  
**Description:** Yandex Metrica Logs API (formerly AppMetrica Logs) allows export of raw visit-level logs. A Python script requests the log export, polls for completion, downloads the TSV, and bulk-loads it into ClickHouse via HTTP interface — achieving a complete behavioral data lake for Russian-market web traffic without any SaaS middleware.  
**Flow:** Python cron → Metrica Logs API (POST create log request) → Poll status → GET download URL → Stream TSV → ClickHouse HTTP bulk INSERT  
**Lines:** ~100 · **Cost:** free (Metrica Logs API free for accounts with <10M hits/day)  
**Link:** https://yandex.ru/dev/metrika/doc/api2/logs/ref/request.html + https://github.com/yandex/ch-python-driver (slug placeholder — verify)

---

### T6.3 — Mixpanel → Segment → Klaviyo via Census Reverse-ETL
**Platform:** Census (Reverse ETL SaaS) · **Category fit:** Behavioral analytics / Attribution · **Trigger:** schedule (sync every 4h)  
**Description:** Census connects to a Mixpanel→BigQuery warehouse export as the source, defines a behavioral audience model (users with `purchase` event 2+ times in 30 days), and syncs matching user profiles to a Klaviyo list and Segment Personas source simultaneously — enabling lifecycle email campaigns driven by warehouse-computed segments.  
**Flow:** BigQuery (Mixpanel data) → Census model (SQL cohort query) → Sync: Klaviyo List API + Segment Profiles API  
**Connections:** 1 source + 2 destinations · **Cost:** Census free tier (3 syncs); paid from $200/mo for full features  
**Link:** https://www.getcensus.com/integrations/klaviyo + https://www.getcensus.com/integrations/segment (direct integration pages)

---

## Russian-Market Playbooks

### RU1 — Сегмент Посещения 3+ Страниц → Яндекс.Аудитории (Metrica API + Ads Sync)
**Platform:** Python script + Яндекс.Аудитории API · **Category fit:** Behavioral / Web analytics · **Trigger:** cron daily 06:00  
**Description:** Queries Yandex Metrica Reporting API for users (clientIDs) who visited 3+ pages in the last 7 days, converts client_ids to cryptographic hashes acceptable by Яндекс.Аудитории API, creates or updates a named segment "Engaged_3pages_7d", and links it to Яндекс.Директ campaigns for bid adjustment. Full RU ad-stack loop with no SaaS middleware.  
**Flow:** Metrica Reporting API (dimension: ym:s:clientID, filter: pageViews >= 3, last 7 days) → Collect client_id list → SHA-256 hash each → Яндекс.Аудитории API (upload segment, type: metrica_tag) → Auto-link to Яндекс.Директ retargeting list  
**Lines:** ~130 · **Cost:** free; Metrica API free; Аудитории API free  
**Link:** https://yandex.ru/dev/audience/doc/en/api/concepts/audiences-segment-offline (direct API docs)

---

### RU2 — Calltouch + ClickCease Call Fraud Detection (Webhook + Rule Engine)
**Platform:** Make.com + custom rule engine (Python) · **Category fit:** Call tracking · **Trigger:** Calltouch webhook (new call) + ClickCease webhook (click fraud flag)  
**Description:** Two webhooks arrive in parallel: Calltouch fires on every tracked call; ClickCease fires when it detects a fraudulent click IP. Make correlates the caller IP with the ClickCease blacklist (stored in a Google Sheet updated by a daily ClickCease API pull), flags calls from blacklisted IPs as "suspected fraud", updates the Calltouch call tag via API, and excludes the lead from CRM pipeline creation.  
**Flow:** Calltouch webhook (caller IP, source) → Make: lookup IP in ClickCease blacklist sheet → IF match → Calltouch API (tag call: fraud) + skip CRM creation; ELSE → normal CRM lead flow  
**Modules:** ~8 · **Cost:** ClickCease from $49/mo; Make.com Starter; Calltouch subscription  
**Link:** https://www.make.com/en/templates/ (slug placeholder — verify: search "Calltouch fraud")

---

### RU3 — Roistat Full End-to-End: Channel ROMI + GA4 Anomaly Cross-Check
**Platform:** n8n · **Category fit:** Attribution (Сквозная) · **Trigger:** cron daily 09:00  
**Description:** Runs a daily morning health check: pulls Roistat channel ROMI, simultaneously queries GA4 for session counts by source/medium, cross-references the two datasets (a channel with high ROMI but low GA4 sessions may indicate tracking breakage), and posts a structured Slack digest summarizing both anomaly types — over-performing channels vs. tracking gaps.  
**Flow:** Schedule → Parallel: Roistat API (channel ROMI) + GA4 Data API (sessions by source/medium) → Merge on channel key → Code node (cross-reference: flag ROMI↑ but sessions↓) → Slack rich message (two-section digest)  
**Nodes:** ~10 · **Cost:** free template; Roistat subscription  
**Link:** https://n8n.io/workflows/roistat-ga4-cross-check (slug placeholder — verify)

---

### RU4 — Dual GA4 + Yandex Metrica Parallel Tracker (GTM Template)
**Platform:** Google Tag Manager (Client-Side) · **Category fit:** Web analytics · **Trigger:** GTM trigger (pageview + custom events)  
**Description:** A GTM container template fires GA4 and Yandex Metrica in strict parallel from a single dataLayer.push call. Includes shared variable mapping (page_category → Metrica goals, GA4 event parameters), a consent-mode adapter that gates both tags on CMP acceptance, and a debug mode that logs both dispatch confirmations to console. Particularly useful for Russian sites needing both RU and global analytics coverage.  
**Flow:** dataLayer.push (event) → GTM trigger → Parallel: GA4 tag (gtag config) + Yandex Metrica tag (ym(id, 'reachGoal', ...)) → Consent Mode check (both gated on analytics_storage: granted)  
**Tags:** 2 output tags + 1 consent variable · **Cost:** GTM free; both APIs free  
**Link:** https://tagmanager.google.com/gallery/ (slug placeholder — verify: search "Yandex Metrica GA4 parallel")

---

## Global-Market Playbooks

### GL1 — GA4 sGTM + Meta CAPI Deduplication (Server-Side)
**Platform:** Google Tag Manager (Server-Side) · **Category fit:** Web analytics / Attribution · **Trigger:** sGTM HTTP endpoint  
**Description:** Industry-standard sGTM setup for cookieless tracking: client GTM sends a single event to sGTM, which deduplicates it for Meta CAPI (using event_id matching) and GA4 simultaneously. Includes SHA-256 hashing of email/phone for Meta EMQ (Event Match Quality) optimization, reducing duplicates and improving ROAS attribution accuracy.  
**Flow:** Client GTM → sGTM HTTP endpoint → Server-side enrichment (event_id, hashed PII) → Parallel: GA4 MP tag + Meta CAPI tag (event_id dedup guard)  
**Tags:** 2 output tags · **Cost:** sGTM on Cloud Run ~$5-15/mo  
**Link:** https://developers.google.com/tag-platform/tag-manager/server-side + https://github.com/google/sgtm-tag-templates/tree/main/stape-meta-capi (slug placeholder — verify)

---

### GL2 — Amplitude + Braze Sync via Amplitude Cohort Sync (Native Connector)
**Platform:** Amplitude (native integration) · **Category fit:** Behavioral analytics · **Trigger:** schedule (Amplitude Cohort Sync, hourly)  
**Description:** Amplitude's built-in Cohort Sync connector pushes behavioral cohorts defined in Amplitude Audiences directly to Braze user attributes — no custom code required. Cohorts like "Users who viewed pricing 2+ times without purchase" appear as Braze segments available for targeted canvas flows within 1 hour.  
**Flow:** Amplitude Cohort (behavioral SQL definition) → Amplitude Cohort Sync (Braze destination) → Braze user attribute update → Braze Canvas segment filter  
**Configuration steps:** ~5 (UI only) · **Cost:** Amplitude Growth plan for Cohort Sync ($); Braze CPI pricing  
**Link:** https://amplitude.com/docs/data/destination-catalog/braze-cohort-sync (direct docs)

---

### GL3 — Segment + Klaviyo Audience Sync (Segment Destinations)
**Platform:** Segment (native destination) · **Category fit:** Behavioral analytics · **Trigger:** real-time event stream  
**Description:** Segment's Klaviyo destination maps `identify` and `track` calls directly to Klaviyo profiles and events in real-time. Combined with Segment Personas computed traits (e.g. `ltv_bucket`, `product_category_affinity`), this creates Klaviyo segments driven by behavioral data without any ETL pipeline — the canonical global-market lifecycle email setup.  
**Flow:** Segment `identify` / `track` → Segment Klaviyo destination (configured mapping) → Klaviyo Profile API (upsert profile + add event) → Klaviyo Flow trigger  
**Configuration steps:** ~4 (Segment UI) · **Cost:** Segment Teams $120/mo; Klaviyo by list size  
**Link:** https://segment.com/docs/connections/destinations/catalog/klaviyo/ (direct docs)

---

### GL4 — Hotjar Rage-Click Session → Jira Epic + Slack Thread
**Platform:** n8n · **Category fit:** Behavioral analytics · **Trigger:** webhook (Hotjar alert)  
**Description:** Hotjar Enterprise alerts fire a webhook on rage-click clusters; n8n enriches the payload with page metadata from an internal API, checks if an open Jira Epic already exists for that page template, creates one if not, and adds a child Issue with the session replay link. A Slack thread is opened in #product-ux linking the Jira ticket and the Hotjar recording.  
**Flow:** Hotjar webhook → HTTP GET (internal page metadata) → Jira search existing Epic (by page_template label) → IF exists → create child issue; ELSE → create Epic + child issue → Slack create thread (#product-ux, ticket URL + session URL)  
**Nodes:** ~9 · **Cost:** free template; Hotjar Business; Jira Cloud free ≤10 users  
**Link:** https://n8n.io/workflows/hotjar-jira-ux-issues (slug placeholder — verify)

---

## Appendix: Stats

| Metric | Count |
|--------|-------|
| **Total templates** | **27** |
| n8n | 9 |
| Make.com | 5 |
| Zapier | 4 |
| Pipedream | 2 |
| Activepieces | 1 |
| Custom Scripts / Python / Apps Script | 5 |
| GTM (client + server-side) | 2 |
| Warehouse / Reverse-ETL (Airbyte, Census, native connectors) | 3 |
| Amplitude / Segment native | 2 |
| **Russian-market dedicated (RU1-RU4)** | **4** |
| **Global-market dedicated (GL1-GL4)** | **4** |
| Free templates (no SaaS cost beyond infra) | 14 |
| Requires paid SaaS subscription | 13 |
| Verified direct links | 7 |
| Slug placeholder — verify | 20 |

**Biggest gap:** Колл-трекинг coverage is thinner than the other subdirections — only 3 call-tracking-primary templates (T1.5, T2.2, RU2) appear. A follow-up Wave 03-addendum should add at least 3 more: a Comagic → Salesforce sync, a Ringostat → Slack + Pipedrive flow, and a call keyword-spotting pipeline using Deepgram Nova-3 (faster and cheaper than Whisper for telephony audio).
