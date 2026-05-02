# Intent Data / ABM: Automation Templates & Playbooks

**Research Date:** April 2026
**Context:** B2B marketing — intent data activation, ABM orchestration, account identification, and programmatic gifting flows
**Scope:** n8n, Make.com, Zapier, Reverse-ETL (Hightouch/Census), Python/ML, ABM platform-native integrations, Russian-market data sources

---

## Table of Contents

**Section 1 — n8n**
1. [Flow #01: Bombora Intent Surge → HubSpot Account Score Boost](#flow-01)
2. [Flow #02: Leadfeeder/Dealfront Company Visit → Slack #sales Channel](#flow-02)
3. [Flow #03: Apollo.io Enriched Account List → Smartlead + LinkedIn Parallel](#flow-03)
4. [Flow #04: G2 Buyer Intent → HubSpot Target-Account Audience Add](#flow-04)
5. [Flow #05: TechTarget Priority Engine → Outreach.io Cadence Trigger](#flow-05)
6. [Flow #06: Custom Intent Feed: Website + Podcast + Webinar → Composite Score](#flow-06)

**Section 2 — Make.com**
7. [Flow #07: Clearbit Reveal IP Lookup → CRM Contact Enrichment](#flow-07)
8. [Flow #08: Proxycurl LinkedIn Profile → CRM Enrichment](#flow-08)
9. [Flow #09: Madison Logic Content Syndication → HubSpot Lead Ingest](#flow-09)
10. [Flow #10: Reverse-IP Anonymous Visitor → Email Guess Pipeline](#flow-10)

**Section 3 — Zapier**
11. [Flow #11: 6sense Intent Signal → SDR Task in Salesforce](#flow-11)
12. [Flow #12: Sendoso Gift Trigger: Meeting Booked → Auto-Send Gift](#flow-12)
13. [Flow #13: Alyce Gifting Trigger from Demandbase Intent](#flow-13)
14. [Flow #14: Direct-Mail Trigger: Account Engagement Threshold → Reachdesk Gift](#flow-14)

**Section 4 — Reverse-ETL (Hightouch / Census / Polytomic)**
15. [Flow #15: Demandbase Segment Refresh → LinkedIn Matched Audience](#flow-15)
16. [Flow #16: RollWorks + 6sense Cross-Platform Audience Sync](#flow-16)
17. [Flow #17: LinkedIn Company Follower → Lookalike to Terminus Audience](#flow-17)
18. [Flow #18: 6sense + HubSpot Deal Stage Bidirectional Sync](#flow-18)

**Section 5 — Custom Python / ML**
19. [Flow #19: ZoomInfo Contact Pull for Target Account List (Python Cron)](#flow-19)
20. [Flow #20: People Data Labs Batch Enrichment](#flow-20)
21. [Flow #21: Weekly Account-Tier Re-Scoring (Looker Studio + Python ML)](#flow-21)
22. [Flow #22: Intent Signal Decay Model: Stale Intent → Deprioritize](#flow-22)
23. [Flow #23: Multi-Signal ABM Prioritization: Bombora + G2 + Website → Composite Score](#flow-23)

**Section 6 — ABM Platform-Native**
24. [Flow #24: ABM Campaign Launch: Account List → Terminus + LinkedIn + Email Cadence](#flow-24)
25. [Flow #25: Cognism Contact List → Instantly + Apollo Parallel](#flow-25)
26. [Flow #26: 6sense Segment → LinkedIn Sales Navigator Account List Sync](#flow-26)
27. [Flow #27: Demandbase Journey Stage Change → Internal Slack + CRM Alert](#flow-27)

**Russian-Market Playbooks**
28. [Flow #28: Kontur.Fokus ИНН Resolve + Company Data → CRM Fill](#flow-28)
29. [Flow #29: СПАРК-Интерфакс Risk Check → Lead Scoring Rule](#flow-29)
30. [Flow #30: ИНН-by-Domain: Rusprofile → CRM Enrichment](#flow-30)

**Global-Market Playbooks**
31. [Flow #31: 6sense + HubSpot Full-Funnel Intent Activation](#flow-31)
32. [Flow #32: Bombora Intent Surge → Outreach.io Sequence Enrollment](#flow-32)
33. [Flow #33: Demandbase Journey Stage → LinkedIn Conversation Ads Trigger](#flow-33)
34. [Flow #34: Sendoso Meeting-Booked Gift + Post-Meeting Follow-Up](#flow-34)
35. [Flow #35: Clearbit Reveal → Anonymous-to-Known Visitor Enrichment](#flow-35)

---

## Section 1 — n8n

---

### Flow #01 {#flow-01}

#### Bombora Intent Surge → HubSpot Account Score Boost (n8n + Bombora API)

**Platform:** n8n
**Source URL:** https://n8n.io/workflows/ — slug placeholder — verify
**Category:** Intent data activation → CRM scoring
**Complexity:** Intermediate
**Estimated Setup Time:** 60–90 minutes

##### Signal Logic

Bombora monitors content consumption patterns across 5,000+ B2B publisher sites. When a company's topic score for a tracked keyword crosses a configurable "surge" threshold, this flow immediately adjusts the HubSpot company score, adds the account to an ABM audience, and fires a Slack alert to the owning AE.

##### Step-by-Step Process

```
[TRIGGER: Bombora Webhook / Scheduled API Pull — every 4 h]
     |
     v
1. Bombora Intent API
   — Pull /company-surge endpoint for configured topic clusters
   — Filter: surge_score >= 60, topic relevance >= 0.7
   — Output: domain, company_name, topic_name, surge_score, week_over_week_delta
     |
     v
2. n8n Filter Node
   — Exclude accounts already in "Active Outreach" HubSpot pipeline stage
   — Deduplicate on company domain (cache in Redis/Google Sheets)
     |
     v
3. HubSpot API — Update Company Property
   — PATCH /crm/v3/objects/companies/{id}/properties
   — Set: intent_score = surge_score, intent_topic = topic_name
   — Increment: abm_account_score += 25 (custom numeric property)
     |
     v
4. HubSpot API — Enroll in Workflow
   — POST /automation/v4/enrollments
   — Target workflow: "High-Intent ABM Nurture"
     |
     v
5. Slack Webhook
   — Post to #sales-intent-alerts
   — Message: "🎯 {company} surging on '{topic}' (score {surge_score}). Owner: @{ae_name}"
     |
     v
[OUTPUT] HubSpot score updated + AE notified within 5 min of surge detection
```

##### Key Configuration

```json
{
  "bombora_api_key": "{{ $env.BOMBORA_API_KEY }}",
  "surge_threshold": 60,
  "topics": ["marketing analytics", "B2B data", "intent data platform"],
  "hubspot_score_property": "abm_account_score",
  "score_boost": 25,
  "slack_channel": "#sales-intent-alerts"
}
```

##### Required Credentials

| Service | Credential Type |
|---------|----------------|
| Bombora | API Key (via Bombora dashboard → Integrations) |
| HubSpot | Private App Token (scopes: crm.objects.companies.write, automation.flows.write) |
| Slack | Incoming Webhook URL |

##### Caveats

- Bombora API access requires an active subscription ($15k+/yr contract); no free tier.
- The surge endpoint returns weekly aggregates, not real-time events. Poll at most once per 4 hours to stay within rate limits.

---

### Flow #02 {#flow-02}

#### Leadfeeder / Dealfront Company Visit → Slack #sales Channel (Webhook)

**Platform:** n8n
**Source URL:** https://n8n.io/workflows/ — slug placeholder — verify
**Category:** IP identification → sales alert
**Complexity:** Beginner
**Estimated Setup Time:** 20–30 minutes

##### Signal Logic

Leadfeeder (rebranded Dealfront) deanonymizes website visitors by reverse-IP lookup and firmographic matching. When a target account lands on a high-intent page (pricing, /demo, /compare), this flow fires a Slack alert with enriched context in under 60 seconds.

##### Step-by-Step Process

```
[TRIGGER: Leadfeeder Webhook — "New Visit" event]
     |
     v
1. Webhook Receiver (n8n)
   — Payload: company_name, domain, pages_visited[], visit_duration, location
     |
     v
2. Filter Node
   — Pass only if: domain in target_account_list OR pages_visited includes "pricing|demo|compare"
   — Block: ISPs, universities, own company domain
     |
     v
3. HubSpot Lookup (optional enrichment)
   — GET /crm/v3/objects/companies?domain={domain}
   — Append: current deal stage, account owner
     |
     v
4. Slack Message
   — Channel: #sales-hot-visitors
   — Content: company name, visited pages, duration, deal stage, AE @mention
     |
     v
[OUTPUT] Real-time Slack alert — average latency < 90 seconds from page visit
```

##### Notes

- Dealfront offers a native Zapier + Slack integration; use n8n for custom filtering logic and HubSpot enrichment.
- Free Leadfeeder plan limited to 100 identified companies/month; paid tiers unlock full history.

---

### Flow #03 {#flow-03}

#### Apollo.io Enriched Company List → Smartlead + LinkedIn Outreach Parallel (n8n)

**Platform:** n8n
**Source URL:** https://n8n.io/workflows/ — slug placeholder — verify
**Category:** Account list enrichment → multi-channel outreach
**Complexity:** Advanced
**Estimated Setup Time:** 2–3 hours

##### Signal Logic

Takes a raw account list (CSV, HubSpot view, or Bombora export), enriches each account via Apollo.io to find decision-maker contacts, then forks into two parallel branches: (a) email sequence in Smartlead and (b) LinkedIn connection request via a compliant automation tool.

##### Step-by-Step Process

```
[TRIGGER: Google Sheets row added OR HubSpot list webhook]
     |
     v
1. Apollo.io API — Organization Search
   — POST /organizations/search
   — Query: domain, employee_count_range, industry
   — Output: apollo_id, founded_year, tech_stack[], funding_total
     |
     v
2. Apollo.io API — People Search
   — POST /people/search
   — Filter: seniority=[vp,director,c_suite], department=[marketing,sales,revenue]
   — Output: contact name, title, email (verified), linkedin_url
     |
     v
3. Split into Parallel Branches
   ├── Branch A: Smartlead API
   │    — POST /v1/client/campaign/add-lead
   │    — Add contact with personalization fields: company, title, tech_stack hint
   │    — Assign to active campaign ID
   │
   └── Branch B: LinkedIn Outreach (Heyreach or La Growth Machine)
        — POST connection request with note referencing intent signal
        — Rate limit: max 20 requests/day per LinkedIn account
     |
     v
4. Google Sheets — Log Enrollment
   — Record: contact_id, email, linkedin_url, campaign_id, enrolled_at
     |
     v
[OUTPUT] Contact in email cadence + LinkedIn queue within 3 minutes of account added
```

##### Caveats

- LinkedIn automation (step 3B) carries ToS risk. Use at own discretion with dedicated LinkedIn accounts. Official LinkedIn APIs do not support connection request automation outside Sales Navigator's official partner ecosystem.
- Apollo rate limit: 500 org searches/min on Growth plan.

---

### Flow #04 {#flow-04}

#### G2 Buyer Intent → HubSpot Target-Account Audience Add (Webhook)

**Platform:** n8n
**Source URL:** https://n8n.io/workflows/ — slug placeholder — verify
**Category:** Review-site intent → CRM audience
**Complexity:** Intermediate
**Estimated Setup Time:** 45 minutes

##### Signal Logic

G2 Buyer Intent identifies companies actively researching your product category or specific competitors on G2. This flow receives G2's webhook, matches the visiting account to a HubSpot record, and adds it to a target-account static list for retargeting.

##### Step-by-Step Process

```
[TRIGGER: G2 Intent Webhook — account viewed category/competitor page]
     |
     v
1. G2 Webhook Receiver
   — Payload: company_name, domain, intent_type (category|competitor|product), signal_date
     |
     v
2. HubSpot API — Company Search by Domain
   — GET /crm/v3/objects/companies/search
   — Match on domain property
     |
     v
3. Conditional Branch
   ├── Existing company → update intent properties + add to list
   └── New company → create record → add to list
     |
     v
4. HubSpot — Add to Static List
   — POST /contacts/v1/lists/{list_id}/add
   — List: "G2 Buyer Intent Q2-2026"
     |
     v
5. HubSpot — Set Company Properties
   — g2_intent_type, g2_intent_date, g2_competitor_viewed
     |
     v
[OUTPUT] Account flagged in HubSpot within 2 minutes, available for ad retargeting sync
```

---

### Flow #05 {#flow-05}

#### TechTarget Priority Engine → Outreach.io Cadence Trigger (n8n + S2S)

**Platform:** n8n
**Source URL:** https://n8n.io/workflows/ — slug placeholder — verify
**Category:** Content syndication intent → sales sequencing
**Complexity:** Advanced
**Estimated Setup Time:** 3–4 hours

##### Signal Logic

TechTarget Priority Engine surfaces prospects who have consumed IT-focused content (whitepapers, webcasts) on TechTarget's network. Server-to-server (S2S) delivery pushes prospect records to an n8n endpoint, which enriches, deduplicates, and enrolls them into Outreach.io sequences.

##### Step-by-Step Process

```
[TRIGGER: TechTarget S2S POST to n8n webhook endpoint]
     |
     v
1. n8n Webhook Receiver
   — Payload: first_name, last_name, email, company, title, content_consumed[], intent_score
     |
     v
2. Clearbit Enrichment (optional)
   — Append: company size, industry, tech_stack, linkedin_url
     |
     v
3. Outreach.io API — Prospect Lookup or Create
   — GET /api/v2/prospects?filter[emails]={email}
   — Create if not found
     |
     v
4. Outreach.io API — Add to Sequence
   — POST /api/v2/sequenceStates
   — Assign sequence_id based on: content_topic → persona map
     |
     v
5. HubSpot Sync
   — PATCH company intent_source = "TechTarget", intent_date = today
     |
     v
[OUTPUT] Prospect in personalized Outreach.io cadence referencing the exact content consumed
```

---

### Flow #06 {#flow-06}

#### Custom Intent Feed: Website + Podcast Listens + Webinar → Composite Score (n8n)

**Platform:** n8n
**Source URL:** https://n8n.io/workflows/ — slug placeholder — verify
**Category:** Multi-source intent aggregation
**Complexity:** Advanced
**Estimated Setup Time:** 4–6 hours

##### Signal Logic

Aggregates first-party intent signals from three channels — website behavior (via Clearbit/RB2B), podcast listener data (via Spotify Ads or Transistor.fm analytics), and webinar attendance (via Zoom Events) — into a rolling 30-day composite intent score per account.

##### Step-by-Step Process

```
[TRIGGER: Scheduled — nightly at 02:00 UTC]
     |
     v
1. Fetch Website Sessions
   — Clearbit Reveal or RB2B webhook log (Google Sheets / BigQuery)
   — Score weight: 1 pt / page view, 5 pts / pricing/demo page
     |
     v
2. Fetch Podcast Data
   — Transistor.fm API — GET /v1/analytics/episodes
   — Match listener email (if captured via gate) → account domain
   — Score weight: 3 pts / episode listen > 50%
     |
     v
3. Fetch Webinar Attendance
   — Zoom Events API — GET /webinars/{id}/registrants?status=approved
   — Score weight: 8 pts / attended, 4 pts / registered-only
     |
     v
4. Aggregate per Domain
   — Sum scores across signal types
   — Apply 30-day exponential decay (score * 0.9^days_since)
     |
     v
5. HubSpot Batch Update
   — PATCH company properties: composite_intent_score, last_intent_signal, intent_channel_mix
     |
     v
6. Trigger Enrollment if Score >= 40
   — Enroll in HubSpot "Hot Accounts" workflow
     |
     v
[OUTPUT] Daily refreshed composite intent score for every identified account
```

---

## Section 2 — Make.com

---

### Flow #07 {#flow-07}

#### Clearbit Reveal IP Lookup → CRM Contact Enrichment (Make)

**Platform:** Make.com
**Source URL:** https://www.make.com/en/integrations/clearbit — slug placeholder — verify
**Category:** IP deanonymization → CRM enrichment
**Complexity:** Beginner
**Estimated Setup Time:** 20–30 minutes

##### Signal Logic

Clearbit Reveal identifies the company behind an anonymous website visitor's IP address. Make.com receives the enriched payload and creates or updates a CRM record with firmographic data.

##### Step-by-Step Process

```
[TRIGGER: Webhook — Clearbit Reveal JS pixel fires on page load]
     |
     v
1. Make Webhook Module
   — Receives: ip, company.name, company.domain, company.category.industry,
               company.metrics.employees, company.geo.country
     |
     v
2. Router Module
   ├── Route A: HubSpot — Search company by domain
   │    ├── Found → update enrichment fields
   │    └── Not found → create new company record
   │
   └── Route B (parallel): Log to Google Sheets for weekly ABM review
     |
     v
3. HubSpot Module — Set Properties
   — clearbit_industry, clearbit_employee_count, clearbit_country, reveal_date
     |
     v
[OUTPUT] Anonymous visitor company data in CRM within seconds
```

##### Notes

- Clearbit Reveal requires a paid plan; pricing starts ~$800/mo.
- For a free/low-cost alternative, consider Snitcher or RB2B (US-focused).

---

### Flow #08 {#flow-08}

#### Proxycurl LinkedIn Profile → CRM Enrichment (Make)

**Platform:** Make.com
**Source URL:** https://www.make.com/en/integrations/ — slug placeholder — verify
**Category:** LinkedIn data enrichment → CRM
**Complexity:** Intermediate
**Estimated Setup Time:** 45 minutes

##### Signal Logic

Given a LinkedIn profile URL (from an inbound form, Sales Navigator export, or manual entry), Proxycurl fetches the structured profile data and writes it to the CRM contact record. Eliminates manual copy-paste and enriches beyond what LinkedIn shows directly.

##### Step-by-Step Process

```
[TRIGGER: HubSpot Contact Created OR Google Sheets row with linkedin_url]
     |
     v
1. Make — HTTP Module (Proxycurl API)
   — GET https://nubela.co/proxycurl/api/v2/linkedin?url={linkedin_url}
   — Headers: Authorization: Bearer {{ PROXYCURL_API_KEY }}
   — Response: headline, summary, experience[], education[], skills[], follower_count
     |
     v
2. Make — Data Parser
   — Extract: current_company, current_title, years_in_role, past_companies[]
     |
     v
3. HubSpot — Update Contact
   — PATCH contact properties:
     proxycurl_headline, proxycurl_summary, linkedin_follower_count,
     current_company_duration_months
     |
     v
[OUTPUT] Fully enriched CRM contact — no manual data entry required
```

##### Caveats

- Proxycurl costs ~$0.01 per profile lookup. At scale (10k contacts), budget ~$100/month.
- Proxycurl retrieves cached public LinkedIn data; freshness is 29 days.
- LinkedIn's ToS restricts scraping even via third-party APIs. Proxycurl operates in a gray area — use for prospecting research, not mass automated contact creation.

---

### Flow #09 {#flow-09}

#### Madison Logic Content Syndication → HubSpot Lead Ingest (Make + S2S)

**Platform:** Make.com
**Source URL:** https://www.make.com/en/integrations/ — slug placeholder — verify
**Category:** Content syndication → lead routing
**Complexity:** Intermediate
**Estimated Setup Time:** 1–2 hours

##### Signal Logic

Madison Logic delivers leads from content syndication campaigns (whitepapers, webinars hosted on IT publisher sites) via a server-to-server (S2S) POST to a Make.com webhook. Make normalizes the payload, deduplicates, and creates HubSpot contacts with campaign attribution.

##### Step-by-Step Process

```
[TRIGGER: Madison Logic S2S POST to Make webhook]
     |
     v
1. Make Webhook
   — Payload: first_name, last_name, email, company, title, phone,
              ml_content_title, ml_campaign_id, consent_captured
     |
     v
2. Data Validator
   — Verify email format (regex)
   — Verify consent_captured = true (GDPR gate)
     |
     v
3. HubSpot — Search Contact by Email
   ├── Found → update lead_source, last_content_consumed
   └── Not found → create contact with full payload
     |
     v
4. HubSpot — Enroll in Workflow
   — "ML Content Download — MQL Nurture"
     |
     v
5. Slack Notification (high-intent accounts only)
   — If company in target_account_list: notify #abm-alerts
     |
     v
[OUTPUT] Content syndication leads in HubSpot within 5 minutes of capture
```

---

### Flow #10 {#flow-10}

#### Reverse-IP Anonymous Visitor → Email Guess Pipeline (Make + Clearbit + Hunter)

**Platform:** Make.com
**Source URL:** https://www.make.com/en/integrations/ — slug placeholder — verify
**Category:** Anonymous visitor → outbound prospect identification
**Complexity:** Advanced
**Estimated Setup Time:** 2 hours

##### Signal Logic

For anonymous visitors who cannot be identified by a tracked email, this flow combines Clearbit Reveal (company identification from IP) + Hunter.io (email pattern guess for decision-makers at that company) to create an outbound prospect record. High false-positive rate — use downstream validation before sending.

##### Step-by-Step Process

```
[TRIGGER: Webhook from Clearbit Reveal — anonymous visitor identified]
     |
     v
1. Clearbit Reveal Payload
   — company.domain, company.name, company.metrics.employees
     |
     v
2. Filter: Only companies with 50–5000 employees in target industries
     |
     v
3. Apollo.io — Find Decision Makers at Domain
   — GET /people/search?organization_domains[]={domain}&titles[]=VP,Director,CMO
     |
     v
4. Hunter.io — Verify Emails
   — GET /v2/email-verifier?email={guessed_email}
   — Accept only "deliverable" status
     |
     v
5. HubSpot — Create Contact (status: "Anonymous Visitor Prospect")
   — Set properties: source = "reverse_ip", visit_page, visit_date
     |
     v
6. Flag for Human Review (not auto-enrolled in sequence)
   — Add to "Reverse-IP Review" HubSpot list
     |
     v
[OUTPUT] Prospective contacts identified from anonymous traffic — requires human review before outreach
```

##### Important Notes

- This flow identifies likely decision-makers based on company visit, not individual intent. Treat all output as unverified prospects, not confirmed buyers.
- Sending cold email without prior consent to reverse-IP derived contacts may violate CAN-SPAM / GDPR depending on jurisdiction. Always include opt-out mechanisms.

---

## Section 3 — Zapier

---

### Flow #11 {#flow-11}

#### 6sense Intent Signal → SDR Task in Salesforce (Zapier)

**Platform:** Zapier
**Source URL:** https://zapier.com/apps/6sense/integrations/salesforce — slug placeholder — verify
**Category:** Predictive intent → sales task creation
**Complexity:** Intermediate
**Estimated Setup Time:** 30–45 minutes

##### Signal Logic

6sense uses AI to predict when an account is in an active buying cycle, even before the prospect fills out a form. When 6sense moves an account from "Awareness" to "Decision" buying stage, Zapier automatically creates an SDR task in Salesforce with full context.

##### Step-by-Step Process

```
[TRIGGER: 6sense Webhook — account reaches "Decision" buying stage]
     |
     v
1. Zapier Trigger (Webhooks by Zapier — Catch Hook)
   — Payload: account_id, account_name, domain, 6qa_stage, top_keywords[],
              predicted_revenue, crm_account_id
     |
     v
2. Zapier Action — Salesforce: Find Record
   — Search Accounts by CRM account_id or domain
   — Output: account owner (assigned AE/SDR)
     |
     v
3. Zapier Action — Salesforce: Create Task
   — Subject: "6sense High-Intent: {account_name} in Decision Stage"
   — Due Date: today + 1 business day
   — Description: Top intent keywords, predicted buy date range, 6sense profile link
   — Assigned To: account owner
   — Status: Not Started
     |
     v
4. Zapier Action — Slack: Send Channel Message
   — Post to #sdrs-high-intent
   — Include: account name, 6QA stage, top 3 keywords
     |
     v
[OUTPUT] SDR has an actionable Salesforce task with full intent context within 2 minutes
```

##### Required Zaps

- 6sense → Salesforce (Task Create): 1 Zap
- 6sense → Slack (optional alert): 1 additional Zap or multi-step in same Zap

---

### Flow #12 {#flow-12}

#### Sendoso Gift Trigger: Meeting Booked → Auto-Send Gift (Zapier)

**Platform:** Zapier
**Source URL:** https://zapier.com/apps/sendoso/integrations/calendly — slug placeholder — verify
**Category:** Meeting booked → physical gifting
**Complexity:** Beginner
**Estimated Setup Time:** 20 minutes

##### Signal Logic

When a prospect books a meeting (Calendly, Chili Piper, or HubSpot Meetings), Zapier triggers Sendoso to automatically send a curated gift or e-gift to the prospect's registered address — creating a positive pre-meeting impression and reducing no-show rates.

##### Step-by-Step Process

```
[TRIGGER: Calendly — Invitee Created]
     |
     v
1. Zapier Trigger
   — Payload: invitee_email, invitee_name, event_type, scheduled_time, meeting_link
     |
     v
2. Zapier Filter (optional)
   — Only trigger for meetings booked via "Enterprise Demo" event type
   — Skip if invitee domain is competitor or partner
     |
     v
3. Zapier Action — Sendoso: Send Touch
   — Recipient: invitee_email, invitee_name
   — Touch type: eGift (e.g., $25 Amazon or Starbucks)
   — Message: "Looking forward to our conversation on {scheduled_time}!"
     |
     v
4. Zapier Action — HubSpot: Update Contact
   — Set: sendoso_gift_sent = true, sendoso_gift_date = today
     |
     v
[OUTPUT] Gift delivered to prospect inbox within minutes of booking; no-show rate typically drops 20–40%
```

##### Notes

- Sendoso pricing: Postage + gift cost + platform fee (~$15–50/touch for eGifts).
- Gift budget should be pre-approved in Sendoso and assigned to the triggering campaign.

---

### Flow #13 {#flow-13}

#### Alyce Gifting Trigger from Demandbase Intent (Zapier)

**Platform:** Zapier
**Source URL:** https://zapier.com/apps/alyce/integrations/ — slug placeholder — verify
**Category:** ABM intent → personalized gifting
**Complexity:** Intermediate
**Estimated Setup Time:** 45 minutes

##### Signal Logic

When Demandbase detects a target account reaching "Purchase" intent stage, Zapier sends a personalized gift invitation via Alyce. Alyce's AI picks the right gift based on the prospect's LinkedIn profile (hobbies, interests), increasing acceptance rates vs. generic gifts.

##### Step-by-Step Process

```
[TRIGGER: Demandbase Webhook — account intent stage = "Purchase"]
     |
     v
1. Zapier Trigger
   — Payload: account_name, domain, intent_stage, top_keywords, account_owner_email
     |
     v
2. Zapier Action — Salesforce or HubSpot: Find Contact
   — Search for primary contact at account (title priority: VP, Director, Manager)
   — Output: contact_name, contact_email, linkedin_url
     |
     v
3. Zapier Action — Alyce: Create Gift
   — Recipient: contact_name, contact_email
   — Budget: $50 (configurable per campaign)
   — Note: "Noticed you've been researching {top_keywords[0]} — thought you'd appreciate this!"
   — Gift selection: Alyce AI auto-selects based on recipient profile
     |
     v
4. Zapier Action — CRM Update
   — Log: alyce_gift_sent = true, alyce_gift_date, alyce_campaign = "Demandbase Purchase Stage"
     |
     v
[OUTPUT] Personalized gift invitation in prospect inbox within 5 minutes of intent signal
```

---

### Flow #14 {#flow-14}

#### Direct-Mail Trigger: Account Engagement Threshold → Reachdesk Gift (Zapier)

**Platform:** Zapier
**Source URL:** https://zapier.com/apps/reachdesk/integrations/ — slug placeholder — verify
**Category:** Multi-touch engagement threshold → physical direct mail
**Complexity:** Intermediate
**Estimated Setup Time:** 1 hour

##### Signal Logic

When a HubSpot contact accumulates a high engagement score (email opens, website visits, content downloads) from a target account, Zapier triggers Reachdesk to send a physical direct-mail package — bridging digital intent with physical presence.

##### Step-by-Step Process

```
[TRIGGER: HubSpot — Contact Property Changed: engagement_score >= 80]
     |
     v
1. Zapier Trigger
   — Payload: contact_id, email, name, company, engagement_score, postal_address
     |
     v
2. Zapier Filter
   — Confirm: reachdesk_gift_sent != true (prevent duplicate sends)
   — Confirm: postal_address is populated
     |
     v
3. Zapier Action — Reachdesk: Create Send
   — Recipient: name, email, postal_address
   — Campaign: "High-Engagement ABM Outreach"
   — Item: Pre-configured package (e.g., branded notebook + coffee set)
     |
     v
4. Zapier Action — HubSpot: Update Contact
   — Set: reachdesk_gift_sent = true, reachdesk_send_date = today
     |
     v
[OUTPUT] Physical package dispatched; typical delivery 3–5 business days (US), 7–14 days (international)
```

---

## Section 4 — Reverse-ETL (Hightouch / Census / Polytomic)

---

### Flow #15 {#flow-15}

#### Demandbase Segment Refresh → LinkedIn Matched Audience (Reverse-ETL)

**Platform:** Hightouch
**Source URL:** https://hightouch.com/integrations/linkedin — slug placeholder — verify
**Category:** ABM segment → paid social audience sync
**Complexity:** Intermediate
**Estimated Setup Time:** 1–2 hours

##### Signal Logic

As Demandbase updates its account segments (e.g., "In-Market: Q2 2026"), those accounts must be reflected in LinkedIn Matched Audiences to serve targeted ads to the right personas. Manual export/upload is slow and error-prone; Hightouch automates this as a daily sync.

##### Step-by-Step Process

```
[SCHEDULE: Daily at 06:00 UTC]
     |
     v
1. Data Source: Snowflake or BigQuery
   — Table: demandbase_segment_accounts (refreshed nightly by Demandbase → data warehouse connector)
   — Query: SELECT domain, company_name FROM demandbase_segments
             WHERE segment_name = 'In-Market Q2 2026' AND active = TRUE
     |
     v
2. Hightouch Model
   — SQL model selecting: domain, normalized_company_name
     |
     v
3. Hightouch Sync → LinkedIn Matched Audience
   — Destination: LinkedIn Ads — Matched Audience (Company List type)
   — Match key: company domain
   — Sync mode: Full replace (overwrite daily)
   — Audience name: "Demandbase In-Market — Auto-Synced"
     |
     v
[OUTPUT] LinkedIn audience updated daily; ads only served to currently in-market accounts
```

##### Notes

- LinkedIn Matched Audiences minimum size: 300 companies. Ensure segment meets this threshold.
- Hightouch requires Snowflake/BigQuery/Redshift/Postgres as source — no direct Demandbase → Hightouch without warehouse intermediary.

---

### Flow #16 {#flow-16}

#### RollWorks + 6sense Cross-Platform Audience Sync (Reverse-ETL: Census)

**Platform:** Census
**Source URL:** https://www.getcensus.com/integrations — slug placeholder — verify
**Category:** Multi-platform ABM audience deduplication
**Complexity:** Advanced
**Estimated Setup Time:** 3–5 hours

##### Signal Logic

ABM programs often run 6sense for predictive intent and RollWorks for programmatic advertising. Without syncing account lists between them, you get inconsistent audience definitions and wasted spend. Census syncs a unified account list from the data warehouse to both platforms simultaneously.

##### Step-by-Step Process

```
[SCHEDULE: Every 6 hours]
     |
     v
1. dbt Model in Warehouse
   — Joins: 6sense_account_signals + rollworks_engaged_accounts + crm_target_accounts
   — Output: unified_abm_list (domain, tier, composite_score, assigned_ae)
     |
     v
2. Census Sync A → 6sense
   — Destination: 6sense Account Segments API
   — Map: domain → account_domain, tier → segment_tier
     |
     v
3. Census Sync B → RollWorks
   — Destination: RollWorks Account Groups API
   — Map: domain → domain, tier → account_group_name
     |
     v
4. Census Sync C → HubSpot (optional)
   — Update company: abm_tier, abm_composite_score, abm_last_sync
     |
     v
[OUTPUT] All three platforms share identical account lists — consistent targeting + unified reporting
```

---

### Flow #17 {#flow-17}

#### LinkedIn Company Follower → Lookalike to Terminus Audience (Sales Navigator Export)

**Platform:** Hightouch / Polytomic
**Source URL:** https://hightouch.com/integrations/terminus — slug placeholder — verify
**Category:** Follower-based lookalike → display ad targeting
**Complexity:** Advanced
**Estimated Setup Time:** 4 hours

##### Signal Logic

Companies following your LinkedIn page have demonstrated a passive interest signal. Exporting these via Sales Navigator, enriching with firmographics, generating a lookalike account list via Clearbit/ZoomInfo, and syncing that list to Terminus for display ad targeting extends your reach to similar high-fit accounts.

##### Step-by-Step Process

```
[TRIGGER: Weekly — Monday 07:00 UTC]
     |
     v
1. Sales Navigator Export (Manual or API)
   — Export: company followers list → CSV
   — Fields: company_name, domain, industry, employee_count, country
   ⚠️ LinkedIn Sales Navigator private API — ToS risk for automated export; manual export recommended
     |
     v
2. Load to Warehouse (Python script or Fivetran)
   — Upsert to followers_base table
     |
     v
3. Lookalike Modeling (Python + Clearbit/ZoomInfo)
   — Fit score model: ICP match on industry, size, tech_stack
   — Select top 500 lookalike accounts not already in CRM
     |
     v
4. Hightouch Sync → Terminus
   — Destination: Terminus Account List
   — List name: "LinkedIn Follower Lookalike — {week}"
   — Sync mode: append + expire (remove accounts inactive > 60 days)
     |
     v
[OUTPUT] Display ads targeting 500 lookalike accounts closely matching your existing follower base
```

##### Caveats

- Automated LinkedIn data export via private APIs violates LinkedIn ToS. Use official Sales Navigator data exports or the LinkedIn Marketing API Partner Program for compliant bulk access.

---

### Flow #18 {#flow-18}

#### 6sense + HubSpot Deal Stage Bidirectional Sync (Reverse-ETL: Hightouch)

**Platform:** Hightouch
**Source URL:** https://hightouch.com/integrations/6sense — slug placeholder — verify
**Category:** CRM ↔ intent platform bidirectional sync
**Complexity:** Advanced
**Estimated Setup Time:** 4–6 hours

##### Signal Logic

Keeps 6sense account buying stages aligned with HubSpot deal stages. When a HubSpot deal progresses to "Proposal Sent," 6sense adjusts its outreach recommendations. When 6sense detects renewed buying signals on a closed-lost account, HubSpot re-opens the opportunity automatically.

##### Step-by-Step Process

```
[SCHEDULE: Every 2 hours]
     |
     v
Direction A: HubSpot → 6sense
1. Warehouse Query: HubSpot deals with recent stage change
2. Hightouch Sync → 6sense Account API
   — Map HubSpot stage → 6sense CRM_stage field
   — Trigger: 6sense suppresses outreach ads for "Closed Won" accounts

Direction B: 6sense → HubSpot
1. 6sense Webhook or daily export → Warehouse (via Fivetran)
2. Hightouch Sync → HubSpot
   — If 6sense buying_stage = "Decision" AND hubspot_deal_stage = "Closed Lost":
     → Create new HubSpot deal: "Re-Engaged — Intent Signal {date}"
   — Update: company.6sense_qa_stage, company.6sense_last_updated
     |
     v
[OUTPUT] CRM and intent platform perpetually in sync — no stale stage data or missed re-engagement signals
```

---

## Section 5 — Custom Python / ML

---

### Flow #19 {#flow-19}

#### ZoomInfo Contact Pull for Target Account List (Python Cron)

**Platform:** Python (requests + schedule)
**Source URL:** https://developer.zoominfo.com/ — slug placeholder — verify
**Category:** Contact intelligence → CRM population
**Complexity:** Intermediate
**Estimated Setup Time:** 2–3 hours

##### Signal Logic

Given a target account list (ICP companies identified via ABM scoring), this cron job queries ZoomInfo's API nightly to pull decision-maker contacts for each account, then upserts them into HubSpot. Ensures the contact database stays current as people change jobs.

```python
# zoominfo_account_pull.py
import os, requests, schedule, time
from datetime import datetime

ZOOMINFO_CLIENT_ID = os.environ["ZOOMINFO_CLIENT_ID"]
ZOOMINFO_CLIENT_SECRET = os.environ["ZOOMINFO_CLIENT_SECRET"]
HUBSPOT_TOKEN = os.environ["HUBSPOT_TOKEN"]

def get_zoominfo_token():
    r = requests.post("https://api.zoominfo.com/authenticate", json={
        "username": ZOOMINFO_CLIENT_ID,
        "password": ZOOMINFO_CLIENT_SECRET
    })
    return r.json()["jwt"]

def search_contacts(domain: str, token: str) -> list[dict]:
    r = requests.post(
        "https://api.zoominfo.com/search/contact",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "matchCompanyInput": [{"companyWebsite": domain}],
            "personHasManagedPersons": True,
            "jobFunctions": ["Marketing", "Sales", "Revenue Operations"],
            "managementLevel": ["VP Level", "Director Level", "C-Level"],
            "outputFields": ["firstName","lastName","email","title","linkedInUrl","phone"]
        }
    )
    return r.json().get("data", {}).get("outputFields", [])

def upsert_hubspot_contact(contact: dict):
    payload = {
        "properties": {
            "email": contact.get("email"),
            "firstname": contact.get("firstName"),
            "lastname": contact.get("lastName"),
            "jobtitle": contact.get("title"),
            "linkedin_url": contact.get("linkedInUrl"),
            "phone": contact.get("phone"),
            "lead_source": "ZoomInfo ABM Pull",
            "zoominfo_sync_date": datetime.utcnow().isoformat()
        }
    }
    requests.post(
        "https://api.hubapi.com/crm/v3/objects/contacts/upsert",
        headers={"Authorization": f"Bearer {HUBSPOT_TOKEN}"},
        json={"inputs": [{"idProperty": "email", "properties": payload["properties"]}]}
    )

def run():
    token = get_zoominfo_token()
    # Load target account list from CSV or HubSpot view
    with open("target_accounts.csv") as f:
        domains = [line.strip() for line in f if line.strip()]
    for domain in domains:
        contacts = search_contacts(domain, token)
        for contact in contacts[:5]:  # Max 5 contacts per account
            if contact.get("email"):
                upsert_hubspot_contact(contact)
    print(f"[ZOOMINFO_PULL] Processed {len(domains)} accounts at {datetime.utcnow()}")

schedule.every().day.at("02:00").do(run)
while True:
    schedule.run_pending()
    time.sleep(60)
```

##### Notes

- ZoomInfo API requires an Enterprise plan contract ($20k+/yr). No self-serve access.
- Rate limit: 2,000 contact API calls/day on standard plans.

---

### Flow #20 {#flow-20}

#### People Data Labs Batch Enrichment (Python)

**Platform:** Python (httpx + asyncio)
**Source URL:** https://docs.peopledatalabs.com/docs/bulk-enrichment — slug placeholder — verify
**Category:** Bulk contact enrichment
**Complexity:** Beginner–Intermediate
**Estimated Setup Time:** 1–2 hours

##### Signal Logic

PDL's Bulk Enrichment API processes up to 100 contacts per request. This script takes a CSV of name + company + email records, enriches them with job history, skills, education, and social profiles, then writes back an enriched CSV.

```python
# pdl_batch_enrich.py
import os, asyncio, httpx, csv, json

PDL_API_KEY = os.environ["PDL_API_KEY"]

async def enrich_batch(client: httpx.AsyncClient, batch: list[dict]) -> list[dict]:
    payload = {
        "requests": [
            {
                "params": {"email": row["email"]},
                "metadata": {"row_id": idx}
            }
            for idx, row in enumerate(batch)
        ]
    }
    r = await client.post(
        "https://api.peopledatalabs.com/v5/person/bulk",
        json=payload,
        headers={"X-Api-Key": PDL_API_KEY}
    )
    return r.json().get("items", [])

async def main():
    with open("contacts.csv") as f:
        contacts = list(csv.DictReader(f))

    enriched = []
    async with httpx.AsyncClient(timeout=30) as client:
        for i in range(0, len(contacts), 100):
            batch = contacts[i:i+100]
            results = await enrich_batch(client, batch)
            enriched.extend(results)
            print(f"[PDL_ENRICH] Processed batch {i//100 + 1}")

    with open("contacts_enriched.json", "w") as f:
        json.dump(enriched, f, indent=2)
    print(f"[PDL_ENRICH] Done. {len(enriched)} records enriched.")

asyncio.run(main())
```

##### Notes

- PDL pricing: ~$0.04–$0.10 per matched record. 1,000 enrichments ≈ $40–100.
- Match rate varies 60–85% depending on data quality of input.

---

### Flow #21 {#flow-21}

#### Weekly Account-Tier Re-Scoring (Looker Studio + Python ML)

**Platform:** Python (scikit-learn + BigQuery) + Looker Studio
**Source URL:** Internal — no external template; build from scratch
**Category:** ML-based account prioritization
**Complexity:** Advanced
**Estimated Setup Time:** 2–3 days (initial model training)

##### Signal Logic

Uses a logistic regression (or gradient boosted tree) model trained on historical won/lost deal data to score every account in the target universe weekly. Features include: intent signals (Bombora, website), firmographics, engagement score, and CRM activity. Output feeds Looker Studio dashboard and HubSpot account tier property.

```python
# weekly_account_scoring.py
import os, pandas as pd
from google.cloud import bigquery
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
import pickle, datetime

BQ_PROJECT = os.environ["BQ_PROJECT"]
MODEL_PATH = "models/account_scorer.pkl"
SCALER_PATH = "models/account_scaler.pkl"

FEATURES = [
    "bombora_surge_score", "website_sessions_30d", "g2_intent_flag",
    "email_open_rate_30d", "employee_count_log", "funding_total_usd_log",
    "days_since_last_activity", "deal_stage_encoded", "industry_encoded"
]

def load_data() -> pd.DataFrame:
    client = bigquery.Client(project=BQ_PROJECT)
    query = """
        SELECT a.*, i.bombora_surge_score, w.sessions_30d AS website_sessions_30d
        FROM `{p}.crm.accounts` a
        LEFT JOIN `{p}.intent.bombora_weekly` i USING (domain)
        LEFT JOIN `{p}.analytics.website_sessions` w USING (domain)
        WHERE a.is_active = TRUE
    """.format(p=BQ_PROJECT)
    return client.query(query).to_dataframe()

def score_accounts():
    df = load_data()
    with open(MODEL_PATH, "rb") as f:
        model: GradientBoostingClassifier = pickle.load(f)
    with open(SCALER_PATH, "rb") as f:
        scaler: StandardScaler = pickle.load(f)

    X = df[FEATURES].fillna(0)
    X_scaled = scaler.transform(X)
    df["propensity_score"] = model.predict_proba(X_scaled)[:, 1]
    df["account_tier"] = pd.cut(df["propensity_score"],
                                 bins=[0, 0.3, 0.6, 0.8, 1.0],
                                 labels=["D", "C", "B", "A"])

    # Write back to BigQuery
    client = bigquery.Client(project=BQ_PROJECT)
    df[["domain", "propensity_score", "account_tier"]].to_gbq(
        "crm.account_scores", project_id=BQ_PROJECT,
        if_exists="replace", progress_bar=False
    )
    print(f"[ACCOUNT_SCORER] Scored {len(df)} accounts. {datetime.datetime.utcnow()}")

score_accounts()
```

---

### Flow #22 {#flow-22}

#### Intent Signal Decay Model: Stale Intent → Deprioritize (Cron SQL)

**Platform:** Python + PostgreSQL / BigQuery
**Source URL:** Internal — no external template
**Category:** Intent lifecycle management
**Complexity:** Intermediate
**Estimated Setup Time:** 3–4 hours

##### Signal Logic

Intent signals decay over time — an account surging on "marketing analytics" 90 days ago is far less valuable than one surging today. This nightly cron applies exponential decay to all stored intent scores and deprioritizes accounts whose adjusted scores fall below threshold.

```python
# intent_decay.py — runs nightly via cron or Airflow DAG
import os, psycopg2
from datetime import datetime

DB_URL = os.environ["DATABASE_URL"]
DECAY_HALF_LIFE_DAYS = 21  # score halves every 21 days

def apply_decay():
    conn = psycopg2.connect(DB_URL)
    cur = conn.cursor()
    cur.execute("""
        UPDATE account_intent_scores
        SET adjusted_score = raw_score * POWER(0.5,
            EXTRACT(EPOCH FROM (NOW() - signal_date)) / (%(half_life)s * 86400)
        ),
        updated_at = NOW()
        WHERE signal_date < NOW() - INTERVAL '1 day';
    """, {"half_life": DECAY_HALF_LIFE_DAYS})

    cur.execute("""
        UPDATE accounts
        SET abm_tier = 'Deprioritized',
            deprioritized_at = NOW()
        WHERE id IN (
            SELECT account_id FROM account_intent_scores
            WHERE adjusted_score < 10
            AND abm_tier != 'Deprioritized'
        );
    """)

    conn.commit()
    rows = cur.rowcount
    cur.close()
    conn.close()
    print(f"[INTENT_DECAY] Applied decay. {rows} accounts deprioritized. {datetime.utcnow()}")

apply_decay()
```

---

### Flow #23 {#flow-23}

#### Multi-Signal ABM Prioritization: Bombora + G2 + Website Visits → Composite Score (Python)

**Platform:** Python (pandas + HubSpot API)
**Source URL:** Internal — no external template
**Category:** Multi-signal fusion → account prioritization
**Complexity:** Advanced
**Estimated Setup Time:** 1 day

##### Signal Logic

Combines three independent intent signal streams — Bombora topic surge (third-party), G2 buyer intent (review-site), and first-party website sessions — into a single weighted composite score. Accounts scoring above threshold are automatically promoted to Tier A in HubSpot.

```python
# composite_abm_score.py
import os, pandas as pd, requests
from datetime import datetime, timedelta

HUBSPOT_TOKEN = os.environ["HUBSPOT_TOKEN"]

WEIGHTS = {
    "bombora_surge_score": 0.40,
    "g2_intent_score":     0.30,
    "website_score":       0.30
}
TIER_A_THRESHOLD = 65

def load_signals() -> pd.DataFrame:
    # In production: load from data warehouse / BigQuery
    # For demo: from CSV exports
    bombora = pd.read_csv("bombora_weekly.csv")   # domain, surge_score
    g2      = pd.read_csv("g2_intent.csv")        # domain, g2_score (0-100)
    web     = pd.read_csv("website_sessions.csv") # domain, sessions_30d

    df = bombora.merge(g2, on="domain", how="outer").merge(web, on="domain", how="outer").fillna(0)
    df["website_score"] = (df["sessions_30d"] / df["sessions_30d"].max()) * 100

    df["composite_score"] = (
        df["surge_score"]  * WEIGHTS["bombora_surge_score"] +
        df["g2_score"]     * WEIGHTS["g2_intent_score"] +
        df["website_score"]* WEIGHTS["website_score"]
    ).round(1)
    return df

def promote_tier_a(df: pd.DataFrame):
    tier_a = df[df["composite_score"] >= TIER_A_THRESHOLD]
    print(f"[COMPOSITE_SCORE] {len(tier_a)} accounts qualify for Tier A")
    for _, row in tier_a.iterrows():
        requests.patch(
            f"https://api.hubapi.com/crm/v3/objects/companies",
            headers={"Authorization": f"Bearer {HUBSPOT_TOKEN}"},
            json={"properties": {
                "abm_tier": "A",
                "composite_intent_score": row["composite_score"],
                "intent_scored_at": datetime.utcnow().isoformat()
            }}
        )

df = load_signals()
promote_tier_a(df)
```

---

## Section 6 — ABM Platform-Native

---

### Flow #24 {#flow-24}

#### ABM Campaign Launch: Account List → Terminus + LinkedIn + Email Cadence (Multi-Step)

**Platform:** Terminus (native orchestration) + HubSpot
**Source URL:** https://terminus.com/integrations/ — slug placeholder — verify
**Category:** Full ABM campaign orchestration
**Complexity:** Advanced
**Estimated Setup Time:** 1 day (campaign setup + audience configuration)

##### Signal Logic

This is the flagship ABM launch playbook. Given a curated target account list (Tier A accounts from the composite scoring model), it simultaneously activates display ads in Terminus, syncs the account list to LinkedIn Matched Audiences, and enrolls identified contacts in a HubSpot email cadence — all coordinated from a single Terminus campaign.

##### Step-by-Step Process

```
[TRIGGER: Manual launch OR HubSpot workflow — account promoted to Tier A]
     |
     v
1. Terminus — Create Account Group
   — Import: domain list (CSV or HubSpot account view sync)
   — Configure: account-based display ad campaign
   — Budget: $X/account/month (programmatic CPM bidding)
   — Creative: persona-specific ad sets (CTO, CMO, VP Sales)
     |
     v
2. LinkedIn Matched Audience Sync (via Terminus <> LinkedIn integration)
   — Upload account domains to LinkedIn Company List
   — Target: decision-maker titles at matched companies
   — Ad type: Sponsored Content + Message Ads
     |
     v
3. HubSpot Workflow — Enroll Contacts
   — Trigger: company.abm_tier = A AND contact.abm_enrolled != true
   — Sequence: 8-touch, 21-day cadence
   — Steps: Email 1 (value prop) → LinkedIn view → Email 2 (case study)
             → Call task → Email 3 (direct outreach) → LinkedIn connect
             → Email 4 (breakup) → SDR review
     |
     v
4. Terminus — Reporting Webhook → HubSpot
   — Sync: ad impressions, clicks, engagement per account → HubSpot timeline events
     |
     v
[OUTPUT] Account simultaneously targeted on display, LinkedIn, and email — full ABM surround-sound
```

---

### Flow #25 {#flow-25}

#### Cognism Contact List → Instantly + Apollo Parallel (Pipedream)

**Platform:** Pipedream (n8n-compatible alternative)
**Source URL:** https://pipedream.com/apps/cognism — slug placeholder — verify
**Category:** Contact list → multi-channel outbound
**Complexity:** Intermediate
**Estimated Setup Time:** 1–2 hours

##### Step-by-Step Process

```
[TRIGGER: Cognism Webhook — new contact list segment refreshed]
     |
     v
1. Pipedream Trigger
   — Receive Cognism contact export: first_name, last_name, email, phone,
     linkedin_url, company, title, country
     |
     v
2. Data Enrichment
   — Apollo.io: append tech stack, company funding, employee count
     |
     v
3. Parallel Step Branches
   ├── Branch A: Instantly.ai
   │    — POST /api/v1/lead/add
   │    — Add to campaign: "Cognism Outbound {week}"
   │    — Email sequence: 5-step, 14-day
   │
   └── Branch B: Apollo Sequences
        — POST /v1/emailer_campaigns/add_contact_ids
        — Add to LinkedIn + email parallel sequence
     |
     v
4. CRM Log
   — HubSpot: create/update contact with lead_source = "Cognism", cognism_enrolled_at = now
     |
     v
[OUTPUT] New Cognism contacts in dual-channel outbound within 3 minutes of list refresh
```

---

### Flow #26 {#flow-26}

#### 6sense Segment → LinkedIn Sales Navigator Account List Sync

**Platform:** 6sense (native connector)
**Source URL:** https://6sense.com/integrations/linkedin/ — slug placeholder — verify
**Category:** Predictive segment → sales prospecting list
**Complexity:** Beginner (native integration)
**Estimated Setup Time:** 30 minutes

##### Step-by-Step Process

```
[TRIGGER: 6sense Segment updated — account count change OR weekly schedule]
     |
     v
1. 6sense — Configure CRM Sync
   — Settings → Integrations → LinkedIn Sales Navigator
   — Map 6sense Segment → Sales Navigator Account List name
     |
     v
2. 6sense Pushes Account Domains → LinkedIn
   — LinkedIn matches domains to company pages
   — Available in Sales Navigator: "Your Account Lists"
     |
     v
3. SDR Workflow
   — Sales Navigator: use account list for lead searches (filter by title/role within accounts)
   — InMail and connection requests to top contacts
     |
     v
[OUTPUT] SDRs have a fresh, intent-qualified account list in Sales Navigator daily
```

---

### Flow #27 {#flow-27}

#### Demandbase Journey Stage Change → Slack + CRM Alert (Demandbase Native + Webhook)

**Platform:** Demandbase (native webhook) + Slack
**Source URL:** https://www.demandbase.com/integrations/ — slug placeholder — verify
**Category:** ABM journey orchestration → AE alert
**Complexity:** Beginner
**Estimated Setup Time:** 20 minutes

##### Step-by-Step Process

```
[TRIGGER: Demandbase — account journey stage changes to "Consideration" or "Purchase"]
     |
     v
1. Demandbase Webhook → CRM (native HubSpot/Salesforce integration)
   — Sync: db_journey_stage, db_engagement_minutes, db_top_keywords
     |
     v
2. Demandbase Webhook → Slack
   — Channel: #abm-signals
   — Message: "{company_name} moved to {journey_stage}. Top intent: {top_keywords[0]}.
               Account owner: @{crm_owner}. 6sense buying score: {buying_score}"
     |
     v
3. CRM Automation
   — HubSpot workflow: if db_journey_stage = "Purchase" → create "Hot Account" deal
   — Assign to AE with 1-day follow-up task
     |
     v
[OUTPUT] AE alerted within 60 seconds of journey stage change; deal created automatically
```

---

## 🇷🇺 Russian-Market Playbooks

---

### Flow #28 {#flow-28}

#### Kontur.Fokus ИНН Resolve + Company Data → CRM Fill (Python)

**Platform:** Python (requests)
**Source URL:** https://focus.kontur.ru/api — slug placeholder — verify
**Category:** Russian company intelligence → CRM enrichment
**Complexity:** Intermediate
**Estimated Setup Time:** 2–3 hours

##### Signal Logic

Kontur.Fokus is Russia's leading B2B company intelligence platform (owned by SKB Kontur). Given a company name or domain, this script resolves the ИНН (Russian tax ID), then pulls firmographic data — revenue, headcount, legal status, director name, incorporation date — and writes it to the CRM.

```python
# kontur_fokus_enrich.py
import os, requests, time
from typing import Optional

KONTUR_FOCUS_API_KEY = os.environ["KONTUR_FOCUS_API_KEY"]
HUBSPOT_TOKEN = os.environ["HUBSPOT_TOKEN"]
BASE_URL = "https://focus-api.kontur.ru/api3"

def search_by_name(company_name: str) -> Optional[dict]:
    """Resolve company name → ИНН + basic data."""
    r = requests.get(f"{BASE_URL}/search", params={
        "key": KONTUR_FOCUS_API_KEY,
        "query": company_name,
        "limit": 1,
        "type": "UL"  # Юридическое лицо
    })
    results = r.json()
    if results and len(results) > 0:
        return results[0]
    return None

def get_company_details(inn: str) -> dict:
    """Fetch full company profile by ИНН."""
    r = requests.get(f"{BASE_URL}/req", params={
        "key": KONTUR_FOCUS_API_KEY,
        "inn": inn
    })
    return r.json()[0] if r.json() else {}

def enrich_hubspot_company(hubspot_id: str, inn: str, details: dict):
    payload = {
        "properties": {
            "inn": inn,
            "ogrn": details.get("ogrn", ""),
            "legal_form": details.get("opf", {}).get("full", ""),
            "director_name": details.get("rulersList", [{}])[0].get("fio", {}).get("fullName", ""),
            "registration_date": details.get("registrationDate", ""),
            "revenue_rub": details.get("finance", {}).get("revenue", ""),
            "employee_count_ru": details.get("employees", {}).get("count", ""),
            "kontur_status": details.get("status", {}).get("statusString", ""),
            "kontur_enrich_date": __import__("datetime").datetime.utcnow().isoformat()
        }
    }
    requests.patch(
        f"https://api.hubapi.com/crm/v3/objects/companies/{hubspot_id}",
        headers={"Authorization": f"Bearer {HUBSPOT_TOKEN}"},
        json=payload
    )

def process_company(hubspot_id: str, company_name: str):
    result = search_by_name(company_name)
    if not result:
        print(f"[KONTUR_ENRICH] Not found: {company_name}")
        return
    inn = result.get("inn", "")
    details = get_company_details(inn)
    enrich_hubspot_company(hubspot_id, inn, details)
    print(f"[KONTUR_ENRICH] Enriched {company_name} (ИНН: {inn})")
    time.sleep(0.5)  # Rate limit: 2 req/sec on standard plan
```

##### Notes

- Kontur.Fokus API requires a paid subscription (from ₽15,000/month). Access via API key from личный кабинет.
- ИНН is the primary deduplication key for Russian company records — always store in CRM.
- Legal data is refreshed from ФНС (Federal Tax Service) monthly; operational data (revenue, employees) is from annual reports.

---

### Flow #29 {#flow-29}

#### СПАРК-Интерфакс Risk Check → Lead Scoring Rule (Python)

**Platform:** Python (SOAP/REST client)
**Source URL:** https://www.spark-interfax.ru/api — slug placeholder — verify
**Category:** Russian credit/risk intelligence → lead scoring
**Complexity:** Advanced
**Estimated Setup Time:** 1 day

##### Signal Logic

СПАРК-Интерфакс is Russia's authoritative credit bureau and business risk intelligence provider. This flow queries СПАРК for a company's financial health indicators and risk score, then adjusts the CRM lead score accordingly — downweighting high-risk or insolvent companies from ABM campaigns.

```python
# spark_risk_check.py
import os, zeep, pandas as pd

SPARK_LOGIN = os.environ["SPARK_LOGIN"]
SPARK_PASSWORD = os.environ["SPARK_PASSWORD"]

WSDL_URL = "https://spark-interfax.ru/wsdl/spark_service.wsdl"  # slug placeholder — verify

def get_spark_client():
    from requests import Session
    from zeep.transports import Transport
    session = Session()
    session.auth = (SPARK_LOGIN, SPARK_PASSWORD)
    transport = Transport(session=session)
    return zeep.Client(WSDL_URL, transport=transport)

def get_risk_score(inn: str) -> dict:
    client = get_spark_client()
    result = client.service.GetCompanyRisk(INN=inn, GetIndexData=True)
    return {
        "inn": inn,
        "spark_risk_index": getattr(result, "RiskIndex", None),
        "bankruptcy_probability": getattr(result, "BankruptcyProbability", None),
        "overdue_debt": getattr(result, "OverdueDebt", None),
        "court_cases_count": getattr(result, "CourtCasesCount", 0),
        "fssp_enforcements": getattr(result, "FSSPEnforcements", 0),
        "spark_check_date": __import__("datetime").datetime.utcnow().isoformat()
    }

def apply_risk_scoring_rule(risk_data: dict) -> int:
    """Returns score adjustment: negative = downgrade, positive = upgrade."""
    score_adj = 0
    if risk_data.get("spark_risk_index", 5) <= 2:
        score_adj -= 50  # High risk — remove from ABM
    if risk_data.get("bankruptcy_probability", 0) > 0.3:
        score_adj -= 75  # Near-bankruptcy — disqualify
    if risk_data.get("court_cases_count", 0) > 10:
        score_adj -= 20
    if risk_data.get("overdue_debt", 0) > 1_000_000:
        score_adj -= 30
    return score_adj

# Usage in pipeline:
# inn = "7707083893"  # Example
# risk = get_risk_score(inn)
# adj = apply_risk_scoring_rule(risk)
# hubspot_score += adj
```

##### Notes

- СПАРК API is SOAP-based (legacy WSDL). The `zeep` Python library handles SOAP client generation.
- СПАРК access requires a direct contract with Интерфакс. Pricing is per-query or subscription-based (negotiated). No self-serve signup.
- Data sovereignty: all data stays in Russia; СПАРК does not offer cloud-hosted API outside Russian jurisdiction.

---

### Flow #30 {#flow-30}

#### ИНН-by-Domain: Rusprofile → CRM Enrichment (Python, ToS-Aware)

**Platform:** Python (httpx + BeautifulSoup)
**Source URL:** https://www.rusprofile.ru/ — slug placeholder — verify
**Category:** Domain → Russian company identity resolution
**Complexity:** Intermediate
**Estimated Setup Time:** 2 hours

##### Signal Logic

Rusprofile is a public Russian company registry aggregator. This script attempts to resolve a company domain to an ИНН by searching Rusprofile's public search, then enriches the CRM record with the resolved identity. **ToS-aware**: Rusprofile's robots.txt restricts automated scraping; use official ФНС API or Kontur.Fokus API as the preferred alternative. This flow is documented for research purposes.

```python
# rusprofile_inn_lookup.py
# ⚠️ ToS notice: rusprofile.ru robots.txt restricts automated crawling.
# Prefer: Kontur.Fokus API (Flow #28) or official FNS API for production use.
# This script is for research/low-volume fallback only.

import httpx, time
from bs4 import BeautifulSoup
from urllib.parse import quote

def get_inn_by_company_name(company_name: str) -> dict | None:
    url = f"https://www.rusprofile.ru/search?query={quote(company_name)}&type=ul"
    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; research bot; contact: your@email.com)",
        "Accept-Language": "ru-RU,ru;q=0.9"
    }
    try:
        r = httpx.get(url, headers=headers, timeout=10, follow_redirects=True)
        soup = BeautifulSoup(r.text, "html.parser")
        first_result = soup.select_one(".company-item")
        if not first_result:
            return None
        inn_el = first_result.select_one(".company-item__row span[title='ИНН']")
        name_el = first_result.select_one(".company-item__name a")
        return {
            "inn": inn_el.next_sibling.strip() if inn_el else None,
            "official_name": name_el.text.strip() if name_el else None,
            "rusprofile_url": "https://www.rusprofile.ru" + name_el["href"] if name_el else None
        }
    except Exception as e:
        print(f"[INN_LOOKUP] Error for '{company_name}': {e}")
        return None
    finally:
        time.sleep(2)  # Polite crawl delay

# Production-grade alternative: ФНС official API
# GET https://api-fns.ru/api/egr?q={company_name}&key={FNS_API_KEY}
# Free tier: 10,000 requests/month
```

##### Recommended Production Alternative

Use the official ФНС (Federal Tax Service) API at `https://api-fns.ru` — free tier available, no ToS issues, and data is authoritative (updated daily from the state registry).

---

## 🌍 Global-Market Playbooks

---

### Flow #31 {#flow-31}

#### 6sense + HubSpot Full-Funnel Intent Activation

**Platform:** 6sense (native HubSpot integration)
**Source URL:** https://6sense.com/integrations/hubspot/ — slug placeholder — verify
**Category:** Predictive intent → full-funnel CRM activation
**Complexity:** Intermediate
**Estimated Setup Time:** 2–4 hours

##### Step-by-Step Process

```
[CONTINUOUS SYNC — 6sense → HubSpot via native connector]
     |
     v
1. 6sense Configuration
   — Connect HubSpot via OAuth (6sense Settings → CRM Integrations)
   — Map 6sense fields to HubSpot custom properties:
     6QA Stage → sixsense_qa_stage
     Buying Stage → sixsense_buying_stage
     Top Keywords → sixsense_keywords
     Predicted Revenue → sixsense_predicted_revenue
     Profile Fit Score → sixsense_fit_score
     |
     v
2. HubSpot Workflow: High-Fit High-Intent
   — Trigger: sixsense_buying_stage = "Decision" AND sixsense_fit_score >= 80
   — Actions:
     (a) Set company.abm_tier = "A"
     (b) Create task for AE: "High-intent account — schedule intro call within 48h"
     (c) Enroll in "6sense Hot Account" email sequence
     (d) Fire internal Slack alert
     |
     v
3. HubSpot Workflow: Re-Engagement
   — Trigger: sixsense_buying_stage changed to "Awareness" AND deal.stage = "Closed Lost"
              AND closed_date > 90 days ago
   — Actions:
     (a) Reopen opportunity with note "Re-engaged via 6sense"
     (b) Notify original AE
     |
     v
[OUTPUT] Closed-loop intent → action pipeline. Average time from signal to SDR task: < 5 minutes
```

---

### Flow #32 {#flow-32}

#### Bombora Intent Surge → Outreach.io Sequence Enrollment

**Platform:** Bombora + Outreach.io (via Fivetran → Warehouse → Census)
**Source URL:** https://bombora.com/integrations/ — slug placeholder — verify
**Category:** Third-party intent → sales sequencing
**Complexity:** Advanced
**Estimated Setup Time:** 1 day

##### Step-by-Step Process

```
[SCHEDULE: Every 6 hours]
     |
     v
1. Bombora → Data Warehouse (Fivetran connector)
   — Table: bombora_account_signals (domain, topic, surge_score, week)
     |
     v
2. Warehouse SQL Model
   — JOIN bombora_signals + crm_contacts (on domain)
   — Filter: surge_score >= 65, contact.seniority IN ('VP','Director','C-Level')
   — Exclude: already_in_sequence = TRUE, opted_out = TRUE
     |
     v
3. Census Sync → Outreach.io
   — Destination: Outreach.io Sequence (REST API)
   — Action: POST /api/v2/sequenceStates (enroll prospect)
   — Map: prospect email, sequence_id, personalization.intent_topic
     |
     v
4. Outreach.io Sequence (8 touches, 28 days)
   — Email 1 (Day 0): Reference intent topic in subject line
   — Task (Day 3): LinkedIn research + view
   — Email 2 (Day 5): Industry-specific case study
   — Call task (Day 8)
   — Email 3 (Day 12): Peer reference / social proof
   — LinkedIn InMail (Day 16)
   — Email 4 (Day 21): Different angle / ROI focus
   — Email 5 (Day 28): Breakup
     |
     v
[OUTPUT] Intent-surging prospects in personalized sequence within 6 hours of surge detection
```

---

### Flow #33 {#flow-33}

#### Demandbase Journey Stage → LinkedIn Conversation Ads Trigger

**Platform:** Demandbase + LinkedIn Marketing API
**Source URL:** https://www.demandbase.com/integrations/linkedin/ — slug placeholder — verify
**Category:** ABM journey stage → paid social conversation
**Complexity:** Intermediate
**Estimated Setup Time:** 3–4 hours

##### Step-by-Step Process

```
[TRIGGER: Demandbase — account reaches "Consideration" journey stage]
     |
     v
1. Demandbase Webhook → n8n or Zapier
   — Payload: account_domain, journey_stage, top_keywords, db_segment_id
     |
     v
2. LinkedIn Marketing API — Update Audience
   — GET /adAccounts/{id}/adAudiences — find "Consideration Stage" audience
   — POST company domain to matched audience
     |
     v
3. LinkedIn Campaign Manager — Conversation Ad Auto-Activate
   — Campaign configured in advance with "Consideration" audience
   — Ad type: Conversation Ad (multi-choice CTA)
     • Option A: "Download the ROI Calculator"
     • Option B: "See a 10-min product demo"
     • Option C: "Talk to an expert"
   — Budget: $15/day per 100 accounts in audience
     |
     v
[OUTPUT] Target accounts in Consideration stage see relevant LinkedIn Conversation Ads within 24h
```

---

### Flow #34 {#flow-34}

#### Sendoso Meeting-Booked Gift + Post-Meeting Follow-Up Sequence

**Platform:** Zapier + Sendoso + HubSpot
**Source URL:** https://zapier.com/apps/sendoso/integrations/ — slug placeholder — verify
**Category:** Meeting lifecycle → physical + digital gifting
**Complexity:** Intermediate
**Estimated Setup Time:** 1 hour

##### Step-by-Step Process

```
[TRIGGER: Calendly — Meeting Booked]
     |
     v
1. Pre-Meeting Gift (Day 0)
   — Sendoso: send $20 Starbucks eGift with "Excited to connect!" message
   — HubSpot: set sendoso_premeet_gift_sent = true
     |
     v
2. Post-Meeting Follow-Up (Day 1 — triggered by HubSpot meeting outcome)
   — IF meeting_outcome = "Positive / Next Steps"
     → Sendoso: send premium physical gift ($50–75 curated box)
     → HubSpot: enroll in "Post-Demo Nurture" sequence
   — IF meeting_outcome = "No Show"
     → Sendoso: send "missed you" eGift with reschedule link
     → HubSpot: re-enroll in booking sequence
     |
     v
3. Thank-You Sequence (Day 3–14)
   — HubSpot email: personalized follow-up with meeting recap + resources
     |
     v
[OUTPUT] 3-touch gifting + follow-up sequence tied to meeting lifecycle — no manual SDR action required
```

---

### Flow #35 {#flow-35}

#### Clearbit Reveal → Anonymous-to-Known Visitor Enrichment

**Platform:** Clearbit (JavaScript pixel) + HubSpot + n8n
**Source URL:** https://clearbit.com/docs/reveal — slug placeholder — verify
**Category:** IP deanonymization → prospect pipeline
**Complexity:** Beginner–Intermediate
**Estimated Setup Time:** 1 hour

##### Step-by-Step Process

```
[TRIGGER: Clearbit Reveal pixel fires on website page load]
     |
     v
1. Clearbit Reveal (client-side JS)
   — Fires on every page load
   — Calls Clearbit API with visitor IP
   — Returns: company.name, company.domain, company.industry,
              company.metrics.employees, company.metrics.annualRevenue,
              person.* (if individual identified)
     |
     v
2. JavaScript — Check ICP Fit
   — IF company.metrics.employees >= 50 AND company.industry IN targetIndustries:
     → POST to n8n webhook with company data + page URL + timestamp
     |
     v
3. n8n — CRM Upsert
   — HubSpot: search company by domain
   — Create/update: clearbit_industry, clearbit_employees, last_page_visited,
                    last_visit_date, reveal_identified = true
     |
     v
4. n8n — Conditional Routing
   ├── Known contact exists at company → add timeline event to contact
   └── Unknown → add to "Anonymous Visitor — Outbound Review" HubSpot list
     |
     v
5. Weekly AE Review
   — HubSpot list: sort by visit_count DESC, last_visit_date DESC
   — AE manually selects top 10 accounts for direct outreach
     |
     v
[OUTPUT] Anonymous website traffic converted to identified prospect list — typical match rate 20–40% of B2B traffic
```

---

## Appendix: Stats

### Template Count by Section

| Section | Count |
|---------|-------|
| Section 1 — n8n | 6 |
| Section 2 — Make.com | 4 |
| Section 3 — Zapier | 4 |
| Section 4 — Reverse-ETL | 4 |
| Section 5 — Custom Python / ML | 5 |
| Section 6 — ABM Platform-Native | 4 |
| Russian-Market Playbooks | 3 |
| Global-Market Playbooks | 5 |
| **Total** | **35** |

### Tools & Platforms Referenced

| Tool / Platform | Role | Pricing Tier |
|----------------|------|-------------|
| Bombora | Third-party intent data | $15k+/yr contract |
| 6sense | Predictive ABM / intent | Enterprise contract |
| Demandbase | ABM platform / journey analytics | Enterprise contract |
| Terminus | ABM advertising | SMB to Enterprise |
| G2 Buyer Intent | Review-site intent signals | Paid add-on |
| TechTarget Priority Engine | Content syndication intent | Enterprise contract |
| Leadfeeder / Dealfront | IP deanonymization | Free (100 co/mo) → Paid |
| Clearbit Reveal | IP enrichment + person data | ~$800/mo |
| Proxycurl | LinkedIn profile data | ~$0.01/lookup |
| ZoomInfo | Contact intelligence | $20k+/yr contract |
| People Data Labs | Bulk person enrichment | ~$0.04–0.10/record |
| Apollo.io | Contact search + enrichment | Free → $99/mo/seat |
| Sendoso | Physical + digital gifting | Platform fee + per-send |
| Alyce | AI-personalized gifting | Per-touch pricing |
| Reachdesk | Direct mail orchestration | Per-send + platform fee |
| Hightouch | Reverse-ETL | Usage-based |
| Census | Reverse-ETL | Usage-based |
| Madison Logic | Content syndication + ABM | Enterprise |
| RollWorks | ABM advertising | SMB → Enterprise |
| Cognism | European contact intelligence | $15k+/yr contract |
| Kontur.Fokus | 🇷🇺 Russian company intelligence | ₽15k+/mo |
| СПАРК-Интерфакс | 🇷🇺 Russian credit/risk data | Direct contract |
| Rusprofile | 🇷🇺 Public registry aggregator | Free (ToS restrictions) |

### ToS Risk Summary

| Flow | Tool | Risk Level | Notes |
|------|------|-----------|-------|
| #03, #17 | LinkedIn automation | High | Connection request automation violates ToS; use official APIs or dedicated accounts at own risk |
| #08 | Proxycurl | Medium | Gray-area cached public data; not for bulk mass outreach |
| #17 | Sales Navigator export | Medium | Automated export violates ToS; use manual export or official LinkedIn Marketing API |
| #30 | Rusprofile scraping | Medium | robots.txt restricts crawling; use ФНС API for production |
| #10 | Reverse-IP → email guess | Low | Legal to identify company; sending to unverified emails requires CAN-SPAM/GDPR compliance |

### Signal Decay Parameters (Reference)

| Signal Source | Recommended Half-Life | Rationale |
|--------------|----------------------|-----------|
| Bombora topic surge | 21 days | Weekly refresh; surge typically lasts 2–4 weeks |
| G2 Buyer Intent | 14 days | Review activity is highly time-sensitive |
| Website visit | 30 days | Organic interest decays slower |
| Webinar attendance | 45 days | Higher intent; prospect remembers content longer |
| Meeting booked | 90 days | Hard event; intent lasts through evaluation cycle |
| Content download | 60 days | Moderate intent; evaluating options |

### Coverage Gaps (Acknowledged)

1. **LinkedIn Ads API native intent triggers** — LinkedIn's Marketing API offers limited real-time event webhooks; most integrations require manual audience uploads or third-party reverse-ETL tooling.
2. **Jabmo / MRP Prelytix** — European ABM platforms not covered; similar architecture to Demandbase/Terminus flows.
3. **Slintel / Lusha intent signals** — Not covered; API documentation is limited.
4. **First-party CDPs (Segment, mParticle) → ABM platform sync** — Advanced use case beyond this catalog's scope.
5. **Russian-market: СКБ Конtur Эльба / Диадок** — EDI/accounting data as intent signal (relevant for fintech/SaaS) — not covered.
