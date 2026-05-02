# impl-2 — Custom TypeScript Dual-Track Email/SMS/Messengers Stack

**Category:** 09 · Email / SMS / Messengers  
**Stack:** TypeScript + Fastify + PostgreSQL + Redis + BullMQ  
**Orchestration:** Custom service (NO n8n)  
**Tracks:**
- **Track A (Global):** Customer.io (Track API + App API + Journeys)
- **Track B (RU):** Unisender + Mindbox + SMS.ru + Wazzup24 (WhatsApp/TG)
- **Push:** Web Push (VAPID) + FCM HTTP v1 + Apple APNS HTTP/2 with JWT
- **Messenger:** Telegram Bot API (raw fetch, webhook)

---

## vs impl-1 (n8n-First)

| Dimension | impl-1 (n8n) | impl-2 (Custom TS) |
|-----------|-------------|---------------------|
| Orchestration | n8n visual workflows | BullMQ workers + Fastify routes |
| Cold-start | n8n GUI import required | `docker-compose up -d` |
| Rate-limit control | n8n node config | Token-bucket per provider |
| Debuggability | n8n execution log | pino JSON logs, structured |
| Custom logic | n8n Code Node (JS) | Full TypeScript |
| DKIM signing | external tool | Built-in `dkim-signer` |
| DNS check | manual | `dkim-spf-checker` worker (weekly) |
| Test coverage | none | vitest unit tests |
| Self-host overhead | n8n + Postgres + Redis | Postgres + Redis only |

**When to choose impl-2:** engineering team, needs testability, rate-limit precision, no GUI dependency, or custom business logic exceeds what n8n Code Nodes support cleanly.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                   Fastify API (port 3000)                     │
│  POST /users       → upsert to CIO + Unisender + Mindbox      │
│  POST /events      → track → CIO (GLOBAL) or Mindbox (RU)    │
│  POST /broadcasts  → enqueue fan-out jobs                     │
│  GET  /broadcasts/:id/stats                                   │
│  POST /journeys/trigger → CIO Journeys API                    │
│  GET  /unsubscribe?token=…  (CAN-SPAM / GDPR / ФЗ-152)       │
│  POST /unsubscribe   (RFC 8058 List-Unsubscribe-Post)         │
│  POST /push/send   → Web Push / FCM / APNS multiplex          │
│  GET  /health                                                 │
└──────────────────────────────────────────────────────────────┘
              │                    │
        ┌─────┘                    └─────┐
        ▼                               ▼
  PostgreSQL 16                      Redis 7
  (subscribers, events,           (BullMQ queues)
   broadcasts, deliveries,              │
   bounces, unsubscribes,         ┌─────┘
   push_tokens, erid_tokens)      ▼
                             BullMQ Workers:
                             • broadcast-dispatcher (concurrency=20)
                             • bounce-sync (daily 03:00 UTC)
                             • list-cleaner (weekly Sun 02:00 UTC)
                             • dkim-spf-checker (weekly Mon 04:00 UTC)
```

### Geo routing

`geo_market` is detected at `POST /users`:
- Phone starts with `+7` or `8` → `RU`
- Explicit `geo_market: "RU"` in payload → `RU`
- Otherwise → `GLOBAL`

All downstream routing (broadcast-dispatcher, event fan-out, unsubscribe sync) reads `subscribers.geo_market` from Postgres.

---

## Gmail / Yahoo Feb 2024 Bulk Sender Compliance (MANDATORY)

All bulk email routes automatically inject:

```
List-Unsubscribe: <https://api.yourdomain.com/unsubscribe?token=…>, <mailto:unsub@yourdomain.com?subject=unsubscribe>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

Per sender checklist:

| Requirement | Status | Implementation |
|------------|--------|----------------|
| SPF | **Required** | Configure DNS TXT on `yourdomain.com`; Unisender provides `_spf.unisender.com` |
| DKIM 2048-bit | **Required** | `dkim-signer` lib; key in `DKIM_PRIVATE_KEY_BASE64` |
| DMARC (p=quarantine) | **Required** | Configure DNS `_dmarc.yourdomain.com` |
| List-Unsubscribe-Post | **Required** | Auto-injected in every broadcast email |
| Spam rate <0.1% | **Required** | `dkim-spf-checker` worker monitors DNS; integrate Google Postmaster Tools manually |
| One-click unsubscribe | **Required** | HMAC-signed token, no DB lookup; processed <24h |

---

## ФЗ-38 (Advertising) + ФЗ-152 (Personal Data)

### ФЗ-38 ERID

Every RU promo broadcast must carry an ERID token. Set `erid` on `POST /broadcasts`:

```json
{ "erid": "LdtCK5vPk" }
```

The dispatcher appends to:
- Email footer: `Реклама. ИНН: 7707123456. ERID: LdtCK5vPk`
- SMS suffix: ` Реклама ERID:LdtCK5vPk`
- WhatsApp/Telegram message: `\n\nРеклама. ERID: LdtCK5vPk`

ERID tokens and impression counts stored in `erid_tokens` table for audit.

Register creatives via [VK ОРД](https://ord.vk.com/) or [Яндекс ОРД](https://ord.yandex.ru/) before sending.

### ФЗ-152 Consent

Every `POST /users` stores:
- `consent_channel` — what user consented to (email, sms, push, all)
- `consent_version` — policy version shown at signup
- `consent_ip` — IP address at consent time
- `consent_at` — timestamp of consent

---

## 2026 Pricing Reference

| Provider | Cost (2026) | Notes |
|----------|-------------|-------|
| Customer.io | from $100/mo (1k MTU) | $400–800 at 50k MTU |
| Unisender | от 800₽/мес | ~₽3,000 за 50k отправок |
| Mindbox | от 40,000₽/мес | Enterprise CDP; optional |
| SMS.ru | от 1.5₽/SMS | Зависит от оператора и баланса |
| Wazzup | от 3,500₽/мес | 1 WhatsApp/Telegram канал |
| Telegram Bot API | Free | No rate-limit cost, 30 msg/s |
| Web Push (VAPID) | Free | No provider cost |
| FCM | Free | Firebase free tier |
| APNS | Free | Apple Developer ($99/yr) |
| Postgres + Redis VPS | ~$20/mo | 2 vCPU / 4 GB |

**Typical total (10k contacts, 50k email, 2k SMS, 500 WA):**
- Global: ~$150/mo
- RU (without Mindbox): ~₽15,000/mo (~$165)
- Both tracks combined: **~$315/mo**

---

## Quick Start

```bash
# 1. Copy environment
cp .env.example .env
# Fill: CUSTOMERIO_*, UNISENDER_KEY, MINDBOX_*, SMSRU_API_ID,
#       WAZZUP_KEY, TELEGRAM_BOT_TOKEN, VAPID_*, APNS_*, FCM_*,
#       DKIM_*, DATABASE_URL, REDIS_URL, UNSUB_TOKEN_SECRET, SERVICE_BASE_URL

# 2. Generate VAPID keys (if not already)
npx web-push generate-vapid-keys

# 3. Start all services
docker-compose up -d

# 4. Health check
curl http://localhost:3000/health

# 5. Upsert a subscriber (GLOBAL track)
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"id":"u1","email":"alice@example.com","consent_channel":"email"}'

# 6. Send a broadcast
curl -X POST http://localhost:3000/broadcasts \
  -H "Content-Type: application/json" \
  -d '{
    "name": "April Promo",
    "channels": ["email"],
    "subscriber_ids": ["u1"],
    "email": {
      "subject": "Spring Sale",
      "html": "<h1>20% off</h1>",
      "from_name": "YourBrand",
      "from_email": "hello@yourdomain.com"
    }
  }'
```

---

## DNS Setup (copy-paste)

```dns
# SPF (combine all senders)
yourdomain.com.  TXT  "v=spf1 include:_spf.customerio.com include:_spf.unisender.com ~all"

# DKIM (selector = value of DKIM_SELECTOR env var, default: mail)
mail._domainkey.yourdomain.com.  TXT  "v=DKIM1; k=rsa; p=<YOUR_PUBLIC_KEY>"

# DMARC (start p=none for 30 days, then quarantine, then reject)
_dmarc.yourdomain.com.  TXT  "v=DMARC1; p=quarantine; rua=mailto:dmarc-reports@yourdomain.com; pct=100"
```

---

## Development

```bash
npm install
npm run dev          # tsx watch — hot reload
npm test             # vitest unit tests
npm run build        # tsc compile to dist/
```

---

## Security

- All API keys in `.env` — never committed (add `.env` to `.gitignore`)
- DKIM private key stored only as base64 env var, never on disk
- HMAC-signed unsubscribe tokens — no DB roundtrip on click
- Postgres SSL enabled in production (`rejectUnauthorized: false` for self-signed certs — use proper CA cert in prod)
- Fastify helmet headers enabled
