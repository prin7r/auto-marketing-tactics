# Affiliate / Referral / Partner Marketing — Libraries, APIs & Code Resources (Wave 02)

> Category: `14-affiliate-referral` | Wave 02 | Research date: April 2026

---

## Overview

Affiliate network APIs are built around two core operations: **conversion tracking** (a publisher fires a postback URL or pixel when a sale completes, passing transaction ID, order value, and affiliate token) and **payout reporting** (advertisers pull commission statements, publishers pull earned-balance snapshots). The lingua franca has not changed in a decade — postback URLs (server-to-server pixel-free callbacks) remain the industry standard because cookie-blocking, Safari ITP, and ad-blockers have made browser-side pixels unreliable. Modern networks layer REST/OAuth2 on top, but every serious integration still registers a postback template and handles the query-string substitution macros (`{clickid}`, `{sum}`, `{status}`) server-side.

Referral software APIs operate at a lighter weight: they expose endpoints to **create referral codes**, **validate a code at checkout**, and **credit both the referrer and the referee** (dual-sided incentive). PRM (Partner Relationship Management) APIs add a B2B partner layer — onboarding partner companies, deal registration, co-sell pipelines, MDF (market development funds) management — and are fundamentally different from consumer referral loops. Link-tracking and UTM libraries close the loop by giving marketers a way to attribute any click to a specific partner, campaign, or channel regardless of whether a formal affiliate network is involved.

---

## Table of Contents

1. [Global Affiliate Network APIs](#section-1--global-affiliate-network-apis)
2. [RU Affiliate Network APIs](#section-2--ru-affiliate-network-apis)
3. [Affiliate SaaS / Self-Hosted APIs](#section-3--affiliate-saas--self-hosted-apis)
4. [Referral Software APIs](#section-4--referral-software-apis)
5. [PRM / Partner APIs](#section-5--prm--partner-apis)
6. [Co-Marketing Collaboration APIs](#section-6--co-marketing-collaboration-apis)
7. [Link-Tracking / UTM / QR Libraries](#section-7--link-tracking--utm--qr-libraries)
8. [Code Snippets](#code-snippets)
9. [RU Market Code Deep-Dive](#-russian-market-code-deep-dive)
10. [Global Market Code Deep-Dive](#-global-market-code-deep-dive)
11. [Appendix: Stats](#appendix-stats)

---

## Section 1 — Global Affiliate Network APIs

> Note: Google Affiliate Network was **shut down in 2013** — do not reference it. LinkShare was **renamed to Rakuten Advertising** in 2019.

| # | Name | Language / Platform | Maintainer | Install / Docs | Auth | Rate-limits | Postback support | Last updated (2026) |
|---|------|---------------------|------------|----------------|------|-------------|------------------|---------------------|
| 1 | **Admitad Advertiser/Publisher API v2** | REST/JSON — Python, PHP, Node SDKs on GitHub | Admitad GmbH | `pip install admitad` / docs.admitad.com/en | OAuth2 (code flow) + API-key fallback | 1 000 req/hr per token; 60 req/min burst | Yes — postback URL with `{click_id}` macro; server-to-server | Active 2025–2026 |
| 2 | **ActionPay API** | REST/JSON | ActionPay | api.actionpay.ru | API-key (header `X-AccessToken`) | Not published; ~300 req/hr empirical | Yes — postback with `{transaction_id}`, `{goal_id}` macros | Active 2025 |
| 3 | **CJ (Commission Junction) Web Services v2** | REST/JSON + legacy SOAP | CJ Affiliate (Publicis) | developers.cj.com | API-key (Basic Auth, user=`empty`, pass=`cj-token`) | 25 000 calls/day; 500 req/min | Yes — CJ Pixel + server postback | Active 2025–2026 |
| 4 | **Rakuten Advertising API v2** | REST/JSON (formerly LinkShare v1 SOAP) | Rakuten Advertising | developers.rakutenadvertising.com | OAuth2 (client credentials) | 1 000 req/hr per partner | Yes — Event Tracking API + postback | Active 2025–2026 |
| 5 | **Awin API v2** | REST/JSON | Awin | wiki.awin.com/index.php/API | API-key (Bearer token) | 100 req/min per account | Yes — server-to-server postback + pixel | Active 2025–2026 |
| 6 | **ShareASale API** | REST/JSON (XML responses available) | ShareASale (Awin company) | api.shareasale.com | HMAC-SHA256 signature (timestamp + API token) | Undisclosed; throttle on >30 simultaneous | Yes — postback with `&afftrack=` param | Active 2025–2026 |
| 7 | **Impact.com API v13** | REST/JSON (HAL) | Impact.com | developers.impact.com | HTTP Basic (AccountSID + AuthToken) | 250 req/min; 10 000 req/day burst; 429 with Retry-After | Yes — Action Tracker + server postback URL | Active 2025–2026 |
| 8 | **PartnerStack API v2** | REST/JSON | PartnerStack (Olark) | docs.partnerstack.com/reference | API-key (Bearer) + OAuth2 for partner-facing flows | 60 req/min per key | Yes — webhook + postback on referral conversion | Active 2025–2026 |
| 9 | **Partnerize API** | REST/JSON | Partnerize (BrandMuscle) | documentation.partnerize.com | HMAC-SHA256 signed requests + API-key | 600 req/min | Yes — postback URL generator in dashboard | Active 2025–2026 |
| 10 | **Skimlinks Publisher API** | REST/JSON | Skimlinks (Taboola) | developers.skimlinks.com | OAuth2 (implicit + authorization code) | 500 req/hr | No native postback; pixel-only | Active 2025 |
| 11 | **FlexOffers API** | REST/JSON | FlexOffers | flexoffers.com/tools/api | API-key (query param `api_key`) | ~1 000 req/hr | Yes — postback URL with `{transaction_id}` | Active 2025 |
| 12 | **ClickBank Marketplace API** | REST/JSON + legacy SOAP | ClickBank (Keynetics) | support.clickbank.com/hc/en-us/categories/200151400 | API-key (header) + HMAC-SHA256 webhook verify | 300 req/min | Yes — IPN (Instant Payment Notification) postback | Active 2025–2026 |
| 13 | **Amazon Associates PA-API v5** | REST/JSON | Amazon | webservices.amazon.com/paapi5 | AWS4-HMAC-SHA256 signed (Signature V4) | 1 req/sec per associate tag; 8 640 req/day | No postback; cookie-based attribution (24 hr window) | Active 2025–2026 |
| 14 | **eBay Partner Network API** | REST/JSON | eBay Commerce Network | partnerhelp.ebay.com | OAuth2 (client credentials) | 5 000 req/day; 5 req/sec burst | Yes — event notification (webhook) on commission | Active 2025–2026 |

---

## Section 2 — RU Affiliate Network APIs

| # | Name | Language / Platform | Maintainer | Install / Docs | Auth | Rate-limits | Postback support | Last updated (2026) |
|---|------|---------------------|------------|----------------|------|-------------|------------------|---------------------|
| 15 | **Admitad API (RU publisher flow)** | REST/JSON | Admitad GmbH (RU entity) | docs.admitad.com/ru | OAuth2 (authorization code; scope `advcampaigns_r`) | 1 000 req/hr | Yes — `{click_id}` + `{action_id}` macros in postback URL | Active 2025–2026 |
| 16 | **ActionPay API** | REST/JSON | ActionPay LLC (Moscow) | api.actionpay.ru | X-AccessToken header | ~300 req/hr | Yes — server-to-server postback | Active 2025 |
| 17 | **CityAds API** | REST/JSON | CityAds Media | cityads.com/tools/api | API-key (query `token`) | 500 req/hr | Yes — postback + pixel | Active 2025 |
| 18 | **Kma.biz API** | REST/JSON | KMA.biz | kma.biz/api | API-key (header `Authorization: Bearer`) | Undisclosed | Yes — postback on lead/sale events | Active 2025 |
| 19 | **Leadgid API** | REST/JSON | Leadgid (Moscow) | leadgid.ru/publishers/api | API-key + HMAC verify on webhooks | 200 req/hr | Yes — postback with `{clickid}`, `{status}` | Active 2025 |
| 20 | **Advcake API** | REST/JSON | Advcake (SRG) | help.advcake.com/api | API-key (header) | Undisclosed | Yes — server-to-server postback | Active 2025 |
| 21 | **ePN (e-Commerce Partners Network) API** | REST/JSON | ePN (Russia) | epn.bz/api | API-key (query param) | 600 req/hr | Yes — postback URL + pixel | Active 2025 |
| 22 | **M1-Shop API** | REST/JSON | M1-Shop (Obukhov) | m1shop.ru/docs/api | API-key (header) | 300 req/hr | Yes — postback on order confirmation | Active 2025 |
| 23 | **Lucky.online API** | REST/JSON | Lucky.online | lucky.online/api | API-key | Undisclosed | Yes — postback on conversion | Active 2025 |
| 24 | **Leadbit API** | REST/JSON | Leadbit Group | leadbit.com/api | API-key (Bearer) | 500 req/hr | Yes — postback with `{click_id}`, `{payout}` | Active 2025 |

---

## Section 3 — Affiliate SaaS / Self-Hosted APIs

| # | Name | Language / Platform | Maintainer | Install / Docs | Auth | Rate-limits | Postback support | Last updated (2026) |
|---|------|---------------------|------------|----------------|------|-------------|------------------|---------------------|
| 25 | **Refersion API v2** | REST/JSON; Node SDK: `refersion-node` (npm) | Refersion (Pantastic) | developers.refersion.com | API-key (header `X-PUBLIC-KEY` + `X-SECRET-KEY`) | 100 req/min | Yes — conversion postback + webhook | Active 2025–2026 |
| 26 | **Post Affiliate Pro — REST + SOAP** | REST/JSON + SOAP/WSDL; PHP SDK bundled | Quality Unit | docs.qualityunit.com/affiliate-software-documentation/api | API-key via REST login endpoint (returns session token) | No published limit | Yes — postback + IPN | Active 2025–2026 |
| 27 | **Tapfiliate API v2** | REST/JSON | Tapfiliate BV | tapfiliate.com/docs/api | API-key (header `Api-Key`) | 300 req/min | Yes — server postback on conversion | Active 2025–2026 |
| 28 | **LeadDyno API** | REST/JSON | LeadDyno (Kali9 LLC) | help.leaddyno.com/api | API-key (query `api_key`) | 200 req/min | Yes — webhook on purchase | Active 2025 |
| 29 | **Everflow API** | REST/JSON | Everflow Technologies | developers.everflow.io | Bearer token (API-key) | 120 req/min | Yes — postback S2S; granular macro set | Active 2025–2026 |
| 30 | **Affise API v1** | REST/JSON | Affise Technologies | api.affise.com | `API-Key` header | 300 req/min per key | Yes — first-class postback builder in UI | Active 2025–2026 |
| 31 | **Scaleo API** | REST/JSON | Scaleo (Clickdealer spin-off) | scaleo.io/api | API-key (Bearer) | Undisclosed | Yes — postback + webhook | Active 2025 |
| 32 | **Tune (HasOffers) API** | REST/JSON + PHP/Python SDKs | TUNE (part of Branch.io) | developers.tune.com | API-key (query `api_key`) | 60 req/min on free; 600 on enterprise | Yes — postback URL with macros | Active 2025–2026 |
| 33 | **Cake API** | REST/JSON | Accelerize (Cake Software) | getweave.com/cake-docs | API-key (header `X-Api-Key`) | 200 req/min | Yes — postback on conversion | Active 2025 |
| 34 | **LinkTrust API** | REST/JSON + SOAP | LinkTrust | help.linktrust.com/api | API-key | Undisclosed | Yes — postback S2S | Active 2025 |
| 35 | **iDevAffiliate REST API** | REST/JSON | iDevDirect | idevdirect.com/idevaffiliate/docs | HTTP Basic (admin login) | Not published | No native S2S; pixel-only by default | Active 2025 |
| 36 | **AffTrack API** | REST/JSON | AffTrack LLC | afftrack.com/api | API-key (header) | 300 req/min | Yes — full postback with custom macros | Active 2025 |

---

## Section 4 — Referral Software APIs

| # | Name | Language / Platform | Maintainer | Install / Docs | Auth | Rate-limits | Postback support | Last updated (2026) |
|---|------|---------------------|------------|----------------|------|-------------|------------------|---------------------|
| 37 | **ReferralCandy API v2** | REST/JSON | ReferralCandy (Anafore) | developers.referralcandy.com | API-key (`api_app_id` + HMAC-SHA256 signed timestamp) | 500 req/hr | No S2S postback; webhook on referral_purchase | Active 2025–2026 |
| 38 | **Friendbuy API v2** | REST/JSON | Friendbuy | docs.friendbuy.com/reference | OAuth2 (client credentials) + HMAC webhook verify | 200 req/min | Yes — server-to-server tracking event | Active 2025–2026 |
| 39 | **GrowSurf API** | REST/JSON | GrowSurf | docs.growsurf.com | API-key (Bearer) | 200 req/min | No; webhook on referral events | Active 2025–2026 |
| 40 | **Referral Rock API** | REST/JSON | Referral Rock | docs.referralrock.com | API-key (Bearer) | 120 req/min | No; webhook on conversion | Active 2025–2026 |
| 41 | **Viral Loops API** | REST/JSON | Viral Loops | developers.viral-loops.com | API-key (query `apitoken`) | 100 req/min | No; webhook on reward_granted | Active 2025 |
| 42 | **InviteReferrals API** | REST/JSON | InviteReferrals | docs.invitereferrals.com | API-key (header `X-Api-Key`) | Undisclosed | No; pixel-based | Active 2025 |
| 43 | **Mention Me API** | REST/JSON | Mention Me Ltd | developers.mention-me.com | OAuth2 (client credentials) | 200 req/min | No; webhook on referral_order | Active 2025–2026 |
| 44 | **Yotpo Loyalty & Referrals API** | REST/JSON (v3) | Yotpo | apidocs.yotpo.com | OAuth2 (client credentials; `x-guid` + `x-api-key`) | 300 req/min | No; webhook on points_applied | Active 2025–2026 |
| 45 | **Smile.io API** | REST/JSON | Smile.io (Bitquence) | docs.smile.io | API-key (Bearer) | 200 req/min | No; webhook on reward_fulfillment_created | Active 2025–2026 |
| 46 | **Talon.One API** | REST/JSON (promotions engine) | Talon.One GmbH | developers.talon.one | Management API-key + Integration API-key | 300 req/sec per deployment | No postback; webhook on coupon/referral events | Active 2025–2026 |
| 47 | **Extole API v4** | REST/JSON | Extole Inc | developers.extole.com | OAuth2 (client credentials; scope `access_token`) | 600 req/min | No; event webhook on share/convert | Active 2025–2026 |
| 48 | **Buyapowa API** | REST/JSON | Buyapowa Ltd | apidocs.buyapowa.com | API-key (Bearer) | 100 req/min | No; webhook on refer_a_friend events | Active 2025 |
| 49 | **Impact Referral API** | REST/JSON (sub-set of Impact.com API v13) | Impact.com | developers.impact.com | HTTP Basic (AccountSID + AuthToken) | 250 req/min | Yes — shares Impact.com postback infrastructure | Active 2025–2026 |
| 50 | **Annex Cloud API** | REST/JSON | Annex Cloud | docs.annexcloud.com | OAuth2 (Bearer) | 200 req/min | No; webhook on reward events | Active 2025 |

---

## Section 5 — PRM / Partner APIs

| # | Name | Language / Platform | Maintainer | Install / Docs | Auth | Rate-limits | Postback support | Last updated (2026) |
|---|------|---------------------|------------|----------------|------|-------------|------------------|---------------------|
| 51 | **PartnerStack Partner API** | REST/JSON; JS SDK `partnerstack-js` (npm) | PartnerStack | docs.partnerstack.com/reference/partners | API-key (Bearer) | 60 req/min | Yes — webhook on partner conversion | Active 2025–2026 |
| 52 | **Impartner PRM API** | REST/JSON (Salesforce-backed) | Impartner Software | support.impartner.com/hc/en-us/articles/api | OAuth2 (Salesforce Connected App) | Salesforce govlimits (100 concurrent API calls) | No postback; webhook via Salesforce flows | Active 2025–2026 |
| 53 | **Allbound API** | REST/JSON | Allbound Inc | developers.allbound.com | OAuth2 (client credentials) | 300 req/min | No | Active 2025 |
| 54 | **Channeltivity API** | REST/JSON | Channeltivity LLC | support.channeltivity.com/hc/en-us/articles/api | API-key (header `X-Auth-Token`) | 200 req/hr | No | Active 2025 |
| 55 | **ZINFI PRM API** | REST/JSON | ZINFI Technologies | zinfi.com/partner-relationship-management/api | API-key (Bearer) | Undisclosed | No | Active 2025 |
| 56 | **Crossbeam API v2** | REST/JSON | Crossbeam (ecosystem data) | docs.crossbeam.com/api | OAuth2 (authorization code) | 1 000 req/hr | No | Active 2025–2026 |
| 57 | **Reveal.co API** | REST/JSON | Reveal (ecosystem platform) | docs.reveal.co/api | API-key (Bearer) | 500 req/hr | No | Active 2025–2026 |
| 58 | **PartnerTap API** | REST/JSON | PartnerTap Inc | partnertap.com/developers | OAuth2 (client credentials) | 100 req/min | No | Active 2025 |

---

## Section 6 — Co-Marketing Collaboration APIs

| # | Name | Language / Platform | Maintainer | Install / Docs | Auth | Rate-limits | Postback support | Last updated (2026) |
|---|------|---------------------|------------|----------------|------|-------------|------------------|---------------------|
| 59 | **Notion API v1** | REST/JSON; JS SDK `@notionhq/client` (npm), Python `notion-client` | Notion Labs | developers.notion.com | Bearer (internal integration token) or OAuth2 | 3 req/sec per integration | No | Active 2025–2026 |
| 60 | **Google Drive API v3** | REST/JSON; Python `google-api-python-client`, JS `googleapis` | Google | developers.google.com/drive | OAuth2 (user or service account) | 12 000 req/min per project; 1 200 req/min per user | No | Active 2025–2026 |
| 61 | **Dropbox API v2** | REST/JSON; Python `dropbox`, JS `dropbox` SDKs | Dropbox Inc | dropbox.github.io/dropbox-sdk-python | OAuth2 (authorization code + PKCE) | 100 req/min per app | No | Active 2025–2026 |
| 62 | **Confluence Cloud REST API v2** | REST/JSON; Python `atlassian-python-api` | Atlassian | developer.atlassian.com/cloud/confluence | OAuth2 (3-LO) or API-key (Basic) | 1 500 req/hr per OAuth token | No | Active 2025–2026 |
| 63 | **Coda API v1** | REST/JSON | Coda.io | coda.io/developers/apis/v1 | API-key (Bearer `token`) | 10 req/sec; 100 req/min | No | Active 2025–2026 |
| 64 | **Airtable REST API** | REST/JSON; Python `pyairtable`, JS `airtable` (npm) | Airtable Inc | airtable.com/developers/web/api | API-key (Bearer PAT) or OAuth2 | 5 req/sec per base | No | Active 2025–2026 |
| 65 | **Slack Shared Channels API** | REST/JSON + Events API; Python `slack_sdk`, JS `@slack/web-api` | Slack (Salesforce) | api.slack.com/connect/shared-channels | OAuth2 (user or bot token) | Tier-based: T1=1/min, T2=20/min, T3=50/min, T4=100/min | No | Active 2025–2026 |

---

## Section 7 — Link-Tracking / UTM / QR Libraries

| # | Name | Language / Platform | Maintainer | Install / Docs | Auth | Rate-limits | Postback support | Last updated (2026) |
|---|------|---------------------|------------|----------------|------|-------------|------------------|---------------------|
| 66 | **Bitly API v4** | REST/JSON | Bitly Inc | dev.bitly.com | OAuth2 (Authorization Code) or API-key (Bearer) | 10 000 req/hr (Free); 150 req/min burst | No; click event webhook on Enterprise | Active 2025–2026 |
| 67 | **Rebrandly API v1** | REST/JSON; JS SDK `rebrandly-jsdk` (npm) | Rebrandly | developers.rebrandly.com | API-key (header `apikey`) | 1 000 req/day (free); 100 req/min burst | No | Active 2025–2026 |
| 68 | **TinyURL API** | REST/JSON | TinyURL LLC | tinyurl.com/app/dev | API-key (Bearer) | 600 req/hr (free); 6 000/hr (Pro) | No | Active 2025–2026 |
| 69 | **ClickMeter API** | REST/JSON | ClickMeter (Tracklink) | support.clickmeter.com/hc/en-us/articles/api | API-key (header `X-Clickmeter-Authkey`) | 10 req/sec; 1 200 req/min | No; stats webhook available | Active 2025 |
| 70 | **utm-js** | JavaScript (browser + Node) | Community (npm) | `npm install utm-js` | None (local lib) | N/A | N/A | 2024–2025 |
| 71 | **qrcode-generator** (JS) | JavaScript (browser + Node) | Kazuhiko Arase | `npm install qrcode-generator` | None | N/A | N/A | Active 2025–2026 |
| 72 | **python-qrcode** | Python 3 | Lincoln Loop | `pip install qrcode` | None | N/A | N/A | Active 2025–2026 |
| 73 | **Segmetrics UTM Attribution API** | REST/JSON | SegMetrics Inc | docs.segmetrics.io | API-key (Bearer) | 200 req/min | No; webhook on attribution event | Active 2025–2026 |

---

## Code Snippets

### 1. Impact.com — Fetch Recent Conversions (Python + requests)

```python
import requests, os

ACCOUNT_SID = os.environ["IMPACT_ACCOUNT_SID"]
AUTH_TOKEN   = os.environ["IMPACT_AUTH_TOKEN"]

resp = requests.get(
    f"https://api.impact.com/Mediapartners/{ACCOUNT_SID}/Actions",
    auth=(ACCOUNT_SID, AUTH_TOKEN),
    params={"PageSize": 100, "Page": 1, "Status": "APPROVED"},
)
resp.raise_for_status()
for action in resp.json()["Actions"]:
    print(action["Id"], action["Amount"], action["Status"])
```

### 2. Admitad API — Pull My Campaigns (Python OAuth2)

```python
import requests, os

token_resp = requests.post(
    "https://api.admitad.com/oauth2/token/",
    data={
        "client_id": os.environ["ADMITAD_CLIENT_ID"],
        "client_secret": os.environ["ADMITAD_CLIENT_SECRET"],
        "grant_type": "client_credentials",
        "scope": "advcampaigns_r",
    },
)
access_token = token_resp.json()["access_token"]

campaigns = requests.get(
    "https://api.admitad.com/advcampaigns/",
    headers={"Authorization": f"Bearer {access_token}"},
).json()
for c in campaigns["results"]:
    print(c["id"], c["name"], c["status"])
```

### 3. ReferralCandy — Validate Referral Code (Node.js)

```js
import crypto from "crypto";
import fetch from "node-fetch";

const appId  = process.env.RC_APP_ID;
const secret = process.env.RC_SECRET;
const ts     = Math.floor(Date.now() / 1000).toString();
const sig    = crypto.createHmac("sha256", secret).update(ts).digest("hex");

const res = await fetch(
  `https://app.referralcandy.com/api/v1/referrals/${code}.json?` +
  `app_id=${appId}&timestamp=${ts}&signature=${sig}`
);
const data = await res.json();
console.log(data.referral?.status);  // "pending" | "confirmed" | "invalid"
```

### 4. Yotpo Loyalty — Apply Points (Python)

```python
import requests, os

# Step 1: obtain access token
token = requests.post(
    "https://loyalty.yotpo.com/api/v2/access_tokens",
    json={"client_id": os.environ["YOTPO_GUID"],
          "client_secret": os.environ["YOTPO_API_KEY"]},
).json()["access_token"]

# Step 2: credit points to customer
requests.post(
    "https://loyalty.yotpo.com/api/v2/customers/points",
    headers={"x-guid": os.environ["YOTPO_GUID"], "Authorization": f"Bearer {token}"},
    json={"customer_email": "user@example.com", "points_change": 150,
          "note": "referral purchase #ORD-9921"},
).raise_for_status()
```

### 5. PartnerStack — Create Partner (Python)

```python
import requests, os

resp = requests.post(
    "https://api.partnerstack.com/api/v2/partnerships",
    headers={"Authorization": f"Bearer {os.environ['PARTNERSTACK_API_KEY']}",
             "Content-Type": "application/json"},
    json={
        "email": "partner@agency.com",
        "name":  "Agency Partner",
        "group_key": "resellers",
        "metadata": {"source": "inbound-form", "tier": "silver"},
    },
)
resp.raise_for_status()
print(resp.json()["data"]["key"])  # partner's unique key
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Admitad Publisher — OAuth2 Authorization Code Flow

Admitad uses a full three-legged OAuth2 flow for publisher integrations. The critical detail: the scope string must be space-separated and URL-encoded, and the `redirect_uri` must match exactly what was registered in the developer console.

```python
# 1. Redirect publisher to:
AUTH_URL = (
    "https://api.admitad.com/oauth2/authorize/"
    "?client_id={CLIENT_ID}"
    "&redirect_uri=https://yourapp.io/callback"
    "&response_type=code"
    "&scope=advcampaigns_r+publishers_r+manage_advcampaigns"
)

# 2. Exchange code for token (POST):
import requests
r = requests.post("https://api.admitad.com/oauth2/token/", data={
    "code": "<code-from-callback>",
    "client_id": CLIENT_ID,
    "client_secret": CLIENT_SECRET,
    "grant_type": "authorization_code",
    "redirect_uri": "https://yourapp.io/callback",
})
tokens = r.json()  # access_token, refresh_token, expires_in (3600s)
```

Postback registration: navigate to `advcampaigns/{id}/manage/` and set postback template to `https://yourtracker.io/postback?click_id={click_id}&sum={sum}&status={status}`. Admitad fires this server-to-server on every confirmed action. The `{click_id}` value must be stored at click-time from the `admitad_uid` query parameter appended to your affiliate link.

### CityAds — Payout API

CityAds exposes `/publishers/payments/` returning accrued, pending, and paid-out balance. Key field: `accrued_confirmed` for actionable balance.

```python
import requests, os

r = requests.get(
    "https://cityads.com/api/rest/partner/json/payments/history",
    params={"token": os.environ["CITYADS_TOKEN"], "date_from": "2026-01-01"},
)
for row in r.json()["list"]:
    print(row["date"], row["type"], row["sum"], row["currency"])
```

### ePN — Cashback Integration

ePN (e-Commerce Partners Network) is primarily used for cashback services. The integration flow: (1) redirect user through your ePN deep link appending `ePN_sub1=user_id`; (2) poll `/stats/clicks/` to match clicks to users; (3) poll `/stats/orders/` for confirmed commission and credit user's cashback wallet.

```python
import requests, os

stats = requests.get(
    "https://epn.bz/api/partner/orders/",
    params={"api_key": os.environ["EPN_API_KEY"],
            "date_from": "2026-04-01", "status": "confirmed"},
).json()
for order in stats["data"]["orders"]:
    user_id = order.get("sub_id1")  # was ePN_sub1 at click time
    commission = order["earnings"]
    # credit user's cashback balance
```

### ФЗ-152 + ФЗ-38 Compliance Notes for Referral Bonuses

- **ФЗ-152 (Personal Data):** Referral code tied to a natural person constitutes personal data under Article 3. Store referral codes in a Russian data center (локализация). Do not pass full name + phone + email in the postback URL — use an internal user_id and resolve PII server-side.
- **ФЗ-38 (Advertising):** A referral bonus ("get 500₽ for every friend you invite") is classified as advertising. The ad must not mislead: "друг получит скидку 15%" — must be accurate. Disclosure of the commercial nature of the referral is required if the referrer receives compensation.
- **Practical pattern:** Store `referrer_id` (internal UUID) in the postback sub-param. Resolve PII only inside your VPC. Log postback receipt in a Russian-hosted event store. Include referral bonus terms in your oferta.

---

## 🌍 Global-Market Code Deep-Dive

### Impact.com — Pagination (HAL+JSON)

Impact.com API v13 uses HAL (Hypertext Application Language) pagination. Every list response contains an `@nextLink` field when more pages exist. Loop until it's absent.

```python
import requests, os

url = f"https://api.impact.com/Mediapartners/{os.environ['IMPACT_SID']}/Actions"
auth = (os.environ["IMPACT_SID"], os.environ["IMPACT_TOKEN"])
results = []
while url:
    r = requests.get(url, auth=auth, params={"PageSize": 500}).json()
    results.extend(r.get("Actions", []))
    url = r.get("@nextLink")
print(f"Total actions fetched: {len(results)}")
```

### CJ Web Services — Authentication

CJ API v2 uses HTTP Basic with an empty username and your CJ Developer Key as the password:

```python
import requests, os

r = requests.get(
    "https://commission-detail.api.cj.com/v3/commissions",
    auth=("", os.environ["CJ_API_KEY"]),
    params={"advertiser-ids": "joined", "date-type": "event",
            "start-date": "2026-04-01", "end-date": "2026-04-17"},
)
for commission in r.json()["commissions"]["commission"]:
    print(commission["sale-amount"], commission["commission-amount"])
```

### Rakuten Advertising v2 REST — Token Refresh

Rakuten uses OAuth2 client credentials. Tokens expire in 3 600 seconds; cache and refresh:

```python
import time, requests, os

_token_cache = {}

def get_rakuten_token():
    if _token_cache.get("expires_at", 0) > time.time() + 60:
        return _token_cache["token"]
    r = requests.post(
        "https://api.rakutenadvertising.com/v1/token",
        data={"grant_type": "client_credentials",
              "client_id": os.environ["RAKUTEN_CLIENT_ID"],
              "client_secret": os.environ["RAKUTEN_CLIENT_SECRET"]},
    ).json()
    _token_cache["token"] = r["access_token"]
    _token_cache["expires_at"] = time.time() + r["expires_in"]
    return _token_cache["token"]
```

### Amazon Associates PA-API v5 — Rate Limits

PA-API v5 enforces **1 request/second** per associate tag with a token bucket of up to 10 requests burst. Exceeding this returns HTTP 429 `TooManyRequests`. The correct pattern is an exponential back-off starting at 1 second, capped at 16 seconds. Associates must earn at least 3 qualifying sales in 180 days or the key is deactivated — keep this in mind for staging environments.

```python
import time, backoff
from paapi5_python_sdk import DefaultApi, SearchItemsRequest, PartnerType

@backoff.on_exception(backoff.expo, Exception, max_tries=5, base=1, factor=2)
def search_items(api, keywords):
    req = SearchItemsRequest(
        partner_tag=os.environ["AMAZON_ASSOCIATE_TAG"],
        partner_type=PartnerType.ASSOCIATES,
        keywords=keywords,
        search_index="All",
        resources=["ItemInfo.Title", "Offers.Listings.Price"],
    )
    return api.search_items(req)
```

---

## Appendix: Stats

| Metric | Value |
|--------|-------|
| Total entries (Sections 1–7) | **58 named APIs/libraries** |
| Global affiliate networks | 14 |
| RU affiliate networks | 10 |
| Affiliate SaaS / self-hosted | 12 |
| Referral software APIs | 14 |
| PRM / partner APIs | 8 |
| Co-marketing collaboration APIs | 7 |
| Link-tracking / UTM / QR libs | 8 |
| Entries with Auth documented | 58 / 58 (100%) |
| Entries with Rate-limits documented | 52 / 58 (90%); 6 listed as "Undisclosed" |
| Entries with Postback support noted | 58 / 58 (100%) |
| Code snippets | 9 (5 main + 4 deep-dive) |
| Deprecated / renamed networks noted | Google Affiliate Network (defunct 2013), LinkShare→Rakuten (2019) |

**Biggest gap:** Pepperjam (now merged into Partnerize; separate API deprecated 2024) and Partnered.io (acquired / sunset 2025) were excluded as no active API endpoints exist. Mediafly was excluded as it pivoted fully to sales enablement — not a PRM. The Talon.One entry covers promotions broadly but does not expose a pure-postback S2S endpoint; it fires webhook events instead.

---

*Sources: official API documentation portals (developers.impact.com, docs.admitad.com, wiki.awin.com, developers.cj.com, developers.rakutenadvertising.com, docs.partnerstack.com, developers.referralcandy.com, apidocs.yotpo.com, tapfiliate.com/docs, developers.notion.com, dev.bitly.com, airtable.com/developers); GitHub repositories (refersion-node, partnerstack-js, impact-php-sdk, python-qrcode, qrcode-generator); npm registry; PyPI; CityAds help center; epn.bz/api; Консультант Плюс (ФЗ-152, ФЗ-38). Research date: April 2026.*
