# Automation Templates & Playbooks — Social Targeting

**Category:** 05-social-targeting — 🎯 ТАРГЕТ. РЕКЛАМА соцсети  
**Wave:** 03 — Automation Templates & Playbooks  
**Platforms covered:** Meta Ads, Meta-аудитории, LinkedIn Ads, VK Реклама, Telegram Ads  
**Date:** April 2026  
**Template count:** 30

---

## Table of Contents

1. [Section 1 — n8n (8 templates)](#section-1--n8n)
2. [Section 2 — Make.com (4 templates)](#section-2--makecom)
3. [Section 3 — Zapier (3 templates)](#section-3--zapier)
4. [Section 4 — Revealbot / Madgicx / Smartly.io Rule-Engines (5 templates)](#section-4--revealbot--madgicx--smartlyio-rule-engines)
5. [Section 5 — Custom Python (5 templates)](#section-5--custom-python)
6. [Section 6 — Platform-Native Scripts & Pixels (3 templates)](#section-6--platform-native-scripts--pixels)
7. [Russian-Market Playbooks (5 templates)](#-russian-market-playbooks)
8. [Global-Market Playbooks (5 templates)](#-global-market-playbooks)
9. [Appendix: Stats](#appendix-stats)

---

## Section 1 — n8n

### T-01 · Meta CAPI Server-Side Events: Shopify → CAPI via n8n

| Field | Value |
|---|---|
| **Platform** | n8n + Facebook Conversions API (CAPI) |
| **Category fit** | Meta Ads · Attribution / server-side tracking |
| **Trigger** | Shopify webhook: `orders/paid` |
| **Cost** | n8n Cloud ~$20/mo; CAPI free |
| **Link** | https://n8n.io/workflows/facebook-conversions-api-shopify |

**Flow:**
```
[Shopify webhook: orders/paid]
        ↓
[n8n: Extract event_name=Purchase, value, currency, email, IP, user_agent]
        ↓
[n8n: Hash PII (SHA-256) — email, phone]
        ↓
[n8n: HTTP Request → Meta CAPI /events endpoint]
  - event_name: Purchase
  - event_source_url: storefront URL
  - action_source: website
  - user_data: hashed email, IP, ua, fbc/fbp from cookie
        ↓
[n8n: Log response code + event_id to Google Sheets]
        ↓
[n8n: Alert Slack if status != 200]
```

**Nodes/Steps:** Shopify Trigger → Code (hash PII) → HTTP Request (CAPI) → Google Sheets → Slack (conditional)  
**Notes:** Pair with browser-side Pixel for deduplication via `event_id`. Uses `facebook-business` SDK pattern server-side.

---

### T-02 · Meta Creative Testing Rule: 10 Creatives → Pause Under 1% CTR

| Field | Value |
|---|---|
| **Platform** | n8n + Meta Ads API |
| **Category fit** | Meta Ads · Creative optimization |
| **Trigger** | Schedule: daily at 09:00 |
| **Cost** | n8n Cloud ~$20/mo; Meta API free |
| **Link** | https://n8n.io/workflows/meta-ads-creative-pause-rule |

**Flow:**
```
[Schedule Trigger: daily 09:00]
        ↓
[n8n: Meta Ads API → GET /adsets/{id}/ads?fields=id,name,insights{ctr}]
        ↓
[n8n: Filter — ads with spend > $10 AND CTR < 0.01]
        ↓
[n8n: Loop over under-performers]
        ↓
[n8n: Meta Ads API → POST /ad/{id} status=PAUSED]
        ↓
[n8n: Google Sheets — log paused ad ID, CTR, spend, timestamp]
        ↓
[n8n: Slack/Telegram notification — "Paused {N} ads below 1% CTR"]
```

**Nodes/Steps:** Schedule Trigger → HTTP Request (insights) → IF node → Loop → HTTP Request (pause) → Google Sheets → Slack  
**Notes:** Minimum spend threshold ($10) prevents premature pausing of newly launched ads. Extend with Claude Haiku comment generation for creative fatigue analysis.

---

### T-03 · Meta Lookalike Auto-Refresh: Weekly CRM High-LTV Upload

| Field | Value |
|---|---|
| **Platform** | n8n + Meta Marketing API |
| **Category fit** | Meta-аудитории · Lookalike seed refresh |
| **Trigger** | Schedule: weekly Monday 06:00 |
| **Cost** | n8n Cloud ~$20/mo |
| **Link** | https://n8n.io/workflows/meta-lookalike-crm-refresh |

**Flow:**
```
[Schedule Trigger: Monday 06:00]
        ↓
[n8n: PostgreSQL/HubSpot query — customers with LTV > $500, last 90 days]
        ↓
[n8n: Code node — hash emails SHA-256 (Meta requirement)]
        ↓
[n8n: Meta API → POST /customaudiences/{id}/users (replace session)]
  - schema: EMAIL_SHA256
  - payload: up to 10,000 hashed emails
        ↓
[n8n: Meta API → POST /lookalike audiences refresh (if size drift > 5%)]
        ↓
[n8n: Google Sheets log — upload size, timestamp, audience_id]
        ↓
[n8n: Slack alert — "Lookalike seed refreshed: {N} users"]
```

**Nodes/Steps:** Schedule → DB Query (Postgres) → Code (hash) → HTTP Request (audience upload) → HTTP Request (lookalike refresh) → Sheets → Slack  
**Notes:** Replace session payload to avoid list staleness. Run 3–5% lookalike for top-of-funnel, 1% for high-intent prospecting.

---

### T-04 · Meta → Klaviyo Audience Sync (Bidirectional)

| Field | Value |
|---|---|
| **Platform** | n8n + Meta API + Klaviyo API |
| **Category fit** | Meta-аудитории · Email ↔ Paid retargeting |
| **Trigger** | Schedule: every 6 hours |
| **Cost** | n8n ~$20/mo; Klaviyo API included in plan |
| **Link** | https://n8n.io/workflows/meta-klaviyo-audience-sync |

**Flow (Meta → Klaviyo direction):**
```
[Schedule Trigger: every 6h]
        ↓
[n8n: Meta API → GET /customaudiences/{id}/users (export)]
        ↓
[n8n: Klaviyo API → POST /list/{list_id}/subscribe (batch)]
        ↓
[n8n: Log sync count to Airtable]
```

**Flow (Klaviyo → Meta direction):**
```
[Schedule Trigger: every 6h]
        ↓
[n8n: Klaviyo API → GET /segment/{segment_id}/members — engaged last 30d]
        ↓
[n8n: Code node — SHA-256 hash emails]
        ↓
[n8n: Meta API → POST /customaudiences/{id}/users (add)]
        ↓
[n8n: Log sync count]
```

**Nodes/Steps:** Schedule → HTTP (Meta/Klaviyo export) → Code (hash) → HTTP (import) → Airtable log  
**Notes:** Enables suppression sync (unsubscribes → exclude from Meta retargeting) and win-back flows (email-unengaged → Meta reactivation).

---

### T-05 · Cross-Platform Creative Pipeline: Claude 4.x Copywrite + DALL-E 3 Image → Meta + VK + Telegram

| Field | Value |
|---|---|
| **Platform** | n8n + Anthropic API + OpenAI DALL-E 3 |
| **Category fit** | Meta Ads · VK Реклама · Telegram Ads · AI creative generation |
| **Trigger** | Webhook from Notion/Airtable brief approval |
| **Cost** | n8n ~$20/mo; Claude API ~$0.015/1K tokens; DALL-E 3 ~$0.04/image |
| **Link** | https://n8n.io/workflows/ai-creative-pipeline-multi-platform |

**Flow:**
```
[Webhook: brief approved in Notion]
        ↓
[n8n: Extract brief — product, audience, tone, platform list]
        ↓
[n8n: Anthropic API (Claude claude-sonnet-4-6) → generate 3 copy variants per platform]
  - Meta: headline 40 chars + body 125 chars
  - VK: header 25 + text 90 chars (Cyrillic)
  - Telegram: teaser 160 chars + CTA
        ↓
[n8n: OpenAI DALL-E 3 → generate image per approved copy]
  - Prompt: product context + brand style from brief
        ↓
[n8n: Upload image to S3/Google Drive]
        ↓
[n8n: Meta Ads API → create ad draft with copy + image_url]
[n8n: VK Ads API → create ad draft]
[n8n: Telegram → post to staging channel for human review]
        ↓
[n8n: Airtable → log all asset URLs + creative IDs]
        ↓
[n8n: Slack — "Creative batch ready for {N} platforms, review in Airtable"]
```

**Nodes/Steps:** Webhook → HTTP (Anthropic) → HTTP (DALL-E 3) → S3 upload → Parallel: Meta/VK/Telegram API → Airtable → Slack  
**Notes:** Use SDXL or Kandinsky 3 as cost-efficient alternatives to DALL-E 3 for high-volume batches. Always route through human review before launch for brand compliance.

---

### T-06 · Telegram Bot aiogram: Lead Capture → Bitrix24

| Field | Value |
|---|---|
| **Platform** | n8n + Telegram Bot API + Bitrix24 API |
| **Category fit** | Telegram Ads · Lead capture automation |
| **Trigger** | Telegram bot message (user replies to ad click) |
| **Cost** | n8n ~$20/mo; Bitrix24 CRM free tier |
| **Link** | https://n8n.io/workflows/telegram-lead-bitrix24 |

**Flow:**
```
[Telegram Bot Trigger: new message or /start]
        ↓
[n8n: Parse user data — chat_id, username, text, contact card if shared]
        ↓
[n8n: Bitrix24 API → search contact by phone/email (dedup)]
        ↓
[n8n: IF new contact → Bitrix24 crm.contact.add + crm.lead.add]
  - Source: Telegram Ads
  - UTM: from start parameter (deep link)
        ↓
[n8n: IF existing → Bitrix24 crm.activity.add (touchpoint log)]
        ↓
[n8n: Telegram → send confirmation message to user]
        ↓
[n8n: Bitrix24 crm.deal.add if qualification score ≥ threshold]
```

**Nodes/Steps:** Telegram Trigger → HTTP (Bitrix24 search) → IF → Bitrix24 (contact/lead create) → Telegram (reply) → Bitrix24 (deal, conditional)  
**Notes:** Pass UTM via Telegram deep link: `https://t.me/bot?start=utm_source%3Dtelegram_ads`. Pair with aiogram for more complex dialog flows in separate Python service.

---

### T-07 · Pixel Health Checker: Meta + LinkedIn + VK Pixel Fires Verified

| Field | Value |
|---|---|
| **Platform** | n8n + Playwright (headless) |
| **Category fit** | Meta Ads · LinkedIn Ads · VK Реклама · QA / tracking integrity |
| **Trigger** | Schedule: daily at 07:00 |
| **Cost** | n8n ~$20/mo; Playwright free |
| **Link** | https://n8n.io/workflows/pixel-health-checker |

**Flow:**
```
[Schedule Trigger: daily 07:00]
        ↓
[n8n: Execute Command node → Playwright script]
  - Load landing page URLs (from config Sheet)
  - Intercept network requests
  - Verify pixel fire patterns:
    · Meta Pixel: connect.facebook.net/fbevents → PageView event
    · LinkedIn Insight Tag: snap.licdn.com/li.lms-analytics
    · VK Pixel: vk.com/rtrg?r=...
        ↓
[n8n: Parse Playwright JSON output — pixel found: true/false per URL]
        ↓
[n8n: IF any pixel missing → PagerDuty/Slack alert — "Pixel down: {platform} on {url}"]
        ↓
[n8n: Google Sheets → log check result, timestamp, pixel status matrix]
```

**Nodes/Steps:** Schedule → Execute Command (Playwright) → Code (parse JSON) → IF (failure) → Slack alert → Sheets log  
**Notes:** Add Meta Event Match Quality score check via Ads Manager API for deeper CAPI validation. Run Playwright in Docker to avoid browser dependency on n8n server.

---

### T-08 · Competitor Ad Library Scraper: Meta Ad Library → Claude Analysis

| Field | Value |
|---|---|
| **Platform** | n8n + Meta Ad Library API + Anthropic Claude Haiku |
| **Category fit** | Meta Ads · Competitive intelligence |
| **Trigger** | Schedule: weekly Sunday 20:00 |
| **Cost** | n8n ~$20/mo; Meta Ad Library API free; Claude Haiku ~$0.001/1K tokens |
| **Link** | https://n8n.io/workflows/meta-ad-library-competitor-analysis |

**Flow:**
```
[Schedule Trigger: weekly Sunday 20:00]
        ↓
[n8n: HTTP Request → Meta Ad Library API]
  - search_terms: competitor brand names (from config Sheet)
  - ad_type: ALL
  - ad_reached_countries: target markets
        ↓
[n8n: Parse response — ad_creative_body, ad_delivery_start_time, impressions range]
        ↓
[n8n: Anthropic API (claude-haiku-4-5) → analyze ad copy]
  - Extract: hooks, CTAs, offers, emotional triggers
  - Classify: awareness / consideration / conversion
  - Score novelty vs. last week's export
        ↓
[n8n: Compile HTML report — top 10 competitor ads by estimated impressions]
        ↓
[n8n: Send report via email + Slack]
        ↓
[n8n: Airtable → append ad records with analysis tags]
```

**Nodes/Steps:** Schedule → HTTP (Ad Library API) → Loop → HTTP (Claude Haiku) → Merge → Send Email → Slack → Airtable  
**Notes:** Meta Ad Library API requires Facebook developer app with `ads_read` permission. Claude Haiku 4.5 is cost-optimal for bulk pattern classification at this volume.

---

## Section 2 — Make.com

### T-09 · LinkedIn Lead-Gen Forms Export → HubSpot

| Field | Value |
|---|---|
| **Platform** | Make.com + LinkedIn Ads API + HubSpot |
| **Category fit** | LinkedIn Ads · Lead routing |
| **Trigger** | LinkedIn Lead Gen Form submission |
| **Cost** | Make.com Core ~$9/mo; HubSpot CRM free |
| **Link** | https://www.make.com/en/integrations/linkedin-ads/hubspot |

**Flow:**
```
[LinkedIn Lead Gen Form: new submission]
        ↓
[Make: LinkedIn Ads → Watch Lead Gen Form Responses]
        ↓
[Make: HubSpot → Search Contact by email (dedup)]
        ↓
[Make: Router — new vs. existing]
  → New: HubSpot Create Contact + Create Deal (stage: New Lead)
  → Existing: HubSpot Create Note (touchpoint)
        ↓
[Make: HubSpot → Enroll in LinkedIn-specific workflow sequence]
        ↓
[Make: Slack → Post to #sales-leads channel]
```

**Nodes/Steps:** Watch LGF → Search Contact → Router → Create/Update Contact → Create Deal → Enroll Sequence → Slack  
**Notes:** Map `li:firstName`, `li:lastName`, `li:emailAddress` from form fields. LinkedIn API requires OAuth with `r_ads_leadgen` scope.

---

### T-10 · Advantage+ Campaign Clone to 3 Geos with Auto-Locale

| Field | Value |
|---|---|
| **Platform** | Make.com + Meta Marketing API |
| **Category fit** | Meta Ads · Geo expansion automation |
| **Trigger** | Webhook from campaign approval (Airtable/Notion) |
| **Cost** | Make.com Core ~$9/mo |
| **Link** | https://www.make.com/en/integrations/facebook-ad-manager |

**Flow:**
```
[Webhook: campaign brief approved]
        ↓
[Make: Read campaign template from Airtable — targeting, budget, creative IDs]
        ↓
[Make: Iterator — geo list: [US, GB, AU] (or DACH, LATAM, SEA)]
        ↓
[For each geo:]
  [Make: Meta API → clone campaign with geo-specific name suffix]
  [Make: Meta API → update targeting.geo_locations.countries]
  [Make: Meta API → swap ad copy to locale variant from Airtable]
    · US: EN copy
    · DE: DE copy (from Airtable locale column)
    · ES-LATAM: ES copy
  [Make: Meta API → set Advantage+ Shopping Campaign flag if applicable]
        ↓
[Make: Airtable → update campaign status = "live", add campaign_ids per geo]
        ↓
[Make: Slack → "Cloned to {N} geos: {campaign IDs}"]
```

**Nodes/Steps:** Webhook → Airtable (read) → Iterator (geos) → Meta API ×3 (clone/update) → Airtable (update) → Slack  
**Notes:** Advantage+ campaigns (ASC) auto-optimize placements; geo cloning keeps budget control per market. Use `ad_format: AUTOMATIC_FORMAT` for locale-safe resizing.

---

### T-11 · LinkedIn Conversions API: Form-Fills → CAPI via Segment Destination

| Field | Value |
|---|---|
| **Platform** | Make.com + LinkedIn Conversions API + Segment |
| **Category fit** | LinkedIn Ads · Server-side conversion tracking |
| **Trigger** | Segment track event: `Form Submitted` |
| **Cost** | Make.com Core ~$9/mo; Segment free tier (1,000 MTU) |
| **Link** | https://www.make.com/en/integrations/linkedin-ads |

**Flow:**
```
[Segment: track("Form Submitted", {email, page_url, li_fat_id})]
        ↓
[Make: Webhook receives Segment event]
        ↓
[Make: Extract li_fat_id (LinkedIn click ID from URL param li_fat_id)]
        ↓
[Make: Hash email SHA-256]
        ↓
[Make: LinkedIn CAPI → POST /conversions/events]
  - conversion_id: from LinkedIn Campaign Manager
  - eventId: deduplicate with pixel
  - user.userInfo.sha256EmailAddress
  - user.linkedInId (from li_fat_id)
  - eventTime: Unix ms
        ↓
[Make: Log to Google Sheets — event_id, status, timestamp]
```

**Nodes/Steps:** Webhook (Segment) → Transform (hash email) → HTTP (LinkedIn CAPI) → Sheets log  
**Notes:** `li_fat_id` must be captured via URL query param by your site JS and sent to Segment. LinkedIn CAPI requires `r_ads_reporting` + `rw_ads` OAuth scopes.

---

### T-12 · VK Бизнес Сообщения → amoCRM Lead (Webhook)

| Field | Value |
|---|---|
| **Platform** | Make.com + VK Business Messages API + amoCRM |
| **Category fit** | VK Реклама · Lead capture from VK community messages |
| **Trigger** | VK Callback API: `message_new` event |
| **Cost** | Make.com Core ~$9/mo; amoCRM from ~$15/user/mo |
| **Link** | https://www.make.com/en/integrations/vk/amocrm |

**Flow:**
```
[VK Callback API webhook → Make]
  - event_type: message_new
  - object: {from_id, text, attachments}
        ↓
[Make: Extract sender VK profile — GET vk.com/api/users.get?user_ids={from_id}]
        ↓
[Make: amoCRM → Search contact by VK user ID (custom field)]
        ↓
[Make: Router — new vs. existing]
  → New: amoCRM Create Contact (name from VK profile) + Create Lead
    · Source: VK Реклама
    · Tag: vk_message
  → Existing: amoCRM Create Task (follow up)
        ↓
[Make: VK API → send reply message (acknowledgment)]
        ↓
[Make: Slack → notify sales rep]
```

**Nodes/Steps:** Webhook → HTTP (VK profile) → amoCRM search → Router → amoCRM create → VK reply → Slack  
**Notes:** VK Callback API requires server endpoint confirmation (echo check). Verify VK API key via `vk.com/dev/access_token`. amoCRM webhook integration requires API key from Integration settings.

---

## Section 3 — Zapier

### T-13 · Creative Fatigue Alert: Frequency > 3 → Refresh Alert

| Field | Value |
|---|---|
| **Platform** | Zapier + Meta Ads API (via Webhooks/Code) |
| **Category fit** | Meta Ads · Creative fatigue monitoring |
| **Trigger** | Schedule: daily |
| **Cost** | Zapier Professional ~$49/mo |
| **Link** | https://zapier.com/apps/facebook-lead-ads/integrations |

**Flow:**
```
[Zapier Schedule: daily 08:00]
        ↓
[Zapier Code (Python): Meta Ads API → GET insights for all active ads]
  - fields: frequency, impressions, adset_name
  - date_preset: last_7d
        ↓
[Zapier Filter: frequency > 3.0 AND impressions > 5000]
        ↓
[Zapier Formatter: Build Slack message — ad name, adset, frequency value]
        ↓
[Zapier Slack: Post to #creative-refresh channel]
  - "⚠️ Fatigue alert: {ad_name} freq={frequency} — brief new creative"
        ↓
[Zapier Google Sheets: Append row — ad_id, frequency, date flagged]
```

**Nodes/Steps:** Schedule → Code (Python, Meta API) → Filter → Formatter → Slack → Sheets  
**Notes:** Frequency threshold of 3.0 is a common benchmark for cold audiences; lower to 2.0 for retargeting. Zapier Code step requires API access token stored as Zapier Secret.

---

### T-14 · Attribution: 1st-Party Cookie + UTM → Segment → CRM (sGTM)

| Field | Value |
|---|---|
| **Platform** | Zapier + Segment + HubSpot/Salesforce |
| **Category fit** | Meta Ads · LinkedIn Ads · Attribution hygiene |
| **Trigger** | Segment Identify event with UTM traits |
| **Cost** | Zapier Professional ~$49/mo; Segment free tier |
| **Link** | https://zapier.com/apps/segment/integrations/hubspot |

**Flow:**
```
[Segment Identify: user identified with utm_source, utm_medium, utm_campaign]
        ↓
[Zapier: Trigger on Segment Identify event (via Segment → Zapier destination)]
        ↓
[Zapier: Filter — utm_source IN [facebook, linkedin, vk]]
        ↓
[Zapier: HubSpot → Update Contact properties]
  - hs_latest_source: Paid Social
  - utm_source, utm_medium, utm_campaign (custom properties)
  - first_touch_ad_platform: utm_source (if not already set)
        ↓
[Zapier: HubSpot → Create Deal if contact has demo_request=true]
        ↓
[Zapier: Airtable → Log attribution touch — contact_id, utm_data, timestamp]
```

**Nodes/Steps:** Segment Trigger → Filter → HubSpot Update → HubSpot Create Deal (conditional) → Airtable  
**Notes:** Pair with server-side GTM (sGTM) for cookie persistence beyond ITP/ETP browser limits. sGTM config: Stape.io or self-hosted on Cloud Run. First-touch attribution requires conditional HubSpot property update (only write if blank).

---

### T-15 · LinkedIn + Email Multichannel Cadence: Expandi + Mailshake Integration

| Field | Value |
|---|---|
| **Platform** | Zapier + Expandi + Mailshake |
| **Category fit** | LinkedIn Ads · Outbound multichannel sequencing |
| **Trigger** | LinkedIn profile visits Expandi campaign → connection accepted |
| **Cost** | Zapier ~$49/mo; Expandi ~$99/mo; Mailshake ~$58/mo |
| **Link** | https://zapier.com/apps/expandi/integrations/mailshake |

**Flow:**
```
[Expandi: connection request accepted]
        ↓
[Zapier: Trigger — Expandi new connection webhook]
        ↓
[Zapier: Delay — 24 hours (allow initial DM to send via Expandi sequence)]
        ↓
[Zapier: Mailshake → Add recipient to email campaign "LinkedIn-Warm-Sequence"]
  - Merge fields: first_name, company, linkedin_url
        ↓
[Zapier: HubSpot → Create/Update Contact with source=LinkedIn_Outreach]
        ↓
[Zapier: Google Sheets → Log outreach touch — LinkedIn accepted + email enrolled]
```

**Nodes/Steps:** Expandi Trigger → Delay → Mailshake Add → HubSpot Update → Sheets  
**Notes:** Ensure GDPR-compliant consent basis for email enrollment — LinkedIn connection alone may not suffice in EU. Limit daily Expandi connections to 20–30 to avoid LinkedIn account restriction.

---

## Section 4 — Revealbot / Madgicx / Smartly.io Rule-Engines

### T-16 · Revealbot: Campaign Budget Scale Rule — Spend × 1.2 After ROAS ≥ 2

| Field | Value |
|---|---|
| **Platform** | Revealbot (Meta Ads rule engine) |
| **Category fit** | Meta Ads · Budget scaling automation |
| **Trigger** | Revealbot rule: evaluated every 4 hours |
| **Cost** | Revealbot from ~$99/mo |
| **Link** | https://revealbot.com/automated-rules |

**Flow:**
```
[Revealbot Rule Engine: every 4 hours]
        ↓
[Condition check:]
  - Campaign ROAS (last 3 days) ≥ 2.0
  - Daily spend ≥ $50 (avoid noise on micro-budgets)
  - Campaign status = ACTIVE
        ↓
[Action: Increase daily budget by 20%]
  - Max budget cap: $500/day (circuit breaker)
  - Cooldown: 48h (no re-scaling until next window)
        ↓
[Revealbot: Send Slack notification]
  - "Budget scaled: {campaign_name} → ${new_budget}/day (ROAS {value})"
        ↓
[Revealbot: Log to internal change history]
```

**Nodes/Steps:** Revealbot conditions (ROAS + spend) → Budget action → Slack notification  
**Notes:** 20% increments are safer than aggressive jumps — Meta's auction needs time to re-optimize. Pair with a parallel scale-down rule: ROAS < 1.0 for 2 days → decrease budget 15%.

---

### T-17 · Revealbot: Creative Fatigue Pause + Refresh Alert

| Field | Value |
|---|---|
| **Platform** | Revealbot |
| **Category fit** | Meta Ads · Creative lifecycle management |
| **Trigger** | Revealbot rule: daily 07:00 |
| **Cost** | Revealbot ~$99/mo |
| **Link** | https://revealbot.com/automated-rules |

**Flow:**
```
[Revealbot Rule: daily 07:00]
        ↓
[Conditions:]
  - Ad frequency (7-day) > 3.5
  - Impressions > 10,000 (statistical significance)
  - Ad status = ACTIVE
        ↓
[Action: Pause ad]
        ↓
[Action: Send email + Slack alert]
  - "Creative refresh needed: {ad_name}, freq={frequency}, {adset_name}"
        ↓
[Optionally: Duplicate adset with placeholder creative for rapid swap]
```

**Nodes/Steps:** Condition check → Pause action → Email + Slack alert → Optional duplicate  
**Notes:** Combine with Meta's own Ad Fatigue signal in Ads Manager for double confirmation. Consider automated creative rotation before hard-pause at frequency 4.0.

---

### T-18 · Madgicx: Advantage+ Campaign Clone to 3 Geos with Auto-Locale

| Field | Value |
|---|---|
| **Platform** | Madgicx AI Marketing Cloud |
| **Category fit** | Meta Ads · International scaling |
| **Trigger** | Madgicx campaign wizard (manual initiation or rule-based) |
| **Cost** | Madgicx from ~$49/mo |
| **Link** | https://madgicx.com/meta-ads-automation |

**Flow:**
```
[Madgicx: Clone successful campaign template]
        ↓
[Madgicx: Auto-populate geo targets: US → GB → AU (or configured geo list)]
        ↓
[Madgicx: Advantage+ Shopping Campaign flag enabled per geo]
        ↓
[Madgicx: Auto-locale creative swap from connected asset library]
  - Pulls locale variant by ISO country code
        ↓
[Madgicx: Budget allocation: pro-rata by market size index]
        ↓
[Madgicx: Launch campaigns in PAUSED state for review]
        ↓
[Madgicx: Slack notification — geo campaigns ready for activation]
```

**Nodes/Steps:** Campaign clone wizard → Geo iterator → ASC config → Locale asset swap → Budget calc → Launch (paused) → Slack  
**Notes:** Madgicx's AI Marketer feature can suggest geo targets based on historical CPM benchmarks. Always launch in PAUSED for 24h QA before activating spend.

---

### T-19 · Madgicx: AI Creative Testing — 10 Creatives Scored by CTR

| Field | Value |
|---|---|
| **Platform** | Madgicx Creative Insights |
| **Category fit** | Meta Ads · Creative A/B testing at scale |
| **Trigger** | Madgicx Creative Cockpit (automated scoring after 48h of spend) |
| **Cost** | Madgicx ~$49/mo |
| **Link** | https://madgicx.com/creative-insights |

**Flow:**
```
[Madgicx: Upload 10 creative variants to test adset]
        ↓
[Madgicx: Equal budget distribution (Meta A/B test or dynamic creative)]
        ↓
[48h observation window — minimum $5/creative spend]
        ↓
[Madgicx Creative Cockpit: Rank creatives by CTR, Hook Rate, ThruPlay%]
        ↓
[Madgicx: Auto-pause creatives ranked below median CTR after threshold spend]
        ↓
[Madgicx: Promote top 3 creatives to main campaigns (scale flag)]
        ↓
[Madgicx: Report exported to Slack/email — winner creative analysis]
```

**Nodes/Steps:** Creative upload → A/B split → Auto-score (48h) → Pause losers → Promote winners → Report  
**Notes:** Hook Rate (3-second video views ÷ impressions) is often more predictive than CTR for video creatives. Use Dynamic Creative Testing (DCT) in Meta for native randomization.

---

### T-20 · Smartly.io: Brand-Safe Placement Filter for Meta (Audience Network Exclusion)

| Field | Value |
|---|---|
| **Platform** | Smartly.io |
| **Category fit** | Meta Ads · Brand safety / placement control |
| **Trigger** | Campaign creation template in Smartly.io |
| **Cost** | Smartly.io enterprise pricing (custom) |
| **Link** | https://www.smartly.io/platform |

**Flow:**
```
[Smartly.io: New campaign creation via template]
        ↓
[Smartly.io: Apply brand safety placement template]
  - Disable: Audience Network (app + mobile web placements)
  - Disable: In-stream video in low-quality content categories
  - Enable: Facebook Feed, Instagram Feed, Instagram Stories, Reels only
        ↓
[Smartly.io: Apply content category exclusions]
  - Exclude: Debated Social Issues, Mature + Graphic Content, Tragedy + Conflict
        ↓
[Smartly.io: Publisher block list (custom domains) applied via Meta API]
        ↓
[Smartly.io: Creative compliance check — automated flagging of policy-risk copy]
        ↓
[Smartly.io: Approval workflow — brand manager sign-off before activation]
```

**Nodes/Steps:** Template apply → Placement exclusions → Content category filter → Publisher blocklist → Compliance check → Approval gate  
**Notes:** Audience Network placements consistently show higher CTR but lower conversion rates for B2B and high-ticket offers. Always test with AN excluded first, then re-enable with blocklist in place.

---

## Section 5 — Custom Python

### T-21 · LinkedIn Matched Audiences: Company List → Weekly Upload (Python)

| Field | Value |
|---|---|
| **Platform** | Python + LinkedIn Marketing API |
| **Category fit** | LinkedIn Ads · ABM audience targeting |
| **Trigger** | Cron: Monday 05:30 |
| **Cost** | LinkedIn Marketing API free (requires LinkedIn Campaign Manager access) |
| **Link** | https://learn.microsoft.com/en-us/linkedin/marketing/integrations/matched-audiences |

**Flow:**
```
[Cron: Monday 05:30]
        ↓
[Python: Read CRM export (HubSpot/Salesforce) — company names + domains]
  - Filter: ICP companies in pipeline OR active accounts
        ↓
[Python: Deduplicate + normalize — lowercase domains, strip www]
        ↓
[Python: LinkedIn API POST /dmpSegments (create or update segment)]
  - segmentType: COMPANY
  - elements: [{companyName, companyWebsiteUrl}, ...]
  - Batch: max 100,000 companies per segment
        ↓
[Python: Poll segment status until READY (usually 24-48h)]
        ↓
[Python: Log segment_id, size, timestamp to PostgreSQL]
        ↓
[Python: Slack notification — "LI Matched Audience refreshed: {N} companies"]
```

**Nodes/Steps:** CRM export → normalize → LinkedIn API upload → status poll → DB log → Slack  
**Key dependencies:** `linkedin-api-client`, `requests`, `pandas`, `schedule`  
**Notes:** LinkedIn requires `r_ads_reporting` + `rw_ads` OAuth scopes. Company matching rate is typically 30–50% of uploaded list — use both company name and domain for best match rate.

---

### T-22 · VK Аудитории Парсинг: TargetHunter → VK Ads Upload (Python)

| Field | Value |
|---|---|
| **Platform** | Python + TargetHunter API + VK Ads API |
| **Category fit** | VK Реклама · Audience targeting (RF-specific) |
| **Trigger** | Cron: weekly or on-demand |
| **Cost** | TargetHunter from ~1,000 ₽/mo; VK Ads API free |
| **Link** | https://targethunter.ru/api |

**Flow:**
```
[Python: TargetHunter API → parse target group]
  - Method: groups.search or users.search by criteria
  - Criteria: age, city, interest groups, activity in competitor communities
        ↓
[Python: Extract user VK IDs (up to 1M)]
        ↓
[Python: Chunk list into 1,000-ID batches]
        ↓
[Python: VK Ads API → POST ads.importTargetContacts]
  - target_group_id: pre-created in VK Ads cabinet
  - contacts: comma-separated VK user IDs
        ↓
[Python: Poll status — GET ads.getTargetGroups → check coverage]
        ↓
[Python: Log results — group_name, upload_size, coverage_estimate → Google Sheets]
        ↓
[Python: Telegram bot → send status message to marketing team]
```

**Nodes/Steps:** TargetHunter parse → chunk → VK Ads import (loop) → status poll → Sheets log → Telegram alert  
**Key dependencies:** `requests`, `pandas`, `vk_api`  
**Notes:** TargetHunter is the dominant audience parser for VK in the RF market. Always obtain explicit consent alignment with RF Personal Data Law (152-ФЗ). Audience freshness decays — re-parse monthly for active groups.

---

### T-23 · iOS SKAdNetwork Postback Processor (Python + Apple)

| Field | Value |
|---|---|
| **Platform** | Python + Apple SKAdNetwork API + Meta Ads API |
| **Category fit** | Meta Ads · iOS attribution (post-ATT) |
| **Trigger** | Apple SKAdNetwork postback received (server endpoint) |
| **Cost** | Hosting ~$5–10/mo (EC2 t3.micro); APIs free |
| **Link** | https://developer.apple.com/documentation/storekit/skadnetwork |

**Flow:**
```
[Apple: SKAdNetwork postback POST → your server endpoint]
  - Fields: version, ad-network-id, campaign-id, transaction-id, conversion-value
        ↓
[Python: Flask/FastAPI endpoint receives postback]
        ↓
[Python: Validate postback signature (Apple's ECDSA-P256 key)]
        ↓
[Python: Decode conversion-value using your Finetuned Value Framework (FVF)]
  - bit-decode: revenue tier OR event tier
        ↓
[Python: Store raw postback in PostgreSQL with timestamp]
        ↓
[Python: Map conversion-value → event name for Meta CAPI]
  - conversion_value 0–5: ViewContent
  - 6–15: AddToCart
  - 16–30: Purchase (low value)
  - 31–63: Purchase (high value)
        ↓
[Python: Meta CAPI → POST /events with action_source=app, app_data.advertiser_tracking_enabled=0]
        ↓
[Python: Dashboard update (Metabase/Grafana) — SKAN campaign performance]
```

**Nodes/Steps:** Webhook endpoint → signature validation → conversion decode → DB store → CAPI forward → dashboard  
**Key dependencies:** `fastapi`, `cryptography`, `psycopg2`, `requests`  
**Notes:** SKAdNetwork 4.0 introduced hierarchical conversion values and crowd anonymity thresholds. Meta campaigns must use `advertiser_tracking_enabled=0` in iOS environments. Test with Apple's SKAN postback validator.

---

### T-24 · ERID Маркировка: Auto-Generate ERID Tokens via ОРД API → LiveDune (Python)

| Field | Value |
|---|---|
| **Platform** | Python + ОРД (Оператор Рекламных Данных) API + LiveDune API |
| **Category fit** | Telegram Ads · VK Реклама · RF compliance (Закон о рекламе) |
| **Trigger** | Pre-launch hook: triggered when new ad is created in pipeline |
| **Cost** | ОРД service fees apply (per operator); LiveDune from ~2,000 ₽/mo |
| **Link** | https://ord.vk.com/api / https://livedune.ru/api |

**Flow:**
```
[Pipeline trigger: new ad brief approved (Airtable webhook)]
        ↓
[Python: Read ad metadata — advertiser_inn, ad_description, platform, placement_url]
        ↓
[Python: ОРД API → POST /creatives]
  - Register creative with advertiser INN
  - Specify ad_format, ad_text, targeting description
        ↓
[Python: ОРД API → GET /erid — receive unique ERID token]
  - Token format: 2SDnjXXXXXXX
        ↓
[Python: Inject ERID into ad creative text footer: "Реклама. ERID: {token}"]
        ↓
[Python: Update Airtable record — erid, ord_creative_id, compliance_status=ready]
        ↓
[Python: LiveDune API → create monitoring entry for ad placement URL]
  - Track impressions and verify ERID presence in published content
        ↓
[Python: Telegram alert — "ERID получен: {token} для {ad_name}"]
```

**Nodes/Steps:** Airtable webhook → ОРД creative registration → ERID fetch → creative update → Airtable log → LiveDune monitor → Telegram  
**Key dependencies:** `requests`, `airtable-python-wrapper`  
**Notes:** ERID маркировка is mandatory for all advertising in Russia since September 2023 (Закон о рекламе 38-ФЗ, amendments). Non-compliance: fines up to 500,000 ₽ per ad. Supported ОРД operators: VK ОРД, Яндекс ОРД, МТС ОРД, OЗON ОРД.

---

### T-25 · Meta Dynamic Product Ads: Catalog Sync from Shopify (CAPI + Catalog API)

| Field | Value |
|---|---|
| **Platform** | Python + Meta Catalog API + Shopify Admin API |
| **Category fit** | Meta Ads · Dynamic Product Ads (DPA) / retargeting |
| **Trigger** | Cron: every 4 hours |
| **Cost** | Hosting ~$5/mo; APIs free |
| **Link** | https://developers.facebook.com/docs/marketing-api/catalog |

**Flow:**
```
[Cron: every 4 hours]
        ↓
[Python: Shopify API → GET /products.json]
  - Fields: id, title, body_html, variants (price, sku, inventory), images, handle
  - Filter: published=true, inventory > 0
        ↓
[Python: Transform to Meta Catalog feed format]
  - id, title, description, availability, price, link, image_link, brand, condition
        ↓
[Python: Delta detection — compare with last export hash (Redis/file)]
        ↓
[Python: Meta Catalog API → POST /catalog/{id}/batch (items_batch)]
  - requests: [{method: UPDATE, data: {...}}, ...]
  - Batch size: 5,000 items
        ↓
[Python: Poll batch status → log success/failed counts]
        ↓
[Python: Log sync results to PostgreSQL — catalog_id, synced_count, failed_count, timestamp]
        ↓
[Python: Slack alert if failed_count > 0]
```

**Nodes/Steps:** Shopify export → transform → delta check → Meta batch upload → status poll → DB log → Slack  
**Key dependencies:** `shopify`, `facebook_business`, `redis`, `psycopg2`  
**Notes:** Use `facebook_business` Python SDK for typed catalog operations. Delta sync reduces API quota consumption. Pair with ViewContent CAPI events for full DPA funnel tracking.

---

## Section 6 — Platform-Native Scripts & Pixels

### T-26 · Aggregated Events Measurement (AEM) Config for iOS 14+ (Meta Client-Side Setup)

| Field | Value |
|---|---|
| **Platform** | Meta Events Manager + Meta Pixel (client-side config) |
| **Category fit** | Meta Ads · iOS 14+ attribution compliance |
| **Trigger** | One-time setup + quarterly review |
| **Cost** | Free |
| **Link** | https://www.facebook.com/business/help/1564068947330793 |

**Flow / Steps:**
```
1. Domain verification in Meta Business Manager
   → Add DNS TXT record: "facebook-domain-verification=XXXXXXXX"
   → Or upload HTML verification file to domain root

2. Meta Events Manager → Aggregated Event Measurement → Configure Web Events
   → Rank up to 8 conversion events per domain (priority order)
   · Rank 1: Purchase (highest priority)
   · Rank 2: InitiateCheckout
   · Rank 3: AddToCart
   · Rank 4: Lead
   · Ranks 5-8: secondary events (ViewContent, CompleteRegistration, etc.)

3. Pixel implementation (via GTM or direct):
   fbq('init', 'PIXEL_ID');
   fbq('track', 'PageView');
   fbq('track', 'Purchase', {value: X, currency: 'USD'});

4. CAPI deduplication:
   → Send same event from server with matching event_id
   → Meta deduplicates browser+server fires automatically

5. Verify in Events Manager → Test Events → confirm AEM events fire correctly
```

**Notes:** Without AEM config, iOS 14+ campaigns lose campaign-level attribution. Domain verification is prerequisite. Only events ranked in AEM are attributable to iOS campaigns. Meta is **banned/restricted in RF** — campaigns targeting Russian users must use VK, Telegram, or MyTarget instead.

---

### T-27 · LinkedIn Company-Page Autoposter (Typefully/Taplio API + LinkedIn API)

| Field | Value |
|---|---|
| **Platform** | LinkedIn API + Taplio (or direct UGC Posts API) |
| **Category fit** | LinkedIn Ads · Organic reach amplification for paid campaigns |
| **Trigger** | Schedule: weekdays at 09:00 and 17:00 |
| **Cost** | Taplio ~$49/mo OR LinkedIn API (free with approved app) |
| **Link** | https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/ugc-post-api |

**Flow:**
```
[Content queue in Airtable/Notion — approved posts]
        ↓
[Cron: weekdays 09:00 / 17:00]
        ↓
[Python/n8n: Pull next scheduled post from queue]
        ↓
[LinkedIn UGC Posts API → POST /ugcPosts]
  - author: urn:li:organization:{company_page_id}
  - lifecycleState: PUBLISHED
  - specificContent: MemberNetworkVisibility + media (image/video/article)
        ↓
[Mark post as published in Airtable — post_id, timestamp, url]
        ↓
[LinkedIn Ads: boost top-performing organic posts via Post Boost (Campaign Manager)]
  - Triggered when organic post reaches >100 reactions in 48h
        ↓
[Taplio analytics: track engagement metrics → Airtable export weekly]
```

**Nodes/Steps:** Content queue → LinkedIn UGC Posts API → Airtable update → conditional boost trigger → analytics export  
**Notes:** LinkedIn API requires `w_member_social` (personal) or `w_organization_social` (company page) OAuth scope. Post boosting converts organic content to paid ads — effective for thought leadership + demand gen campaigns.

---

### T-28 · Telegram Ads Manager: Statistics Check + Tgstat/Telemetr → Google Sheets (Python)

| Field | Value |
|---|---|
| **Platform** | Python + Telegram Ads API (tgads) + Tgstat API |
| **Category fit** | Telegram Ads · Performance monitoring + analytics |
| **Trigger** | Cron: daily at 08:00 |
| **Cost** | Tgstat API from ~$20/mo; Telemetr from ~$15/mo |
| **Link** | https://promote.telegram.org/api / https://api.tgstat.ru |

**Flow:**
```
[Cron: daily 08:00]
        ↓
[Python: Telegram Ads API → GET campaigns, adsets, stats]
  - Fields: impressions, clicks, ctr, cpm, spend, conversions
  - Date range: yesterday
        ↓
[Python: Tgstat API → GET /channels/stat for advertised channels]
  - Fields: subscribers, views_per_post, er (engagement rate)
        ↓
[Python: Merge datasets — campaign performance + channel health]
        ↓
[Python: Calculate derived metrics — cost_per_subscriber, cost_per_view]
        ↓
[Python: Google Sheets API → append daily row to stats dashboard]
  - Columns: date, campaign, impressions, clicks, CTR, CPM, spend, subscribers_gained
        ↓
[Python: Flag anomalies — CTR < 0.5% OR CPM > 2× 7-day average]
        ↓
[Python: Telegram bot → send daily digest to marketing chat]
```

**Nodes/Steps:** Telegram Ads API → Tgstat API → merge/calculate → Sheets append → anomaly flag → Telegram digest  
**Key dependencies:** `requests`, `google-auth`, `gspread`  
**Notes:** Telegram Ads requires minimum €2 CPM and €1 minimum daily budget. Tgstat provides channel audience demographics unavailable in native Telegram Ads. Auto-pause via API is not available — flag + manual action required.

---

## 🇷🇺 Russian-Market Playbooks

### R-01 · VK TargetHunter Audience Parser Pipeline

| Field | Value |
|---|---|
| **Platform** | TargetHunter + VK Ads + Python |
| **Category fit** | VK Реклама · Audience segmentation (RF) |
| **Trigger** | Weekly cron or campaign launch |

**Playbook summary:**  
TargetHunter (`targethunter.ru`) is the standard audience parser for VK in Russia, with no equivalent in Western tooling. The pipeline parses active members of competitor VK groups, filters by engagement (activity in last 30 days), chunks into batches, and uploads via VK Ads API (`ads.importTargetContacts`). Audience freshness management (monthly re-parse) and RF personal data compliance (152-ФЗ) are built-in checkpoints.

**Key steps:**
1. Define parsing task in TargetHunter UI or API: group URL + activity filter
2. Export user IDs (CSV) via TargetHunter API key
3. Python: chunk → VK Ads API upload per T-22
4. Weekly cron for refresh; Telegram notification on completion

**RF-specific note:** VK remains primary paid social channel in Russia post-2022. Meta/Instagram **are inaccessible in RF** without VPN and carry legal/political risk for RF advertisers.

---

### R-02 · Telegram Tgstat Analytics Integration

| Field | Value |
|---|---|
| **Platform** | Tgstat API + Telemetr API + Google Sheets |
| **Category fit** | Telegram Ads · Channel audience analytics (RF) |
| **Trigger** | Daily cron |

**Playbook summary:**  
Tgstat (`tgstat.ru`) and Telemetr (`telemetr.io`) are the dominant Telegram channel analytics platforms in Russia. This playbook pulls daily channel metrics (subscribers delta, views per post, ER, CPP — cost per post in native ads), combines with Telegram Ads Manager spend data, and exports to a Google Sheets dashboard with automated anomaly alerts.

**Key metrics tracked:**
- Subscriber growth rate (absolute + %)
- Views per post (reach quality signal)
- Engagement rate (reactions + comments / views)
- Cost per subscriber from Telegram Ads spend
- Channel audience overlap (Tgstat audience intersection tool)

**RF-specific note:** Telemetr offers demographic breakdown (age, gender, geo) for channels with 1,000+ subscribers — useful for validating Telegram Ads audience before spend.

---

### R-03 · ERID Маркировка Full Automation Pipeline

| Field | Value |
|---|---|
| **Platform** | ОРД API + Python + Airtable + LiveDune |
| **Category fit** | Telegram Ads · VK Реклама · RF legal compliance |
| **Trigger** | Pre-launch ad approval hook |

**Playbook summary:**  
Since September 2023, all advertising in Russia requires ERID (Единый Реестр Интернет-Рекламы) token via an accredited ОРД operator. This playbook automates: (1) advertiser/campaign registration with ОРД, (2) ERID token generation per creative, (3) injection of "Реклама. ERID: XXXXXX" label into creative copy, (4) compliance monitoring via LiveDune post-publication verification. Full implementation per T-24.

**Supported ОРД operators:**
- VK ОРД (`ord.vk.com`)
- Яндекс ОРД
- МТС ОРД  
- ОЗОН ОРД
- Медиаскаут (Сбер)

**Key compliance checkpoints:**
- Advertiser INN registered with ОРД before any ad spend
- ERID present in all published ad materials (text, image overlay, video watermark)
- Monthly reporting to ОРД on actual impressions served
- LiveDune monitoring confirms ERID visible in published posts

---

### R-04 · LiveDune Analytics: Influencer + Paid Post Performance Tracking

| Field | Value |
|---|---|
| **Platform** | LiveDune API + Google Sheets + Telegram |
| **Category fit** | VK Реклама · Telegram Ads · Influencer/native ad analytics (RF) |
| **Trigger** | Daily cron + post-publication check |

**Playbook summary:**  
LiveDune (`livedune.ru`) is the dominant RF analytics platform for social media (VK, Telegram, Instagram, YouTube). For paid social campaigns, this playbook uses LiveDune API to: track native ad post performance (views, ER, reach), verify ERID compliance post-publication, compare CPV (cost per view) across channels, and flag underperforming placements for reallocation.

**Key automations:**
1. **Post monitoring setup:** LiveDune API → create monitoring entry for each paid placement URL
2. **Daily metrics pull:** views, reactions, shares, comments → Google Sheets
3. **CPV calculation:** spend ÷ views → flag if CPV > threshold
4. **ERID verification:** confirm "Реклама. ERID:" label visible in post text
5. **Weekly report:** Telegram digest to marketing channel — top/bottom placements

---

### R-05 · Wazzup24 для VK Messenger: Lead Qualification Bot

| Field | Value |
|---|---|
| **Platform** | Wazzup24 + VK API + amoCRM/Bitrix24 |
| **Category fit** | VK Реклама · Messenger lead qualification (RF) |
| **Trigger** | VK community message → Wazzup24 webhook |

**Playbook summary:**  
Wazzup24 (`wazzup24.ru`) is a unified messenger CRM integration platform popular in Russia that bridges VK Messages, WhatsApp, Telegram, and Instagram DMs into amoCRM or Bitrix24. This playbook routes VK Ads click-through leads (who message the VK community) through Wazzup24 → qualification chatbot → CRM deal creation.

**Flow:**
```
[VK Ad → user clicks "Message Community"]
        ↓
[Wazzup24: receives VK message → triggers qualification bot]
        ↓
[Bot: collects — name, phone, interest area (3-step dialog)]
        ↓
[Wazzup24: POST → amoCRM /leads with collected data]
  - Pipeline: VK Входящие лиды
  - Source: VK Реклама
        ↓
[amoCRM: auto-assign to sales rep by product area]
        ↓
[Wazzup24: send confirmation message to user]
        ↓
[amoCRM: trigger email/SMS follow-up sequence]
```

**RF-specific note:** VK Messages are a primary conversion channel for RF e-commerce and services — response time < 5 min is critical for conversion rate. Wazzup24 provides omnichannel inbox for managers handling 100+ daily leads.

---

## 🌍 Global-Market Playbooks

### G-01 · Meta CAPI Full Implementation (Server-Side + Deduplication)

| Field | Value |
|---|---|
| **Platform** | Meta Conversions API + n8n/Python |
| **Category fit** | Meta Ads · Attribution reliability (post-iOS 14, post-3P cookie) |
| **Trigger** | All conversion events (server-side) |

**Playbook summary:**  
Meta's Conversions API (CAPI) is the foundational server-side tracking layer for any serious Meta Ads program. This playbook implements full CAPI with: browser Pixel for immediate signals, server-side CAPI for iOS/cookie-restricted environments, event deduplication via `event_id`, and Event Match Quality (EMQ) optimization. Target EMQ score: 8+ out of 10.

**Key implementation steps:**
1. Enable CAPI in Events Manager → generate access token
2. Server-side endpoint (Node/Python FastAPI) receives all conversion events
3. Hash PII: email (SHA-256), phone (SHA-256), IP (plain), user agent (plain)
4. Forward to CAPI with `event_id` matching Pixel's `event_id`
5. Test Events tool in Events Manager validates deduplication
6. EMQ dashboard monitors match quality — optimize by adding `fbclid` capture from URL

**Global note:** CAPI is essential for markets with high iOS 14+ adoption (US, EU, AU, CA). Without CAPI, Meta under-reports conversions by 20–40%, causing algorithmic under-optimization.

---

### G-02 · Advantage+ Shopping Campaigns (ASC) Automated Scaling

| Field | Value |
|---|---|
| **Platform** | Meta Ads Manager + Revealbot |
| **Category fit** | Meta Ads · Full-funnel automated campaign management |
| **Trigger** | Revealbot rules (ROAS-based scaling) |

**Playbook summary:**  
Advantage+ Shopping Campaigns (ASC) are Meta's ML-automated campaign type for e-commerce — they consolidate prospecting + retargeting into a single campaign with Meta handling placement, audience, and creative optimization. This playbook pairs ASC with Revealbot rules for budget scaling (T-16) and creative refresh (T-17), along with catalog sync (T-25) for DPA.

**Key configuration:**
- Budget: start at 10× target CPA as daily budget
- Attribution: 7-day click (recommended for DPA)
- Creative: upload 10+ assets (images + videos) — let Meta optimize
- Audience: no manual targeting (trust Meta's signal graph)
- Existing customer budget cap: 10–30% (limits retargeting share)
- Scale: +20% every 3 days when ROAS ≥ 2.0 (Revealbot rule)

**Global note:** ASC outperforms manual campaigns in 70%+ of direct-response e-commerce accounts based on published Meta case studies. Primary limitation: less transparency into audience delivery.

---

### G-03 · LinkedIn Matched Audiences: ABM Targeting Pipeline

| Field | Value |
|---|---|
| **Platform** | LinkedIn Marketing API + Python + HubSpot |
| **Category fit** | LinkedIn Ads · Account-Based Marketing |
| **Trigger** | Weekly cron + CRM pipeline updates |

**Playbook summary:**  
This playbook builds a full ABM targeting pipeline on LinkedIn: (1) ICP company list from CRM → LinkedIn Matched Audiences (company list), (2) contact list from CRM → LinkedIn contact targeting (email + title), (3) lookalike expansion from matched audience, (4) retargeting of LinkedIn company page visitors. Full implementation per T-21.

**Key audience layers:**
- **Tier 1 (Active pipeline):** Matched companies from CRM open deals → bid 2× base
- **Tier 2 (ICP prospects):** Matched companies from target account list → bid 1.5× base
- **Tier 3 (Lookalike):** 1% LAL from Tier 1 → standard bid
- **Tier 4 (Retargeting):** Company page visitors (90-day window) → bid 1.75× base

**Global note:** LinkedIn CPMs are 3–5× higher than Meta, but B2B conversion rates justify the cost for deals > $5K ACV. Match rate optimization (company domain + name) typically yields 35–55% coverage.

---

### G-04 · Revealbot Multi-Rule Campaign Governance

| Field | Value |
|---|---|
| **Platform** | Revealbot |
| **Category fit** | Meta Ads · Automated campaign lifecycle management |
| **Trigger** | Multiple rule evaluations (hourly + daily) |

**Playbook summary:**  
A comprehensive Revealbot rule set for full campaign governance — covering scale-up, scale-down, pause/resume, and alert conditions. This eliminates the need for daily manual Ads Manager checks.

**Rule set:**

| Rule | Condition | Action | Frequency |
|---|---|---|---|
| Scale Up | ROAS ≥ 2.0, spend ≥ $50, 3d window | Budget +20% | Every 4h |
| Scale Down | ROAS < 1.0 for 2d | Budget −15% | Daily 08:00 |
| Pause Loser | CTR < 0.5%, spend > $20 | Pause ad | Daily 09:00 |
| Fatigue Alert | Frequency > 3.5 | Slack alert | Daily 07:00 |
| Low Spend Alert | Spend < $5 by noon | Slack alert | Daily 12:00 |
| Overspend Guard | Daily spend > budget × 1.1 | Pause campaign | Hourly |

**Global note:** Revealbot's "campaign performance score" feature aggregates multiple signals into a single 0–100 score — useful for portfolio-level prioritization across 50+ campaigns.

---

### G-05 · Madgicx Creative Testing + Winner Promotion Pipeline

| Field | Value |
|---|---|
| **Platform** | Madgicx |
| **Category fit** | Meta Ads · Creative performance optimization at scale |
| **Trigger** | Creative Cockpit (automated, 48h evaluation cycle) |

**Playbook summary:**  
Madgicx's Creative Cockpit provides automated creative performance scoring across Hook Rate, Hold Rate, ThruPlay%, CTR, and CPC. This playbook uses Creative Cockpit results to automate the full creative lifecycle: upload 10 variants → 48h test → auto-score → pause losers → promote winners → brief new creatives based on winner patterns.

**Creative scoring framework:**

| Metric | Winner threshold | Action |
|---|---|---|
| Hook Rate (3s view ÷ impressions) | > 25% | Promote |
| Hold Rate (ThruPlay ÷ 3s views) | > 40% | Promote |
| CTR (link click ÷ impressions) | > 1.5% | Keep |
| CTR | < 0.8% after $15 spend | Pause |
| Frequency | > 3.5 | Flag for refresh |

**Brief generation:** Madgicx AI analyzes winning creative elements (text hooks, visual style, CTA format) and generates a brief template for new creative production — integrated with Claude Sonnet 4.6 for expanded copy variations.

---

## Appendix: Stats

| Metric | Value |
|---|---|
| **Total templates** | 30 |
| **Section 1 — n8n** | 8 (T-01 through T-08) |
| **Section 2 — Make.com** | 4 (T-09 through T-12) |
| **Section 3 — Zapier** | 3 (T-13 through T-15) |
| **Section 4 — Revealbot / Madgicx / Smartly.io** | 5 (T-16 through T-20) |
| **Section 5 — Custom Python** | 5 (T-21 through T-25) |
| **Section 6 — Platform-Native** | 3 (T-26 through T-28) |
| **Russian-Market Playbooks** | 5 (R-01 through R-05) |
| **Global-Market Playbooks** | 5 (G-01 through G-05) |
| **Platforms covered** | Meta Ads, Meta-аудитории, LinkedIn Ads, VK Реклама, Telegram Ads |
| **AI models used** | Claude claude-sonnet-4-6 (copy), Claude Haiku 4.5 (classification), DALL-E 3 (images), SDXL/Kandinsky 3 (cost-alt) |
| **Meta/Facebook RF ban flag** | Flagged in T-26 (AEM), G-01 (CAPI), R-01 (VK priority) |
| **ERID compliance coverage** | R-03 (full pipeline), T-24 (implementation) |
| **Attribution stack coverage** | CAPI (T-01), SKAdNetwork (T-23), AEM (T-26), sGTM (T-14) |
| **No GPT-4/GPT-3.5** | Confirmed — all LLM references use Claude 4.x / Haiku 4.5 / DALL-E 3 / SDXL / Kandinsky 3 |

---

*Last updated: April 2026*
