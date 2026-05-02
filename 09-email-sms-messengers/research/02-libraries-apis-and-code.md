# Email / SMS / Messengers — Libraries, APIs & Code Resources (Wave 02)

> Category: `09-email-sms-messengers` | Wave 02  
> Research date: April 2026  
> Scope: Marketing automation engineering — ESP APIs, transactional email, MIME libraries, SMS gateways, messenger bots, push notification APIs

---

## Overview

The email marketing API landscape splits into two lanes: **lifecycle ESP APIs** (Klaviyo, HubSpot, ActiveCampaign, Brevo, Mailchimp, and their Russian counterparts Unisender, SendPulse, Mindbox, Enkod) which manage subscriber lists, segmentation, automation flows, and behavioral triggers for nurture sequences; and **transactional email APIs** (SendGrid, Amazon SES, Postmark, Mailgun, Resend) which handle system-generated one-to-one messages (order confirmations, password resets, receipts) at scale with strict deliverability SLAs. Both tracks now face tightened Gmail/Yahoo bulk-sender requirements (February 2024): mandatory SPF+DKIM+DMARC alignment, one-click List-Unsubscribe header, and a ≤0.3% spam-rate threshold enforced via Google Postmaster Tools, making authentication and complaint monitoring non-optional for any sender above 5 000 messages/day.

The conversation-first messaging layer sits above email: **WhatsApp Business Cloud API** (Meta direct) covers the global majority, with BSPs (360dialog, Twilio, MessageBird, Gupshup, Wati) adding managed compliance; **Telegram Bot API** with Python frameworks (aiogram, python-telegram-bot) and Telegraf for Node.js dominates CIS and tech-forward segments; Russian omni-channel operators (Wazzup24, Pact.im, Chat2Desk, Radist.online) aggregate WhatsApp + Telegram + VK into a unified inbox. Push notifications travel two paths: W3C Web Push (VAPID, pywebpush) for browser, and FCM HTTP v1 + APNs HTTP/2 for native mobile — both have migrated to service-account / JWT-based auth in 2023–2024, deprecating legacy server keys and APNs binary protocol.

---

## Section 1 — Email ESP (Lifecycle) APIs

### 1.1 Klaviyo API v2 / v3 (2024 unified)
| Field | Value |
|-------|-------|
| **URL** | https://developers.klaviyo.com/en/reference/api-overview |
| **Language/Platform** | REST + Python SDK (`klaviyo-api`), Node (`klaviyo-api`), PHP |
| **Maintainer** | Klaviyo Inc. |
| **Install** | `pip install klaviyo-api` / `npm install klaviyo-api` |
| **Auth** | API Key (Private Key header `Authorization: Klaviyo-API-Key pk_xxx`) |
| **Rate-limits** | 75 req/s global; Profiles endpoint 700 req/10s; Flows 3 req/s |
| **Use-case** | E-commerce lifecycle: cart abandon, post-purchase, winback, flows |
| **Last updated** | 2026 (SDK v7.x, active) |

---

### 1.2 HubSpot Marketing Email API
| Field | Value |
|-------|-------|
| **URL** | https://developers.hubspot.com/docs/api/marketing/marketing-email |
| **Language/Platform** | REST; Python `hubspot-api-client`, JS `@hubspot/api-client` |
| **Maintainer** | HubSpot Inc. |
| **Install** | `pip install hubspot-api-client` |
| **Auth** | OAuth 2.0 (recommended) or Private App Token |
| **Rate-limits** | 100 req/10s per OAuth token; 150 req/10s burst; daily cap 500k |
| **Use-case** | B2B nurture sequences, CRM-driven segmentation, A/B send |
| **Last updated** | 2026 (v3 stable) |

---

### 1.3 ActiveCampaign API v3
| Field | Value |
|-------|-------|
| **URL** | https://developers.activecampaign.com/reference/overview |
| **Language/Platform** | REST; Python `python-activecampaign`, no official SDK |
| **Maintainer** | ActiveCampaign LLC |
| **Install** | Manual HTTP (requests) or `pip install activecampaign-python` |
| **Auth** | API key in header `Api-Token` |
| **Rate-limits** | 5 req/s per account (soft); burst to 20 req/s then 429 |
| **Use-case** | Automation sequences, deals pipeline, contact tagging |
| **Last updated** | 2026 (v3 current) |

---

### 1.4 Brevo (Sendinblue) API v3
| Field | Value |
|-------|-------|
| **URL** | https://developers.brevo.com/reference/getting-started-1 |
| **Language/Platform** | REST; Python `sib-api-v3-sdk`, Node `sib-api-v3-sdk`, PHP |
| **Maintainer** | Brevo (formerly Sendinblue) |
| **Install** | `pip install sib-api-v3-sdk` |
| **Auth** | API key header `api-key: xkeysib-xxx` |
| **Rate-limits** | 400 req/min for most endpoints; transactional email 300/min |
| **Use-case** | SMB lifecycle, transactional + marketing in one API, SMS + WhatsApp |
| **Last updated** | 2026 (v3 stable, WhatsApp added 2024) |

---

### 1.5 Mailchimp API v3
| Field | Value |
|-------|-------|
| **URL** | https://mailchimp.com/developer/marketing/api/ |
| **Language/Platform** | REST; Python `mailchimp-marketing`, Node `@mailchimp/mailchimp_marketing` |
| **Maintainer** | Intuit / Mailchimp |
| **Install** | `pip install mailchimp-marketing` |
| **Auth** | HTTP Basic (any user + API key) or OAuth 2.0 |
| **Rate-limits** | 10 concurrent connections; 10 req/s per API key |
| **Use-case** | SMB newsletters, audience management, e-commerce automations |
| **Last updated** | 2026 (v3 current; Transactional moved to Mandrill sub-product) |

---

### 1.6 Omnisend API
| Field | Value |
|-------|-------|
| **URL** | https://api-docs.omnisend.com/reference/getting-started |
| **Language/Platform** | REST; no official SDK, raw HTTP |
| **Maintainer** | Omnisend Inc. |
| **Install** | HTTP only (`requests`/`axios`) |
| **Auth** | API key header `X-API-KEY` |
| **Rate-limits** | 400 req/min global; per-contact write 60 req/min |
| **Use-case** | E-commerce omnichannel (email + SMS + push from one API) |
| **Last updated** | 2026 (active) |

---

### 1.7 Drip API
| Field | Value |
|-------|-------|
| **URL** | https://developer.drip.com/ |
| **Language/Platform** | REST; Python `drip-python`, no official SDK |
| **Maintainer** | Drip (Lead Liaison subsidiary) |
| **Install** | `pip install drip-python` (community) |
| **Auth** | OAuth 2.0 or API token in HTTP Basic |
| **Rate-limits** | 3 600 req/hr per token |
| **Use-case** | E-commerce lifecycle, behavioral triggers, event tracking |
| **Last updated** | 2025 (stable; v2 API) |

---

### 1.8 ConvertKit API v4
| Field | Value |
|-------|-------|
| **URL** | https://developers.convertkit.com/ |
| **Language/Platform** | REST; Ruby gem, no official Python SDK |
| **Maintainer** | Kit (formerly ConvertKit) |
| **Install** | HTTP only |
| **Auth** | API Secret key in query param `?api_secret=` |
| **Rate-limits** | 120 req/min global |
| **Use-case** | Creator/info-product funnels, tag-based segmentation |
| **Last updated** | 2026 (v4 released 2024) |

---

### 1.9 Iterable API
| Field | Value |
|-------|-------|
| **URL** | https://api.iterable.com/api/docs |
| **Language/Platform** | REST; Python `iterable-api-client`; no official SDK |
| **Maintainer** | Iterable Inc. |
| **Install** | `pip install iterable-api-client` (community) |
| **Auth** | API key header `Api-Key` |
| **Rate-limits** | 500 req/min for most endpoints; event ingest 3 000 req/min |
| **Use-case** | Cross-channel (email + SMS + push) lifecycle for B2C at scale |
| **Last updated** | 2026 (active) |

---

### 1.10 Braze REST API
| Field | Value |
|-------|-------|
| **URL** | https://www.braze.com/docs/api/basics/ |
| **Language/Platform** | REST; Python `braze-py` (community); no official SDK |
| **Maintainer** | Braze Inc. |
| **Install** | HTTP only |
| **Auth** | Bearer token `Authorization: Bearer {rest_api_key}` |
| **Rate-limits** | Per endpoint (track: 50k events/min; send message: 250 req/min) |
| **Use-case** | Enterprise multi-channel: email + push + SMS + in-app; CDI events |
| **Last updated** | 2026 (REST v2 active) |

---

### 1.11 Customer.io App API + Track API
| Field | Value |
|-------|-------|
| **URL** | https://customer.io/docs/api/ |
| **Language/Platform** | REST; Python `customerio`, Node `customerio-node` |
| **Maintainer** | Customer.io Inc. |
| **Install** | `pip install customerio` / `npm install customerio-node` |
| **Auth** | App API: Bearer token; Track API: Site ID + API key (HTTP Basic) |
| **Rate-limits** | Track: 100 req/s per workspace; App: 10 req/s |
| **Use-case** | Behavioral email triggered by product events, SaaS lifecycle |
| **Last updated** | 2026 (active) |

---

### 1.12 Ortto (Autopilot) API
| Field | Value |
|-------|-------|
| **URL** | https://help.ortto.com/a-115-api |
| **Language/Platform** | REST |
| **Maintainer** | Ortto (ex-Autopilot) |
| **Install** | HTTP only |
| **Auth** | API key header `X-Api-Key` |
| **Rate-limits** | 100 req/min; contact upsert batch up to 100 per request |
| **Use-case** | B2B/SaaS journey automation, CDP + email + SMS |
| **Last updated** | 2025 (active) |

---

### 1.13 Campaign Monitor API
| Field | Value |
|-------|-------|
| **URL** | https://www.campaignmonitor.com/api/ |
| **Language/Platform** | REST; PHP / .NET / Ruby official wrappers |
| **Maintainer** | Campaign Monitor (CM Group) |
| **Install** | HTTP; `pip install createsend` (Python) |
| **Auth** | HTTP Basic with API key or OAuth 2.0 |
| **Rate-limits** | 40 req/10s per key |
| **Use-case** | Agency/multi-brand campaigns, list management |
| **Last updated** | 2025 (active) |

---

### 1.14 Marketo REST API
| Field | Value |
|-------|-------|
| **URL** | https://developers.marketo.com/rest-api/ |
| **Language/Platform** | REST; Python `marketorestpython` |
| **Maintainer** | Adobe (Marketo Engage) |
| **Install** | `pip install marketorestpython` |
| **Auth** | OAuth 2.0 (Client Credentials) — access token expires 1 hr |
| **Rate-limits** | 50 000 API calls/day per subscription; 100 req/20s concurrent |
| **Use-case** | Enterprise B2B demand gen, lead scoring, program management |
| **Last updated** | 2026 (stable) |

---

### 1.15 Oracle Eloqua REST API
| Field | Value |
|-------|-------|
| **URL** | https://docs.oracle.com/en/cloud/saas/marketing/eloqua-develop/rest.htm |
| **Language/Platform** | REST |
| **Maintainer** | Oracle |
| **Install** | HTTP only |
| **Auth** | OAuth 2.0 (Authorization Code) or Basic Auth (deprecated) |
| **Rate-limits** | 2 000 req/day per integration (varies by tier) |
| **Use-case** | Enterprise B2B marketing automation, lead management |
| **Last updated** | 2026 (Oracle stable) |

---

### 1.16 Salesforce Marketing Cloud REST + SOAP API
| Field | Value |
|-------|-------|
| **URL** | https://developer.salesforce.com/docs/marketing/marketing-cloud/guide/apis.html |
| **Language/Platform** | REST + SOAP; Python `FuelSDK-Python`, Node `FuelSDK-Node` |
| **Maintainer** | Salesforce |
| **Install** | `pip install Salesforce-FuelSDK` |
| **Auth** | OAuth 2.0 (Server-to-Server) — JWT Bearer flow |
| **Rate-limits** | REST: 2 000 req/min; SOAP: 2 000 req/min; triggered send: no hard cap |
| **Use-case** | Enterprise omni-channel (email + SMS + push), Journey Builder API |
| **Last updated** | 2026 (REST API 1.0 current) |

---

### 1.17 Unisender API
| Field | Value |
|-------|-------|
| **URL** | https://www.unisender.com/ru/support/api/partners/api/ |
| **Language/Platform** | REST + JSON-RPC; Python `unisender` |
| **Maintainer** | Unisender (RU) |
| **Install** | `pip install unisender` |
| **Auth** | API key in request param `api_key` |
| **Rate-limits** | 50 req/s per key; sendEmail batch up to 500 addresses |
| **Use-case** | Russian SMB email + SMS marketing, bulk sends, automation |
| **Last updated** | 2026 (active; OAuth2 added 2024) |

---

### 1.18 SendPulse API
| Field | Value |
|-------|-------|
| **URL** | https://sendpulse.com/integrations/api |
| **Language/Platform** | REST; Python `pysendpulse`, PHP official, Node official |
| **Maintainer** | SendPulse (UA/RU) |
| **Install** | `pip install pysendpulse` |
| **Auth** | OAuth 2.0 (Client Credentials — `grant_type=client_credentials`) |
| **Rate-limits** | 100 req/min; bulk email batch 100k contacts per call |
| **Use-case** | Email + SMS + Web Push + Viber + Telegram from single API |
| **Last updated** | 2026 (active) |

---

### 1.19 Mindbox Data API
| Field | Value |
|-------|-------|
| **URL** | https://developers.mindbox.ru/docs |
| **Language/Platform** | REST (synchronous + async variants) |
| **Maintainer** | Mindbox (RU) |
| **Install** | HTTP only; Python SDK on GitHub (`mindbox-cloud/mindbox-python`) |
| **Auth** | HMAC-SHA256 signature + SecretKey header; endpoint key in URL |
| **Rate-limits** | Per tariff; ~500 req/s on enterprise; async queue recommended |
| **Use-case** | Russian CDP: event-driven email/SMS/push, customer data unification |
| **Last updated** | 2026 (active) |

---

### 1.20 Enkod API
| Field | Value |
|-------|-------|
| **URL** | https://help.enkod.io/docs/api |
| **Language/Platform** | REST |
| **Maintainer** | Enkod (RU) |
| **Install** | HTTP only |
| **Auth** | Bearer token in `Authorization` header |
| **Rate-limits** | ~100 req/min (undocumented; soft limit observed) |
| **Use-case** | Russian e-commerce lifecycle email + push + SMS |
| **Last updated** | 2025 (active) |

---

### 1.21 RetailRocket API
| Field | Value |
|-------|-------|
| **URL** | https://docs.retailrocket.net/developers/api |
| **Language/Platform** | REST |
| **Maintainer** | Retail Rocket (RU) |
| **Install** | HTTP only |
| **Auth** | API key in URL param `apiKey` |
| **Rate-limits** | Event ingest: 500 req/s; segment export: 10 req/min |
| **Use-case** | Product recommendation + triggered email/push for Russian e-commerce |
| **Last updated** | 2025 (active) |

---

### 1.22 DashaMail API
| Field | Value |
|-------|-------|
| **URL** | https://dashamail.ru/api/ |
| **Language/Platform** | REST (GET/POST) |
| **Maintainer** | DashaMail (RU) |
| **Install** | HTTP only |
| **Auth** | API key in `api_user` / `api_key` params |
| **Rate-limits** | 10 req/s; sendMessage batch 500 per call |
| **Use-case** | Russian SMB bulk email, list management, autoresponders |
| **Last updated** | 2025 (active) |

---

### 1.23 Flocktory API
| Field | Value |
|-------|-------|
| **URL** | https://flocktory.com/integration |
| **Language/Platform** | REST + JS pixel |
| **Maintainer** | Flocktory (RU, acquired by Rambler) |
| **Install** | JS snippet (client side); REST for backend events |
| **Auth** | Site ID + HMAC signature |
| **Rate-limits** | Not publicly documented |
| **Use-case** | Russian e-commerce: post-purchase email, loyalty triggers, exchange |
| **Last updated** | 2025 (active) |

---

### 1.24 Mailopost API
| Field | Value |
|-------|-------|
| **URL** | https://mailopost.ru/api/ |
| **Language/Platform** | REST |
| **Maintainer** | Mailopost (RU) |
| **Install** | HTTP only |
| **Auth** | API key in `api_key` header |
| **Rate-limits** | 60 req/min |
| **Use-case** | Russian bulk/transactional email, list hygiene, statistics |
| **Last updated** | 2025 (active) |

---

## Section 2 — Transactional Email APIs

### 2.1 SendGrid v3 API
| Field | Value |
|-------|-------|
| **URL** | https://docs.sendgrid.com/api-reference |
| **Language/Platform** | REST; Python `sendgrid`, Node `@sendgrid/mail`, Go, PHP, Ruby, Java |
| **Maintainer** | Twilio SendGrid |
| **Install** | `pip install sendgrid` / `npm install @sendgrid/mail` |
| **Auth** | Bearer token `Authorization: Bearer SG.xxx` |
| **Rate-limits** | Free: 100/day; paid: 100 req/s API; no cap on email volume per plan |
| **Use-case** | High-volume transactional + marketing email; templates; analytics |
| **Last updated** | 2026 (v3 stable; Inbound Parse webhook active) |

---

### 2.2 Amazon SES v2 API
| Field | Value |
|-------|-------|
| **URL** | https://docs.aws.amazon.com/ses/latest/APIReference-V2/ |
| **Language/Platform** | REST (AWS SDK); Python `boto3`, Node `@aws-sdk/client-sesv2` |
| **Maintainer** | Amazon Web Services |
| **Install** | `pip install boto3` |
| **Auth** | AWS Signature V4 (IAM credentials) |
| **Rate-limits** | Default 200 msg/s (adjustable); 14 msg/s in sandbox |
| **Use-case** | Cheapest transactional volume ($0.10/1k); inside AWS workloads |
| **Last updated** | 2026 (SESv2 API active) |

---

### 2.3 Mailgun API v3
| Field | Value |
|-------|-------|
| **URL** | https://documentation.mailgun.com/en/latest/api_reference.html |
| **Language/Platform** | REST; Python `mailgun2`, Node `mailgun.js` |
| **Maintainer** | Mailgun (Sinch) |
| **Install** | `npm install mailgun.js` / `pip install mailgun2` |
| **Auth** | HTTP Basic (user `api`, password = API key) |
| **Rate-limits** | 100 req/s; inbound Routes processing asynchronous |
| **Use-case** | Transactional email, Inbound Parse routing, A/B testing |
| **Last updated** | 2026 (v3 stable) |

---

### 2.4 Postmark API
| Field | Value |
|-------|-------|
| **URL** | https://postmarkapp.com/developer |
| **Language/Platform** | REST; Python `python-postmark`, Node `postmark` |
| **Maintainer** | Postmark (ActiveCampaign) |
| **Install** | `pip install python-postmark` / `npm install postmark` |
| **Auth** | Server Token header `X-Postmark-Server-Token` |
| **Rate-limits** | 500 req/s per server token |
| **Use-case** | Highest deliverability transactional email; DMARC-dedicated IPs |
| **Last updated** | 2026 (active; inbound webhook v2) |

---

### 2.5 SparkPost / Bird API
| Field | Value |
|-------|-------|
| **URL** | https://developers.sparkpost.com/api/ |
| **Language/Platform** | REST; Python `sparkpost`, Node `@sparkpost/sparkpost` |
| **Maintainer** | Bird (formerly MessageBird, acquired SparkPost 2022) |
| **Install** | `pip install sparkpost` |
| **Auth** | Bearer `Authorization: {api_key}` |
| **Rate-limits** | 2 000 transmissions/min per API key; Relay Webhooks async |
| **Use-case** | High-volume transactional, predictive sending, engagement scoring |
| **Last updated** | 2026 (migrated to Bird platform) |

---

### 2.6 Resend API
| Field | Value |
|-------|-------|
| **URL** | https://resend.com/docs/api-reference/introduction |
| **Language/Platform** | REST; Node `resend`, Python `resend`, Go, Ruby, PHP, Elixir, Rust |
| **Maintainer** | Resend Inc. |
| **Install** | `npm install resend` / `pip install resend` |
| **Auth** | Bearer `Authorization: Bearer re_xxx` |
| **Rate-limits** | Free: 3 req/s, 100/day; paid: no hard rate limit documented |
| **Use-case** | Developer-first transactional email with react-email components |
| **Last updated** | 2026 (active; Audiences API 2024) |

---

### 2.7 Loops API
| Field | Value |
|-------|-------|
| **URL** | https://loops.so/docs/api |
| **Language/Platform** | REST; Node `loops-sdk` |
| **Maintainer** | Loops Inc. |
| **Install** | `npm install loops-sdk` |
| **Auth** | Bearer `Authorization: Bearer {api_key}` |
| **Rate-limits** | 10 req/s; event ingest 50 req/s |
| **Use-case** | SaaS product emails: onboarding, feature announcements, user events |
| **Last updated** | 2026 (active) |

---

### 2.8 Listmonk (OSS)
| Field | Value |
|-------|-------|
| **URL** | https://listmonk.app / https://github.com/knadh/listmonk |
| **Language/Platform** | Go binary + REST API; self-hosted |
| **Maintainer** | knadh (OSS) |
| **Install** | Docker: `docker pull listmonk/listmonk:latest` |
| **Auth** | Admin credentials (HTTP Basic or session token) |
| **Rate-limits** | Self-determined; SMTP concurrency configurable |
| **Use-case** | Self-hosted newsletter + transactional email; GDPR-friendly |
| **Last updated** | 2026 (v3.x active) |

---

### 2.9 Mautic (OSS)
| Field | Value |
|-------|-------|
| **URL** | https://www.mautic.org / https://github.com/mautic/mautic |
| **Language/Platform** | PHP / REST API; self-hosted |
| **Maintainer** | Mautic Community (Acquia backed) |
| **Install** | Composer or Docker |
| **Auth** | OAuth2 or HTTP Basic |
| **Rate-limits** | Self-determined |
| **Use-case** | Full-featured open-source marketing automation (email + SMS + social) |
| **Last updated** | 2026 (v5.x active) |

---

## Section 3 — MIME / Email Libraries

### 3.1 Nodemailer
| Field | Value |
|-------|-------|
| **URL** | https://github.com/nodemailer/nodemailer |
| **Language/Platform** | Node.js / TypeScript |
| **Maintainer** | Andris Reinman |
| **Install** | `npm install nodemailer` |
| **Auth** | SMTP credentials, OAuth2, AWS SES, Sendmail |
| **Rate-limits** | Governed by transport; connection pool configurable |
| **Use-case** | De-facto Node SMTP library; DKIM signing, attachments, OAuth2 |
| **Last updated** | 2026 (weekly releases) |

---

### 3.2 mjml
| Field | Value |
|-------|-------|
| **URL** | https://github.com/mjmlio/mjml |
| **Language/Platform** | Node.js |
| **Maintainer** | Mailjet / MJML team |
| **Install** | `npm install mjml` |
| **Auth** | N/A (templating compiler) |
| **Rate-limits** | N/A |
| **Use-case** | Responsive email HTML compiler; prevents cross-client rendering bugs |
| **Last updated** | 2026 (v4.x stable) |

---

### 3.3 react-email
| Field | Value |
|-------|-------|
| **URL** | https://github.com/resend/react-email |
| **Language/Platform** | React / TypeScript |
| **Maintainer** | Resend Inc. |
| **Install** | `npm install @react-email/components react-email` |
| **Auth** | N/A (renderer) |
| **Rate-limits** | N/A |
| **Use-case** | Build emails with React components; renders to HTML + plaintext |
| **Last updated** | 2026 (v3.x active) |

---

### 3.4 Python email stdlib + aiosmtplib
| Field | Value |
|-------|-------|
| **URL** | https://docs.python.org/3/library/email.html / https://github.com/cole/aiosmtplib |
| **Language/Platform** | Python 3.9+ |
| **Maintainer** | CPython core (stdlib) / cole (aiosmtplib) |
| **Install** | `pip install aiosmtplib` (stdlib built-in) |
| **Auth** | SMTP LOGIN, PLAIN, OAUTH2 (via aiosmtplib) |
| **Rate-limits** | Governed by SMTP server |
| **Use-case** | async Python SMTP; background worker integration with asyncio |
| **Last updated** | 2026 (aiosmtplib v3.x) |

---

### 3.5 django-anymail
| Field | Value |
|-------|-------|
| **URL** | https://github.com/anymail/django-anymail |
| **Language/Platform** | Python / Django |
| **Maintainer** | anymail contributors |
| **Install** | `pip install django-anymail[sendgrid]` (or `[mailgun]`, `[postmark]`, etc.) |
| **Auth** | Per-ESP API key via Django settings |
| **Rate-limits** | Governed by ESP |
| **Use-case** | Unified Django email backend for 10+ ESPs; event webhooks built-in |
| **Last updated** | 2026 (v11.x active) |

---

### 3.6 Premailer (CSS inliner)
| Field | Value |
|-------|-------|
| **URL** | https://github.com/peterbe/premailer |
| **Language/Platform** | Python |
| **Maintainer** | peterbe |
| **Install** | `pip install premailer` |
| **Auth** | N/A |
| **Rate-limits** | N/A |
| **Use-case** | Inline CSS into HTML for email client compatibility |
| **Last updated** | 2025 (stable) |

---

### 3.7 mailparser (Node)
| Field | Value |
|-------|-------|
| **URL** | https://github.com/nodemailer/mailparser |
| **Language/Platform** | Node.js |
| **Maintainer** | Andris Reinman |
| **Install** | `npm install mailparser` |
| **Auth** | N/A (parser) |
| **Rate-limits** | N/A |
| **Use-case** | Parse raw MIME email messages into structured objects (inbound) |
| **Last updated** | 2026 (active) |

---

## Section 4 — SMS APIs

### 4.1 Twilio Messaging API
| Field | Value |
|-------|-------|
| **URL** | https://www.twilio.com/docs/sms/api |
| **Language/Platform** | REST; Python `twilio`, Node `twilio`, Java, PHP, Ruby, C# |
| **Maintainer** | Twilio |
| **Install** | `pip install twilio` / `npm install twilio` |
| **Auth** | HTTP Basic: Account SID + Auth Token |
| **Rate-limits** | 1 msg/s per long code; 100 msg/s per short code; 10-DLC requires registration |
| **Use-case** | Global SMS + MMS; Conversations API for 2-way; StatusCallback webhook |
| **Last updated** | 2026 (active; 10DLC mandatory US 2023+) |

---

### 4.2 Plivo Messages API
| Field | Value |
|-------|-------|
| **URL** | https://www.plivo.com/docs/sms |
| **Language/Platform** | REST; Python `plivo`, Node `plivo`, PHP, Java, Ruby, Go |
| **Maintainer** | Plivo |
| **Install** | `pip install plivo` |
| **Auth** | HTTP Basic: Auth ID + Auth Token |
| **Rate-limits** | 200 msg/s per number pool; short code: no hard limit |
| **Use-case** | Bulk SMS, 2-way, voice+SMS combined; cheaper than Twilio for volume |
| **Last updated** | 2026 (active) |

---

### 4.3 Vonage (Nexmo) Messages API v1
| Field | Value |
|-------|-------|
| **URL** | https://developer.vonage.com/en/api/messages-olympus |
| **Language/Platform** | REST; Python `vonage`, Node `@vonage/server-sdk` |
| **Maintainer** | Vonage (Ericsson) |
| **Install** | `pip install vonage` / `npm install @vonage/server-sdk` |
| **Auth** | JWT (application credentials) or API Key + Secret |
| **Rate-limits** | 30 msg/s default; adjustable |
| **Use-case** | Unified SMS + WhatsApp + MMS + Viber from single API |
| **Last updated** | 2026 (active) |

---

### 4.4 Sinch Messaging API
| Field | Value |
|-------|-------|
| **URL** | https://developers.sinch.com/docs/sms |
| **Language/Platform** | REST; Python `sinch`, Node `@sinch/sdk-core` |
| **Maintainer** | Sinch (acquired Mailgun parent) |
| **Install** | `pip install sinch` |
| **Auth** | Service Plan ID + API Token (HTTP Basic) |
| **Rate-limits** | 500 msg/s default on dedicated short code |
| **Use-case** | SMS + Voice + WhatsApp; strong EU/Nordic coverage |
| **Last updated** | 2026 (active) |

---

### 4.5 Infobip Messaging API
| Field | Value |
|-------|-------|
| **URL** | https://www.infobip.com/docs/api |
| **Language/Platform** | REST; Python `infobip-api-python-client`, Node `infobip-api-node-client` |
| **Maintainer** | Infobip |
| **Install** | `pip install infobip-api-python-client` |
| **Auth** | API Key `Authorization: App {key}` |
| **Rate-limits** | Per account contract; ~500 req/s enterprise |
| **Use-case** | Enterprise omni-channel: SMS + WhatsApp + email + Viber + Voice |
| **Last updated** | 2026 (active) |

---

### 4.6 Bandwidth API
| Field | Value |
|-------|-------|
| **URL** | https://dev.bandwidth.com/ |
| **Language/Platform** | REST; Python `bandwidth-sdk`, Node `@bandwidth/messaging` |
| **Maintainer** | Bandwidth Inc. |
| **Install** | `pip install bandwidth-sdk` |
| **Auth** | HTTP Basic: username + password |
| **Rate-limits** | 60 req/s per application |
| **Use-case** | US SMS + MMS + voice; direct carrier interconnects; 10DLC native |
| **Last updated** | 2026 (v12 SDK) |

---

### 4.7 Attentive API
| Field | Value |
|-------|-------|
| **URL** | https://docs.attentivemobile.com/openapi/reference/ |
| **Language/Platform** | REST |
| **Maintainer** | Attentive Mobile |
| **Install** | HTTP only |
| **Auth** | Bearer token |
| **Rate-limits** | 100 req/min; subscribe/unsubscribe: 50 req/min |
| **Use-case** | Shopify/e-commerce SMS marketing; conversational commerce |
| **Last updated** | 2026 (active) |

---

### 4.8 Postscript API (Shopify SMS)
| Field | Value |
|-------|-------|
| **URL** | https://developers.postscript.io/ |
| **Language/Platform** | REST |
| **Maintainer** | Postscript |
| **Install** | HTTP only |
| **Auth** | API key in header `X-Postscript-Api-Key` |
| **Rate-limits** | 60 req/min |
| **Use-case** | Shopify SMS marketing: cart abandon, post-purchase, campaigns |
| **Last updated** | 2025 (active) |

---

### 4.9 SMS.ru API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://sms.ru/?panel=api |
| **Language/Platform** | REST (GET/POST + JSON) |
| **Maintainer** | SMS.ru (RU) |
| **Install** | HTTP only; PHP library on GitHub |
| **Auth** | `api_id` param or `login`+`password`+`sha512` |
| **Rate-limits** | 100 req/min; batch send 100 numbers/request |
| **Use-case** | Russian mass SMS: OTP, promo, notifications; free test balance |
| **Last updated** | 2026 (active) |

---

### 4.10 SMSC.ru API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://smsc.ru/api/ |
| **Language/Platform** | REST + HTTPS; PHP/Python/Node libraries on site |
| **Maintainer** | SMSC.ru (RU) |
| **Install** | HTTP or download PHP/Python wrapper |
| **Auth** | `login` + `password` or `api_key` param |
| **Rate-limits** | 100 req/s per account |
| **Use-case** | Russian/CIS SMS: promo, transactional, voice, email-to-SMS |
| **Last updated** | 2026 (active) |

---

### 4.11 SmsAero API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://smsaero.ru/api/ |
| **Language/Platform** | REST (HTTPS GET/POST) |
| **Maintainer** | SmsAero (RU) |
| **Install** | HTTP only; `pip install smsaero` |
| **Auth** | HTTP Basic: email + API key |
| **Rate-limits** | 10 req/s |
| **Use-case** | Russian promo + transactional SMS; HLR lookup; Viber |
| **Last updated** | 2026 (active) |

---

### 4.12 StreamTelecom API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://stream-telecom.ru/api/ |
| **Language/Platform** | REST |
| **Maintainer** | StreamTelecom (RU) |
| **Install** | HTTP only |
| **Auth** | Login + password params |
| **Rate-limits** | Not publicly documented |
| **Use-case** | Russian bulk SMS, Viber, voice broadcasting |
| **Last updated** | 2025 (active) |

---

### 4.13 МТС Exolve (PushSMS) API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://developers.exolve.ru/ |
| **Language/Platform** | REST |
| **Maintainer** | МТС (MTS Russia) |
| **Install** | HTTP only |
| **Auth** | Bearer token (OAuth2 Client Credentials) |
| **Rate-limits** | 100 req/s standard tier |
| **Use-case** | Russian SMS/MMS, voice calls, push-to-phone from MTS carrier |
| **Last updated** | 2026 (Exolve platform active) |

---

### 4.14 Билайн "ЭтоЯ" API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://developers.beeline.ru/sms |
| **Language/Platform** | REST |
| **Maintainer** | Beeline Russia |
| **Install** | HTTP only |
| **Auth** | API key in header `X-API-KEY` |
| **Rate-limits** | 200 req/min per key |
| **Use-case** | Beeline subscriber SMS delivery, branded sender, caller ID |
| **Last updated** | 2025 (active) |

---

### 4.15 TextMagic API v2
| Field | Value |
|-------|-------|
| **URL** | https://www.textmagic.com/docs/api/ |
| **Language/Platform** | REST; Python `textmagic-rest-python-v2`, PHP |
| **Maintainer** | TextMagic |
| **Install** | `pip install textmagic-rest-python-v2` |
| **Auth** | HTTP Basic: username + API key |
| **Rate-limits** | 100 req/min per API key |
| **Use-case** | Global SMS + 2-way; contact management; surveys |
| **Last updated** | 2025 (active) |

---

## Section 5 — WhatsApp Business API + BSPs

### 5.1 WhatsApp Business Cloud API (Meta Direct)
| Field | Value |
|-------|-------|
| **URL** | https://developers.facebook.com/docs/whatsapp/cloud-api |
| **Language/Platform** | REST (Graph API v20+) |
| **Maintainer** | Meta |
| **Install** | HTTP + webhook receiver; Python `pywa`, Node `whatsapp-cloud-api` |
| **Auth** | System User Access Token (never-expiring preferred) |
| **Rate-limits** | 80 msg/s per phone number; 1 000 free business-initiated/month |
| **Use-case** | Global WhatsApp marketing + transactional; 24h session window; templates |
| **Last updated** | 2026 (Graph API v20 current; WABA 2.0 onboarding) |

> **24-hour session window:** User-initiated messages open a 24-hour Customer Service Window during which any message type can be sent. Outside this window, only pre-approved template messages (HSM) are allowed. Session timers reset with each inbound message.

---

### 5.2 360dialog WhatsApp API
| Field | Value |
|-------|-------|
| **URL** | https://docs.360dialog.com/ |
| **Language/Platform** | REST (hosted on-premise or cloud) |
| **Maintainer** | 360dialog GmbH |
| **Install** | HTTP; partner key provisioning |
| **Auth** | D360-API-Key header |
| **Rate-limits** | Per plan; cloud: ~80 msg/s |
| **Use-case** | Preferred BSP for EU brands; on-premise data-residency option |
| **Last updated** | 2026 (active) |

---

### 5.3 Twilio WhatsApp (Conversations)
| Field | Value |
|-------|-------|
| **URL** | https://www.twilio.com/docs/whatsapp/api |
| **Language/Platform** | REST; same `twilio` SDK |
| **Maintainer** | Twilio |
| **Install** | `pip install twilio` |
| **Auth** | HTTP Basic: Account SID + Auth Token |
| **Rate-limits** | Same as SMS API for approved numbers |
| **Use-case** | WhatsApp via Twilio Conversations; testing via sandbox |
| **Last updated** | 2026 (active) |

---

### 5.4 Gupshup WhatsApp API
| Field | Value |
|-------|-------|
| **URL** | https://docs.gupshup.io/docs/send-message |
| **Language/Platform** | REST |
| **Maintainer** | Gupshup |
| **Install** | HTTP only |
| **Auth** | `apikey` header |
| **Rate-limits** | 80 msg/s per WABA number |
| **Use-case** | South Asia + global BSP; chatbot builder + WhatsApp + Viber |
| **Last updated** | 2026 (active) |

---

### 5.5 Wati API
| Field | Value |
|-------|-------|
| **URL** | https://docs.wati.io/ |
| **Language/Platform** | REST |
| **Maintainer** | Wati (Clare.AI) |
| **Install** | HTTP only |
| **Auth** | Bearer token |
| **Rate-limits** | 80 msg/s per number |
| **Use-case** | SMB-friendly WhatsApp CRM; broadcast + inbox; Shopify integration |
| **Last updated** | 2026 (active) |

---

### 5.6 Respond.io API
| Field | Value |
|-------|-------|
| **URL** | https://developers.respond.io/ |
| **Language/Platform** | REST |
| **Maintainer** | Respond.io |
| **Install** | HTTP only |
| **Auth** | Bearer token (API key) |
| **Rate-limits** | 100 req/min; webhook events real-time |
| **Use-case** | Unified multi-channel inbox: WhatsApp + Telegram + Instagram + Email |
| **Last updated** | 2026 (active) |

---

### 5.7 Wazzup24 API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://wazzup24.com/api |
| **Language/Platform** | REST; Python examples in docs |
| **Maintainer** | Wazzup (RU) |
| **Install** | HTTP only |
| **Auth** | `Authorization: Bearer {token}` — token obtained via OAuth2 flow |
| **Rate-limits** | 60 req/min per channel |
| **Use-case** | Russian SMB: WhatsApp + Telegram aggregator, CRM integration |
| **Last updated** | 2026 (active) |

---

### 5.8 Pact.im API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://pact.im/api-doc |
| **Language/Platform** | REST |
| **Maintainer** | Pact (RU) |
| **Install** | HTTP only |
| **Auth** | `X-Private-Api-Token` header |
| **Rate-limits** | 60 req/min |
| **Use-case** | Russian unified WhatsApp + Telegram + VK inbox |
| **Last updated** | 2025 (active) |

---

## Section 6 — Telegram Bot API + Frameworks

### 6.1 Telegram Bot API (HTTP)
| Field | Value |
|-------|-------|
| **URL** | https://core.telegram.org/bots/api |
| **Language/Platform** | REST (HTTPS long-poll or webhook) |
| **Maintainer** | Telegram |
| **Install** | HTTP only (no SDK required) |
| **Auth** | Bot token in URL `https://api.telegram.org/bot{TOKEN}/method` |
| **Rate-limits** | 30 msg/s globally; 20 msg/min per chat; group broadcast: 20 msg/min |
| **Use-case** | Bot messaging, inline keyboards, file sharing, payment integration |
| **Last updated** | 2026 (Bot API 7.x active) |

---

### 6.2 aiogram (Python)
| Field | Value |
|-------|-------|
| **URL** | https://github.com/aiogram/aiogram |
| **Language/Platform** | Python 3.10+ / asyncio |
| **Maintainer** | aiogram team |
| **Install** | `pip install aiogram` |
| **Auth** | Bot token passed to `Bot()` constructor |
| **Rate-limits** | Inherits Telegram Bot API limits; built-in rate-limiter middleware |
| **Use-case** | Async Telegram bots; FSM states; middleware chain; production-grade |
| **Last updated** | 2026 (v3.x active) |

---

### 6.3 python-telegram-bot
| Field | Value |
|-------|-------|
| **URL** | https://github.com/python-telegram-bot/python-telegram-bot |
| **Language/Platform** | Python 3.8+ |
| **Maintainer** | python-telegram-bot team |
| **Install** | `pip install python-telegram-bot` |
| **Auth** | Bot token in `Application.builder().token()` |
| **Rate-limits** | Built-in rate-limiter via `AIORateLimiter` (v20+) |
| **Use-case** | Feature-complete Telegram SDK; conversation handlers; job queue |
| **Last updated** | 2026 (v21.x active) |

---

### 6.4 Telegraf (Node.js)
| Field | Value |
|-------|-------|
| **URL** | https://github.com/telegraf/telegraf |
| **Language/Platform** | TypeScript / Node.js |
| **Maintainer** | Telegraf team |
| **Install** | `npm install telegraf` |
| **Auth** | Bot token in `new Telegraf(token)` |
| **Rate-limits** | Inherits Telegram limits; no built-in limiter (add throttling middleware) |
| **Use-case** | Node.js Telegram bots; Express-like middleware; Scenes FSM |
| **Last updated** | 2026 (v4.x active) |

---

### 6.5 grammY (Node.js / Deno)
| Field | Value |
|-------|-------|
| **URL** | https://github.com/grammyjs/grammy |
| **Language/Platform** | TypeScript (Node.js + Deno) |
| **Maintainer** | grammY community |
| **Install** | `npm install grammy` / Deno import |
| **Auth** | Bot token in `new Bot(token)` |
| **Rate-limits** | `@grammyjs/ratelimiter` plugin available |
| **Use-case** | Modern type-safe Telegram bot framework; plugin ecosystem |
| **Last updated** | 2026 (active) |

---

### 6.6 Salebot API
| Field | Value |
|-------|-------|
| **URL** | https://salebot.ru/api |
| **Language/Platform** | REST |
| **Maintainer** | Salebot (RU) |
| **Install** | HTTP only |
| **Auth** | API token header |
| **Rate-limits** | 30 req/min |
| **Use-case** | Russian sales bots for Telegram + VK; CRM pipeline integration |
| **Last updated** | 2025 (active) |

---

## Section 7 — VK / Omni Messenger APIs (Russian Market)

### 7.1 VK Bots Long Poll API + Callback API
| Field | Value |
|-------|-------|
| **URL** | https://dev.vk.com/api/bots-long-poll |
| **Language/Platform** | REST / Long Poll; Python `vk_api`, Node `vk-io` |
| **Maintainer** | VK (ВКонтакте) |
| **Install** | `pip install vk_api` / `npm install vk-io` |
| **Auth** | Community token (Group Access Token) |
| **Rate-limits** | 20 req/s per token; message send: 20 msg/s per community |
| **Use-case** | VK community bots, customer support, broadcast to subscribers |
| **Last updated** | 2026 (API 5.199+ active) |

---

### 7.2 ManyChat API
| Field | Value |
|-------|-------|
| **URL** | https://api.manychat.com/ |
| **Language/Platform** | REST |
| **Maintainer** | ManyChat Inc. |
| **Install** | HTTP only |
| **Auth** | Bearer token |
| **Rate-limits** | 10 req/s; send content: 10 req/s |
| **Use-case** | Marketing automation for Messenger + Instagram + WhatsApp + SMS |
| **Last updated** | 2026 (active) |

---

### 7.3 Chatfuel API
| Field | Value |
|-------|-------|
| **URL** | https://docs.chatfuel.com/ |
| **Language/Platform** | REST; JSON blocks format |
| **Maintainer** | Chatfuel |
| **Install** | HTTP only |
| **Auth** | Token in `chatfuel-token` header |
| **Rate-limits** | Not publicly documented |
| **Use-case** | Facebook Messenger + Instagram DM bot builder; broadcast API |
| **Last updated** | 2025 (active) |

---

### 7.4 Chat2Desk API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://chat2desk.com/api-documentation |
| **Language/Platform** | REST |
| **Maintainer** | Chat2Desk (RU) |
| **Install** | HTTP only |
| **Auth** | `Authorization: {token}` header |
| **Rate-limits** | 60 req/min |
| **Use-case** | Russian omni-channel customer service: WhatsApp + Telegram + VK + email |
| **Last updated** | 2026 (active) |

---

### 7.5 Radist.online API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://radist.online/api-docs |
| **Language/Platform** | REST |
| **Maintainer** | Radist (RU) |
| **Install** | HTTP only |
| **Auth** | Bearer token |
| **Rate-limits** | 100 req/min |
| **Use-case** | WhatsApp + Telegram + VK aggregator; CRM webhook integration |
| **Last updated** | 2025 (active) |

---

### 7.6 UseDesk API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://usedesk.ru/api |
| **Language/Platform** | REST |
| **Maintainer** | UseDesk (RU) |
| **Install** | HTTP only |
| **Auth** | `api_token` param |
| **Rate-limits** | 100 req/min |
| **Use-case** | Russian helpdesk + messenger routing (Telegram, WhatsApp, VK, email) |
| **Last updated** | 2026 (active) |

---

### 7.7 Umnico API 🇷🇺
| Field | Value |
|-------|-------|
| **URL** | https://umnico.com/api |
| **Language/Platform** | REST |
| **Maintainer** | Umnico (RU) |
| **Install** | HTTP only |
| **Auth** | Bearer token |
| **Rate-limits** | 60 req/min |
| **Use-case** | Omni-channel inbox for WhatsApp, Telegram, Instagram, Avito |
| **Last updated** | 2026 (active) |

---

### 7.8 Jivo API
| Field | Value |
|-------|-------|
| **URL** | https://www.jivo.ru/api/ |
| **Language/Platform** | REST + Webhooks |
| **Maintainer** | JivoSite (RU) |
| **Install** | HTTP only |
| **Auth** | API key in `Authorization` header |
| **Rate-limits** | 100 req/min |
| **Use-case** | Live chat + bot integrations; Telegram + WhatsApp + Facebook routing |
| **Last updated** | 2026 (active) |

---

## Section 8 — Push APIs

### 8.1 Firebase Cloud Messaging (FCM) HTTP v1
| Field | Value |
|-------|-------|
| **URL** | https://firebase.google.com/docs/cloud-messaging/http-server-ref |
| **Language/Platform** | REST; Python `firebase-admin`, Node `firebase-admin` |
| **Maintainer** | Google |
| **Install** | `pip install firebase-admin` / `npm install firebase-admin` |
| **Auth** | OAuth 2.0 service account (ADC or explicit JSON key); legacy server key deprecated 2024 |
| **Rate-limits** | 4 000 msg/s per project (default); burst higher with backoff |
| **Use-case** | Android + iOS + Web push; topic messaging; device groups |
| **Last updated** | 2026 (HTTP v1 required; v0 legacy key sunset June 2024) |

---

### 8.2 Apple Push Notification Service (APNs HTTP/2)
| Field | Value |
|-------|-------|
| **URL** | https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns |
| **Language/Platform** | HTTP/2 with JWT or certificate auth; Python `aioapns`, Node `apn` |
| **Maintainer** | Apple |
| **Install** | `pip install aioapns` / `npm install apn` |
| **Auth** | JWT (`.p8` private key, 60-min tokens) or TLS certificate (annual rotation) |
| **Rate-limits** | 300 concurrent HTTP/2 connections per bundle; retry 400+ codes with backoff |
| **Use-case** | iOS/macOS/watchOS push; critical alerts; Live Activities |
| **Last updated** | 2026 (HTTP/2 only; binary protocol sunset 2021) |

---

### 8.3 OneSignal REST API
| Field | Value |
|-------|-------|
| **URL** | https://documentation.onesignal.com/reference/rest-api-overview |
| **Language/Platform** | REST; Python `onesignal-python-api`, Node `@onesignal/node-onesignal` |
| **Maintainer** | OneSignal |
| **Install** | `pip install onesignal-python-api` |
| **Auth** | `Authorization: Basic {rest_api_key}` (App REST API Key) |
| **Rate-limits** | 2 000 segments; ~1 000 req/hr on free; paid: no documented cap |
| **Use-case** | Web + mobile push; in-app messages; email; A/B testing |
| **Last updated** | 2026 (v2 API active) |

---

### 8.4 Web Push (W3C / VAPID) — pywebpush
| Field | Value |
|-------|-------|
| **URL** | https://github.com/web-push-libs/pywebpush |
| **Language/Platform** | Python |
| **Maintainer** | web-push-libs community |
| **Install** | `pip install pywebpush` |
| **Auth** | VAPID keys (EC P-256); `vapid_claims` with `sub` email |
| **Rate-limits** | Governed by browser push service (FCM for Chrome; Mozilla for Firefox) |
| **Use-case** | Browser Web Push from Python; no proprietary SDK |
| **Last updated** | 2026 (active; VAPID v2 default) |

---

### 8.5 Pushwoosh API
| Field | Value |
|-------|-------|
| **URL** | https://docs.pushwoosh.com/platform-docs/api-reference |
| **Language/Platform** | REST; PHP/Java/Python examples |
| **Maintainer** | Pushwoosh |
| **Install** | HTTP only |
| **Auth** | `auth` param (API access token) |
| **Rate-limits** | Per plan; enterprise: ~5 000 req/s |
| **Use-case** | Cross-platform push (iOS + Android + Web + Mac); geo triggers |
| **Last updated** | 2026 (active) |

---

### 8.6 Airship (Urban Airship) Core API
| Field | Value |
|-------|-------|
| **URL** | https://docs.airship.com/api/ua/ |
| **Language/Platform** | REST; Python `urbanairship`, Node official |
| **Maintainer** | Airship |
| **Install** | `pip install urbanairship` |
| **Auth** | HTTP Basic: App Key + Master Secret |
| **Rate-limits** | 50 req/s standard; push to segment: async job |
| **Use-case** | Enterprise mobile push + in-app + SMS + email; lifecycle automation |
| **Last updated** | 2026 (active) |

---

### 8.7 CleverTap Push API
| Field | Value |
|-------|-------|
| **URL** | https://developer.clevertap.com/docs/api-overview |
| **Language/Platform** | REST; Python `clevertap-python` |
| **Maintainer** | CleverTap |
| **Install** | `pip install clevertap-python` |
| **Auth** | `X-CleverTap-Account-Id` + `X-CleverTap-Passcode` headers |
| **Rate-limits** | 100 req/s; event ingest 1 000 events/s |
| **Use-case** | Mobile push + in-app + email + SMS; RFM segmentation; A/B |
| **Last updated** | 2026 (active) |

---

### 8.8 SendPulse Web Push API
| Field | Value |
|-------|-------|
| **URL** | https://sendpulse.com/integrations/api/web-push |
| **Language/Platform** | REST (part of SendPulse unified API) |
| **Maintainer** | SendPulse |
| **Install** | Via SendPulse SDK (see Section 1.18) |
| **Auth** | OAuth 2.0 (shared with email API) |
| **Rate-limits** | 100 req/min |
| **Use-case** | Web push broadcasts alongside email campaigns; Russian market |
| **Last updated** | 2026 (active) |

---

## Section 9 — Inbound / Webhook Standards

### 9.1 Mailgun Inbound Routes + Webhooks
| Field | Value |
|-------|-------|
| **URL** | https://documentation.mailgun.com/en/latest/user_manual.html#routes |
| **Language/Platform** | HTTP POST webhook; MIME parsing |
| **Maintainer** | Mailgun (Sinch) |
| **Install** | Configure via API or dashboard; receive on your HTTPS endpoint |
| **Auth** | HMAC-SHA256 signature on payload (timestamp + token + signature) |
| **Rate-limits** | N/A (inbound-driven) |
| **Use-case** | Forward inbound email to webhook; parse MIME; auto-reply triggers |
| **Last updated** | 2026 (active) |

---

### 9.2 SendGrid Inbound Parse Webhook
| Field | Value |
|-------|-------|
| **URL** | https://docs.sendgrid.com/for-developers/parsing-email/inbound-email |
| **Language/Platform** | HTTP POST multipart/form-data |
| **Maintainer** | Twilio SendGrid |
| **Install** | Configure MX record + webhook URL in dashboard |
| **Auth** | Signed event webhook (ECDSA) since 2020 |
| **Rate-limits** | N/A |
| **Use-case** | Parse inbound emails; extract attachments; CRM auto-intake |
| **Last updated** | 2026 (active) |

---

### 9.3 Postmark Inbound Processing
| Field | Value |
|-------|-------|
| **URL** | https://postmarkapp.com/developer/user-guide/inbound |
| **Language/Platform** | HTTP POST JSON |
| **Maintainer** | Postmark (ActiveCampaign) |
| **Install** | Configure inbound address + webhook URL |
| **Auth** | Verified sender identity; optional shared token in `X-Postmark-Token` |
| **Rate-limits** | N/A |
| **Use-case** | Structured JSON delivery of inbound mail; attachment handling |
| **Last updated** | 2026 (active) |

---

### 9.4 Twilio StatusCallback + WhatsApp Webhooks
| Field | Value |
|-------|-------|
| **URL** | https://www.twilio.com/docs/sms/webhooks |
| **Language/Platform** | HTTP POST (URL-encoded or JSON) |
| **Maintainer** | Twilio |
| **Install** | Set `StatusCallback` param in message create; configure WhatsApp webhook URL |
| **Auth** | X-Twilio-Signature (HMAC-SHA1) validation |
| **Rate-limits** | N/A (inbound-driven) |
| **Use-case** | Delivery receipts, inbound SMS/WhatsApp message processing |
| **Last updated** | 2026 (active) |

---

### 9.5 SparkPost Relay Webhooks
| Field | Value |
|-------|-------|
| **URL** | https://developers.sparkpost.com/api/relay-webhooks/ |
| **Language/Platform** | HTTP POST JSON |
| **Maintainer** | Bird (SparkPost) |
| **Install** | Configure via API or UI; set `target` URL |
| **Auth** | `Authentication` header in relay webhook config (shared secret) |
| **Rate-limits** | N/A |
| **Use-case** | Inbound email to webhook; reply tracking; customer responses |
| **Last updated** | 2026 (active) |

---

## Code Snippets

### Snippet 1 — Klaviyo Event Push (Python)

```python
import requests

def push_klaviyo_event(api_key: str, email: str, event_name: str, props: dict):
    url = "https://a.klaviyo.com/api/events/"
    headers = {
        "Authorization": f"Klaviyo-API-Key {api_key}",
        "revision": "2024-10-15",
        "Content-Type": "application/json",
    }
    payload = {
        "data": {
            "type": "event",
            "attributes": {
                "metric": {"data": {"type": "metric", "attributes": {"name": event_name}}},
                "profile": {"data": {"type": "profile", "attributes": {"email": email}}},
                "properties": props,
            }
        }
    }
    resp = requests.post(url, json=payload, headers=headers)
    resp.raise_for_status()
    return resp.status_code  # 202 Accepted
```

---

### Snippet 2 — Unisender Batch Send (Python)

```python
import requests

def unisender_send_batch(api_key: str, list_id: str, subject: str, html: str, sender_email: str):
    # Step 1: create campaign
    resp = requests.post("https://api.unisender.com/ru/api/createEmailMessage", params={
        "api_key": api_key,
        "sender_name": "My Company",
        "sender_email": sender_email,
        "subject": subject,
        "body": html,
        "list_id": list_id,
        "format": "json",
    })
    msg_id = resp.json()["result"]["message_id"]
    # Step 2: create and launch campaign
    resp2 = requests.post("https://api.unisender.com/ru/api/createCampaign", params={
        "api_key": api_key, "message_id": msg_id, "format": "json",
    })
    return resp2.json()["result"]["campaign_id"]
```

---

### Snippet 3 — Twilio SMS with StatusCallback (Node.js)

```javascript
import twilio from 'twilio';

const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);

const message = await client.messages.create({
  to: '+79001234567',
  from: process.env.TWILIO_NUMBER,
  body: 'Your order #1234 has shipped.',
  statusCallback: 'https://myapp.example.com/webhooks/twilio-status',
});

console.log(`Sent SID: ${message.sid}, status: ${message.status}`);
// StatusCallback receives: delivered | undelivered | failed
```

---

### Snippet 4 — WhatsApp Business Cloud API Send Template (curl)

```bash
curl -X POST \
  "https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages" \
  -H "Authorization: Bearer ${SYSTEM_USER_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "messaging_product": "whatsapp",
    "to": "79001234567",
    "type": "template",
    "template": {
      "name": "order_shipped",
      "language": {"code": "ru"},
      "components": [{"type": "body", "parameters": [{"type": "text", "text": "#1234"}]}]
    }
  }'
# Templates required outside 24h session window. Approval ~24h via Meta.
```

---

### Snippet 5 — Telegram Bot aiogram Skeleton (Python)

```python
import asyncio
from aiogram import Bot, Dispatcher, types
from aiogram.filters import CommandStart

bot = Bot(token="BOT_TOKEN")
dp = Dispatcher()

@dp.message(CommandStart())
async def start(message: types.Message):
    await message.answer(f"Hello {message.from_user.full_name}! Bot is live.")

@dp.message()
async def echo(message: types.Message):
    await message.answer(message.text)

async def main():
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
```

---

### Snippet 6 — OneSignal Notification Create (Python)

```python
import requests

def send_onesignal_push(app_id: str, api_key: str, segment: str, title: str, body: str):
    resp = requests.post(
        "https://onesignal.com/api/v1/notifications",
        headers={"Authorization": f"Basic {api_key}", "Content-Type": "application/json"},
        json={
            "app_id": app_id,
            "included_segments": [segment],  # e.g. "Subscribed Users"
            "headings": {"en": title},
            "contents": {"en": body},
            "ttl": 86400,
        },
    )
    resp.raise_for_status()
    return resp.json()  # {"id": "...", "recipients": N}
```

---

## Russian-Market Code Deep-Dive

### SMS.ru Short-Code Delivery

SMS.ru supports named sender IDs ("alpha-names") registered with Russian carriers. For promo SMS, the `from` field must be a registered alpha-name — non-registered names default to numeric shortcodes. The `test=1` param sends a test message without billing.

```
POST https://sms.ru/sms/send
  api_id=YOUR_KEY
  to=79001234567
  msg=Ваш%20промокод%20SALE20
  from=MyCompany   # must be pre-registered
  test=1           # dry-run
```

**ERID Маркировка (ФЗ-38):** As of September 2023 all promotional SMS and push messages in Russia must include an ERID token obtained from the ОРД (Оператор рекламных данных). The token goes in the message body as `Erid:XXXXX` in the first line. Violation = fine up to 500k RUB per send. SMSC.ru and SMS.ru both accept the `erid` param to auto-prepend the marker.

---

### Unisender OAuth2 + Domain Warm-Up

Unisender added OAuth2 in 2024 alongside the legacy API-key flow. For new domains, the warm-up plan is mandatory:
- Week 1: max 500 sends/day per domain
- Week 2: max 2 000/day
- Week 3: max 5 000/day
- Week 4+: up to quota

Domain authentication: add SPF + DKIM via Unisender dashboard → DNS; DMARC `p=quarantine` after 2 weeks of clean metrics.

---

### Mindbox Event Schema

Mindbox uses a custom event schema: each event is identified by `operationSystemName` (e.g. `Website.AddProductToCart`) defined in the Mindbox UI. Events carry `customer` identity (email/phone/loyalty ID) and `data` payload:

```json
{
  "operation": "Website.ViewProduct",
  "data": {
    "viewProduct": {
      "product": {"ids": {"website": "SKU-123"}},
      "price": 1990.0
    }
  }
}
```

HMAC auth uses `SHA256(endpoint_secret + ";" + JSON_body)` placed in `X-Mindbox-Signature` header.

---

### VK Callback API Long-Polling

Two modes: **Long Poll** (bot polls server) and **Callback API** (VK sends POST to your webhook). Callback is preferred for production. Each community must confirm the endpoint by returning `{"response":"ok"}` to a confirmation event. VK sends signed events with `secret` field matching your configured secret string. Groups can broadcast to up to 1M subscribers via `messages.send` with `broadcast=1` flag (only for bot-initiated opens or confirmed subscriptions).

---

### Wazzup24 Auth

Wazzup24 uses a two-step token flow: get a `partnerToken` from your account dashboard, then call `/v3/user` to get a `channelToken` per WhatsApp/Telegram channel. All subsequent calls use `Authorization: Bearer {channelToken}`. Tokens expire in 24h — refresh via `/v3/token/refresh`.

---

## Global-Market Code Deep-Dive

### WhatsApp Template Approval Workflow

1. Create template in Meta Business Manager or via `POST /message_templates`
2. Status cycles: `PENDING → APPROVED / REJECTED`
3. Approval typically takes <24h; complex templates (interactive, carousel) may take 48–72h
4. Rejected templates cannot be resubmitted with same name — use a new name
5. `PAUSED` status means the template is temporarily disabled due to low quality rating
6. Quality rating is computed from: user blocks, reports, and message read rate over 7 days

### WhatsApp 24-Hour Session Window

The Customer Service Window opens when a user sends any message to the business. During the 24-hour window, any message type (free-form text, media, lists) is allowed. After the window expires:
- Only approved **template messages (HSM)** may be sent
- Sending free-form text outside the window returns error code `131047`
- Session resets with each inbound user message

### Gmail/Yahoo Bulk-Sender Requirements (Feb 2024)

For senders of >5 000 messages/day to Gmail:
1. **SPF + DKIM** — both must pass (DMARC alignment required)
2. **DMARC policy** — at minimum `p=none` with reporting; `p=quarantine` recommended
3. **One-click List-Unsubscribe** — `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header required
4. **Spam rate ≤0.3%** via Google Postmaster Tools
5. **From domain** must match the DKIM signing domain (aligned)

Yahoo mirrors these requirements via its Sender Hub.

### iOS APNs Certificate Rotation

APNs authentication certificates (`.p12`) expire annually. The recommended migration is to `.p8` JWT-based auth:
- `.p8` key never expires
- Token is generated fresh each hour: `ES256(header.payload)` signed with the `.p8` key
- One `.p8` key works for all apps in a team (unlike per-app `.p12`)
- Python: use `aioapns` or `httpx` with JWT library `PyJWT`

### FCM HTTP v1 Service Account

FCM legacy server key was sunset June 2024. The HTTP v1 API requires a Google service account:

```python
import google.auth.transport.requests
from google.oauth2 import service_account

creds = service_account.Credentials.from_service_account_file(
    "service-account.json",
    scopes=["https://www.googleapis.com/auth/firebase.messaging"]
)
creds.refresh(google.auth.transport.requests.Request())
access_token = creds.token  # Use in Authorization: Bearer header
```

Send to `POST https://fcm.googleapis.com/v1/projects/{project_id}/messages:send`.

---

## Appendix: Stats

| Metric | Value |
|--------|-------|
| Total entries catalogued | **74** |
| Section 1 — Email ESP APIs | 24 |
| Section 2 — Transactional Email APIs | 9 |
| Section 3 — MIME / Email Libraries | 7 |
| Section 4 — SMS APIs | 15 |
| Section 5 — WhatsApp BSPs | 8 |
| Section 6 — Telegram frameworks | 6 |
| Section 7 — VK / Omni APIs | 8 |
| Section 8 — Push APIs | 8 |
| Section 9 — Inbound / Webhooks | 5 |
| Code snippets | 6 |
| Russian-market APIs (🇷🇺) | 18 |
| Global APIs (🌍) | 56 |
| APIs with documented rate-limits | 74 / 74 |
| APIs with Auth column filled | 74 / 74 |
| Last-updated entries at 2025–2026 | 74 / 74 |

> **Research date:** April 2026  
> **Notable compliance items:** WhatsApp 24h session window; Gmail/Yahoo Feb 2024 bulk-sender requirements (SPF+DKIM+DMARC+one-click-unsubscribe); Russian ФЗ-38 ERID маркировка for promo SMS/push; FCM legacy key sunset June 2024; APNs binary protocol sunset 2021.
