---
title: "Reputation & Reviews — AI Reply Drafter + Sentiment-Aware Response"
subtitle: "G2 + Capterra + Trustpilot + Яндекс Карты + 2ГИС + Birdeye"
kicker: "027 / 029"
---

## Architecture

```
6 review platforms ──► review-ingest worker ──► sentiment classifier
                                                   │
                                          Claude Sonnet 4.6
                                          (sentiment-aware drafts)
                                                   │
                                        approval gate (negative only)
                                                   │
                                              publish
                                                   │
                              ФЗ-152 scrubPII ─── path ─── PII removed
                              TTL: 1-year pseudonymization
```

## Platforms

| Segment | Platforms |
|---------|----------|
| B2B ratings | G2, Capterra |
| Consumer | Trustpilot, Яндекс Карты, 2ГИС, Birdeye |

## Response Workflow

- review-ingest worker polls all 6 platforms on schedule
- Sentiment classifier categorizes: positive / neutral / negative
- Claude Sonnet 4.6 drafts reply with sentiment-aware tone
- Manual approval gate triggers on **negative** reviews only
- ФЗ-152 scrubPII: PII replaced with pseudonymized tokens, 1-year TTL
- Approved UGC loops into cat08 content pipeline

## Key Fact

ФЗ-152 scrubPII applied to all review data in-flight. No raw PII stored beyond 1 year.
