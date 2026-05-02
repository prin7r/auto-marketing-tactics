---
title: "Social Targeting — Multi-Platform Audience Stack"
subtitle: "Meta + VK + LinkedIn + Telegram → ФЗ-152 audience hasher"
kicker: "018 / 029"
---

## Content

**Platform APIs:**
- Meta Graph API v19
- VK API v5.131
- LinkedIn Marketing API v202402
- Telegram Bot API v6.8

**ФЗ-152 audience hasher:**
- SHA-256 HMAC; no raw PII ever sent to platform APIs
- In-memory hashing before `audience/upload` calls

**VK ОРД registration** — required before any Russian ad targeting; stamp enforced in `vk-sync`.

**Rate limiting:** `@fastify/rate-limit` at 100 req/min per IP.

**4 BullMQ workers:**
- `meta-sync` — Custom Audience + CAPI upload
- `vk-sync` — VK audience sync + ОРД gate
- `linkedin-sync` — Matched Audience API
- `telegram-audience` — Bot API list management

## References

- `cat05-social-targeting/implementations/impl-2/src/workers/meta-sync.ts`
- `cat05-social-targeting/implementations/impl-2/src/workers/vk-sync.ts`
- `cat05-social-targeting/implementations/impl-2/src/lib/audience-hasher.ts`
- `cat05-social-targeting/implementations/impl-2/schema/social-audiences.sql`
