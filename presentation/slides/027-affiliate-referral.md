---
title: "Affiliate & Referral — 8-Signal Fraud Score + Commission Accrual"
subtitle: "Impact + Admitad + PartnerStack + Everflow + Where.is. HMAC postbacks."
kicker: "026 / 029"
---

## Architecture

```
5 affiliate networks ──► postback receiver (HMAC-verified)
                               │
                               ▼
                    8-signal fraud scorer
                    score ≥ 40 → held
                               │
                               ▼
                    commission tracker (per network)
                               │
                               ▼
                   payout: Stripe Connect / Tinkoff Business
                   ФЗ-38 ERID on paid affiliate clicks
```

## Networks

Impact · Admitad · PartnerStack · Everflow · Where.is

## Fraud Signals (8 total)

| # | Signal | Rule |
|---|--------|------|
| 1 | IP velocity | > N req/min from same IP |
| 2 | Geo anomaly | click origin ≠ payout country |
| 3 | Device fingerprint | duplicate fingerprint cluster |
| 4 | Click-to-conversion time | < T seconds (too fast) |
| 5 | Proxy / VPN detection | known proxy exit node |
| 6 | Sub-affiliate stacking | > 2 sub-affiliates in chain |
| 7 | Referral pattern match | known fraud pattern in history |
| 8 | payout method anomaly | unusual payout method spike |

Commission held when aggregate score ≥ 40. Manual review for scores 35–39.

## Key Fact

HMAC-verified postback receiver prevents spoofed conversion events.
