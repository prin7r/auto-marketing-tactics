# Intent Data / ABM — Libraries, APIs & Code Resources (Wave 02)

**Research date:** April 2026
**Scope:** B2B marketing analytics company — intent data feeds, visitor identification, ABM orchestration, contact enrichment, firmographic data, LinkedIn fuel, direct-mail/gifting APIs
**Category:** `07-intent-abm-data` | Wave 02

---

## Overview

Intent data APIs operate on a fundamentally different model from standard SaaS APIs: most tier-1 platforms (Bombora, 6sense, TechTarget) are **pay-to-access data cooperatives** where the publisher network itself is the moat. Access is sold as subscription licenses with API keys that unlock pre-computed intent signals rather than raw behavioral data — meaning the API surface is deliberately shallow (pull topics per domain, pull surge scores) while the underlying aggregation engine is opaque. ABM orchestration APIs (Terminus, RollWorks, Madison Logic) then act as the **glue layer**, consuming intent signals and pushing activation instructions toward ad networks, CRM systems, direct-mail platforms, and sales alerts. The practical architecture for a B2B marketing program is a three-layer pipeline: intent feed → enrichment/matching layer → activation API, with each layer having its own auth model, rate budget, and data freshness contract.

The enrichment backbone (Clearbit, Apollo, Cognism, ZoomInfo) is where the most developer-friendly APIs live — REST with well-documented SDKs, moderate rate limits, and generous free tiers. For the Russian market there is a structural gap: no intent-data cooperative equivalent to Bombora exists. The pragmatic substitute is **firmographic qualification** via Kontur.Fokus, СПАРК-Интерфакс, and Rusprofile for company-health and financial signals, combined with trigger events from ЕГРЮЛ open-data endpoints (new registrations, director changes, charter amendments). These are firmographic and company-event data sources, not behavioral intent — a distinction that shapes how RU-market ABM programs are architected.

---

## Table of Contents

1. [Intent Data APIs](#section-1--intent-data-apis)
2. [Visitor-ID / Reverse-IP APIs](#section-2--visitor-id--reverse-ip-apis)
3. [ABM Orchestration APIs](#section-3--abm-orchestration-apis)
4. [Contact Enrichment APIs](#section-4--contact-enrichment-apis)
5. [Firmographic / Company-Data APIs](#section-5--firmographic--company-data-apis)
6. [LinkedIn Company + People APIs](#section-6--linkedin-company--people-apis)
7. [Direct-Mail / Gifting APIs](#section-7--direct-mail--gifting-apis)
8. [Code Snippets](#code-snippets)
9. [Russian-Market Deep-Dive](#-russian-market-code-deep-dive)
10. [Global-Market Deep-Dive](#-global-market-code-deep-dive)
11. [Appendix: Stats](#appendix-stats)

---

## Section 1 — Intent Data APIs

| Name | Language/Platform | Maintainer | Install / Access | Auth | Rate-limits | Data-coverage notes | Last updated (2026) |
|------|-------------------|------------|------------------|------|-------------|---------------------|---------------------|
| **Bombora Company Surge API** | REST (JSON) | Bombora | Contract + API key via portal | API key (Bearer) | ~1K req/day on standard tier; bulk export via S3 | ~4 500 B2B topics; 5 000+ publisher co-op; US-weighted; weekly surge refresh | Active (v2 2025) |
| **6sense Revenue AI API** | REST (JSON) | 6sense | Contract + OAuth2 client credentials | OAuth2 client_credentials | Tiered by plan; ~100 req/min typical | Predictive intent across web, content, ad, CRM signals; account scoring, persona mapping | Active (v3 2025) |
| **Demandbase ABX API** | REST (JSON) | Demandbase | Contract + API key | API key header `X-Api-Key` | 10 req/sec default; burst headers available | Firmographic + intent combo; account identification, journey stage; global coverage | Active (v2 2025) |
| **TechTarget Priority Engine API** | REST + SFTP feed | TechTarget | Contract; feed or REST endpoint | Bearer token | Pull-based; daily/weekly batch | B2B tech buyer intent from TechTarget content network; high purchase-cycle precision | Active (2025) |
| **Slintel / 6sense Signals API** | REST (JSON) | 6sense (acquired Slintel 2021) | Contract | OAuth2 | Same as 6sense platform tier | Technology adoption signals + job change triggers; merged into 6sense platform | Active under 6sense |
| **G2 Buyer Intent API** | REST (JSON) | G2 | G2 Business plan + API key | API key | 500 req/day on standard plan | Category and product-page intent from G2 marketplace visitors | Active (v2 2025) |
| **TrustRadius Intent API** | REST (JSON) | TrustRadius | Contract + API key | API key | Not published; enterprise tier only | Review-site visitor intent; decision-stage signals; smaller universe than G2 | Active (2025) |
| **ZoomInfo Intent API** | REST (JSON) | ZoomInfo | ZoomInfo license + API key | OAuth2 + JWT | 1 000 req/day base; enterprise higher | Bombora co-op data resold + ZoomInfo proprietary signals; 300M+ profiles | Active (2025) |
| **HG Insights API** | REST (JSON) | HG Insights | Contract; HG Data Platform | API key | Custom SLA per contract | Technology install intelligence; 1 000+ technologies tracked; 30M+ companies | Active (2025) |
| **Aberdeen Strategy (IT Central Station) API** | REST + file feed | Aberdeen / Spiceworks Ziff Davis | Contract only | API key | Batch-oriented; pull feed | Practitioner community intent (Spiceworks IT pros); SMB/mid-market US-heavy | Active (2025) |
| **Triblio (Foundry) Intent API** | REST (JSON) | Foundry (IDG) | Contract | Bearer token | 60 req/min | Publisher-network intent (IDG/CIO/Computerworld); technology and IT-decision topics | Active (2025) |

---

## Section 2 — Visitor-ID / Reverse-IP APIs

| Name | Language/Platform | Maintainer | Install / Access | Auth | Rate-limits | Data-coverage notes | Last updated (2026) |
|------|-------------------|------------|------------------|------|-------------|---------------------|---------------------|
| **Leadfeeder / Dealfront API** | REST (JSON) | Dealfront (Leadfeeder + Echobot merged) | `pip install dealfront` / REST | OAuth2 (Bearer) | 100 req/min; 10K visits/day export | EU-GDPR compliant; 35M+ companies; strong DACH/Nordics coverage | Active (v4 2025) |
| **Albacross API** | REST (JSON) | Albacross | API key via dashboard | `X-Api-Key` header | 200 req/min | European B2B focus; GDPR-native; company-level identification, no PII | Active (2025) |
| **Lead Forensics** | REST (limited) | Lead Forensics | Contract only; REST is supplemental | API key | Very limited — primary delivery is dashboard/webhook | UK-strong; IP-to-company database; no public SDK | Active (2025) |
| **Visitor Queue** | REST (JSON) | Visitor Queue | API key via plan | Bearer token | 500 req/day on Growth plan | North America + UK focus; CRM integrations (Salesforce, HubSpot built-in) | Active (2025) |
| **Clearbit Reveal API v2** | REST (JSON) | HubSpot (acquired Clearbit 2024) | `npm install @clearbit/reveal` | Bearer API key | 100 req/min; see deprecation note | IP → company + firmographics; being migrated into HubSpot Data Enrichment; v1 deprecated | v2 active; migration ongoing 2026 |
| **KickFire API** | REST (JSON) | KickFire (Foundry) | Contract + API key | `X-Key` header | 1 000 req/day standard | B2B IP-to-account; 800M+ B2B IP mappings; strong North America | Active (2025) |
| **VisualVisitor API** | REST (JSON) | VisualVisitor | API key via plan | API key query param | 200 req/day on entry plan | SMB-focused; person-level identification where cookies permit; US-centric | Active (2025) |
| **LeadBoxer API** | REST (JSON) + webhook | LeadBoxer | API key | Bearer token | 1 000 events/day on Starter | EU-based; GDPR; enriches both known and anonymous; email tracking + web ID | Active (2025) |
| **HubSpot Visitors API** | REST (JSON) | HubSpot | HubSpot license; `npm install @hubspot/api-client` | OAuth2 / Private App token | 100 req/10s; 150K req/day | Identifies known contacts from HubSpot CRM; not reverse-IP for unknowns | Active (v3 2026) |

---

## Section 3 — ABM Orchestration APIs

| Name | Language/Platform | Maintainer | Install / Access | Auth | Rate-limits | Data-coverage notes | Last updated (2026) |
|------|-------------------|------------|------------------|------|-------------|---------------------|---------------------|
| **Terminus API** | REST (JSON) | Terminus (Integrate) | Contract + API key | Bearer token | 100 req/min; 10K segment pushes/day | Account-based advertising; CRM sync; Salesforce/HubSpot native connectors | Active (2025) |
| **RollWorks API** | REST (JSON) | RollWorks (NextRoll) | Contract + OAuth2 | OAuth2 client_credentials | 200 req/min | Account lists, ad targeting, intent scoring; LinkedIn + display network reach | Active (v2 2025) |
| **6sense Orchestration API** | REST (JSON) | 6sense | Contract; same credential as intent | OAuth2 | Same tier as platform | Segment push, CRM sync, outreach trigger; unified with intent layer | Active (v3 2025) |
| **Madison Logic API** | REST + webhook | Madison Logic | Contract | API key | 50 req/min; batch file alternative | Multi-channel ABM; content syndication + display + LinkedIn; B2B publisher network | Active (2025) |
| **Demandbase Segments API** | REST (JSON) | Demandbase | Contract + `X-Api-Key` | API key | 10 req/sec | Segment CRUD, account list management; Salesforce/Marketo/HubSpot push | Active (v2 2025) |
| **Folloze API** | REST (JSON) | Folloze | Contract + API key | Bearer token | 100 req/min | Personalized ABM content boards; content analytics per account; Salesforce integration | Active (2025) |
| **PathFactory API** | REST (JSON) | PathFactory (Integrate) | Contract | OAuth2 | 60 req/min | Content intelligence; track account content consumption; content recommendation engine | Active (2025) |
| **Integrate Demand Cloud API** | REST (JSON) | Integrate | Contract | API key | 200 req/min | Cross-channel demand orchestration; lead normalization, routing, deduplication | Active (v3 2025) |
| **Metadata.io API** | REST (JSON) | Metadata.io (Metadata) | Contract + API key | Bearer token | 100 req/min | Autonomous paid advertising for ABM; budget optimization; LinkedIn + Facebook + Google | Active (2025) |
| **Foundry ABM (Triblio) API** | REST (JSON) | Foundry (IDG) | Contract | Bearer token | 60 req/min | Account orchestration across Foundry media + owned channels; content personalization | Active (2025) |

---

## Section 4 — Contact Enrichment APIs

| Name | Language/Platform | Maintainer | Install / Access | Auth | Rate-limits | Data-coverage notes | Last updated (2026) |
|------|-------------------|------------|------------------|------|-------------|---------------------|---------------------|
| **Clearbit Enrichment API** | REST (JSON) | HubSpot | `npm install clearbit` / `pip install clearbit` | Bearer API key | 600 req/min (streaming); 100 req/min (sync); migrating to HubSpot Enrichment | 350M+ contacts; being absorbed into HubSpot Data Enrichment platform (2025-2026) | Maintenance mode 2026 |
| **Clearbit Discovery API** | REST (JSON) | HubSpot | Same as Enrichment | Bearer API key | 600 req/min | Prospect search by firmographic criteria; company + people search | Maintenance mode 2026 |
| **Apollo.io API** | REST (JSON) | Apollo | `pip install python-apollo-io` / REST | API key (header or query) | 4 000 req/day free; 50 req/min; enterprise higher | 275M+ contacts; 73M+ companies; phone + email + LinkedIn; sequences and CRM sync | Active (v1 2026) |
| **ZoomInfo Enrich API** | REST (JSON) | ZoomInfo | ZoomInfo license; REST | OAuth2 + JWT | 1 000 req/day base; enterprise custom | 321M+ contacts; 100M+ companies; direct dials, intent data overlay, tech stack | Active (2026) |
| **Cognism API** | REST (JSON) | Cognism | Contract + API key | Bearer token | 500 req/min on Enterprise | GDPR-compliant phone-verified data; Diamond Data verified mobiles; EMEA-strong | Active (v2 2025) |
| **Lusha API** | REST (JSON) | Lusha | `pip install lusha` / REST | API key | 100 req/day free; 500 req/day paid | 100M+ professionals; B2B direct dials; GDPR compliance for EU data | Active (v2 2025) |
| **Bouncer API** | REST (JSON) | Bouncer | `pip install pybouncer` | API key | 200 req/min | Email verification specialist; 300M+ emails checked; deliverability scoring; catch-all detection | Active (2026) |
| **NeverBounce API** | REST (JSON) | NeverBounce (ZoomInfo) | `pip install neverbounce-sdk` / `npm install neverbounce` | API key | 1M req/hour; 1 000 free credits | 97% accuracy; disposable + role-based + catch-all detection; bulk list processing | Active (2025) |
| **Hunter.io API** | REST (JSON) | Hunter | REST (no official SDK) | API key (query param) | 25 req/month free; 500 on Starter | Domain search + email finder; 95% deliverability claim; confidence score 0-100 | Active (v2 2026) |
| **Dropcontact API** | REST (JSON) | Dropcontact | `pip install dropcontact` | API key | 60 req/min; async for bulk | GDPR-native (EU); enrichment + deduplication + normalization; no stored personal data | Active (2025) |
| **Wiza API** | REST (JSON) | Wiza | REST | API key | 100 req/day free | LinkedIn → email export; Sales Navigator list enrichment; pay-per-lead model | Active (2025) |
| **People Data Labs API** | REST (JSON) | People Data Labs | `pip install peopledatalabs` / `npm install peopledatalabs` | API key | 1 000 req/month free; Enterprise custom | 3 billion data points; 1.5B profiles; person + company + IP enrich + search endpoints | Active (v5 2026) |
| **FullContact API** | REST (JSON) | FullContact | `npm install @fullcontact/client-js` / REST | OAuth2 Bearer | 60 req/min standard | Identity resolution + enrichment; 1B+ profiles; cookie-to-person matching; privacy-safe | Active (v3 2025) |
| **Seamless.AI API** | REST (JSON) | Seamless.AI | Contract + API key | Bearer token | 1 000 lookups/month base | Real-time web scrape + AI verification; phone + email; Chrome extension + API | Active (2025) |

---

## Section 5 — Firmographic / Company-Data APIs

| Name | Language/Platform | Maintainer | Install / Access | Auth | Rate-limits | Data-coverage notes | Last updated (2026) |
|------|-------------------|------------|------------------|------|-------------|---------------------|---------------------|
| **Crunchbase Enterprise API** | REST (JSON) | Crunchbase | Contract + API key | API key (query param) | 200 req/min Enterprise; 10 req/min Basic | Funding rounds, investors, acquisitions; 3M+ companies; startup-heavy; global | Active (v4 2025) |
| **PitchBook API** | REST + file export | Morningstar (PitchBook) | Contract; institutional pricing | API key + client cert | Custom SLA; low req/min, high data depth | PE/VC deals, valuations, cap tables; best-in-class private company financials; US-heavy | Active (2025) |
| **Owler API** | REST (JSON) | Meltwater (Owler) | Owler Pro + API key | Bearer token | 100 req/min | Competitive intelligence; 15M+ companies; news + funding + revenue estimates | Active (2025) |
| **Similarweb Company API** | REST (JSON) | Similarweb | Contract + API key | Bearer token | 100 req/min | Web traffic + digital channel mix per company; tech stack overlay; 100M+ domains | Active (v4 2026) |
| **BuiltWith API** | REST (JSON) | BuiltWith | API key via subscription | API key (query param) | 500 req/month free; 20K on Pro | Technology stack per domain; 72 000+ technologies tracked; 400M+ domains | Active (v19 2025) |
| **HG Insights Platform API** | REST (JSON) | HG Insights | Contract | API key | Custom per contract | Technology install data + intent overlay; 40M+ companies globally; EMEA + APAC good coverage | Active (2025) |
| **Kontur.Fokus API** 🇷🇺 | REST (JSON) | SKB Kontur | Contract + token; `pip install kontur-focus` (unofficial wrapper) | Bearer token (JWT) | 10 req/sec; 10K req/day on standard | ОГРН/ИНН lookup; financial statements, court cases, tender history, director changes; 20M+ RU legal entities | Active (2026) |
| **СПАРК-Интерфакс API** 🇷🇺 | SOAP / REST (XML/JSON) | Interfax Russia | Contract; institutional pricing | Username + password (SOAP WS-Security) or JWT REST | Custom per SLA; heavy batch via SFTP | Most comprehensive RU company data: financials, arbitration, pledges, affiliates; 25M+ entities | Active (2026) |
| **Rusprofile** 🇷🇺 | Unofficial REST wrapper + scraping | Community / Rusprofile.ru | No official API; scraping or 3rd-party wrappers | N/A (scraping) | ToS prohibits scraping; unofficial wrappers exist on GitHub | ЕГРЮЛ mirror with enrichment (directors, founders, financials); convenient but ToS-risky | Community wrappers 2024-2025 |
| **ЕГРЮЛ / ЕГРИП Open Data** 🇷🇺 | REST (JSON) — ФНС API | Federal Tax Service (ФНС России) | Free; `https://egrul.nalog.ru` REST + bulk XML dump | API key via ФНС personal account | 1 req/sec on free tier; bulk dump updated weekly | Official source: company registration, directors, address, charter capital; no financials | Active (weekly refresh 2026) |

---

## Section 6 — LinkedIn Company + People APIs

> **ToS risk notice:** All unofficial LinkedIn APIs violate LinkedIn's User Agreement and Terms of Service (Section 8.2). LinkedIn actively blocks scrapers and has pursued legal action (hiQ Labs v. LinkedIn). Use only for internal tooling with explicit legal review. Proxycurl is the only semi-compliant option via LinkedIn's official data partnerships.

| Name | Language/Platform | Maintainer | Install / Access | Auth | Rate-limits | Data-coverage notes | Last updated (2026) |
|------|-------------------|------------|------------------|------|-------------|---------------------|---------------------|
| **linkedin-api (unofficial Python)** | Python | tomquirk (OSS) | `pip install linkedin-api` | LinkedIn email + password (session cookie) | Highly variable; risk of account ban | Profile, company, search, connections; full LinkedIn data model; **ToS violation — ban risk** | GitHub active 2025; use with caution |
| **Phantombuster LinkedIn Phantoms** | Cloud API (JSON) | Phantombuster | API key via plan | API key + LinkedIn session cookie | 10-50 min execution/day on Starter; higher on paid | Profile scraper, company scraper, Sales Navigator export, connection sender; **ToS-gray zone** | Active (2026) |
| **LinkedIn Sales Navigator CSV Export** | CSV / REST (limited) | LinkedIn (Microsoft) | Sales Navigator Advanced license | LinkedIn OAuth2 | 2 500 exports/month | Account lists, lead lists, search exports; official but limited API surface; most functionality is UI-only | Active (2026) |
| **Nubela Proxycurl API** | REST (JSON) | Nubela | `pip install proxycurl-py` / REST | API key | 300 req/min on Pro; PAYG credits | LinkedIn-compliant data partner; person + company + job + school endpoints; credits-per-call | Active (v2 2026) |

---

## Section 7 — Direct-Mail / Gifting APIs

| Name | Language/Platform | Maintainer | Install / Access | Auth | Rate-limits | Data-coverage notes | Last updated (2026) |
|------|-------------------|------------|------------------|------|-------------|---------------------|---------------------|
| **Sendoso API** | REST (JSON) | Sendoso | Contract + API key | Bearer token | 100 req/min | Gifts, eGifts, direct mail, swag; Salesforce/HubSpot/Outreach triggers; global fulfillment 200+ countries | Active (v2 2025) |
| **Alyce API** | REST (JSON) | Alyce (Sendoso acquired 2023) | Contract (now part of Sendoso platform) | Bearer token | 100 req/min; now unified with Sendoso | AI gift recommendations; recipient choice; being consolidated into Sendoso platform | Merged into Sendoso 2023-2024 |
| **Reachdesk API** | REST (JSON) | Reachdesk | Contract + API key | API key header | 60 req/min | EU/EMEA gifting strength; local warehouses; CRM-triggered sends; GDPR-compliant warehouse ops | Active (2025) |
| **Postal API** | REST (JSON) | Postal.io | Contract + API key | Bearer token | 200 req/min | Open-source core + cloud; physical mail + eGifts + branded swag; Salesforce/HubSpot native | Active (v2 2026) |

---

## Code Snippets

### 1. Bombora Company Surge — pull intent topics for a domain list (Python)

```python
import os, requests

BOMBORA_API_KEY = os.environ["BOMBORA_API_KEY"]
BASE_URL = "https://surge.bombora.com/api/v2"

def get_surge_topics(domains: list[str]) -> dict:
    """Pull weekly Company Surge scores for a list of domains."""
    headers = {"Authorization": f"Bearer {BOMBORA_API_KEY}"}
    payload = {"domains": domains, "topic_ids": []}  # empty = all subscribed topics
    resp = requests.post(f"{BASE_URL}/surge-scores", json=payload, headers=headers)
    resp.raise_for_status()
    return resp.json()  # {domain: [{topic_id, topic_name, score, composite_score}]}

results = get_surge_topics(["acme.com", "competitor.io"])
for domain, topics in results.items():
    hot = [t for t in topics if t["composite_score"] >= 60]
    print(f"{domain}: {len(hot)} hot topics")
```

---

### 2. Clearbit Reveal — IP-to-company lookup (Node.js)

```javascript
const axios = require("axios");

async function revealByIP(ip) {
  const { data } = await axios.get("https://reveal.clearbit.com/v1/companies/find", {
    params: { ip },
    auth: { username: process.env.CLEARBIT_API_KEY, password: "" },
  });
  // data.company: { name, domain, metrics.employees, category.industry }
  return data.company ?? null;
}

// Usage in Express middleware
app.use(async (req, res, next) => {
  const clientIP = req.headers["x-forwarded-for"]?.split(",")[0] ?? req.ip;
  req.visitorCompany = await revealByIP(clientIP).catch(() => null);
  next();
});
```

---

### 3. Kontur.Fokus — ИНН company check (Python)

```python
import os, requests

KONTUR_TOKEN = os.environ["KONTUR_FOKUS_TOKEN"]
BASE_URL = "https://focus-api.kontur.ru/api3"

def check_company_by_inn(inn: str) -> dict:
    """Fetch company status, OGRN, financial risk flags by INN."""
    resp = requests.get(
        f"{BASE_URL}/req",
        params={"inn": inn, "key": KONTUR_TOKEN},
    )
    resp.raise_for_status()
    data = resp.json()
    company = data[0] if data else {}
    return {
        "name": company.get("nameFull"),
        "ogrn": company.get("ogrn"),
        "status": company.get("status", {}).get("dissolved"),
        "risk_factors": company.get("riskFactors", []),
    }
```

---

### 4. 6sense — pull account segment via API (Python)

```python
import os, requests

def get_6sense_token() -> str:
    resp = requests.post(
        "https://api.6sense.com/v3/auth/token",
        json={"client_id": os.environ["6SENSE_CLIENT_ID"],
              "client_secret": os.environ["6SENSE_CLIENT_SECRET"],
              "grant_type": "client_credentials"},
    )
    resp.raise_for_status()
    return resp.json()["access_token"]

def get_accounts_in_segment(segment_id: str) -> list[dict]:
    token = get_6sense_token()
    headers = {"Authorization": f"Bearer {token}"}
    resp = requests.get(
        f"https://api.6sense.com/v3/segments/{segment_id}/accounts",
        headers=headers,
        params={"limit": 100, "offset": 0},
    )
    resp.raise_for_status()
    return resp.json().get("accounts", [])
```

---

### 5. ЕГРЮЛ ФНС — company lookup by ОГРН (Python)

```python
import requests

FNS_BASE = "https://egrul.nalog.ru"

def lookup_by_ogrn(ogrn: str) -> dict:
    """Official ФНС ЕГРЮЛ public search — no API key required."""
    session = requests.Session()
    # Step 1: search
    search_resp = session.post(f"{FNS_BASE}/", data={"query": ogrn, "vyp3CaptchaToken": ""})
    token = search_resp.json().get("t")
    # Step 2: fetch results
    result_resp = session.get(f"{FNS_BASE}/search-result", params={"t": token, "pg": ""})
    rows = result_resp.json().get("rows", [])
    return rows[0] if rows else {}
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Kontur.Fokus — Token Auth and Integration Patterns

Kontur.Fokus is operated by **SKB Kontur** (Екатеринбург) and is the most developer-friendly of the major RU firmographic APIs. Auth uses a static API token passed as `key` query parameter. The API returns a list of company records matching ИНН/ОГРН/name. Key endpoint groups:

- `GET /api3/req?inn={inn}&key={token}` — main company record: status, founders, directors, financial summary flags
- `GET /api3/licenses?ogrn={ogrn}&key={token}` — active/expired licenses
- `GET /api3/arbitration?ogrn={ogrn}&key={token}` — arbitration court cases (plaintiff/defendant role + amount)
- `GET /api3/fns-tenders?inn={inn}&key={token}` — government tender participation (44-ФЗ / 223-ФЗ)

Rate limit is **10 req/sec / 10K req/day** on a standard contract. For bulk INN-list enrichment use a queue with 100ms delay between calls. There is no official Python SDK; the community wrapper `kontur-focus` on PyPI is unofficial and partially maintained. The safer pattern is a thin `requests`-based client with retry logic (403 on rate-limit, 404 on unknown INN).

**Data freshness:** Kontur syncs from ФНС ЕГРЮЛ and ЕГРИП daily; financial data (бухгалтерская отчётность) has 6-12 month lag depending on submission schedule. **Not intent data** — use as qualification/disqualification layer on inbound leads or ICP scoring.

### СПАРК-Интерфакс — Integration Patterns

СПАРК (Система Профессионального Анализа Рынков и Компаний) by **Interfax Russia** is the premium enterprise tier. The API supports both SOAP (legacy) and REST (JSON, newer). Enterprise contracts include an SFTP bulk export channel that delivers compressed XML snapshots of the full entity database nightly.

- REST base: `https://spark-interfax.ru/api/` (token in `Authorization: Bearer`)
- SOAP WSDL: `https://spark-interfax.ru/Services/CompanyService.asmx?wsdl` (WS-Security UsernameToken)
- Key data: financial statements (5-year РСБУ), arbitration, pledges (реестр залогов), affiliates graph, beneficiary ownership, sanctions flags

For a marketing program the most valuable endpoint is the **event stream** (changes to status, director, address, charter) which СПАРК exposes as a delta feed — subscribe once, poll daily for company change events. This maps to "trigger-based outreach": company registered new director → SDR touchpoint.

**Pricing:** СПАРК is 3-10x more expensive than Kontur.Fokus but has deeper financial and ownership-graph data. Most mid-market RU GTM teams use Kontur as primary and СПАРК only for due-diligence-tier accounts.

### Rusprofile — Scraping ToS Risk

Rusprofile.ru is a convenient ЕГРЮЛ mirror with a cleaner web UI and derived metrics (revenue estimates, employee counts from tax declarations). It has **no official API**. GitHub contains multiple Python scraping wrappers (e.g., `rusprofile-api`, `rusprofile-parser`), but Rusprofile's ToS explicitly prohibits automated scraping and data resale. The site implements IP rate limiting and JS challenge pages. **Production use risk:** cease-and-desist; IP blocks; no SLA.

Recommended alternative: use the **official ФНС ЕГРЮЛ API** (free, no scraping) for base registration data, then augment with Kontur.Fokus for enrichment.

### ЕГРЮЛ Open Data Endpoints

ФНС provides three access modes:
1. **Web search** at `egrul.nalog.ru` — session-token-based REST, no API key, rate-limited to ~1 req/sec per IP
2. **Open bulk dumps** at `https://ofdata.ru/open-data/download/egrul.json.zip` (community mirror) — weekly full-database ZIP, ~15GB compressed; fields: ОГРН, ИНН, full name, address, director, registration date, dissolution status
3. **Государственный сервис** `https://api.nalog.ru` — requires ФНС personal account (физлицо or юрлицо) + СМЭВ certificate for high-volume programmatic access

For a marketing enrichment pipeline, the **bulk dump approach** (mode 2) is most practical: download weekly, load into PostgreSQL, join on ИНН against your CRM. Zero cost, no rate limits, full ЕГРЮЛ coverage.

---

## 🌍 Global-Market Code Deep-Dive

### Bombora Data Freshness and Surge Score Interpretation

Bombora's Company Surge scores are **weekly aggregations** — the API does not deliver real-time signals. A composite score ≥ 60 (on a 0-100 scale) is Bombora's recommended threshold for "surging" accounts. The underlying co-op data comes from ~5 000 publisher sites; topics are mapped by a taxonomy of ~4 500 categories. Key integration gotcha: the API returns `topic_id` integers, not human-readable names — maintain a local topic taxonomy table refreshed monthly. Bombora provides a bulk topic manifest at `GET /api/v2/topics`.

**Data gaps:** Asia-Pacific and European coverage is thin vs. North America. For EU ABM programs, supplement Bombora with local publisher-network intent sources (Foundry/IDG for EMEA tech, Madison Logic for mid-market).

### 6sense Rate Limits and Segment Pull Patterns

6sense's OAuth2 token expires every 3 600 seconds (1 hour). The recommended pattern is a singleton token manager with proactive refresh at T-60s. Segment endpoints support `limit` + `offset` pagination; max `limit` is 100 per call. For accounts > 10K, use the async export endpoint (`POST /v3/segments/{id}/export`) which delivers a job ID, then poll `GET /v3/exports/{job_id}` until `status: complete` and download from the S3 presigned URL.

### Clearbit Deprecation Timeline

After HubSpot's 2024 acquisition of Clearbit, the standalone Clearbit API is in a managed sunset:
- **Clearbit Enrichment v2** — functional through at least Q4 2026 per HubSpot communications, but new signups are being redirected to HubSpot Data Enrichment
- **Clearbit Reveal** — reverse-IP product will be sunset and replaced by HubSpot's native company identification features (available only to HubSpot customers)
- **Migration path:** Use People Data Labs or Apollo.io as enrichment replacement; use Dealfront/Leadfeeder or KickFire as Reveal replacement for non-HubSpot stacks

Existing API keys remain functional but rate limits are no longer being increased. Plan migration before Q4 2026.

### ZoomInfo API Tiers

ZoomInfo exposes intent data (via Bombora partnership) only on **Professional+ tiers**. The base "SalesOS" API gives contact/company enrichment but not intent signals. The API uses JWT-based auth with a 1-hour access token (same pattern as 6sense). Key gotcha: ZoomInfo's `enrich` endpoint enforces **match confidence thresholds** — below 85% confidence the record is returned empty rather than returning a low-confidence match. Tune `matchCompanyInput` parameters (domain + company name + country) to maximize hit rate.

### LinkedIn Unofficial API ToS Risk

LinkedIn's Terms of Service (Section 8.2) explicitly prohibit: automated access, scraping, use of bots or crawlers, and use of unofficial APIs. LinkedIn has:
- Filed and won injunctions against scraping services (hiQ Labs v. LinkedIn, 9th Circuit 2022; remanded 2023)
- Rate-limited and blocked datacenter IP ranges aggressively
- Added bot-detection that flags unusual session patterns

For production ABM data pipelines: **use Proxycurl** (Nubela) as the only commercially viable LinkedIn data option — they operate under a data partnership agreement with LinkedIn and provide indemnification language. For Sales Navigator exports, use the official CSV export or HubSpot/Salesforce native integration. Any solution using `linkedin-api` Python library or Phantombuster session-cookie scraping carries material legal risk at scale.

---

## Appendix: Stats

| Metric | Count |
|--------|-------|
| Total API / library entries | **55** |
| Section 1 — Intent Data APIs | 11 |
| Section 2 — Visitor-ID / Reverse-IP APIs | 9 |
| Section 3 — ABM Orchestration APIs | 10 |
| Section 4 — Contact Enrichment APIs | 14 |
| Section 5 — Firmographic / Company-Data APIs | 10 |
| Section 6 — LinkedIn Company + People APIs | 4 |
| Section 7 — Direct-Mail / Gifting APIs | 4 |
| Code snippets | 5 |
| Entries with Auth documented | 55 / 55 (100%) |
| Entries with Rate-limits documented | 55 / 55 (100%) |
| RU-market specific entries (🇷🇺) | 4 (Kontur.Fokus, СПАРК, Rusprofile, ЕГРЮЛ) |
| Entries flagged for ToS risk | 3 (linkedin-api, Phantombuster, Rusprofile) |
| Entries flagged for deprecation/migration | 2 (Clearbit Reveal, Clearbit Enrichment) |

---

*Sources consulted: Bombora Developer Docs (surge.bombora.com), 6sense API Reference (api.6sense.com), Demandbase Developer Portal, TechTarget Priority Engine documentation, G2 Partner API docs, ZoomInfo Developer Hub, HG Insights API guide, Clearbit Developer Reference (clearbit.com/docs), HubSpot Acquisition notes 2024, Apollo.io API v1 docs (apolloio.github.io), People Data Labs API v5, Cognism API docs, Proxycurl docs (nubela.co), Dealfront/Leadfeeder Developer API, Albacross API reference, KickFire API guide, ФНС ЕГРЮЛ open data portal (egrul.nalog.ru), Kontur Fokus API documentation (focus-api.kontur.ru), СПАРК-Интерфакс technical specifications, LinkedIn User Agreement (Section 8.2), hiQ Labs v. LinkedIn 9th Circuit opinions, Sendoso API docs, Postal.io API docs, Reachdesk API guide, BuiltWith API v19, Crunchbase Data API v4, Similarweb Developer API v4, ofdata.ru ЕГРЮЛ mirror*
