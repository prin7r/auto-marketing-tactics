# Expert Promotion / Thought Leadership — Libraries, APIs & Code Resources (Wave 02)

> Category: `12-thought-leadership` | Wave 02  
> Research date: April 2026  
> Scope: Programmatic/code-level tooling for expert content publishing, distribution, and analytics

---

## Overview

The thought-leadership publishing landscape in 2026 is split between tightly partner-gated APIs and wide-open RSS ecosystems. LinkedIn v2 API requires a Partner Program application and approval (weeks to months) before any company-page or article publishing is available — organic LinkedIn automation remains the most friction-heavy channel. On the short-form side, Twitter/X API access collapsed into a paid tier system after the 2023 Musk acquisition: the Free tier allows only tweet-reading for own account, the Basic tier ($100/month) allows 1 500 posts/month, the Pro tier ($5 000/month) raises this to 300 000 posts/month, and the Enterprise tier ($42 000+/month) removes most limits. Medium deprecated its v1 API in 2023 with no v2 replacement announced, making Ghost, Beehiiv, and Hashnode the primary long-form publication APIs.

Podcasting infrastructure still runs almost entirely on RSS 2.0 with the Podcast Namespace extensions; every major hosting platform (Spotify, Apple, Buzzsprout, Transistor, Captivate) ingests a feed URL rather than a push API. Reddit's API paid-tier change in June 2023 terminated most third-party apps but left the standard OAuth API available for registered developers at standard quotas; Pushshift (historical data) became largely inaccessible to non-academics. YouTube Data API v3 remains the richest video-analytics API in the ecosystem, but its 10 000 quota-unit/day default (roughly 100 video uploads or 10 000 search queries) forces teams to request quota increases for any production workflow. The Russian market adds Habr (XML/RSS only), VC.ru (limited editorial webhook), Teletype (clean REST), Telegram Bot API (channel posting), and Яндекс.Вебинары (embed-only, no public SDK) as key additional surfaces.

---

## Table of Contents

1. [Long-Form Platform APIs](#section-1--long-form-platform-apis)
2. [Twitter/X APIs + Clients](#section-2--twitterx-apis--clients)
3. [Reddit APIs + Clients](#section-3--reddit-apis--clients)
4. [Podcasting APIs](#section-4--podcasting-apis)
5. [YouTube / Video APIs](#section-5--youtube--video-apis)
6. [Webinar / Streaming APIs](#section-6--webinar--streaming-apis)
7. [Cross-Platform Publishing APIs](#section-7--cross-platform-publishing-apis)
8. [Code Snippets](#code-snippets)
9. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
10. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
11. [Appendix: Stats](#appendix-stats)

---

## Section 1 — Long-Form Platform APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits / quotas | Use-case | Last updated (2026) |
|------|-------------------|------------|---------|------|----------------------|----------|---------------------|
| **LinkedIn v2 API** | REST / any language | LinkedIn (Microsoft) | HTTP client | OAuth 2.0 + Partner approval | 500 req/day per app (default); Partner tier varies | Publish posts/articles to company pages; follower analytics | Active (v202501) |
| **Medium API** | REST | Medium | `npm i medium-sdk` (unofficial) | Integration token | ~10 posts/day per user | Publish stories via `/users/{id}/posts` | **Deprecated 2023** — no official v2 |
| **Substack API** | REST (unofficial) | Community | HTTP client | Session cookie / undocumented | Unknown; aggressive bot detection | Scrape/post via unofficial endpoints | Active (unofficial) |
| **Beehiiv API v2** | REST | Beehiiv | HTTP client | Bearer token | 100 req/min | Create/send newsletters; manage subscribers | Active (v2, 2026) |
| **Ghost Admin API** | REST | Ghost Foundation | `@tryghost/admin-api` (npm) | API key (JWT) | No hard quota; self-hosted | Create/update posts, manage members, webhooks | Active (v5.x) |
| **Ghost Content API** | REST | Ghost Foundation | `@tryghost/content-api` (npm) | Content API key | No hard quota; self-hosted | Read published posts, tags, authors | Active (v5.x) |
| **Hashnode API** | GraphQL | Hashnode | HTTP client | Bearer token | ~100 mutations/hour | Publish/update articles; manage publications | Active (2026) |
| **Dev.to API** | REST | Forem / DEV | `forem-js` (npm, unofficial) | API-Key header | 30 req/30 sec (write); 3 req/sec (read) | Publish articles; analytics; reactions | Active (v1) |
| **HackerNoon** | No public API | HackerNoon | — | — | — | Submit via editor only; RSS feed available | Limited (2026) |
| **Indie Hackers** | No official API | Stripe/Courtland | — | — | — | RSS only; no programmatic posting | Limited |
| **VC.ru API** | REST (limited) | Rambler Group | HTTP client | OAuth 2.0 | Undocumented; editorial partnership required | Post articles to VC.ru editorial feed | Limited / gated |
| **Habr API (RSS/XML)** | RSS/XML + limited REST | Хабр | HTTP client | RSS public; REST requires account | RSS: unlimited; REST: limited for partners | Fetch posts, publish via editorial API | Active (2026) |
| **Teletype REST API** | REST | Teletype.in | HTTP client | Bearer token | ~60 req/min | Publish long-form articles; manage publications | Active (v1, 2026) |
| **Telegra.ph API** | REST | Telegram / Pavel Durov | HTTP client | Access token | No auth rate limit documented | Create anonymous micro-articles at telegra.ph | Active (2026) |
| **Telegram Bot API** | REST + WebSockets | Telegram | `python-telegram-bot` / `grammY` | Bot token | 30 msg/sec global; 20/min per chat | Post articles/updates to Telegram channels | Active (Bot API 7.x) |

---

## Section 2 — Twitter/X APIs + Clients

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits / quotas | Use-case | Last updated (2026) |
|------|-------------------|------------|---------|------|----------------------|----------|---------------------|
| **Twitter/X API v2** | REST | X Corp | HTTP client | OAuth 2.0 + PKCE / OAuth 1.0a / Bearer token | Free: read own timeline only; Basic $100/mo: 1 500 posts/month; Pro $5 000/mo: 300 K/month; Enterprise $42K+/mo | Post tweets, thread management, analytics, media upload | Active (v2, 2026) |
| **tweepy** | Python | tweepy org | `pip install tweepy` | OAuth 1.0a / OAuth 2.0 / Bearer | Inherits X API tier limits | Comprehensive Python X API client; supports streaming | Active (v4.x, 2026) |
| **twikit** | Python | d60 | `pip install twikit` | Username/password (unofficial scraper) | Aggressive: 15–20 req/min before block | Scrape tweets without API key; unofficial | Active (2026) |
| **TwitterAPI.io** | REST (third-party proxy) | TwitterAPI.io | HTTP client | API key | Pay-per-use; 10–100 req/sec depending on plan | High-throughput X data access bypassing quota | Active (2026) |
| **TweetScraper** | Python (OSS) | HarvestingBot | `pip install tweetscraper` | No auth (web scraping) | Low: rate-limited by IP | Archival tweet scraping without API tier | Maintenance mode (2025) |
| **X Business API (Ads + Organic)** | REST | X Corp | HTTP client | OAuth 1.0a (Ads require app approval) | Ads: campaign-level quotas; Organic: Basic/Pro tiers | Programmatic ad creation; promoted tweets | Active (v12, 2026) |
| **Typefully API** | REST (limited) | Typefully | HTTP client | API key (beta) | Unknown; beta program | Schedule thread drafts; analytics | Beta (2026) |
| **Buffer API (for X)** | REST | Buffer | `npm i @bufferapp/publish-js` (unofficial) | OAuth 2.0 | 10–2 000 posts/day depending on plan | Multi-channel scheduling including X; calendar management | Active (v1, 2026) |
| **Hypefury API** | REST (limited) | Hypefury | HTTP client | API key (Pro plan) | Undocumented | Schedule X posts; auto-retweet; analytics | Active (2026) |
| **TweetHunter API** | REST (limited) | TweetHunter | HTTP client | API key (Enterprise plan) | Unknown | AI thread scheduling; repurposing content | Active (2026) |

---

## Section 3 — Reddit APIs + Clients

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits / quotas | Use-case | Last updated (2026) |
|------|-------------------|------------|---------|------|----------------------|----------|---------------------|
| **Reddit API (OAuth)** | REST | Reddit Inc. | HTTP client | OAuth 2.0 (script/web/installed app) | 100 req/min (OAuth); 10 req/min (no auth) | Read/write posts, comments; flair; moderation | Active (v1, 2026) |
| **PRAW** | Python | praw-dev | `pip install praw` | OAuth 2.0 (via PRAW config) | Inherits Reddit 100 req/min | Full Reddit API Python wrapper; streaming comments | Active (v7.x, 2026) |
| **snoowrap** | Node.js / TypeScript | not-an-aardvark | `npm i snoowrap` | OAuth 2.0 | Inherits Reddit 100 req/min | Node.js Reddit client; promise-based | Active (v1.x, 2026) |
| **Reddit Ads API (Promoted)** | REST | Reddit Inc. | HTTP client | OAuth 2.0 + Ads account approval | Varies by campaign budget | Create/manage promoted posts; targeting | Active (v3, 2026) |
| **Pushshift (historical)** | REST | Academic/Pushshift | HTTP client | API key (academic access only since 2023) | Severely restricted post-2023 API changes | Historical post/comment search; NLP datasets | **Largely closed 2023–2026** |
| **Gummy Search** | Web app + limited API | Gummy Search | HTTP client | API key | Undocumented | Subreddit audience research; pain point extraction | Active (2026) |
| **Subreddit Stats (via Reddit API)** | Python / any | DIY / reddit-stats libs | `pip install praw` | OAuth 2.0 | 100 req/min | Build custom subreddit growth / engagement dashboards | Active (via PRAW) |
| **Postpone / Later (Reddit scheduler)** | REST | Postpone.app | HTTP client | API key (Pro plan) | Undocumented | Schedule Reddit posts by subreddit peak-hours | Active (2026) |

---

## Section 4 — Podcasting APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits / quotas | Use-case | Last updated (2026) |
|------|-------------------|------------|---------|------|----------------------|----------|---------------------|
| **RSS 2.0 + Podcast Namespace** | XML / any | Open standard | `feedparser` (Python) / `rss-parser` (npm) | None (public feeds) | None | Universal podcast feed creation and ingestion | Standard (2026) |
| **Podcast Index API** | REST | Podcast Index | HTTP client | API key + HMAC-SHA1 | 1 000 req/day (free); unlimited (paid) | Search podcasts; fetch episodes; live items | Active (v1, 2026) |
| **ListenNotes API** | REST | ListenNotes | HTTP client | API key (header) | Free: 10 req/min, 100/day; paid: 10 000/day | Podcast search; episode details; full-text search | Active (v2, 2026) |
| **Spotify for Podcasters API** | REST (Analytics only) | Spotify | HTTP client | OAuth 2.0 + Podcaster account | Analytics: ~1 000 req/day | Fetch episode play counts; audience demographics | Active (limited, 2026) |
| **Apple Podcasts Connect** | No public API | Apple | RSS/OPML submission | Apple ID (manual) | N/A — feed submission only | Submit podcast RSS feed for Apple Podcasts indexing | Feed-based (2026) |
| **Buzzsprout API** | REST | Buzzsprout | HTTP client | Bearer token | No documented limit | Upload episodes; manage podcast; fetch analytics | Active (v1, 2026) |
| **Transistor API** | REST | Transistor.fm | HTTP client | API key (x-api-key header) | No documented limit | Create shows; publish episodes; subscriber management | Active (v1, 2026) |
| **Captivate API** | REST | Captivate.fm | HTTP client | Bearer token | No documented limit | Upload episodes; fetch stats; manage shows | Active (v1, 2026) |
| **Simplecast API** | REST | Simplecast | HTTP client | Bearer token | No documented limit | Episode CRUD; analytics; podcast RSS management | Active (v1, 2026) |
| **Libsyn API** | XML-RPC / REST | Libsyn | HTTP client | XML-RPC credentials / API key | Undocumented | Upload media; manage feeds; legacy XML-RPC | Active (legacy, 2026) |
| **Podbean API** | REST | Podbean | HTTP client | OAuth 2.0 | No documented limit | Upload episodes; monetization; listener analytics | Active (v1, 2026) |
| **Chartable API** | REST | Chartable (Spotify) | HTTP client | API key | Undocumented; acquired by Spotify 2022 | Attribution/tracking pixel; SmartLinks analytics | Deprecated/absorbed 2024 |
| **Podtrac (S2S analytics)** | Server-to-server pixel | Podtrac | URL prefix | None | N/A (analytics pixel) | Track podcast download attribution via URL prefix | Active (2026) |
| **AssemblyAI** | REST | AssemblyAI | `pip install assemblyai` / `npm i assemblyai` | API key (Authorization header) | Concurrency: 5 (free), 200+ (paid) | Podcast transcription; speaker labels; chapter detection | Active (v2, 2026) |
| **Deepgram API** | REST + WebSocket | Deepgram | `pip install deepgram-sdk` / `npm i @deepgram/sdk` | API key | Concurrent: 25 (pay-as-you-go) | Real-time + batch audio transcription; diarization | Active (v3, 2026) |
| **Descript API** | REST (limited) | Descript | HTTP client | OAuth 2.0 | Undocumented; beta | Export transcripts; word-level edit export | Beta (2026) |
| **Riverside.fm API** | REST (limited) | Riverside.fm | HTTP client | API key (beta) | Beta access only | Remote recording session management; media export | Beta (2026) |
| **Яндекс.Подкасты RSS** | RSS ingestion | Yandex | RSS/Atom feed | None (public feed) | N/A | Submit podcast RSS feed to Яндекс.Подкасты catalog | Active (2026) |

---

## Section 5 — YouTube / Video APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits / quotas | Use-case | Last updated (2026) |
|------|-------------------|------------|---------|------|----------------------|----------|---------------------|
| **YouTube Data API v3** | REST | Google | `google-api-python-client` / `googleapis/google-api-nodejs-client` | OAuth 2.0 + API key | 10 000 units/day (default); each video upload = 1 600 units | Video upload; channel/playlist management; comments; search | Active (v3, 2026) |
| **YouTube Analytics API** | REST | Google | `google-api-python-client` | OAuth 2.0 (channel owner) | 100 req/day (default; increase via console) | Views/watch-time/revenue per video; audience retention | Active (v2, 2026) |
| **YouTube Reporting API** | REST (bulk) | Google | `google-api-python-client` | OAuth 2.0 | Jobs: 10/channel; daily bulk CSV | Download daily/monthly bulk analytics reports | Active (v1, 2026) |
| **YouTube Content ID API** | REST (gated) | Google | HTTP client | OAuth 2.0 + CMS partner approval | Gated to YouTube Partners only | Claim content; set policies on matched videos | Active (gated, 2026) |
| **TikTok Data API** | REST | TikTok / ByteDance | HTTP client | OAuth 2.0 + app approval | 1 000 req/day (default); per-endpoint quotas | Fetch creator videos; comments; analytics; ad library | Active (v2, 2026) |
| **Social Blade API** | REST | Social Blade | HTTP client | API key + paid subscription | Plan-based; ~100 req/min | YouTube / TikTok / Instagram follower history; rankings | Active (v3, 2026) |
| **NoxInfluencer API** | REST | NoxInfluencer | HTTP client | API key | Undocumented | YouTube competitor analysis; channel metrics | Active (2026) |
| **yt-dlp** | Python CLI / library | yt-dlp org | `pip install yt-dlp` | None (web scraping) | Rate-limited by YouTube; use `--sleep-interval` | Download videos/audio for repurposing; extract metadata | Active (2026-04) |
| **ffmpeg-python** | Python | kkroening | `pip install ffmpeg-python` | None | CPU-bound only | Video editing wrapper around FFmpeg; trim/concat/encode Shorts | Active (v0.2.x, 2026) |
| **moviepy** | Python | Zulko | `pip install moviepy` | None | CPU-bound only | Programmatic video editing; text overlays; GIF export | Active (v2.x, 2026) |
| **Remotion** | TypeScript / React | Remotion GmbH | `npm create video` | None | CPU/GPU-bound | Video-as-code: render React components to MP4 | Active (v4.x, 2026) |
| **Shotstack API** | REST | Shotstack | HTTP client | API key (x-api-key) | Free: 5 renders/day; paid: up to 1 000/day | Cloud video rendering from JSON templates | Active (v1, 2026) |
| **Pictory API** | REST | Pictory | HTTP client | API key | Plan-based | Auto-convert blog articles to short videos; captions | Active (2026) |

---

## Section 6 — Webinar / Streaming APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits / quotas | Use-case | Last updated (2026) |
|------|-------------------|------------|---------|------|----------------------|----------|---------------------|
| **Zoom API + SDK** | REST + WebSocket | Zoom Video Communications | `npm i @zoom/meetingsdk` / HTTP client | Server-to-Server OAuth (S2S) | 100 req/sec (basic); 30 req/sec (rate-limited endpoints) | Create/manage meetings + webinars; registrant management; recording | Active (v2, 2026) |
| **Zoom Webinar API** | REST (subset of Zoom) | Zoom | HTTP client | S2S OAuth + Webinar addon | Same as Zoom API; Webinar addon required | Create webinars; manage panelists; fetch attendee reports | Active (v2, 2026) |
| **Webex API** | REST + SDK | Cisco | `npm i webex` | OAuth 2.0 / Personal Access Token | 300 req/min | Create meetings; webinars; guest links; recordings | Active (2026) |
| **Google Meet API** | REST | Google | `google-api-python-client` | OAuth 2.0 | 1 000 req/day default | Create/manage Meet spaces; get recording artifacts | Active (v2, 2026) |
| **Microsoft Teams API** | REST (Graph API) | Microsoft | `@microsoft/microsoft-graph-client` | OAuth 2.0 (Azure AD) | 10 000 req/10min per app | Create online meetings; manage Teams live events | Active (Graph v1.0, 2026) |
| **Livestorm API** | REST | Livestorm | HTTP client | API key (Authorization: Bearer) | 100 req/min | Create events; manage registrants; get analytics | Active (v1, 2026) |
| **Demio API** | REST | Demio | HTTP client | API key + secret (header) | Undocumented | Register attendees; create events; fetch reports | Active (v1, 2026) |
| **BigMarker API** | REST | BigMarker | HTTP client | API key | 100 req/min | Create webinars; manage registrations; embed widgets | Active (v1, 2026) |
| **Hopin → RingCentral Events API** | REST | RingCentral (acquired Hopin) | HTTP client | OAuth 2.0 | Undocumented; beta migration | Create events; manage sessions; speaker management | Active (migration, 2026) |
| **Restream API** | REST | Restream | HTTP client | OAuth 2.0 | 100 req/min | Multi-destination streaming; channel management | Active (v1, 2026) |
| **StreamYard** | No public API | StreamYard (Hopin) | — | — | — | No API; manual-only studio | No API (2026) |
| **OBS WebSocket** | WebSocket | obsproject | `npm i obs-websocket-js` / `pip install obs-websocket-py` | Password auth (local) | Local only | Automate OBS scene switching; start/stop streaming | Active (v5.x, 2026) |
| **GStreamer** | C / Python GObject | GStreamer team | `pip install gstreamer` (via GI) | None | CPU/GPU | Low-latency RTMP/SRT pipeline; live encoding | Active (1.24.x, 2026) |
| **Яндекс.Вебинары API** | REST (limited) | Yandex | HTTP client | OAuth 2.0 (Yandex account) | Undocumented; partner access | Create/manage webinars; embed widget; attendee reports | Limited (2026) |
| **Webinar.ru API** | REST | Webinar.ru | HTTP client | API key | 60 req/min | Create events; manage registrations; CIS market | Active (v3, 2026) |
| **MyOwnConference API** | REST | MyOwnConference | HTTP client | API key | 60 req/min | Webinar creation; attendee management; Russia/CIS market | Active (v2, 2026) |

---

## Section 7 — Cross-Platform Publishing APIs

| Name | Language/Platform | Maintainer | Install | Auth | Rate-limits / quotas | Use-case | Last updated (2026) |
|------|-------------------|------------|---------|------|----------------------|----------|---------------------|
| **Buffer API** | REST | Buffer | HTTP client | OAuth 2.0 | 10–2 000 posts/day (plan-based); 60 req/min | Schedule posts across X, LinkedIn, Instagram, Facebook, Mastodon | Active (v1, 2026) |
| **Ayrshare API** | REST | Ayrshare | HTTP client | API key (Authorization: Bearer) | Business: 1 000 posts/mo; Premium: unlimited | Unified single-call posting to 15+ platforms including X, LinkedIn, Reddit | Active (v3, 2026) |
| **Publer API** | REST | Publer | HTTP client | OAuth 2.0 | Plan-based; Pro: unlimited scheduling | Multi-social scheduling; link-in-bio; analytics | Active (v1, 2026) |
| **Kontent Machine** | Desktop app + API | Kontent Machine | HTTP client | License key | License-based | Bulk article spinning + distribution to blogs/web 2.0 | Active (2026) |
| **Fedica (formerly Tweepsmap) API** | REST | Fedica | HTTP client | OAuth 2.0 | Plan-based | AI-powered multi-channel scheduling with analytics | Active (2026) |

---

## Code Snippets

### 1. X API v2 — Post Tweet with Media (Python tweepy)

```python
import tweepy

client = tweepy.Client(
    consumer_key=CONSUMER_KEY, consumer_secret=CONSUMER_SECRET,
    access_token=ACCESS_TOKEN, access_token_secret=ACCESS_TOKEN_SECRET,
)
media_client = tweepy.API(tweepy.OAuth1UserHandler(
    CONSUMER_KEY, CONSUMER_SECRET, ACCESS_TOKEN, ACCESS_TOKEN_SECRET,
))
media = media_client.media_upload(filename="chart.png")
response = client.create_tweet(
    text="New article: Expert positioning in 2026 — link in bio #ThoughtLeadership",
    media_ids=[media.media_id],
)
print(f"Tweet ID: {response.data['id']}")
```

### 2. PRAW — Submit a Self-Post (Python)

```python
import praw

reddit = praw.Reddit(
    client_id=CLIENT_ID, client_secret=CLIENT_SECRET,
    username=USERNAME, password=PASSWORD, user_agent="MyApp/1.0",
)
subreddit = reddit.subreddit("marketing")
submission = subreddit.submit(
    title="How we grew our newsletter from 0 to 10k subscribers",
    selftext="**TL;DR:** We used a consistent Monday cadence and cross-posted to...",
    flair_id="abc123",
)
print(f"Submitted: {submission.url}")
```

### 3. YouTube Data API v3 — List Videos by Channel (Python)

```python
from googleapiclient.discovery import build

youtube = build("youtube", "v3", developerKey=API_KEY)
response = youtube.search().list(
    part="snippet", channelId=CHANNEL_ID,
    maxResults=10, order="date", type="video",
).execute()
for item in response["items"]:
    print(item["id"]["videoId"], item["snippet"]["title"])
```

### 4. RSS Podcast Feed Parser (Python feedparser)

```python
import feedparser

feed = feedparser.parse("https://feeds.simplecast.com/example-show")
for entry in feed.entries[:5]:
    print(entry.title, entry.published)
    audio = next((l.href for l in entry.links if l.type == "audio/mpeg"), None)
    print(f"  Audio: {audio}")
    print(f"  Duration: {entry.get('itunes_duration', 'N/A')}")
```

### 5. Zoom Webinar Create (Python — Server-to-Server OAuth)

```python
import requests, base64

# Step 1: get access token (S2S OAuth)
creds = base64.b64encode(f"{ACCOUNT_ID}:{CLIENT_SECRET}".encode()).decode()
token_resp = requests.post(
    "https://zoom.us/oauth/token?grant_type=account_credentials"
    f"&account_id={ACCOUNT_ID}",
    headers={"Authorization": f"Basic {creds}"},
)
access_token = token_resp.json()["access_token"]

# Step 2: create webinar
resp = requests.post(
    f"https://api.zoom.us/v2/users/{HOST_USER_ID}/webinars",
    headers={"Authorization": f"Bearer {access_token}"},
    json={"topic": "Thought Leadership Masterclass", "type": 5,
          "start_time": "2026-05-15T10:00:00Z", "duration": 60,
          "settings": {"approval_type": 0, "registrants_email_notification": True}},
)
print(resp.json()["join_url"])
```

### 6. LinkedIn v2 — Share Post on Company Page (curl)

```bash
curl -X POST "https://api.linkedin.com/v2/ugcPosts" \
  -H "Authorization: Bearer $LINKEDIN_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "author": "urn:li:organization:YOUR_ORG_ID",
    "lifecycleState": "PUBLISHED",
    "specificContent": {
      "com.linkedin.ugc.ShareContent": {
        "shareCommentary": {"text": "Our latest research on expert positioning in 2026."},
        "shareMediaCategory": "ARTICLE",
        "media": [{"status": "READY",
                   "originalUrl": "https://yourblog.com/article-slug"}]
      }
    },
    "visibility": {"com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"}
  }'
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### VC.ru Editorial Flow

VC.ru does not expose a public REST API for autonomous publishing. The available integration points are:

- **Webhook notifications** — available only to editorial partners (requires a formal partnership agreement with Rambler Group). Webhooks fire on article publication events.
- **Editorial submission** — only via the web editor or an undocumented internal API. No stable public endpoint.
- **Recommended approach:** Use the Telegram Bot API to cross-post to a branded Telegram channel, then link back to VC.ru articles. VC.ru supports embedding Telegram posts in article bodies.

### Habr RSS + Unofficial Data

```python
import feedparser, requests

# Public RSS (no auth, unlimited)
feed = feedparser.parse("https://habr.com/ru/rss/best/daily/?fl=ru")
for entry in feed.entries[:3]:
    print(entry.title, entry.link, entry.published)

# Habr unofficial author stats (public JSON endpoint, no auth)
resp = requests.get("https://habr.com/kek/v2/articles/?author=username&page=1&perPage=20")
articles = resp.json().get("articleIds", [])
```

### Teletype REST API

Teletype (teletype.in) offers a clean REST API for Russian-market long-form publishing:

```python
import requests

headers = {"Authorization": "Bearer YOUR_TELETYPE_TOKEN"}

# Create a new article (draft)
resp = requests.post("https://teletype.in/api/publications", headers=headers, json={
    "title": "Почему экспертный контент важнее рекламы",
    "body": "<p>Статья...</p>",
    "status": "published",
})
print(resp.json()["url"])  # https://teletype.in/@username/article-slug
```

### Яндекс.Вебинары Embedding

Яндекс.Вебинары has no public REST API for programmatic event creation. Integration is embed-only:

```html
<!-- Embed a Yandex Webinar into any web page -->
<iframe src="https://webinar.yandex.ru/event/YOUR_EVENT_ID/broadcast"
        width="1280" height="720" frameborder="0" allowfullscreen></iframe>
```

Event creation requires the Яндекс.Телемост / Yandex 360 Business admin panel. OAuth tokens from Yandex ID can access limited calendar/conference endpoints but webinar-specific CRUD is not publicly documented.

### Telegram Bot API — Channel Posting

```python
import requests

BOT_TOKEN = "YOUR_BOT_TOKEN"
CHANNEL_ID = "@yourchannelname"  # or numeric -1001234567890

def post_article_preview(title: str, excerpt: str, url: str):
    text = f"*{title}*\n\n{excerpt}\n\n[Читать полностью]({url})"
    requests.post(
        f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
        json={"chat_id": CHANNEL_ID, "text": text,
              "parse_mode": "Markdown", "disable_web_page_preview": False},
    )
```

Rate limits: 30 messages/second globally; 20 messages/minute per individual chat (channel counts as 1 chat). For bulk channel posts use a 3-second sleep between messages to be safe.

### Telegram Ads API

The Telegram Ads API (api.telegram.org/... sponsored messages) requires a minimum ad budget of **2 million EUR** deposited upfront to Telegram's platform — it is not accessible to SMBs. The practical alternative is **Telegram Mini Apps** + **channel promotion via Telegram Ads Manager** (ads.telegram.org) with a lower floor (~$50 CPM), but programmatic API access remains gated.

---

## 🌍 Global-Market Code Deep-Dive

### X API v2 Tier Comparison (2026)

| Tier | Price/month | Posts/month | Read access | Key restriction |
|------|-------------|-------------|-------------|-----------------|
| Free | $0 | 1 write (own app only) | 1 app login | No production use |
| Basic | $100 | 1 500 posts | Read 10K/month | No media upload on all endpoints |
| Pro | $5 000 | 300 000 posts | Read 1M/month | Full v2 access |
| Enterprise | $42 000+ | Custom | Firehose available | Custom SLA |

Post-Musk acquisition (Oct 2022), academic access was eliminated, and the Free tier became effectively write-disabled for automation. Teams on Basic tier must carefully budget their 1 500 posts/month across threads (each tweet in a thread = 1 post).

### YouTube Data API — Quota Management

Default quota: **10 000 units/day** per Google Cloud project.

| Operation | Units consumed |
|-----------|---------------|
| `search.list` | 100 units |
| `videos.insert` (upload) | 1 600 units |
| `videos.list` | 1 unit |
| `channels.list` | 1 unit |
| `comments.insert` | 50 units |

A single video upload consumes 16% of the daily free quota. Request a quota increase via Google Cloud Console (usually granted within 1–3 business days for verified channels). Use `youtube.videos.list` (1 unit) instead of `youtube.search.list` (100 units) whenever possible.

### LinkedIn Partner Approval Process

LinkedIn v2 API restricts company-page posting to **Marketing Developer Platform (MDP) partners**. Steps:

1. Apply at `developer.linkedin.com/partner-programs/apply`
2. LinkedIn reviews your app use-case (2–8 weeks)
3. On approval, your app gains `w_organization_social` and `r_organization_social` scopes
4. Use `ugcPosts` or `shares` endpoint (see code snippet above)

Without MDP approval, the API only allows personal profile posts via `w_member_social` scope. There is no workaround — unofficial scraping is banned under LinkedIn ToS and aggressively blocked via bot detection.

### Zoom Server-to-Server OAuth

JWT apps (legacy auth for Zoom API) were deprecated in June 2023. The replacement is **Server-to-Server OAuth** (see code snippet in Section 6). Key difference: no user login required — tokens are scoped to your Zoom account, not an individual user. Scopes needed for webinar creation: `webinar:write:admin`. Token TTL: 1 hour; cache and refresh before expiry.

---

## Appendix: Stats

| Section | Entries |
|---------|---------|
| Section 1 — Long-Form Platform APIs | 15 |
| Section 2 — Twitter/X APIs + Clients | 10 |
| Section 3 — Reddit APIs + Clients | 8 |
| Section 4 — Podcasting APIs | 18 |
| Section 5 — YouTube / Video APIs | 13 |
| Section 6 — Webinar / Streaming APIs | 16 |
| Section 7 — Cross-Platform Publishing APIs | 5 |
| **Total** | **85** |

**Key status notes:**

- Medium API: retired 2023; no v2 announced as of April 2026
- Reddit Pushshift: closed to general public since June 2023 (academic-only)
- Chartable API: absorbed into Spotify ecosystem, deprecated for external use 2024
- Twitter/X Free tier: effectively useless for automation (write = 1 post/month per app)
- LinkedIn v2 company posting: Partner Program approval required — budget 2–8 weeks
- Zoom JWT auth: deprecated June 2023; use Server-to-Server OAuth
- Apple Podcasts Connect: feed-only (no API for programmatic episode management)
- Яндекс.Вебинары: embed-only; no public SDK

*Sources: developer.twitter.com, developers.linkedin.com, praw.readthedocs.io, podcastindex.org/api, developers.google.com/youtube/v3/getting-started, zoom.dev, docs.beehiiv.com, ghost.org/docs/admin-api, hashnode.com/api, dev.to/api, transistor.fm/api, buzzsprout.com/api, assemblyai.com/docs, deepgram.com/docs, remotion.dev, shotstack.io/docs, ayrshare.com/docs, webinar.ru/api, habr.com (RSS), teletype.in/api, telegram.org/bots/api*
