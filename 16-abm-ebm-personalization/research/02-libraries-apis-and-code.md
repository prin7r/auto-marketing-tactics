# ABM / EBM / Personalization — Libraries, APIs & Code Resources (Wave 02)

> Category: `16-abm-ebm-personalization` | Wave 02
> Research date: April 2026

---

## Overview

ABM platform APIs form the identity and activation layer of modern B2B marketing stacks: they ingest first-party and intent signals (6sense, Demandbase, Terminus), resolve anonymous traffic to known accounts, and push segments downstream to ad networks, CRM, and content surfaces. The API surface is roughly three tiers — **segment intelligence** (who is in-market), **engagement tracking** (what they do on your properties), and **activation** (firing ads, routing leads, surfacing personalization). Because account resolution and scoring pipelines involve tens of thousands of firmographic records, every production ABM integration must plan for pagination, exponential-backoff retry, and webhook-driven consumption rather than polling.

Experimentation SDKs split into two clearly distinct families: **web A/B testing** platforms (Optimizely Web, VWO, AB Tasty, Convert) that operate via JavaScript tag injection and visual-editor rule sets, and **feature-flag / server-side experimentation** platforms (LaunchDarkly, Statsig, GrowthBook, Eppo, Split.io) that expose polyglot SDKs for Python, Node, Go, Java, Ruby, and mobile. The second family is where most 2024-2026 investment is landing — Google Optimize sunset in September 2023 forced migration toward GrowthBook (OSS) and Statsig as the primary successors. Personalization APIs sit at the intersection of both: they consume identified-segment context (from CDP / ABM) and execute content-swap or recommendation logic at the edge or on the server, with Dynamic Yield, Mutiny, Ninetailed, and Adobe Target being the principal players.

---

## Section 1 — ABM Platform APIs

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated |
|---|---|---|---|---|---|---|---|
| **6sense Revenue AI API** | REST (Python/Node clients) | 6sense | `https://api.6sense.com/v3/` | API-key header `X-Apikey` | 10 req/s per endpoint; 50 k/day default | Account segment pull, intent scoring, predictive stage | 2026 (v3 GA) |
| **Demandbase ABX API — Segments** | REST | Demandbase | `https://api.demandbase.com/api/v2/segments` | OAuth 2.0 client-credentials | 1 000 req/hr per app | List/read account segments, membership sync | 2026 |
| **Demandbase ABX API — Engagement** | REST | Demandbase | `https://api.demandbase.com/api/v2/engagement` | OAuth 2.0 | 1 000 req/hr | Page-view + advertising engagement stream per account | 2026 |
| **Terminus API** | REST | Terminus (Integrate) | `https://api.terminus.io/v2/` | Bearer token (API-key exchange) | 500 req/min | Audience creation, ad campaign management, engagement scoring | 2025 |
| **RollWorks API** | REST | RollWorks (NextRoll) | `https://api.rollworks.com/v1/` | API-key + OAuth 2.0 | 200 req/min | Account lists, audience targeting, attribution | 2026 |
| **Madison Logic Activate API** | REST | Madison Logic | `https://api.madisonlogic.com/` | API-key | 100 req/min | Activate intent-driven content programs, lead reporting | 2025 |
| **HubSpot ABM (Breeze / Target Accounts)** | REST + Node.js/Python SDKs | HubSpot | `npm install @hubspot/api-client` | OAuth 2.0 / private-app token | 110 req/10 s (burst) | Target-account list management, ICP scoring, deal attribution | 2026 |
| **Salesforce Account Engagement (Pardot) REST** | REST v5 | Salesforce | `https://{pi.pardot.com}/api/v5/` | OAuth 2.0 (Connected App) | 25 000 req/day | Prospect import/update, engagement history, scoring | 2026 |
| **Marketo ABM REST** | REST v1 | Adobe/Marketo | `https://{munchkin}.mktorest.com/rest/v1/` | OAuth 2.0 client-credentials | 50 k calls/day | Named-account CRUD, ABM list sync, activity stream | 2026 |
| **Folloze API** | REST | Folloze | `https://api.folloze.com/v1/` | API-key | 60 req/min | Personalized board analytics, visitor-segment mapping | 2025 |
| **PathFactory API** | REST | PathFactory | `https://app.pathfactory.com/api/v1/` | API-key | 100 req/min | Content journey data, engagement scores per account | 2025 |
| **LinkedIn Sales Navigator + Matched Audiences API** | REST | LinkedIn | `https://api.linkedin.com/v2/` | OAuth 2.0 (3-legged) | 100 req/day (Matched Audiences); 500/day (Insights) | Audience upload, account/contact targeting, engagement insights | 2026 |
| **Influ2 API** | REST | Influ2 | `https://app.influ2.com/api/v2/` | API-key | 200 req/min | Person-based ad targeting, contact-level engagement | 2025 |
| **Mutiny API (account-level)** | REST | Mutiny HQ | `https://api.mutinyhq.com/v2/` | Bearer (API-key) | 500 req/min | Account segment create/read, personalization trigger, analytics | 2026 |
| **LeanData Revenue Orchestration API** | REST | LeanData | `https://app.leandata.com/api/v1/` | API-key | 300 req/min | Lead routing rules, matched-account CRUD, waterfall config | 2025 |

---

## Section 2 — Experimentation / A/B Testing APIs + SDKs

> Note: Google Optimize was sunset September 30 2023. Primary successors: **GrowthBook** (OSS, self-hosted), **Statsig** (SaaS + OSS self-host), **PostHog** (OSS).

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|---|---|---|---|---|---|---|
| **Optimizely Web REST API** | REST | Optimizely | `https://api.optimizely.com/v2/` | Bearer token (personal/service token) | 400 req/hr | Experiment CRUD, results read, audience management | 2026 |
| **Optimizely Feature Experimentation SDK — Python** | Python | Optimizely | `pip install optimizely-sdk` | SDK-key init | No per-call limit (local decision) | Feature flags, A/B experiments server-side | 2026 |
| **Optimizely Feature Experimentation SDK — Node.js** | Node.js/TypeScript | Optimizely | `npm install @optimizely/optimizely-sdk` | SDK-key init | No per-call limit (local) | Feature flags server-side | 2026 |
| **Optimizely Feature Experimentation SDK — Go** | Go | Optimizely | `go get github.com/optimizely/go-sdk` | SDK-key init | No per-call limit (local) | Feature flags, multi-armed bandit | 2026 |
| **VWO API** | REST | Wingify/VWO | `https://app.vwo.com/api/v2/` | API-key | 10 req/s | Campaign CRUD, heatmaps, session data export | 2026 |
| **AB Tasty API** | REST | AB Tasty | `https://api.abtasty.com/` | API-key + OAuth 2.0 | 100 req/min | Campaign management, variation stats | 2025 |
| **Kameleoon REST API** | REST | Kameleoon | `https://api.kameleoon.com/` | OAuth 2.0 client-credentials | 600 req/min | Experiment create/read, feature flag management | 2026 |
| **Convert.com API** | REST | Convert | `https://api.convert.com/api/v2/` | API-key | 200 req/hr | Experiment CRUD, report data, goal management | 2025 |
| **Adobe Target Admin API** | REST | Adobe | `https://{tenant}.tt.omtrdc.net/admin/rest/v1/` | IMS Bearer (JWT exchange) | 1 000 req/hr | Activity CRUD, audience management, offer library | 2026 |
| **Adobe Target Delivery API (mbox)** | REST | Adobe | `https://{tenant}.tt.omtrdc.net/rest/v1/delivery` | Tenant mbox key | No hard limit (CDN-fronted) | Server-side delivery, mbox3rdPartyId targeting | 2026 |
| **Statsig Console API** | REST | Statsig | `https://statsigapi.net/console/v1/` | STATSIG-API-KEY header | 1 000 req/min | Gate/experiment CRUD, log event query | 2026 |
| **Statsig Server SDK — Python** | Python | Statsig | `pip install statsig` | Secret-key init | In-process (no per-call limit) | Server gate checks, dynamic configs, experiments | 2026 |
| **Statsig Server SDK — Node.js** | Node.js/TypeScript | Statsig | `npm install statsig-node` | Secret-key init | In-process | Server gate, experiment assignment | 2026 |
| **LaunchDarkly REST API** | REST | LaunchDarkly | `https://app.launchdarkly.com/api/v2/` | API-key header `Authorization` | 100 req/s | Flag CRUD, segment management, approval workflows | 2026 |
| **LaunchDarkly Server SDK — Python** | Python | LaunchDarkly | `pip install launchdarkly-server-sdk` | SDK-key init | In-process | Flag evaluation, variation, custom attributes | 2026 |
| **LaunchDarkly Server SDK — Node.js** | Node.js/TypeScript | LaunchDarkly | `npm install @launchdarkly/node-server-sdk` | SDK-key init | In-process | Server-side flag evaluation | 2026 |
| **Split.io REST API** | REST | Split (Harness) | `https://api.split.io/internal/api/v2/` | Admin API-key | 100 req/min | Split/treatment CRUD, workspace management | 2025 |
| **Eppo Experiment Analysis API** | REST | Eppo | `https://eppo.cloud/api/v1/` | API-key | 300 req/hr | Metric read, experiment results, flag list | 2026 |
| **GrowthBook REST API (OSS)** | REST | GrowthBook (OSS) | Self-hosted: `http://localhost:3100/api/v1/` | Bearer (personal access token) | Configurable (self-host) | Feature flag CRUD, experiment read, SDK connection | 2026 |
| **GrowthBook SDK — Python** | Python | GrowthBook | `pip install growthbook` | Client-key or no-auth (OSS) | In-process | Feature eval, A/B experiment assignment | 2026 |
| **GrowthBook SDK — Node.js** | Node.js/TypeScript | GrowthBook | `npm install @growthbook/growthbook` | Client-key | In-process | Feature flag eval, experiment assignment | 2026 |
| **PostHog Experiments API** | REST | PostHog (OSS) | `https://app.posthog.com/api/projects/{id}/experiments/` | API-key | 480 req/min | Experiment CRUD, feature flag variants, metric stats | 2026 |
| **Amplitude Experiment SDK — Node.js** | Node.js | Amplitude | `npm install @amplitude/experiment-node-server` | Deployment API-key | In-process (periodic flag sync) | Server-side flag/variant eval | 2026 |
| **Mixpanel Experiments (via Cohorts + Flags)** | REST | Mixpanel | `https://mixpanel.com/api/app/` | Service account OAuth | 2 000 req/hr | Cohort-based experiment targeting, event analysis | 2026 |

---

## Section 3 — Personalization APIs

| Name | Language/Platform | Maintainer | Install / Base URL | Auth | Rate-limits | Use-case | Last updated |
|---|---|---|---|---|---|---|---|
| **Mutiny Personalization API** | REST | Mutiny HQ | `https://api.mutinyhq.com/v2/personalization` | Bearer API-key | 500 req/min | Rule-based page content swap by account segment | 2026 |
| **Dynamic Yield Experience API** | REST | Dynamic Yield (Mastercard) | `https://dy.us1.api.dynamicyield.com/v2/` | API-key + site-ID | 1 000 req/min | Campaign choose/report, recommendation serve | 2026 |
| **HubSpot Smart Content API** | REST | HubSpot | `https://api.hubapi.com/cms/v3/` | OAuth 2.0 / private-app | 110 req/10 s | Smart-content rule CRUD, personalization token fetch | 2026 |
| **Adobe Target Delivery API** | REST | Adobe | `https://{tenant}.tt.omtrdc.net/rest/v1/delivery` | Tenant client-code | CDN-fronted, no hard cap | Offer/experience deliver by mbox3rdPartyId or visitor API | 2026 |
| **Bloomreach Engagement API** | REST | Bloomreach | `https://api.exponea.com/` | Basic auth (API-key + secret) | 200 req/s | Customer attribute write, segment read, email/SMS trigger | 2026 |
| **Salesforce Interaction Studio (Marketing Cloud Personalization) API** | REST | Salesforce | `https://{dataset}.evergage.com/api/v2/` | OAuth 2.0 | 600 req/min | Real-time segment membership, campaign stat, user event | 2026 |
| **Segment Personas (Twilio Segment) API** | REST | Twilio Segment | `https://profiles.segment.com/v1/spaces/{id}/collections/users/profiles/` | Token (base64 write-key) | 100 req/s | Trait/audience read per user, identity resolution | 2026 |
| **Intellimize API** | REST | Intellimize | `https://api.intellimize.co/v1/` | API-key | 200 req/min | Variation serve, personalization rule, ML-based winner selection | 2025 |
| **Uberflip API** | REST | Uberflip | `https://v2.uberflip.com/api/` | API-key (Bearer) | 120 req/min | Content hub personalization, stream management, CTA inject | 2025 |
| **Ninetailed API (Contentful-native)** | REST + JS SDK | Ninetailed | `https://experience.ninetailed.co/v2/` | API-key | 400 req/min | Audience-based experience deliver, Contentful entry variant | 2026 |
| **Algolia Recommend API** | REST + SDKs | Algolia | `npm install algoliasearch` | App-ID + API-key | 1 000 req/s (index-scoped) | Related items, bought-together, trending recommendation | 2026 |
| **Nosto API** | REST + JS tag | Nosto | `https://connect.nosto.com/` | API-token | 500 req/min | E-commerce personalization, cross-sell, segment override | 2025 |
| **Monetate API** | REST | Monetate (Kibo) | `https://api.monetate.net/api/engine/v1/` | API-key | 600 req/min | Context decide — multi-touch experience for e-com | 2025 |
| **Barilliance Personalization API** | REST | Barilliance | `https://api.barilliance.com/v1/` | API-key | 300 req/min | Real-time product recommendations, cart-abandonment triggers | 2025 |
| **Rebuy Personalization API (Shopify)** | REST | Rebuy | `https://rebuyengine.com/api/v1/` | API-key | 200 req/min | Smart cart, post-purchase upsell, dynamic product widgets | 2026 |
| **Fresh Relevance API** | REST | Fresh Relevance | `https://admin.freshrelevance.com/api/v1/` | API-key | 100 req/min | Real-time trigger emails, web personalization rules | 2025 |

---

## Section 4 — Client-Side Personalization SDKs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|---|---|---|---|---|---|---|
| **Optimizely Web JS SDK (browser)** | JavaScript/TypeScript (browser) | Optimizely | CDN snippet or `npm install @optimizely/js-web-sdk` | SDK-key (datafile URL) | Browser-local, no per-call limit | DOM-level A/B test variation, redirect experiments | 2026 |
| **Dynamic Yield JS SDK** | JavaScript (browser) | Dynamic Yield | CDN `cdn.dynamicyield.com/api` | Site-ID in script tag | CDN-fronted | Recommendation widget, campaign serve client-side | 2026 |
| **Adobe Target at.js v2** | JavaScript (browser) | Adobe | CDN or `npm install at.js` | mbox / client-code | No hard limit (CDN) | Flicker-free offer delivery, SPA page-load hooks | 2026 |
| **Ninetailed JS SDK** | JavaScript/TypeScript | Ninetailed | `npm install @ninetailed/experience.js` | API-key init | Browser-local | Audience resolve + content variant swap (Contentful, Next.js) | 2026 |
| **LaunchDarkly Client JS SDK** | JavaScript/TypeScript (browser) | LaunchDarkly | `npm install launchdarkly-js-client-sdk` | Client-side SDK-key | In-process streaming | Browser flag evaluation, real-time flag updates via SSE | 2026 |
| **Statsig Client SDK — JS** | JavaScript/TypeScript (browser) | Statsig | `npm install statsig-js` | Client-key init | In-process | Browser gate/experiment check, log exposure events | 2026 |
| **VWO JS SDK (SmartCode)** | JavaScript (browser) | Wingify | CDN async snippet | Account-ID in snippet | CDN-fronted | A/B + multivariate tests, heatmaps, session recordings | 2026 |
| **GrowthBook JS SDK** | JavaScript/TypeScript (browser + Node) | GrowthBook | `npm install @growthbook/growthbook` | Client-key or no-auth | In-process | Feature flags + experiments, self-hosted datafile eval | 2026 |

---

## Section 5 — Feature-Flag OSS

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|---|---|---|---|---|---|---|
| **GrowthBook** | TypeScript (server) + polyglot SDKs | GrowthBook (OSS, MIT) | `docker pull growthbook/growthbook` | Personal access token (self-hosted) | Self-configured | Full OSS A/B + feature-flag platform; Google Optimize successor | 2026 |
| **Flagsmith** | Python/Node/Go/Java/Ruby/PHP SDKs | Flagsmith (OSS, BSD) | `docker pull flagsmith/flagsmith` or SaaS | API-key (env-scoped) | SaaS: 50 k MAU free; self-host: unlimited | Feature flags with remote config, segments, analytics | 2026 |
| **Unleash** | Node.js + Java/Go/Python SDKs | Unleash (OSS, Apache 2.0) | `docker pull unleashorg/unleash-server` | API-token (server + client) | Self-host unlimited; Cloud: tier-based | Enterprise-grade flag management, gradual rollouts, strategies | 2026 |
| **Flagr** | REST (Go binary) | Checkr (OSS, Apache 2.0) | `docker pull checkr/flagr` | Optional API-key | Self-host unlimited | Lightweight single-binary flag + A/B; embedded in Go services | 2024 (maintained) |
| **ConfigCat** | REST + 10+ SDKs (Node/Python/Go/Java) | ConfigCat (freemium) | `npm install configcat-node` or SaaS | SDK-key per environment | Free: 10 flags, 1 env; paid from $8/mo | Config + feature flags with targeting rules, auto-pull | 2026 |

---

## Section 6 — CDP/Data-Layer Plumbing for Activation

| Name | Language/Platform | Maintainer | Install / Docs | Auth | Rate-limits | Use-case | Last updated |
|---|---|---|---|---|---|---|---|
| **Segment Source/Destination SDK** | Node.js/Python/Go/Java | Twilio Segment | `npm install @segment/analytics-node` | Write-key (source) | 1 000 events/s per source | Collect user events → route to ABM/personalization destinations | 2026 |
| **RudderStack SDK + Reverse-ETL** | Node.js/Python + REST | RudderStack (OSS) | `npm install @rudderstack/analytics-js` | Write-key | Self-host unlimited; cloud tier-based | CDP event pipeline → Mutiny, Dynamic Yield, HubSpot | 2026 |
| **Tealium AudienceStream API** | REST | Tealium | `https://platform.tealiumiq.com/audiencestream/v3/` | OAuth 2.0 | 500 req/min | Audience publish → ad platforms, ABM tools, CRM | 2025 |
| **Census Reverse-ETL → Mutiny** | REST + dbt-native | Census | `https://api.getcensus.com/api/v1/` | Bearer API-key | 200 req/min | Sync warehouse segments → Mutiny/DY/HubSpot target accounts | 2026 |
| **Hightouch Reverse-ETL → Dynamic Yield** | REST | Hightouch | `https://api.hightouch.io/api/v1/` | API-key | 300 req/min | Model-driven sync from data warehouse → personalization APIs | 2026 |
| **Treasure Data Workflow + Audience API** | REST | Treasure Data (Arm) | `https://{region}.api.treasuredata.com/v3/` | TD-API-KEY header | 1 000 req/min | Audience segment API → activation to ABM/ad platforms | 2025 |

---

## Section 7 — OSS Experimentation Helpers

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits | Use-case | Last updated |
|---|---|---|---|---|---|---|---|
| **CUPED Variance Reduction (cuped)** | Python | Ronny Kohavi / community | `pip install cuped` | None (local lib) | N/A | Covariately adjusted pre-experiment data to reduce variance in A/B results | 2024 |
| **Multi-Armed Bandit — mab2rec** | Python | Booking.com (OSS, Apache 2.0) | `pip install mab2rec` | None | N/A | Contextual bandit for recommendation experiments; Thompson/UCB policies | 2024 |
| **Bayesian A/B Testing — bayesian-testing** | Python | Community (OSS) | `pip install bayesian-testing` | None | N/A | Bayesian significance, probability-to-be-best, expected loss | 2024 |
| **MLflow Experiment Tracking** | Python + REST | Databricks/LF (OSS) | `pip install mlflow` | Optional tracking-server auth | Self-host unlimited | Experiment run logging, metric comparison, model registry | 2026 |
| **Ax Platform (Meta Bayesian Optimization)** | Python | Meta (OSS, MIT) | `pip install ax-platform` | None | N/A | Adaptive experimentation, Bayesian optimization, bandit search | 2026 |
| **Evan Miller's A/B test calculators (abtest)** | Python | Community | `pip install abtest` | None | N/A | Chi-squared, Z-test, sample-size calculator for A/B | 2024 |

---

## Code Snippets

### 1 — 6sense Segment Pull (Python)

```python
import os, requests

headers = {"X-Apikey": os.environ["SIXSENSE_API_KEY"]}
resp = requests.get(
    "https://api.6sense.com/v3/segments",
    headers=headers,
    params={"limit": 100, "offset": 0},
)
resp.raise_for_status()
for seg in resp.json().get("segments", []):
    print(seg["id"], seg["name"], seg["account_count"])
```

---

### 2 — Optimizely decide-variation with event (JS / Node)

```js
const { createInstance } = require("@optimizely/optimizely-sdk");

const optimizely = createInstance({ sdkKey: process.env.OPTIMIZELY_SDK_KEY });
await optimizely.onReady();

const user = optimizely.createUserContext("user-42", { plan: "enterprise" });
const decision = user.decide("checkout_flow_v2");

console.log("Variation:", decision.variationKey);   // "control" | "single_page"
user.trackEvent("purchase_completed", { revenue: 4900 });
```

---

### 3 — Statsig server-side check_gate (Python)

```python
import statsig, os

statsig.initialize(os.environ["STATSIG_SERVER_KEY"])

user = statsig.StatsigUser(user_id="user-99", custom={"company_size": "enterprise"})

if statsig.check_gate(user, "new_pricing_page"):
    show_new_pricing()
else:
    show_old_pricing()

statsig.shutdown()
```

---

### 4 — GrowthBook feature eval (Node.js)

```js
const { GrowthBook } = require("@growthbook/growthbook");

const gb = new GrowthBook({
  apiHost: "http://localhost:3100",
  clientKey: process.env.GROWTHBOOK_CLIENT_KEY,
  attributes: { accountId: "acme-corp", tier: "enterprise" },
});
await gb.loadFeatures();

const cta = gb.getFeatureValue("homepage_cta_text", "Request Demo");
console.log("CTA:", cta);   // "Book a Call" or "Request Demo"
gb.destroy();
```

---

### 5 — HubSpot Target Account add (Python)

```python
import os, hubspot
from hubspot.crm.companies import SimplePublicObjectInput

hs = hubspot.Client.create(access_token=os.environ["HUBSPOT_TOKEN"])

props = SimplePublicObjectInput(properties={
    "is_target_account": "true",
    "hs_ideal_customer_profile": "tier_1",
})
hs.crm.companies.basic_api.update(
    company_id="12345678",
    simple_public_object_input=props,
)
print("Target account flagged")
```

---

## Russian-Market Code Deep-Dive

### GrowthBook Self-Host for RU Data Residency

GrowthBook ships as a single Docker image (`growthbook/growthbook`) with no external data egress by default. For RU-data-residency requirements under 149-FZ:

- Run on a server located in Russia (Selectel, Timeweb Cloud, Yandex Cloud);
- Set `DISABLE_TELEMETRY=1` in the container env;
- Use the built-in MongoDB storage (GrowthBook ships with embedded Mongo or accepts an external `MONGODB_URI`);
- SDK payload (`/api/features/{clientKey}`) stays on your server — no Cloudflare or US CDN involved;
- Rate-limit the `/api/features/` endpoint at the Nginx/Caddy proxy layer (e.g. `limit_req_zone` 20 req/s) to prevent scraping.

Self-host cost: $0. Docker image ~800 MB. Needs ~512 MB RAM for the web app + Mongo.

---

### Mindbox Experiments API

Mindbox is a Russian CDP/marketing-automation platform used by X5, Lamoda, Sbermarket. It exposes a REST API for operations and event tracking:

- **Base URL:** `https://api.mindbox.ru/v3/`
- **Auth:** `Mindbox secretKey="<key>"` header
- **Rate-limit:** 500 req/s per account
- **Experiments relevance:** Mindbox "Сегменты" + "Операции" can be used to build manual A/B splits — route customers to segment A/B in the `operation` call, then measure conversion in the dashboard.

```python
import os, requests

payload = {
    "customer": {"email": "user@example.ru"},
    "deviceUUID": "abc-123",
}
headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Accept": "application/json",
    "Authorization": f'Mindbox secretKey="{os.environ["MINDBOX_SECRET_KEY"]}"',
}
resp = requests.post(
    "https://api.mindbox.ru/v3/operations/sync"
    "?endpointId=website&operation=AuthorizeCustomer",
    json=payload,
    headers=headers,
)
print(resp.json()["customer"]["processingStatus"])
```

---

### Flocktory Trigger API

Flocktory (ru-focused loyalty + triggered-communication platform) provides a JS event API and a server-side REST API for trigger control:

- **Auth:** `api_key` query param
- **Rate-limit:** 200 req/min
- Fire a trigger on server: `POST https://api.flocktory.com/v2/trigger/{trigger_id}/fire` with `{"user_email":"...", "params":{...}}`
- Useful for cart-abandonment and post-purchase personalization flows targeted at RU e-com.

---

### Yandex Metrica Experiments (Goal Config API)

Yandex Metrica does not have a native client-side A/B testing engine comparable to Google Optimize. The recommended pattern for RU teams:

1. Use **GrowthBook** (self-hosted) or **Statsig OSS** for variant assignment;
2. Push a custom event to Metrica JS tag: `ym(COUNTER_ID, 'reachGoal', 'experiment_assigned', {variant: 'B'})`;
3. Configure a Metrica **Goal** via the API: `POST https://api-metrika.yandex.net/management/v1/counter/{id}/goals` with `{"goal":{"name":"exp_assigned","type":"action",...}}`. Auth: OAuth 2.0 Yandex account token, rate 5 req/s.

This gives segment-by-variant conversion funnels inside Metrica without exporting data outside RU infrastructure.

---

## Global-Market Code Deep-Dive

### 6sense Revenue AI Auth Tiers

6sense offers three API tiers:
- **Standard (v2):** Basic company + person enrichment. API-key only. 10 req/s.
- **Advanced (v3):** Intent segments, predictive scoring, in-market stage. Requires v3 contract add-on. Same API-key mechanism but higher quota (50 k/day vs 10 k/day).
- **Revenue AI for Sales (v3 + seats):** Sales Navigator-like features. Needs seat-level OAuth for user-scoped calls in addition to the service API-key.

Best practice: store the API-key in a secrets manager, rotate quarterly, use a dedicated service account, and consume via webhook push (6sense Segment Webhooks) instead of polling to stay within rate budgets.

---

### Optimizely Web vs Feature Experimentation Licensing

| Dimension | Web Experimentation | Feature Experimentation |
|---|---|---|
| Target | Marketing/growth teams, no-code | Engineering teams |
| Execution | Browser JS tag (at.js style) | Server-side + mobile SDKs |
| Pricing model | Pageview/MAV-based | Events-based (decisions + conversions) |
| Self-serve datafile | No (CDN-hosted) | Yes (polling or SSE streaming) |
| Free tier | No | Yes (via Rollouts free plan) |
| Migration path from Google Optimize | Yes (visual editor parity) | Partial (no visual editor) |

For engineering-owned experiments, **Feature Experimentation** (SDKs) is the correct product; for marketing-owned DOM tests, **Web Experimentation** is the fit.

---

### Statsig OSS Self-Host Cost

Statsig open-sourced its core in 2024 (`statsig-io/statsig-server-core`, Apache 2.0). Self-host options:

- **statsig-server-core** (Rust): evaluates gates/experiments locally; requires a Redis or Postgres backend for log draining. ~50 MB binary.
- **No UI** included in OSS; pair with GrowthBook UI or build a custom admin surface.
- Cloud SaaS free tier: 1 M events/month, unlimited seats — often sufficient for early-stage.
- Production self-host cost: 1 CPU + 2 GB RAM on any VPS (~$10/mo) handles millions of evaluations/day.

---

### Adobe Target mbox vs at.js v2

| Dimension | Legacy mbox.js (EOL) | at.js v2 |
|---|---|---|
| Status | Deprecated since 2021 | Current (2.x active) |
| SPA support | No | Yes (triggerView API) |
| Delivery method | Document.write synchronous | Async, pre-hide snippet |
| Server-side | Via Delivery API only | at.js v2 + Delivery API hybrid |
| Migration | Required before 2025 | Target going forward |

at.js v2 recommendation: always load via async snippet + add the anti-flicker pre-hide style to prevent FOUC. For SPAs (React, Vue), call `adobe.target.triggerView('ViewName')` on every route change.

---

## Appendix: Stats

| Section | Entry Count |
|---|---|
| Section 1 — ABM Platform APIs | 15 |
| Section 2 — Experimentation / A/B Testing APIs + SDKs | 24 |
| Section 3 — Personalization APIs | 16 |
| Section 4 — Client-Side Personalization SDKs | 8 |
| Section 5 — Feature-Flag OSS | 5 |
| Section 6 — CDP/Data-Layer Plumbing | 6 |
| Section 7 — OSS Experimentation Helpers | 6 |
| **Total entries** | **80** |
| Code snippets | 5 illustrative (all <20 lines) |
| Russian-market deep-dive sections | 4 (GrowthBook self-host, Mindbox, Flocktory, Yandex Metrica) |
| Global-market deep-dive sections | 4 (6sense auth tiers, Optimizely licensing, Statsig OSS, Adobe Target mbox vs at.js v2) |

> Google Optimize sunset (September 30 2023) is noted in Section 2 header. Primary successors catalogued: GrowthBook (OSS), Statsig, PostHog.

*Sources: official API docs for 6sense/Demandbase/Terminus/RollWorks/HubSpot/Salesforce/Marketo/LinkedIn; Optimizely/VWO/AB Tasty/Kameleoon/Convert/Statsig/LaunchDarkly/Split/Eppo developer portals; GrowthBook/Flagsmith/Unleash/Flagr GitHub repos; Segment/RudderStack/Tealium/Census/Hightouch documentation; Mindbox RU docs; Flocktory integration guides; Yandex Metrica Management API docs; Adobe Target at.js v2 migration guide; April 2026.*
