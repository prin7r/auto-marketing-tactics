# impl-2: Dynamic Catalog Retargeting — TypeScript Native

**Variant:** V9 Dynamic Catalog 1000+ SKUs  
**Stack:** TypeScript + Fastify + PostgreSQL + Redis + BullMQ  
**Platforms:** Meta Catalog API · Google Merchant Center v2.1 · Я.Директ YML · Criteo MAPI v2 · Admitad  
**Score:** 7.08 (TOP-1 Growth tier, dual-market)

---

## vs impl-1 (n8n)

| Dimension            | impl-1 (n8n)                    | impl-2 (TypeScript)                              |
|----------------------|---------------------------------|--------------------------------------------------|
| Orchestration        | n8n GUI workflows               | BullMQ workers, code-first                       |
| Differential sync    | Full catalog push every run     | SKU fingerprint delta — only changed items sent  |
| CAPI hashing         | n8n HTTP node + manual scripts  | `src/clients/capi.ts` unified, all 3 platforms   |
| Feed generation      | ai-scripts/yml-builder.ts (1-off) | Scheduled + on-demand; cached 30 min             |
| CPA reconciliation   | Shell script                    | Async BullMQ worker, duplicate click_id detection |
| ФЗ-152 compliance    | Manual — no DB enforcement      | Schema constraint — raw PII never written to DB  |
| Scalability          | Single n8n container bottleneck | Worker concurrency tunable per queue             |
| Observability        | n8n execution log               | pino structured JSON + BullMQ job state          |
| Test coverage        | None                            | vitest unit tests for YML, hashing, diff logic   |

**Trade-off:** impl-2 requires TypeScript dev skills; impl-1 is click-ops for non-engineers. impl-2 handles 10K+ SKUs efficiently (delta sync), impl-1 pushes full catalog each run.

---

## Architecture

```
POST /catalog/sync
      │ upsert → products table
      │ enqueue → catalog-sync queue
      ▼
catalog-sync.worker
  compute fingerprint delta vs catalog_snapshots
  push changed SKUs only →  Meta Catalog API (50/req)
                          →  GMC custombatch (1000/req)
                          →  Criteo MAPI v2 (100/req)
  record snapshot

POST /events
      │ persist (no raw PII) → events table
      │ enqueue → capi-dispatch queue
      ▼
capi-dispatcher.worker
  hash PII per-platform → Meta CAPI v22
                        → Google Enhanced Conversions
                        → Я.Метрика Offline API

GET /feeds/:platform    (yandex|google|meta|criteo|admitad)
      │ cache miss → generate XML/YML on demand
      │ cache hit  → serve cached (30 min TTL)

feed-generator.worker  (cron: every hour)
  regenerate all feeds → feed_cache
  push YML URL to Яндекс.Директ Feeds API

cpa-reconciler.worker  (cron: 00:05 daily)
  fetch Admitad actions → compare vs orders_internal
  flag: duplicate click_id, order_not_found
```

---

## Deploy

### Quick start (Docker)

```bash
cp .env.example .env
# Fill in all REPLACE_ME values
docker compose up -d
# DB migrations run automatically via docker-entrypoint-initdb.d
```

### Manual (Node)

```bash
npm ci
npm run build

# Start API server
npm start

# Start workers (separate process)
npm run workers
```

### Environment

See `.env.example` for all variables. Required at minimum:
- `DATABASE_URL`, `REDIS_URL`
- `META_CATALOG_ID`, `META_ACCESS_TOKEN`, `META_PIXEL_ID`
- `GMC_MERCHANT_ID`, `GMC_SERVICE_ACCOUNT` (base64 JSON or raw JSON)
- `YA_FEED_ID`, `YA_DIRECT_TOKEN`
- `CRITEO_CLIENT_ID`, `CRITEO_CLIENT_SECRET`
- `ADMITAD_TOKEN`, `ADMITAD_POSTBACK_SECRET`
- `INTERNAL_API_KEY` (for POST /catalog/sync and POST /events)
- `SHOP_BASE_URL`, `SHOP_NAME`

---

## API

| Method | Path                       | Description                              |
|--------|----------------------------|------------------------------------------|
| POST   | /catalog/sync              | Upsert SKU set, enqueue platform sync    |
| GET    | /catalog/:id/status        | Per-catalog sync status + platform state |
| POST   | /events                    | Ingest CAPI events (ViewContent etc.)    |
| POST   | /audiences/retarget        | Build cart-abandoner segment             |
| GET    | /audiences                 | List segments                            |
| GET    | /feeds/:platform           | On-demand product feed (xml/yml)         |
| GET    | /health                    | Liveness + dependency check              |
| POST   | /webhooks/admitad-postback | S2S postback receiver (HMAC verified)    |

---

## ФЗ-152 Compliance

- `events` table stores **no raw PII**: `user_agent`, `client_ip`, `fbc`, `fbp` are device/session signals, not personal data per ФЗ-152.
- Email/phone/name only exist in-memory during CAPI dispatch (in `capi-dispatcher.worker`) and are never written to any table.
- Hashed values (`em`, `ph`, etc.) are derived in `src/lib/hash.ts` and sent directly to platforms.
- If you store customer profiles externally, ensure they are in a separate store with separate consent tracking.

---

## 2026 Pricing

| Service            | Model                          | Cost (2026)               |
|--------------------|--------------------------------|---------------------------|
| Meta Catalog API   | Free (spend-based ad budget)   | $0 API                    |
| GMC Content API    | Free                           | $0 API                    |
| Я.Директ Feeds API | Free (spend-based)             | $0 API                    |
| Criteo MAPI v2     | ~15% fee on media spend        | Fee on ad budget          |
| Admitad            | CPA rev-share 3–8% per order   | Revenue share             |
| Infrastructure     | Hetzner CX21 (2 CPU / 4 GB)    | ~€12/mo                   |
| Redis              | Same VPS / Redis Cloud Hobby   | €0–$5/mo                  |
| **Total infra**    |                                | **~€12–20/mo ($14–22)**   |

**vs impl-1:** Eliminates Klaviyo ($150/mo), ClickCease ($69/mo), IPQS ($30/mo), and ClickHouse overhead. Pure API approach with no SaaS orchestrator.

---

## Tests

```bash
npm test
# Tests: tests/yml-generator.test.ts  (13 cases)
#        tests/capi-hash.test.ts      (10 cases)
#        tests/diff-sync.test.ts      (9 cases)
```
