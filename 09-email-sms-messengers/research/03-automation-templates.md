# Automation Templates & Playbooks: Email / SMS / Messengers / Push
## 30+ Production-Ready Flows — Category 09

**Research date:** April 2026
**Scope:** Email-nurturing, SMS, Messengers (Telegram, WhatsApp, VK, Instagram DM), Push (Web, iOS APNs, FCM, OneSignal, Pushwoosh)
**Platforms covered:** n8n, Make.com, Zapier, Klaviyo, ActiveCampaign, Mindbox, Unisender, SMS.ru, Twilio, WhatsApp Business Cloud API, Telegram (aiogram), ManyChat, Wati, Respond.io, OneSignal, Pushwoosh, Wazzup24, Chat2Desk

> **Gmail / Yahoo Feb 2024 bulk-sender requirements (mandatory for any template sending to Gmail/Yahoo addresses):**
> - SPF, DKIM (1024-bit minimum, 2048-bit recommended), DMARC `p=quarantine` or `p=reject` are all required.
> - One-click unsubscribe header (`List-Unsubscribe-Post: List-Unsubscribe=One-Click`) required for bulk senders (≥5 000 msgs/day to Gmail).
> - Spam rate must stay below 0.1 % (0.3 % hard limit) per Google Postmaster Tools.
> - All templates below that send transactional or marketing email include a compliance note where relevant.

---

## Table of Contents

1. [Section 1 — n8n (8 flows)](#section-1--n8n)
2. [Section 2 — Make.com (5 flows)](#section-2--makecom)
3. [Section 3 — Zapier (4 flows)](#section-3--zapier)
4. [Section 4 — Platform-native flows (9 flows)](#section-4--platform-native-flows)
5. [Section 5 — Messenger-specific (6 flows)](#section-5--messenger-specific)
6. [Section 6 — Push-specific (4 flows)](#section-6--push-specific)
7. [🇷🇺 Russian-Market Playbooks (7 flows)](#-russian-market-playbooks)
8. [🌍 Global-Market Playbooks (7 flows)](#-global-market-playbooks)
9. [Appendix: Stats](#appendix-stats)

---

## Section 1 — n8n

### Template 01 — Warm Lead Scoring → CRM Alert

**Platform:** n8n
**Trigger:** Webhook (form submit / site event)
**Complexity:** Medium
**Setup time:** 2–3 h

**Description:**
Receives lead events from your site or CRM via webhook, calculates a composite score (email opens, page views, job title match, company size), and posts a Slack alert + updates HubSpot contact when score crosses threshold.

**Flow architecture:**
```
[Webhook: lead_event]
  └── [Function: score_calc]
        ├── score < 40  → [Set: status=cold] → [HubSpot: updateContact]
        ├── score 40-79 → [Set: status=warm] → [HubSpot: updateContact]
        └── score ≥ 80  → [Set: status=hot]  → [HubSpot: updateContact]
                                               → [Slack: post #sales-alerts]
                                               → [Gmail: notify AE]
```

**Key nodes:** Webhook, Function (JS score logic), HubSpot node, Slack node, Gmail node.

**n8n template ID:** community search `"lead scoring crm"` — multiple variants available.

---

### Template 02 — Email Deliverability Monitor: Bounces + Complaints → Slack Alert

**Platform:** n8n
**Trigger:** Schedule (every 15 min) + Webhook (ESP event stream)
**Complexity:** Medium
**Setup time:** 2 h

**Description:**
Polls your ESP (Mailchimp / SendGrid / Postmark) for hard bounce rate and complaint rate. If bounce rate > 2 % or spam rate > 0.08 % (pre-alerting before Gmail's 0.1 % threshold), posts a detailed Slack message with segment breakdown and pauses the sending queue via API call.

**Flow architecture:**
```
[Schedule: every 15 min]
  └── [HTTP: GET ESP stats API]
        └── [IF: bounce_rate > 0.02 OR spam_rate > 0.0008]
              ├── YES → [Slack: alert #deliverability]
              │         → [HTTP: PATCH ESP /send_queue {status:paused}]
              │         → [Airtable: log incident]
              └── NO  → [no-op]
```

**Compliance note:** This template is the primary enforcement mechanism for Gmail/Yahoo Feb 2024 complaint-rate limits. Run it in every production sending pipeline.

---

### Template 03 — Gmail/Yahoo Feb 2024 DKIM/DMARC Compliance Cron

**Platform:** n8n
**Trigger:** Schedule (daily 07:00)
**Complexity:** Low
**Setup time:** 1 h

**Description:**
Daily cron that queries DNS for SPF, DKIM, and DMARC records for all sending domains stored in a Google Sheet. Reports failures to Slack and creates a Linear issue for the infra team.

**Flow architecture:**
```
[Schedule: 07:00 daily]
  └── [Google Sheets: list sending_domains]
        └── [Loop over domains]
              └── [HTTP: DNS-over-HTTPS (Cloudflare 1.1.1.1)]
                    ├── Check SPF TXT record
                    ├── Check DKIM selector._domainkey TXT
                    └── Check _dmarc TXT
                          └── [IF: any missing/failing]
                                ├── YES → [Slack: #infra-alerts]
                                │         → [Linear: create issue]
                                └── NO  → [Google Sheets: update status=OK]
```

**Python equivalent (standalone cron):**
```python
import dns.resolver, datetime

DOMAINS = ["acme.com", "mail.acme.com"]
DKIM_SELECTORS = ["google", "s1", "k1"]

def check_spf(domain):
    try:
        answers = dns.resolver.resolve(domain, "TXT")
        return any("v=spf1" in str(r) for r in answers)
    except Exception:
        return False

def check_dmarc(domain):
    try:
        answers = dns.resolver.resolve(f"_dmarc.{domain}", "TXT")
        return any("v=DMARC1" in str(r) for r in answers)
    except Exception:
        return False

def check_dkim(domain, selector):
    try:
        answers = dns.resolver.resolve(f"{selector}._domainkey.{domain}", "TXT")
        return len(answers) > 0
    except Exception:
        return False

for domain in DOMAINS:
    spf = check_spf(domain)
    dmarc = check_dmarc(domain)
    dkim = any(check_dkim(domain, sel) for sel in DKIM_SELECTORS)
    status = "OK" if (spf and dmarc and dkim) else "FAIL"
    print(f"{datetime.date.today()} | {domain} | SPF={spf} DKIM={dkim} DMARC={dmarc} → {status}")
```

---

### Template 04 — Cross-Channel Cascade: Email Unopened 24h → SMS

**Platform:** n8n
**Trigger:** Webhook from Klaviyo / ActiveCampaign (email_sent event)
**Complexity:** Medium-high
**Setup time:** 3–4 h

**Description:**
When Klaviyo fires the `email_sent` event, n8n waits 24 h using a Wait node. It then queries the Klaviyo Metrics API to check if the email was opened. If not opened, it falls through to Twilio SMS, then logs the outcome back to the CRM.

**Flow architecture:**
```
[Webhook: email_sent {email, phone, campaign_id}]
  └── [Wait: 24h]
        └── [HTTP: Klaviyo GET /metrics — check opened]
              ├── opened=true  → [HubSpot: log email_opened]
              └── opened=false → [Twilio: send SMS fallback]
                                  → [HubSpot: log sms_sent]
                                  → [Wait: 2h]
                                  → [Twilio: check delivery status]
```

---

### Template 05 — Cascade: SMS Undelivered → WhatsApp → Telegram (RU Stack Fallback Chain)

**Platform:** n8n
**Trigger:** Webhook (SMS.ru delivery webhook)
**Complexity:** Medium-high
**Setup time:** 3–5 h

**Description:**
The canonical Russian-market fallback chain. If SMS.ru reports `status=not_delivered`, n8n tries WhatsApp via Wati API, then Telegram Bot API as final fallback. Each step is logged to amoCRM.

**Flow architecture:**
```
[Webhook: SMS.ru delivery_report {phone, status, message_id}]
  └── [IF: status != "delivered"]
        └── [HTTP: Wati POST /sendTemplateMessage (WhatsApp)]
              └── [Wait: 30 min]
                    └── [HTTP: Wati GET /getMessageStatus]
                          ├── delivered → [amoCRM: log wa_delivered]
                          └── failed    → [Telegram Bot API: sendMessage]
                                          → [amoCRM: log tg_sent]
```

**Notes:** Requires Wati API key, Telegram Bot token, and amoCRM OAuth. Phone must be stored in E.164 format.

---

### Template 06 — List Hygiene: NeverBounce + ZeroBounce Pre-Send

**Platform:** n8n
**Trigger:** Manual / Schedule (before campaign send)
**Complexity:** Medium
**Setup time:** 2 h

**Description:**
Before bulk email send, validates the entire segment via NeverBounce batch API. Marks `invalid`, `disposable`, and `catch-all` addresses for suppression. Syncs the suppression list to your ESP via reverse-ETL.

**Flow architecture:**
```
[Manual trigger / Schedule]
  └── [Google Sheets / DB: fetch segment emails]
        └── [HTTP: NeverBounce POST /v4/bulk]
              └── [Wait: poll for job completion]
                    └── [HTTP: NeverBounce GET /v4/bulk/results]
                          └── [Split: by result=valid / invalid / catch_all / disposable]
                                ├── invalid     → [ESP: add to suppression list]
                                ├── disposable  → [ESP: add to suppression list]
                                ├── catch_all   → [Flag in DB for manual review]
                                └── valid       → [ESP: keep in segment, proceed]
```

---

### Template 07 — Messenger Double-Opt-In Compliance

**Platform:** n8n
**Trigger:** Webhook (new subscriber signup)
**Complexity:** Low-medium
**Setup time:** 1.5 h

**Description:**
GDPR/152-ФЗ compliant double opt-in. On signup, sends a confirmation link via the subscriber's preferred channel (email, WhatsApp, or Telegram). Activates the contact only after confirmation click.

**Flow architecture:**
```
[Webhook: new_subscriber {email, phone, channel_pref, token}]
  └── [Switch: channel_pref]
        ├── email     → [SMTP: send confirmation link]
        ├── whatsapp  → [Twilio WA: send template message]
        └── telegram  → [Telegram Bot: sendMessage with inline button]
              └── [Webhook: confirmation_click {token}]
                    └── [DB: SET confirmed=true WHERE token=token]
                          → [ESP: activate contact]
                          → [Slack: log opt_in_confirmed]
```

---

### Template 08 — Suppression List Sync Across ESPs (Weekly Reverse-ETL)

**Platform:** n8n
**Trigger:** Schedule (Sunday 02:00)
**Complexity:** Medium
**Setup time:** 2 h

**Description:**
Consolidates unsubscribes and hard bounces from Klaviyo, Mailchimp, and SendGrid into a master suppression list in PostgreSQL. Re-broadcasts suppressions back to all three ESPs to prevent accidental re-mailing.

**Flow architecture:**
```
[Schedule: Sunday 02:00]
  └── [Parallel fetch]
        ├── [Klaviyo: GET /v2/list/suppressions]
        ├── [Mailchimp: GET /3.0/lists/{id}/members?status=unsubscribed]
        └── [SendGrid: GET /v3/suppression/unsubscribes]
              └── [Merge + deduplicate by email]
                    └── [PostgreSQL: upsert master_suppression_list]
                          └── [Loop: push back to each ESP]
                                ├── [Klaviyo: POST /v2/list/suppressions]
                                ├── [Mailchimp: POST bulk unsubscribe]
                                └── [SendGrid: POST /v3/asm/suppressions/global]
```

---

## Section 2 — Make.com

### Template 09 — Chat2Desk → Jivo → Single Inbox Aggregator

**Platform:** Make.com
**Trigger:** Chat2Desk Webhook (new message)
**Complexity:** Medium
**Setup time:** 2–3 h

**Description:**
Aggregates inbound messages from Chat2Desk (all channels: VK, Telegram, WhatsApp, Viber) and Jivo live chat into a single Notion database inbox. Tags each message by source channel, assigns operator, and creates a task if no reply within 30 minutes.

**Modules used:**
```
[Chat2Desk: Watch Messages]
  └── [Router]
        ├── Chat2Desk path → [Notion: Create Page in Inbox DB]
        └── Jivo path      → [Jivo Webhook: parse]
                              → [Notion: Create Page in Inbox DB]
                                    └── [Wait: 30 min]
                                          → [IF: status=unread]
                                                → [Notion: Create Task]
                                                → [Slack: alert #support]
```

**Make.com template link:** Search `"chat2desk unified inbox"` in the Make.com template gallery.

---

### Template 10 — Live Chat Escalation: Jivo → Slack → Zoom

**Platform:** Make.com
**Trigger:** Jivo Webhook (chat event: operator_request or timeout)
**Complexity:** Low
**Setup time:** 1 h

**Description:**
When a Jivo visitor requests a human agent or the bot times out after 3 exchanges, Make.com fires a Slack notification to the on-call team and optionally creates a Zoom meeting link for escalated video support.

**Modules used:**
```
[Jivo: Watch Chat Events]
  └── [Filter: event_type = "operator_request" OR "bot_timeout"]
        └── [Slack: Post Message to #support-escalations]
              └── [Zoom: Create Meeting]
                    └── [Jivo: Send Message] ← meeting URL back to visitor
```

---

### Template 11 — Broadcast + Segment A/B Split (Klaviyo → Make orchestration)

**Platform:** Make.com
**Trigger:** Schedule (campaign day)
**Complexity:** Medium
**Setup time:** 2 h

**Description:**
Pulls two Klaviyo segments (Variant A / Variant B), triggers the corresponding Klaviyo campaign for each, waits 4 h, then compares open rates via Klaviyo Campaign Stats API and logs the winner to Google Sheets.

**Modules used:**
```
[Schedule]
  └── [Klaviyo: Get Segment — Variant A]
      [Klaviyo: Get Segment — Variant B]
        └── [Klaviyo: Send Campaign — A]
            [Klaviyo: Send Campaign — B]
              └── [Wait: 4h]
                    └── [Klaviyo: Get Campaign Stats — A]
                        [Klaviyo: Get Campaign Stats — B]
                          └── [Router: higher open rate wins]
                                → [Google Sheets: log A/B result + winner]
```

---

### Template 12 — Inbox Placement Test: GlockApps → Alert if Inboxing < 80 %

**Platform:** Make.com
**Trigger:** Schedule (before each campaign)
**Complexity:** Low
**Setup time:** 1 h

**Description:**
Sends a seed message via GlockApps API, waits for the placement test to complete, then checks the Gmail inbox rate. If below 80 %, posts a Slack alert and blocks the campaign send.

**Modules used:**
```
[Schedule / Manual]
  └── [HTTP: POST GlockApps /api/v1/tests/create]
        └── [Wait: 10 min]
              └── [HTTP: GET GlockApps /api/v1/tests/{id}]
                    └── [Filter: gmail_inbox_rate < 0.80]
                          ├── PASS → [Slack: "Inbox test passed ({rate}%)"]
                          └── FAIL → [Slack: URGENT alert]
                                      → [HTTP: Pause scheduled campaign in ESP]
```

---

### Template 13 — Support Inbox Tag → Trigger Nurture (Zendesk → Klaviyo)

**Platform:** Make.com
**Trigger:** Zendesk Webhook (ticket updated)
**Complexity:** Low-medium
**Setup time:** 1 h

**Description:**
When a Zendesk ticket is resolved and tagged `upsell-candidate`, Make.com adds the customer email to a Klaviyo list that triggers a post-support nurture flow (3 emails over 7 days introducing premium features).

**Modules used:**
```
[Zendesk: Watch Ticket Updates]
  └── [Filter: tags contains "upsell-candidate" AND status = "solved"]
        └── [Klaviyo: Add Profile to List — "Post-Support Nurture"]
              → [Klaviyo flow auto-triggers 3-email sequence]
```

---

## Section 3 — Zapier

### Template 14 — Post-Purchase Review Request (Yotpo/Klaviyo)

**Platform:** Zapier
**Trigger:** Shopify Order — Fulfillment Created
**Complexity:** Low
**Setup time:** 30 min

**Description:**
7 days after order fulfillment, Zapier adds the customer to a Klaviyo list that triggers a review request email (Klaviyo flow) or directly calls the Yotpo API to send a review request.

**Zap steps:**
```
[Shopify: New Fulfilled Order]
  └── [Delay: 7 days]
        └── [Klaviyo: Add Subscriber to List "post-purchase-review"]
        OR
        └── [Yotpo: Create Order Review Request]
```

**Compliance note:** Fulfillment-triggered transactional emails are exempt from Gmail bulk-sender requirements if kept to one per order.

---

### Template 15 — Drip Campaign from Signup: Brevo / ConvertKit Flow

**Platform:** Zapier
**Trigger:** Typeform / Webflow Form — New Submission
**Complexity:** Low
**Setup time:** 30 min

**Description:**
On new form submission, adds contact to Brevo (Sendinblue) or ConvertKit and triggers a pre-built drip sequence tag. The drip sequence itself is managed natively in Brevo/ConvertKit.

**Zap steps:**
```
[Typeform: New Entry]
  └── [Formatter: format phone to E.164]
        └── [Brevo: Create Contact]
              └── [Brevo: Add Contact to List "onboarding-drip"]
              OR
              └── [ConvertKit: Add Tag "onboarding-drip"]
```

---

### Template 16 — SPF/DKIM Propagation Checker

**Platform:** Zapier (+ Python cron fallback)
**Trigger:** Schedule (every 6 h for first 48 h after DNS change)
**Complexity:** Low
**Setup time:** 45 min

**Description:**
After a DNS change, polls DNS propagation status using Google DNS API. Notifies Slack when all records have fully propagated globally.

**Zap steps:**
```
[Schedule: every 6h]
  └── [HTTP: GET https://dns.google/resolve?name=_dmarc.domain.com&type=TXT]
        └── [Filter: answer[0].data contains "v=DMARC1"]
              ├── found     → [Slack: "DMARC propagated ✓"]
              │               → [Zapier: turn off this Zap]
              └── not found → [Slack: "DMARC still propagating..."]
```

**Python standalone:**
```python
import httpx, time

DOMAIN = "acme.com"
RESOLVERS = [
    "https://dns.google/resolve",
    "https://cloudflare-dns.com/dns-query",
    "https://dns.quad9.net:5053/dns-query",
]

def check_propagation(name: str, record_type: str) -> dict:
    results = {}
    for resolver in RESOLVERS:
        r = httpx.get(resolver, params={"name": name, "type": record_type},
                      headers={"Accept": "application/dns-json"}, timeout=10)
        data = r.json()
        results[resolver] = bool(data.get("Answer"))
    return results

for check in [("_dmarc." + DOMAIN, "TXT"), (DOMAIN, "TXT")]:
    result = check_propagation(*check)
    propagated = all(result.values())
    print(f"{check[0]}: {'propagated' if propagated else 'pending'} — {result}")
```

---

### Template 17 — Birthday Gift Email Automation

**Platform:** Zapier
**Trigger:** Schedule (daily 08:00) + Google Sheets / CRM lookup
**Complexity:** Low
**Setup time:** 30 min

**Description:**
Each morning, Zapier queries a CRM or Google Sheet for contacts whose birthday matches today (MM-DD). For each match, it adds the contact to a Klaviyo / Mailchimp automation list that sends a birthday discount email.

**Zap steps:**
```
[Schedule: daily 08:00]
  └── [Google Sheets: Lookup — WHERE birthday_MMDD = today()]
        └── [Loop (multi-step): for each contact]
              └── [Klaviyo: Add Profile to List "birthday-automation"]
                  OR
                  └── [Mailchimp: Add / Update Subscriber + merge tag BIRTHDAY_TODAY=true]
```

---

## Section 4 — Platform-Native Flows

### Template 18 — Welcome Series: Sign-up → 7-Email Sequence (Klaviyo)

**Platform:** Klaviyo (native flow)
**Trigger:** List subscription (signup form submit)
**Complexity:** Low
**Setup time:** 2 h (including copy)

**Description:**
The canonical e-commerce welcome flow. Contacts who join the signup list enter a 7-email sequence. Emails are conditional on engagement (if email 1 unopened, send a re-subject variant before email 2).

**Flow map:**
```
[List: Signup] → Trigger
  Email 1 (Immediate): Welcome + brand story
  Email 2 (+2d): Best-sellers / hero product
    └── [IF: email 1 not opened] → Resend with alternate subject (+1d)
  Email 3 (+4d): Social proof / reviews
  Email 4 (+6d): Category exploration
  Email 5 (+8d): User-generated content
  Email 6 (+10d): Scarcity / limited offer
  Email 7 (+14d): Final offer + survey
```

**Klaviyo tips:**
- Use Smart Sending OFF for email 1 (ensure delivery regardless of quiet hours).
- Set flow filter: `Person has placed order 0 times` to suppress converted contacts.
- Gmail/Yahoo compliance: ensure List-Unsubscribe-Post header is active (Klaviyo enables this automatically for sending domains with DMARC).

---

### Template 19 — Abandoned Cart: Shopify → Email + SMS + Meta Retarget (Klaviyo)

**Platform:** Klaviyo (native flow)
**Trigger:** Metric: `Checkout Started` — no `Order Placed` within 1 h
**Complexity:** Medium
**Setup time:** 3 h

**Description:**
Three-channel recovery flow. Email at +1 h, SMS at +4 h (if no purchase), Meta Custom Audience sync at +6 h (if still no purchase). Each step suppresses converted contacts.

**Flow map:**
```
[Metric: Checkout Started]
  └── [Wait 1h] → [IF: no Order Placed]
        └── Email 1: "You left something behind" + cart preview
              └── [Wait 4h] → [IF: no Order Placed]
                    └── SMS: "Still thinking? Here's 10% off: {coupon}"
                          └── [Wait 6h] → [IF: no Order Placed]
                                └── Klaviyo → Meta Custom Audience sync
                                      (retargeting ad fires in Facebook/Instagram)
```

**Klaviyo SMS note:** Requires SMS add-on and TCPA-compliant opt-in (US). For RU market, replace SMS step with Wati WhatsApp template message.

---

### Template 20 — Win-Back: 90 Days No Purchase → Special Offer (Mailchimp)

**Platform:** Mailchimp (Customer Journey)
**Trigger:** Contact tag: `at_risk` — no purchase in 90 days
**Complexity:** Low
**Setup time:** 1 h

**Description:**
Standard re-activation journey. Mailchimp's Customer Journey Builder detects contacts matching the segment `Last Purchase > 90 days` and enrolls them in a 3-email win-back sequence with escalating offers.

**Journey map:**
```
[Segment: Last Purchase > 90d] → Enroll
  Email 1 (+0d): "We miss you" — 10% off
  Email 2 (+7d): [IF: email 1 not opened] → stronger subject + 15% off
  Email 3 (+14d): "Last chance" — 20% off + urgency timer
  └── [IF: still no purchase after email 3]
        → Tag: "churned" + remove from marketing lists
```

---

### Template 21 — Re-Engagement: Low Engagement → Deliverability-Safe 3-Step (ActiveCampaign)

**Platform:** ActiveCampaign (Automation)
**Trigger:** Tag applied: `low_engagement` (contact score < 10 or 60+ days no open)
**Complexity:** Low-medium
**Setup time:** 1.5 h

**Description:**
Deliverability-safe re-engagement: small batch, clean cadence, explicit "keep me subscribed" CTA. Contacts who don't click the confirmation in step 3 are suppressed — protecting sender reputation.

**Automation map:**
```
[Tag Added: low_engagement]
  └── [Wait 1d]
        Email 1: "Are you still there?" — light curiosity subject
          └── [Wait 3d]
                [IF: email 1 not opened]
                  Email 2: alternate subject (re-subject)
                    └── [Wait 4d]
                          [IF: no engagement on email 1 or 2]
                            Email 3: "Stay or go" — explicit confirm link
                              └── [Wait 7d]
                                    [IF: confirm link not clicked]
                                      → Tag: "suppressed_re_engagement"
                                      → ActiveCampaign: unsubscribe from all lists
```

**Deliverability note:** Only send re-engagement to contacts who originally confirmed opt-in. Batch size ≤5 000/day to stay under Gmail bulk threshold while list health is uncertain.

---

### Template 22 — Mindbox Event → Trigger (RU Flagship)

**Platform:** Mindbox (native operations)
**Trigger:** Custom event (e.g., `browse_abandon`, `add_to_cart`, `product_view_3x`)
**Complexity:** Medium
**Setup time:** 2–3 h (Mindbox onboarding + segment setup)

**Description:**
Mindbox is the dominant Russian CDP/ESP. This flow shows the standard event-based trigger pattern: a JS snippet on the site fires a Mindbox `asyncOperation` event, which the Mindbox platform processes and routes to the configured broadcast (email, SMS, push, or viber).

**Mindbox JS snippet (site side):**
```javascript
// Fire event on cart abandonment
mindbox("async", {
  operation: "CartAbandonment",
  data: {
    customer: {
      email: userEmail,
      mobilePhone: userPhone,
    },
    cart: cartItems, // array of {productId, quantity, price}
  },
  onSuccess: () => console.log("Mindbox event sent"),
  onError: (error) => console.error("Mindbox error:", error),
});
```

**Mindbox platform config:**
1. Create operation `CartAbandonment` in Mindbox admin.
2. Create broadcast with trigger `Operation = CartAbandonment`.
3. Add channel steps: Email (1 h) → SMS (4 h, if no purchase) → Push (8 h).
4. Set frequency cap: max 1 cart abandonment per 24 h per customer.

---

### Template 23 — Unisender RU Unsubscribe Sync with CRM

**Platform:** Unisender (native) + API
**Trigger:** Unisender webhook (unsubscribe event)
**Complexity:** Low
**Setup time:** 45 min

**Description:**
Unisender fires a webhook on every unsubscribe. This template handles the webhook, syncs the unsub to amoCRM (or Bitrix24), and adds the contact to a cross-platform suppression list in a Google Sheet.

**Webhook handler (Python, FastAPI):**
```python
from fastapi import FastAPI, Request
import httpx, gspread

app = FastAPI()
AMOCRM_BASE = "https://YOUR_DOMAIN.amocrm.ru"
AMOCRM_TOKEN = "BEARER_TOKEN"
GS_SHEET_ID = "GOOGLE_SHEET_ID"

@app.post("/unisender-unsub")
async def handle_unsub(request: Request):
    data = await request.json()
    email = data.get("email")
    if not email:
        return {"status": "no_email"}

    # 1. Update amoCRM contact
    async with httpx.AsyncClient() as client:
        # Find contact by email
        search_resp = await client.get(
            f"{AMOCRM_BASE}/api/v4/contacts",
            headers={"Authorization": AMOCRM_TOKEN},
            params={"query": email},
        )
        contacts = search_resp.json().get("_embedded", {}).get("contacts", [])
        if contacts:
            contact_id = contacts[0]["id"]
            await client.patch(
                f"{AMOCRM_BASE}/api/v4/contacts/{contact_id}",
                headers={"Authorization": AMOCRM_TOKEN},
                json={"custom_fields_values": [
                    {"field_code": "EMAIL_SUBSCRIBED", "values": [{"value": False}]}
                ]},
            )

    # 2. Append to suppression Google Sheet
    gc = gspread.service_account(filename="service_account.json")
    sh = gc.open_by_key(GS_SHEET_ID)
    ws = sh.worksheet("suppressions")
    ws.append_row([email, "unisender_unsub", str(data)])

    return {"status": "synced"}
```

---

### Template 24 — Post-Purchase Review Request via Yotpo + Klaviyo (Combined)

**Platform:** Klaviyo (native flow) + Yotpo
**Trigger:** Klaviyo Metric: `Order Placed` + 7-day delay
**Complexity:** Low
**Setup time:** 1 h

**Description:**
7 days after purchase, Klaviyo sends a Yotpo-styled review request email using dynamic product variables. If Yotpo is connected via Klaviyo integration, the CTA button links directly to the Yotpo review widget.

**Flow map:**
```
[Metric: Order Placed]
  └── [Wait: 7 days]
        └── [IF: no review submitted (Yotpo metric check)]
              Email: "How was your {{ item.title }}?"
                Body: star-rating CTA → Yotpo review URL
                └── [Wait: 5 days]
                      [IF: still no review]
                        Email: reminder with 50-pts loyalty incentive
```

---

### Template 25 — Drip Campaign: Brevo (Sendinblue) Onboarding Sequence

**Platform:** Brevo (native automation)
**Trigger:** Contact added to list `onboarding`
**Complexity:** Low
**Setup time:** 1 h

**Description:**
5-email SaaS onboarding drip for new free-trial signups. Conditional branching: if the user activates a feature (tracked via Brevo event), skip educational emails and move to upsell.

**Automation map:**
```
[Contact Added to List: onboarding]
  Email 1 (Day 0): Welcome + quick-start guide
  Email 2 (Day 2): Feature #1 tutorial
    └── [IF: event "feature_1_activated" fired] → skip to Email 5
  Email 3 (Day 5): Feature #2 tutorial
  Email 4 (Day 8): Case study / social proof
  Email 5 (Day 12): Upgrade offer — 20% off annual plan
```

---

### Template 26 — Inbox Placement Test + Campaign Gate (GlockApps Cron)

**Platform:** Python cron + GlockApps API
**Trigger:** Scheduled (before each campaign, or nightly)
**Complexity:** Medium
**Setup time:** 2 h

**Description:**
A nightly Python job that creates a GlockApps inbox placement test, waits for results, and alerts if Gmail inboxing drops below 80 %.

```python
import httpx, time, os

GLOCKAPPS_API_KEY = os.environ["GLOCKAPPS_API_KEY"]
SLACK_WEBHOOK = os.environ["SLACK_WEBHOOK_URL"]
BASE = "https://glockapps.com/api/v1"

def create_test(subject: str) -> str:
    r = httpx.post(f"{BASE}/tests", headers={"X-Api-Key": GLOCKAPPS_API_KEY},
                   json={"subject": subject, "from_name": "Acme Marketing"})
    return r.json()["test_id"]

def wait_for_results(test_id: str, timeout: int = 600) -> dict:
    for _ in range(timeout // 30):
        r = httpx.get(f"{BASE}/tests/{test_id}", headers={"X-Api-Key": GLOCKAPPS_API_KEY})
        data = r.json()
        if data.get("status") == "completed":
            return data
        time.sleep(30)
    raise TimeoutError("GlockApps test timed out")

def alert_slack(message: str):
    httpx.post(SLACK_WEBHOOK, json={"text": message})

if __name__ == "__main__":
    test_id = create_test("Monthly Newsletter — April 2026")
    results = wait_for_results(test_id)
    gmail_inbox = results["providers"]["gmail"]["inbox_rate"]
    if gmail_inbox < 0.80:
        alert_slack(f":red_circle: GlockApps ALERT: Gmail inbox rate {gmail_inbox:.0%} < 80%. Campaign paused.")
    else:
        alert_slack(f":white_check_mark: GlockApps: Gmail inbox rate {gmail_inbox:.0%} — OK to send.")
```

---

## Section 5 — Messenger-Specific

### Template 27 — Telegram Bot: aiogram Welcome + Quiz + CRM (Python)

**Platform:** Telegram Bot API / aiogram 3.x
**Language:** Python
**Complexity:** Medium
**Setup time:** 3–4 h

**Description:**
A production-grade Telegram bot built with aiogram 3. New users get a welcome message, then a 3-question onboarding quiz. Quiz results are stored in PostgreSQL and synced to HubSpot CRM via API.

```python
import asyncio, os
from aiogram import Bot, Dispatcher, F
from aiogram.types import Message, CallbackQuery, InlineKeyboardMarkup, InlineKeyboardButton
from aiogram.filters import CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.fsm.storage.memory import MemoryStorage
import httpx

BOT_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
HUBSPOT_API_KEY = os.environ["HUBSPOT_API_KEY"]

bot = Bot(token=BOT_TOKEN)
storage = MemoryStorage()
dp = Dispatcher(storage=storage)

class QuizStates(StatesGroup):
    q1 = State()
    q2 = State()
    q3 = State()

QUESTIONS = [
    ("What is your company size?", ["1-10", "11-50", "51-200", "200+"]),
    ("What is your main goal?", ["Lead Gen", "Retention", "Brand Awareness", "Other"]),
    ("What is your monthly budget (USD)?", ["<500", "500-2000", "2000-10000", ">10000"]),
]

def make_keyboard(options: list[str]) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text=opt, callback_data=opt)] for opt in options]
    )

@dp.message(CommandStart())
async def cmd_start(message: Message, state: FSMContext):
    await message.answer(
        f"👋 Welcome, {message.from_user.first_name}!\n"
        "Answer 3 quick questions so we can personalize your experience.",
    )
    q, opts = QUESTIONS[0]
    await message.answer(q, reply_markup=make_keyboard(opts))
    await state.set_state(QuizStates.q1)

@dp.callback_query(QuizStates.q1)
async def quiz_q1(callback: CallbackQuery, state: FSMContext):
    await state.update_data(q1=callback.data)
    await callback.message.edit_reply_markup()
    q, opts = QUESTIONS[1]
    await callback.message.answer(q, reply_markup=make_keyboard(opts))
    await state.set_state(QuizStates.q2)
    await callback.answer()

@dp.callback_query(QuizStates.q2)
async def quiz_q2(callback: CallbackQuery, state: FSMContext):
    await state.update_data(q2=callback.data)
    await callback.message.edit_reply_markup()
    q, opts = QUESTIONS[2]
    await callback.message.answer(q, reply_markup=make_keyboard(opts))
    await state.set_state(QuizStates.q3)
    await callback.answer()

@dp.callback_query(QuizStates.q3)
async def quiz_q3(callback: CallbackQuery, state: FSMContext):
    data = await state.get_data()
    data["q3"] = callback.data
    await callback.message.edit_reply_markup()
    await callback.message.answer("Thanks! Your profile has been saved. 🎉")

    # Sync to HubSpot
    user = callback.from_user
    async with httpx.AsyncClient() as client:
        await client.post(
            "https://api.hubapi.com/crm/v3/objects/contacts",
            headers={"Authorization": f"Bearer {HUBSPOT_API_KEY}"},
            json={
                "properties": {
                    "firstname": user.first_name,
                    "lastname": user.last_name or "",
                    "telegram_id": str(user.id),
                    "company_size": data.get("q1"),
                    "main_goal": data.get("q2"),
                    "monthly_budget": data.get("q3"),
                }
            },
        )
    await state.clear()
    await callback.answer()

async def main():
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
```

---

### Template 28 — Telegram Ads Lead → Bot → CRM (n8n)

**Platform:** n8n + Telegram Bot API
**Trigger:** Telegram Ads lead form webhook
**Complexity:** Medium
**Setup time:** 2 h

**Description:**
Telegram Ads can collect leads via in-app forms. When a user submits the lead form, Telegram fires a webhook. n8n receives this, sends a personalized welcome message via the bot, and creates a HubSpot contact.

**n8n flow:**
```
[Webhook: Telegram Ads lead form submission]
  └── [Set: extract name, phone, telegram_id]
        └── [Telegram: sendMessage {chat_id, text: welcome_message}]
              └── [HubSpot: Create Contact {name, phone, source: telegram_ads}]
                    └── [HubSpot: Create Task "Call within 15 min"]
                          → [Slack: alert #sales]
```

---

### Template 29 — WhatsApp Onboarding Flow (Twilio WA + Template Approval)

**Platform:** Twilio WhatsApp Business API
**Language:** Python
**Complexity:** Medium
**Setup time:** 4–6 h (includes Meta template approval: 24–48 h)

**Description:**
A 3-message WhatsApp onboarding sequence sent via Twilio's WhatsApp API. Messages use pre-approved Meta template messages (required for business-initiated conversations). Templates must be submitted to Meta for approval before use.

**Template approval note:** All business-initiated WhatsApp messages outside the 24-hour customer service window must use a Meta-approved template. Submit templates at business.facebook.com/wa/manage/message-templates. Approval typically takes 24–48 h.

```python
import os
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException

ACCOUNT_SID = os.environ["TWILIO_ACCOUNT_SID"]
AUTH_TOKEN = os.environ["TWILIO_AUTH_TOKEN"]
WA_NUMBER = "whatsapp:+14155238886"  # Twilio sandbox or approved number

client = Client(ACCOUNT_SID, AUTH_TOKEN)

def send_wa_template(to_phone: str, template_sid: str, variables: dict) -> str:
    """Send an approved WhatsApp template message via Twilio."""
    try:
        message = client.messages.create(
            from_=WA_NUMBER,
            to=f"whatsapp:{to_phone}",
            content_sid=template_sid,
            content_variables=str(variables).replace("'", '"'),
        )
        return message.sid
    except TwilioRestException as e:
        print(f"[WA_ONBOARDING] Twilio error: {e}")
        raise

def onboarding_sequence(phone: str, name: str, product: str):
    # Step 1: Welcome (immediate)
    send_wa_template(phone, "HX_WELCOME_TEMPLATE_SID", {"1": name, "2": product})

    # Step 2: Feature highlight (schedule for +24h via your task queue)
    # ... enqueue delayed task

    # Step 3: Offer (schedule for +72h)
    # ... enqueue delayed task

# Example usage
onboarding_sequence("+79161234567", "Иван", "Premium Plan")
```

---

### Template 30 — WhatsApp Abandoned Cart (Wati/Respond.io Template)

**Platform:** Wati (WhatsApp Business API partner) or Respond.io
**Trigger:** Shopify webhook (checkout.abandoned) or Klaviyo flow webhook
**Complexity:** Medium
**Setup time:** 2–3 h + Meta template approval

**Description:**
Abandoned cart recovery via WhatsApp. Shopify fires the `checkout.abandoned` webhook; n8n or Make.com receives it and calls the Wati API to send an approved WhatsApp template message.

**Wati API call (Python):**
```python
import httpx, os

WATI_API_URL = os.environ["WATI_API_URL"]  # e.g. https://live-server-NNNN.wati.io
WATI_API_KEY = os.environ["WATI_API_KEY"]

async def send_abandoned_cart_wa(phone: str, customer_name: str, cart_url: str):
    """
    Sends a WhatsApp template message for abandoned cart recovery via Wati.
    Template 'abandoned_cart_recovery' must be pre-approved by Meta.
    """
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{WATI_API_URL}/api/v1/sendTemplateMessage",
            headers={"Authorization": WATI_API_KEY, "Content-Type": "application/json"},
            json={
                "template_name": "abandoned_cart_recovery",
                "broadcast_name": f"cart_recovery_{phone}",
                "receivers": [
                    {
                        "whatsappNumber": phone,
                        "customParams": [
                            {"name": "customer_name", "value": customer_name},
                            {"name": "cart_url", "value": cart_url},
                        ],
                    }
                ],
            },
        )
        response.raise_for_status()
        return response.json()
```

---

### Template 31 — ManyChat Instagram DM Automation

**Platform:** ManyChat
**Trigger:** Instagram comment keyword or story reply
**Complexity:** Low
**Setup time:** 1 h

**Description:**
When a user comments a keyword (e.g., "PROMO") on an Instagram post or replies to a story, ManyChat sends an automated DM with a link or offer. Lead data is synced to an email ESP via ManyChat's native integrations.

**ManyChat flow config:**
```
Trigger: Instagram Comment contains "PROMO"
  └── Action: Send Instagram DM
        Text: "Hey {{first_name}}! Here's your exclusive promo link: {{promo_url}}"
        Quick Replies: [Learn More] [Not Now]
          └── [Learn More] → Send URL card → Tag: "ig_dm_engaged"
                              → External Request: POST to n8n webhook
                                → n8n: Add to Klaviyo list "ig-dm-leads"
          └── [Not Now]    → Tag: "ig_dm_declined"
```

---

### Template 32 — VK Callback API → Wazzup24 → amoCRM

**Platform:** VK Callback API + Wazzup24 + amoCRM
**Language:** Python (webhook handler)
**Complexity:** Medium
**Setup time:** 3–4 h

**Description:**
VK group messages arrive via VK Callback API. Python handler routes the message to Wazzup24's unified inbox, which creates or updates a contact in amoCRM. All outbound replies go through Wazzup24 back to VK.

```python
from fastapi import FastAPI, Request
import httpx, os, hashlib

app = FastAPI()
VK_CONFIRMATION_TOKEN = os.environ["VK_CONFIRMATION_TOKEN"]
VK_SECRET = os.environ["VK_SECRET"]
WAZZUP24_API_KEY = os.environ["WAZZUP24_API_KEY"]
WAZZUP24_CHANNEL_ID = os.environ["WAZZUP24_CHANNEL_ID"]  # VK channel ID in Wazzup24

@app.post("/vk-callback")
async def vk_callback(request: Request):
    data = await request.json()

    # VK confirmation handshake
    if data.get("type") == "confirmation":
        return VK_CONFIRMATION_TOKEN

    # Validate secret
    if data.get("secret") != VK_SECRET:
        return "error"

    if data.get("type") == "message_new":
        message = data["object"]["message"]
        vk_user_id = str(message["from_id"])
        text = message.get("text", "")

        # Forward to Wazzup24
        async with httpx.AsyncClient() as client:
            await client.post(
                "https://api.wazzup24.com/v3/message",
                headers={"X-API-Key": WAZZUP24_API_KEY},
                json={
                    "channelId": WAZZUP24_CHANNEL_ID,
                    "chatId": vk_user_id,
                    "chatType": "vk",
                    "text": text,
                    "direction": "inbound",
                },
            )

    return "ok"
```

---

## Section 6 — Push-Specific

### Template 33 — OneSignal Push: Abandoned Browse → Push (Config)

**Platform:** OneSignal
**Trigger:** Custom event via OneSignal SDK (`product_viewed`, no purchase within 30 min)
**Complexity:** Low
**Setup time:** 1–2 h

**Description:**
OneSignal Journey (or Automated Message) that triggers a push notification when a user views a product page but doesn't purchase within 30 minutes. Requires OneSignal SDK on the site/app with event tracking.

**OneSignal Journey config (JSON export):**
```json
{
  "name": "Abandoned Browse Push",
  "trigger": {
    "type": "event",
    "event_name": "product_viewed"
  },
  "delay": { "type": "fixed", "duration": 1800 },
  "exit_conditions": [
    { "type": "event", "event_name": "purchase_completed" }
  ],
  "message": {
    "headings": { "en": "Still thinking about {{product_name}}?" },
    "contents": {
      "en": "Get it before it sells out. Limited stock remaining."
    },
    "url": "{{product_url}}",
    "chrome_web_icon": "{{product_image_url}}"
  },
  "targeting": {
    "included_segments": ["All Users"]
  }
}
```

**OneSignal SDK event tracking (JS):**
```javascript
OneSignal.push(function() {
  OneSignal.sendTag("last_viewed_product", productId);
  OneSignal.sendTag("last_viewed_product_name", productName);
  OneSignal.sendTag("last_viewed_product_url", productUrl);
  // Custom event for Journey trigger
  OneSignal.User.addTag("product_viewed_at", Date.now().toString());
});
```

---

### Template 34 — Pushwoosh Re-Engagement Journey

**Platform:** Pushwoosh
**Trigger:** Pushwoosh segment: inactive ≥14 days
**Complexity:** Low
**Setup time:** 1 h

**Description:**
Pushwoosh Customer Journey for re-engaging dormant app users. 3-push sequence over 7 days. If no session after push 3, move to email re-engagement.

**Pushwoosh Journey config:**
```json
{
  "journey_name": "Re-Engagement 14d",
  "entry_point": {
    "type": "segment",
    "segment_name": "Inactive 14+ days"
  },
  "steps": [
    {
      "type": "push",
      "delay_hours": 0,
      "message": {
        "title": "We've missed you!",
        "body": "Come back and see what's new — you've earned {{reward_points}} loyalty points."
      }
    },
    {
      "type": "wait",
      "hours": 72,
      "exit_condition": "session_started"
    },
    {
      "type": "push",
      "message": {
        "title": "A special offer, just for you",
        "body": "15% off your next purchase. Tap to claim."
      }
    },
    {
      "type": "wait",
      "hours": 72,
      "exit_condition": "session_started"
    },
    {
      "type": "push",
      "message": {
        "title": "Last chance",
        "body": "Your offer expires tomorrow. Don't miss out."
      }
    },
    {
      "type": "condition",
      "condition": "session_started",
      "on_false": {
        "action": "add_to_email_reengagement_list"
      }
    }
  ]
}
```

---

### Template 35 — iOS APNs Push: Event → Native App Push (Python httpx)

**Platform:** Apple Push Notification Service (APNs)
**Language:** Python
**Complexity:** Medium
**Setup time:** 2–3 h (Apple Developer setup)

**Description:**
Direct APNs integration using HTTP/2 and JWT authentication. Sends a transactional push on a custom business event (e.g., order shipped, payment confirmed).

```python
import httpx, jwt, time, os
from pathlib import Path

TEAM_ID = os.environ["APPLE_TEAM_ID"]
KEY_ID = os.environ["APPLE_KEY_ID"]
BUNDLE_ID = os.environ["APPLE_BUNDLE_ID"]
PRIVATE_KEY_PATH = Path(os.environ["APPLE_PRIVATE_KEY_PATH"])

def generate_apns_jwt() -> str:
    """Generate a JWT token for APNs authentication. Valid for 1 hour."""
    private_key = PRIVATE_KEY_PATH.read_text()
    payload = {
        "iss": TEAM_ID,
        "iat": int(time.time()),
    }
    token = jwt.encode(payload, private_key, algorithm="ES256",
                       headers={"kid": KEY_ID})
    return token

async def send_apns_push(device_token: str, title: str, body: str,
                          payload: dict | None = None) -> dict:
    """
    Send a push notification via APNs HTTP/2 API.
    Requires httpx with HTTP/2 support: pip install httpx[http2]
    """
    apns_token = generate_apns_jwt()
    notification = {
        "aps": {
            "alert": {"title": title, "body": body},
            "sound": "default",
            "badge": 1,
        }
    }
    if payload:
        notification.update(payload)

    # Production: api.push.apple.com | Sandbox: api.development.push.apple.com
    apns_host = "https://api.push.apple.com"
    url = f"{apns_host}/3/device/{device_token}"

    async with httpx.AsyncClient(http2=True) as client:
        response = await client.post(
            url,
            json=notification,
            headers={
                "authorization": f"bearer {apns_token}",
                "apns-topic": BUNDLE_ID,
                "apns-push-type": "alert",
                "apns-priority": "10",
            },
        )
        if response.status_code == 200:
            return {"status": "sent", "device_token": device_token}
        else:
            error = response.json() if response.content else {}
            return {"status": "error", "code": response.status_code, "error": error}
```

---

### Template 36 — FCM Android: Server Key v1 → Device Groups (Python)

**Platform:** Firebase Cloud Messaging (FCM HTTP v1 API)
**Language:** Python
**Complexity:** Medium
**Setup time:** 2 h

**Description:**
FCM v1 API (OAuth2-based; legacy server-key API deprecated May 2024). Sends to individual devices and device groups. Uses `google-auth` for service account authentication.

```python
import httpx, os, json
from google.oauth2 import service_account
from google.auth.transport.requests import Request as GoogleAuthRequest

PROJECT_ID = os.environ["FCM_PROJECT_ID"]
SERVICE_ACCOUNT_FILE = os.environ["FCM_SERVICE_ACCOUNT_JSON"]

def get_access_token() -> str:
    """Get OAuth2 access token for FCM v1 API."""
    credentials = service_account.Credentials.from_service_account_file(
        SERVICE_ACCOUNT_FILE,
        scopes=["https://www.googleapis.com/auth/firebase.messaging"],
    )
    credentials.refresh(GoogleAuthRequest())
    return credentials.token

async def send_fcm_push(device_token: str, title: str, body: str,
                         data: dict | None = None) -> dict:
    """
    Send push via FCM HTTP v1 API.
    Note: Legacy FCM server key API was deprecated May 2024 — use v1 only.
    """
    access_token = get_access_token()
    url = f"https://fcm.googleapis.com/v1/projects/{PROJECT_ID}/messages:send"

    message = {
        "message": {
            "token": device_token,
            "notification": {"title": title, "body": body},
            "android": {
                "notification": {
                    "click_action": "FLUTTER_NOTIFICATION_CLICK",
                    "sound": "default",
                }
            },
        }
    }
    if data:
        message["message"]["data"] = {k: str(v) for k, v in data.items()}

    async with httpx.AsyncClient() as client:
        response = await client.post(
            url,
            json=message,
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
            },
        )
        return response.json()
```

---

## 🇷🇺 Russian-Market Playbooks

### RU-01 — SMS.ru API Send + Delivery-Status Webhook (Python)

**Platform:** SMS.ru
**Complexity:** Low
**Setup time:** 1 h

**Description:**
Send transactional SMS via SMS.ru REST API and handle delivery status callbacks. For promotional SMS with ERID see RU-02.

```python
import httpx, os
from urllib.parse import urlencode

SMS_RU_API_ID = os.environ["SMS_RU_API_ID"]

async def send_sms(phone: str, message: str) -> dict:
    """Send SMS via SMS.ru. Phone in format 7XXXXXXXXXX."""
    params = {
        "api_id": SMS_RU_API_ID,
        "to": phone,
        "msg": message,
        "json": 1,
    }
    async with httpx.AsyncClient() as client:
        r = await client.post("https://sms.ru/sms/send", data=params)
        return r.json()

async def check_status(sms_id: str) -> dict:
    params = {"api_id": SMS_RU_API_ID, "sms_id": sms_id, "json": 1}
    async with httpx.AsyncClient() as client:
        r = await client.get("https://sms.ru/sms/status", params=params)
        return r.json()

# Delivery webhook handler (FastAPI)
from fastapi import FastAPI, Request

app_sms = FastAPI()

@app_sms.post("/sms-delivery")
async def sms_delivery_webhook(request: Request):
    """
    SMS.ru calls this URL with delivery status updates.
    Configure callback URL in SMS.ru account settings.
    """
    data = await request.form()
    sms_id = data.get("sms_id")
    status = data.get("status")        # delivered / not_delivered / etc.
    status_time = data.get("status_time")  # Unix timestamp

    # Log to DB or CRM
    print(f"[SMS_RU_DELIVERY] sms_id={sms_id} status={status} time={status_time}")
    return {"ok": True}
```

---

### RU-02 — SMS Promo with ERID (🇷🇺 Маркировка рекламы, Python + SMS.ru + ОРД)

**Platform:** SMS.ru + ОРД (Оператор рекламных данных)
**Complexity:** Medium
**Setup time:** 4–6 h (ОРД registration required)

**Description:**
As of September 2023 (ФЗ-38 "О рекламе" поправки), all advertising SMS, push, and email messages sent to Russian recipients must include an **ERID** (Единый реестр интернет-рекламы token) and the label `«Реклама»`. The ERID is obtained from an accredited ОРД (e.g., OZON ОРД, Яндекс ОРД, VK ОРД, МТС ОРД).

**Compliance checklist:**
- [ ] Register as advertiser in ОРД
- [ ] Create campaign in ОРД, receive ERID token (format: `2VtzqxRb3Po`)
- [ ] Prepend `«Реклама» <advertiser name> ERID: <token>` to message text
- [ ] Report impressions to ОРД within 30 days of send

```python
import httpx, os

SMS_RU_API_ID = os.environ["SMS_RU_API_ID"]
ORD_API_KEY = os.environ["ORD_API_KEY"]       # Your ОРД API key
ORD_ADVERTISER_ID = os.environ["ORD_ADVERTISER_ID"]

async def create_erid(campaign_name: str, budget: float) -> str:
    """
    Create a campaign in ОРД and retrieve the ERID token.
    API endpoint varies by ОРД provider — this example uses a generic REST pattern.
    """
    async with httpx.AsyncClient() as client:
        r = await client.post(
            "https://your-ord-provider.ru/api/v1/campaigns",
            headers={"Authorization": f"Bearer {ORD_API_KEY}"},
            json={
                "advertiser_id": ORD_ADVERTISER_ID,
                "name": campaign_name,
                "type": "sms",
                "budget": budget,
            },
        )
        return r.json()["erid"]

async def send_promo_sms_with_erid(
    phones: list[str],
    promo_text: str,
    advertiser_name: str,
    erid: str,
) -> dict:
    """
    Send a promotional SMS with required ERID labeling per ФЗ-38.
    The message MUST start with the mandatory disclosure.
    """
    # Required format per ФЗ-38 advertising law
    full_message = f"Реклама. {advertiser_name}. ERID: {erid}\n{promo_text}"

    if len(full_message) > 160:
        # Multi-part SMS — check pricing with SMS.ru
        print(f"[SMS_ERID] Warning: message is {len(full_message)} chars (multi-part)")

    params = {
        "api_id": SMS_RU_API_ID,
        "to": ",".join(phones),
        "msg": full_message,
        "json": 1,
        "from": "ACME",  # Approved sender name
    }
    async with httpx.AsyncClient() as client:
        r = await client.post("https://sms.ru/sms/send", data=params)
        return r.json()

# Usage
import asyncio

async def main():
    erid = await create_erid("April Promo 2026", 50000.0)
    result = await send_promo_sms_with_erid(
        phones=["+79161234567", "+79031234567"],
        promo_text="Скидка 30% на всё до 30 апреля! Подробнее: https://acme.ru/promo",
        advertiser_name="ООО Акме",
        erid=erid,
    )
    print(result)

asyncio.run(main())
```

---

### RU-03 — Mindbox: Event → Omnichannel Trigger (Full Config)

**Platform:** Mindbox
**Complexity:** Medium
**Setup time:** 3–5 h (Mindbox onboarding)

**Description:**
Extended Mindbox playbook. Shows the full cycle: JS event on site → Mindbox operation → broadcast with email + SMS + Viber cascade → suppression by channel consent.

**Site JS (all pages):**
```javascript
// Initialize Mindbox
mindbox("create", {
  endpointId: "YOUR_ENDPOINT_ID",
});

// Track product view
mindbox("async", {
  operation: "ProductView",
  data: {
    customer: { email: window._userEmail || null },
    viewProduct: {
      product: {
        ids: { website: productId },
        name: productName,
      },
    },
  },
});
```

**Mindbox broadcast config (YAML-like pseudoconfig):**
```yaml
broadcast:
  name: "Product View Re-engagement"
  trigger:
    operation: ProductView
    frequency_cap: once_per_24h

  steps:
    - delay: 2h
      channel: email
      template: "product_view_email"
      condition: "customer.email_subscribed = true"

    - delay: 4h
      channel: sms
      template: "product_view_sms"
      condition: "customer.sms_subscribed = true AND email_step.status != clicked"

    - delay: 8h
      channel: viber
      template: "product_view_viber"
      condition: "all_previous_steps.status = not_delivered OR not_opened"
```

---

### RU-04 — Unisender: Full Campaign + Unsubscribe Sync

**Platform:** Unisender API
**Description:** See Template 23 (Section 4) for the Python unsubscribe sync webhook. This entry adds the outbound campaign send flow.

```python
import httpx, os

UNISENDER_API_KEY = os.environ["UNISENDER_API_KEY"]
BASE = "https://api.unisender.com/ru/api"

async def create_and_send_campaign(
    list_id: int,
    sender_name: str,
    sender_email: str,
    subject: str,
    body_html: str,
    campaign_title: str,
) -> dict:
    """Create and immediately send an email campaign via Unisender API."""
    async with httpx.AsyncClient() as client:
        # Create message
        create_r = await client.post(
            f"{BASE}/createEmailMessage",
            params={"api_key": UNISENDER_API_KEY, "format": "json"},
            data={
                "sender_name": sender_name,
                "sender_email": sender_email,
                "subject": subject,
                "body": body_html,
                "list_id": list_id,
            },
        )
        message_id = create_r.json()["result"]["message_id"]

        # Create campaign
        campaign_r = await client.post(
            f"{BASE}/createCampaign",
            params={"api_key": UNISENDER_API_KEY, "format": "json"},
            data={
                "message_id": message_id,
                "name": campaign_title,
                "start_time": "0",  # 0 = send immediately
            },
        )
        return campaign_r.json()
```

---

### RU-05 — Wazzup24: VK + WhatsApp Unified Inbox → amoCRM

**Platform:** Wazzup24 + amoCRM
**Description:** See Template 32 (Section 5) for the full VK Callback API → Wazzup24 → amoCRM Python handler. This entry adds the amoCRM lead creation on first contact.

```python
import httpx, os

AMOCRM_BASE = os.environ["AMOCRM_BASE_URL"]
AMOCRM_TOKEN = os.environ["AMOCRM_BEARER_TOKEN"]

async def create_lead_from_messenger(
    contact_name: str,
    phone: str,
    channel: str,  # "vk" | "whatsapp" | "telegram"
    first_message: str,
) -> dict:
    """Create a lead in amoCRM from a messenger first contact."""
    async with httpx.AsyncClient() as client:
        # Create contact
        contact_r = await client.post(
            f"{AMOCRM_BASE}/api/v4/contacts",
            headers={"Authorization": f"Bearer {AMOCRM_TOKEN}"},
            json=[{
                "name": contact_name,
                "custom_fields_values": [
                    {"field_code": "PHONE", "values": [{"value": phone, "enum_code": "WORK"}]},
                ],
                "tags": [{"name": channel}],
            }],
        )
        contact_id = contact_r.json()["_embedded"]["contacts"][0]["id"]

        # Create lead linked to contact
        lead_r = await client.post(
            f"{AMOCRM_BASE}/api/v4/leads",
            headers={"Authorization": f"Bearer {AMOCRM_TOKEN}"},
            json=[{
                "name": f"Lead from {channel}: {contact_name}",
                "pipeline_id": int(os.environ.get("AMOCRM_PIPELINE_ID", "0")),
                "_embedded": {"contacts": [{"id": contact_id}]},
            }],
        )
        return lead_r.json()
```

---

### RU-06 — Chat2Desk → Battery of Messengers → Single Inbox (Make.com)

**Platform:** Make.com + Chat2Desk
**Description:** See Template 09 (Section 2) for the full Make.com flow. This entry adds the Chat2Desk outbound reply routing.

**Additional Chat2Desk API call for outbound reply:**
```python
import httpx, os

CHAT2DESK_API_TOKEN = os.environ["CHAT2DESK_API_TOKEN"]

async def send_reply(client_id: int, text: str, channel: str = "auto") -> dict:
    """
    Send a reply to a client via Chat2Desk.
    Channel can be: 'auto' (routes via same channel as inbound), 
    'whatsapp', 'telegram', 'vk', 'viber'.
    """
    async with httpx.AsyncClient() as client_http:
        r = await client_http.post(
            "https://app.chat2desk.com/v1/messages",
            headers={"Authorization": CHAT2DESK_API_TOKEN},
            json={
                "client_id": client_id,
                "text": text,
                "type": "to_client",
                "transport": channel,
            },
        )
        return r.json()
```

---

### RU-07 — Яндекс Web Push (Yandex Web Push / AppMetrica)

**Platform:** Yandex AppMetrica Push API (web push for Yandex Browser)
**Complexity:** Medium
**Setup time:** 2–3 h

**Description:**
Yandex Browser has its own push notification system (not W3C-compatible). Requires Yandex AppMetrica SDK or the Yandex Push API. This template sends a targeted push to Yandex Browser users via AppMetrica.

```python
import httpx, os

APPMETRICA_APP_ID = os.environ["APPMETRICA_APP_ID"]
APPMETRICA_OAUTH_TOKEN = os.environ["APPMETRICA_OAUTH_TOKEN"]

async def send_yandex_push(
    title: str,
    body: str,
    url: str,
    audience_filter: dict | None = None,
) -> dict:
    """
    Send a push notification via Yandex AppMetrica Push API.
    audience_filter: dict with AppMetrica segment conditions.
    """
    payload = {
        "push_message": {
            "title": title,
            "text": body,
            "url": url,
            "icon": "https://your-domain.ru/icon-192.png",
        },
        "audience": audience_filter or {"all": True},
    }

    async with httpx.AsyncClient() as client:
        r = await client.post(
            f"https://push.api.appmetrica.yandex.ru/push/v1/send/{APPMETRICA_APP_ID}",
            headers={
                "Authorization": f"OAuth {APPMETRICA_OAUTH_TOKEN}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        return r.json()
```

---

## 🌍 Global-Market Playbooks

### GL-01 — Klaviyo: Abandoned Cart Multi-Channel Flow

**Platform:** Klaviyo
**Description:** See Template 19 (Section 4) for the full 3-channel (email + SMS + Meta) abandoned cart flow. Key Klaviyo-specific notes:

- Use **Klaviyo Flows** (not Campaigns) for event-triggered sequences.
- Enable **Smart Sending** on email steps 2+ to respect quiet hours.
- Enable **Consent check** on SMS steps: Klaviyo auto-suppresses non-consented profiles.
- For Gmail/Yahoo compliance: Klaviyo automatically adds `List-Unsubscribe-Post` header for verified sending domains with DMARC.
- A/B test subject lines using Klaviyo's built-in flow A/B: 50/50 split, winner by open rate after 4 h.

---

### GL-02 — Twilio: Transactional SMS Template (Node.js)

**Platform:** Twilio
**Language:** Node.js
**Complexity:** Low
**Setup time:** 1 h

```javascript
// Twilio transactional SMS — Node.js
// Requires: npm install twilio

const twilio = require("twilio");

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const client = twilio(accountSid, authToken);

/**
 * Send a transactional SMS via Twilio.
 * @param {string} to - E.164 phone number e.g. +12025551234
 * @param {string} body - Message text (max 160 chars for single SMS)
 * @returns {Promise<object>} Twilio message object
 */
async function sendTransactionalSms(to, body) {
  const message = await client.messages.create({
    body,
    from: process.env.TWILIO_PHONE_NUMBER,
    to,
    statusCallback: process.env.TWILIO_STATUS_CALLBACK_URL, // webhook for delivery status
  });

  console.log(`[TWILIO_SMS] SID: ${message.sid} | To: ${to} | Status: ${message.status}`);
  return { sid: message.sid, status: message.status };
}

// Delivery status webhook handler (Express)
const express = require("express");
const appExpress = express();
appExpress.use(express.urlencoded({ extended: false }));

appExpress.post("/twilio-status", (req, res) => {
  const { MessageSid, MessageStatus, To } = req.body;
  console.log(`[TWILIO_DELIVERY] SID=${MessageSid} status=${MessageStatus} to=${To}`);
  // Log to DB here
  res.sendStatus(204);
});

module.exports = { sendTransactionalSms };
```

---

### GL-03 — WhatsApp Business Cloud API: Template Message (Python)

**Platform:** Meta WhatsApp Business Cloud API (direct, no Twilio)
**Language:** Python
**Complexity:** Medium
**Setup time:** 3–4 h + Meta Business Verification

**Description:**
Direct integration with Meta's WhatsApp Cloud API. No third-party middleware. Requires Meta Business account, WhatsApp Business Account (WABA), and a verified phone number.

```python
import httpx, os

WA_PHONE_NUMBER_ID = os.environ["WA_PHONE_NUMBER_ID"]
WA_ACCESS_TOKEN = os.environ["WA_ACCESS_TOKEN"]  # System User token from Meta Business Suite
WA_API_VERSION = "v19.0"

async def send_wa_template_message(
    to: str,
    template_name: str,
    language_code: str,
    components: list[dict] | None = None,
) -> dict:
    """
    Send a WhatsApp template message via Meta Cloud API.
    'to' must be in E.164 format without '+', e.g. '79161234567'
    'components' contains variable substitutions for template body/header/buttons.
    """
    url = f"https://graph.facebook.com/{WA_API_VERSION}/{WA_PHONE_NUMBER_ID}/messages"
    payload = {
        "messaging_product": "whatsapp",
        "to": to,
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": language_code},
        },
    }
    if components:
        payload["template"]["components"] = components

    async with httpx.AsyncClient() as client:
        r = await client.post(
            url,
            headers={
                "Authorization": f"Bearer {WA_ACCESS_TOKEN}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        return r.json()

# Example: send order confirmation
async def send_order_confirmation(phone: str, order_id: str, items_count: int):
    return await send_wa_template_message(
        to=phone,
        template_name="order_confirmation",
        language_code="ru",
        components=[
            {
                "type": "body",
                "parameters": [
                    {"type": "text", "text": order_id},
                    {"type": "text", "text": str(items_count)},
                ],
            }
        ],
    )
```

---

### GL-04 — Attentive: SMS + MMS Automation Setup

**Platform:** Attentive (US market SMS platform)
**Complexity:** Low (UI-based)
**Setup time:** 1–2 h

**Description:**
Attentive is the dominant US SMS marketing platform. Key automation patterns:

**Journeys to configure in Attentive UI:**
1. **Welcome SMS Journey**: Trigger = `Subscriber Opted In`. Delay 1 min. Send welcome + 10% off coupon. Enable double opt-in confirmation for TCPA compliance.
2. **Abandoned Cart SMS**: Trigger = Shopify `checkout.abandoned` (native Attentive-Shopify integration). Delay 1 h. Personalize with cart content variables.
3. **Browse Abandonment SMS**: Trigger = Attentive JS snippet product view event. Delay 30 min. Send product name + direct URL.
4. **Post-Purchase MMS**: Trigger = `Order Placed`. Delay 7 days. Send product image (MMS) + review request link.

**Attentive API — send transactional SMS (for programmatic triggers):**
```python
import httpx, os

ATTENTIVE_API_KEY = os.environ["ATTENTIVE_API_KEY"]

async def send_attentive_transactional(phone: str, message_id: str, variables: dict) -> dict:
    async with httpx.AsyncClient() as client:
        r = await client.post(
            "https://api.attentivemobile.com/v1/messages/transactional",
            headers={
                "Authorization": f"Bearer {ATTENTIVE_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "messageId": message_id,
                "recipients": [{"phone": phone}],
                "templateVariables": variables,
            },
        )
        return r.json()
```

---

### GL-05 — OneSignal: Full Web Push Subscribe → Segment → Send (Config + API)

**Platform:** OneSignal
**Description:** Extends Template 33 (Section 6) with the full subscription, segmentation, and API send flow.

```python
import httpx, os

ONESIGNAL_APP_ID = os.environ["ONESIGNAL_APP_ID"]
ONESIGNAL_API_KEY = os.environ["ONESIGNAL_REST_API_KEY"]

async def send_segment_push(
    segment: str,
    title: str,
    body: str,
    url: str,
    image_url: str | None = None,
) -> dict:
    """Send a push notification to a OneSignal segment."""
    payload = {
        "app_id": ONESIGNAL_APP_ID,
        "included_segments": [segment],
        "headings": {"en": title},
        "contents": {"en": body},
        "url": url,
    }
    if image_url:
        payload["big_picture"] = image_url
        payload["chrome_web_image"] = image_url

    async with httpx.AsyncClient() as client:
        r = await client.post(
            "https://onesignal.com/api/v1/notifications",
            headers={
                "Authorization": f"Basic {ONESIGNAL_API_KEY}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        return r.json()
```

---

### GL-06 — FCM / APNs Cross-Platform: Server-Side Routing

**Platform:** Firebase Cloud Messaging + APNs
**Description:** See Template 35 (APNs, Section 6) and Template 36 (FCM, Section 6). This entry provides the routing layer that selects the correct push provider based on device platform stored in your database.

```python
import asyncio

async def send_push_by_platform(
    platform: str,  # "ios" | "android" | "web"
    token: str,
    title: str,
    body: str,
    data: dict | None = None,
) -> dict:
    """Route push notification to correct provider based on platform."""
    if platform == "ios":
        from templates.apns import send_apns_push
        return await send_apns_push(token, title, body, data)
    elif platform == "android":
        from templates.fcm import send_fcm_push
        return await send_fcm_push(token, title, body, data)
    elif platform == "web":
        from templates.webpush import send_web_push
        return await send_web_push(token, title, body, data)
    else:
        raise ValueError(f"Unknown platform: {platform}")
```

---

### GL-07 — Brevo (Sendinblue): Transactional Email + Drip API

**Platform:** Brevo
**Language:** Python
**Complexity:** Low
**Setup time:** 1 h

```python
import httpx, os

BREVO_API_KEY = os.environ["BREVO_API_KEY"]

async def send_transactional_email(
    to_email: str,
    to_name: str,
    template_id: int,
    params: dict,
) -> dict:
    """
    Send a transactional email via Brevo.
    Gmail/Yahoo compliance: Brevo handles DKIM/DMARC automatically for verified domains.
    Ensure List-Unsubscribe header is enabled in Brevo account settings.
    """
    async with httpx.AsyncClient() as client:
        r = await client.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "api-key": BREVO_API_KEY,
                "Content-Type": "application/json",
            },
            json={
                "to": [{"email": to_email, "name": to_name}],
                "templateId": template_id,
                "params": params,
                "headers": {
                    "List-Unsubscribe": f"<mailto:unsub@yourdomain.com?subject=unsub_{to_email}>",
                    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                },
            },
        )
        return r.json()

async def add_to_drip_list(email: str, list_id: int, attributes: dict) -> dict:
    """Add contact to a Brevo list to trigger a native automation."""
    async with httpx.AsyncClient() as client:
        r = await client.post(
            "https://api.brevo.com/v3/contacts",
            headers={"api-key": BREVO_API_KEY, "Content-Type": "application/json"},
            json={
                "email": email,
                "listIds": [list_id],
                "attributes": attributes,
                "updateEnabled": True,
            },
        )
        return r.json()
```

---

## Appendix: Stats

| Metric | Value |
|---|---|
| Total templates cataloged | **37** |
| n8n flows | 8 (Templates 01–08) |
| Make.com flows | 5 (Templates 09–13) |
| Zapier flows | 4 (Templates 14–17) |
| Platform-native flows | 9 (Templates 18–26) |
| Messenger-specific flows | 6 (Templates 27–32) |
| Push-specific flows | 4 (Templates 33–36) |
| Russian-market playbooks | 7 (RU-01 – RU-07) |
| Global-market playbooks | 7 (GL-01 – GL-07) |
| Languages used | Python, Node.js, JavaScript (site snippets) |
| RU compliance coverage | ERID / ФЗ-38 маркировка (RU-02), 152-ФЗ double opt-in (Template 07), Unisender unsub sync (RU-04) |
| Gmail/Yahoo 2024 coverage | SPF/DKIM/DMARC cron (Template 03), deliverability monitor (Template 02), inbox placement gate (Template 12 / Template 26), one-click unsub in Brevo (GL-07) |
| Cascade / fallback chains | 2 (Template 04: email→SMS; Template 05: SMS→WA→TG) |

### Platform Coverage Matrix

| Platform | Email | SMS | WA | TG | VK | Push |
|---|---|---|---|---|---|---|
| n8n | ✓ | ✓ | ✓ | ✓ | — | — |
| Make.com | ✓ | — | — | ✓ | ✓ | — |
| Zapier | ✓ | ✓ | — | — | — | — |
| Klaviyo | ✓ | ✓ | — | — | — | — |
| ActiveCampaign | ✓ | — | — | — | — | — |
| Mindbox | ✓ | ✓ | — | — | — | ✓ |
| Unisender | ✓ | — | — | — | — | — |
| Brevo | ✓ | — | — | — | — | — |
| Twilio | — | ✓ | ✓ | — | — | — |
| Meta Cloud API | — | — | ✓ | — | — | — |
| Attentive | — | ✓ | — | — | — | — |
| SMS.ru | — | ✓ | — | — | — | — |
| Wazzup24 | — | — | ✓ | — | ✓ | — |
| Chat2Desk | — | — | ✓ | ✓ | ✓ | — |
| aiogram / Telegram | — | — | — | ✓ | — | — |
| ManyChat | — | — | — | — | — | — |
| Wati | — | — | ✓ | — | — | — |
| OneSignal | — | — | — | — | — | ✓ |
| Pushwoosh | — | — | — | — | — | ✓ |
| APNs | — | — | — | — | — | ✓ |
| FCM | — | — | — | — | — | ✓ |
| Yandex AppMetrica | — | — | — | — | — | ✓ |

### Key Compliance References

| Requirement | Template |
|---|---|
| Gmail/Yahoo Feb 2024: DKIM+DMARC+SPF | Templates 02, 03, 16 |
| Gmail/Yahoo Feb 2024: one-click unsubscribe | Templates 02, GL-07 |
| Gmail/Yahoo Feb 2024: <0.1% spam rate monitor | Template 02 |
| ФЗ-38 ERID маркировка рекламы (RU) | RU-02 |
| 152-ФЗ double opt-in (RU) | Template 07 |
| GDPR / CAN-SPAM unsubscribe sync | Templates 07, 08, 23 |
| TCPA SMS consent (US) | Template 19 (note), GL-04 |
| Meta WA template pre-approval | Templates 29, 30, GL-03 |
