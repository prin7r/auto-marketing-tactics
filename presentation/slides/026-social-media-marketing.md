---
title: "Social Media Marketing — Listening + AI Captions + Influencer Vetting"
subtitle: "Brand24 listening. Claude Sonnet 4.6 caption generator. HypeAuditor."
kicker: "025 / 029"
---

## Architecture

```
Brand24 ── 15-min poll ──► listening worker ──► sentiment analysis
                                            │
Claude Sonnet 4.6 ◄── caption request ◄──────┘
         │
         ▼
  caption generator
         │
         ├──── Ayrshare / native poster
         │
HypeAuditor ( vetting box )

Meta hard-ban: MARKET_MODE=ru → Facebook + Instagram blocked
```

## Stack

- **Listening**: Brand24 ingest via 15-minute polling worker
- **Caption generator**: Claude Sonnet 4.6 for Reels, Shorts, social posts
- **Scheduling**: Ayrshare or platform-native scheduling API
- **Influencer vetting**: HypeAuditor — 8 criteria (fake followers ≥30%, engagement <1%, etc.)
- **Geo block**: `MARKET_MODE=ru` hard-bans Meta (Facebook + Instagram) in RU deployment

## HypeAuditor Vetting Criteria

| # | Criterion | Threshold |
|---|-----------|-----------|
| 1 | Fake followers | ≥ 30% |
| 2 | Engagement rate | < 1% |
| 3 | Audience authenticity | low score |
| 4 | Suspect spike followers | detected |
| 5 | Audience demographics | mismatch |
| 6 | Post frequency anomaly | irregular |
| 7 | Comment quality | bot-like |
| 8 | Audience growth trend | declining |

## Key Fact

Claude Sonnet 4.6 routes: cats 08, 10, 12, 13, 15 — no GPT-4/3.5 anywhere in the stack.
