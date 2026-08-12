# QuickPizza load baseline

[Home](../../README.md) › [Case studies](README.md) › Load baseline

*15 concurrent users, 40 seconds of steady state, six objectives, zero failures.*

## The run

```bash
k6 run scenarios/quickpizza/load.js
```

| | |
| --- | --- |
| Target | `https://quickpizza.grafana.com` |
| Date | 2026-08-12 06:23 UTC |
| k6 | v0.54.0 |
| Profile | `ramping-vus`: 0→15 over 20s, hold 40s, 15→0 over 10s |
| Exit code | 0 (every threshold met) |

## Result

**All 6 objectives met.**

| Metric | Objective | Observed | Result |
| --- | --- | --- | --- |
| `checks` | `rate>0.99` | 100.00% | pass |
| `http_req_duration` | `p(95)<800` | 177.18ms | pass |
| `http_req_duration` | `p(99)<1500` | 206.92ms | pass |
| `http_req_failed` | `rate<0.01` | 0.00% | pass |
| `pizza_recommendation_duration` | `p(95)<1000` | 198.25ms | pass |
| `rating_submit_duration` | `p(95)<600` | 120.32ms | pass |

| Key numbers | |
| --- | --- |
| Requests | 8,296 (118.2/s) |
| Request duration median | 89.24ms |
| Failed requests | 0.00% |
| Checks passed | 12,444 / 12,444 |
| Peak VUs | 15 |

## Reading it

**The tail is close to the median, and that is the interesting part.** p95 is
177ms against a median of 89ms, and p99 only adds another 30ms on top of p95.
A p99 that sits near p95 means the slow requests are slow for the same reason
the fast ones are — network and steady work — rather than a queue building up
somewhere. When a system starts to saturate, p99 detaches from p95 first, long
before the median moves. Watching that gap is a better early warning than
watching an average, which by construction cannot show it.

**Per-step budgets caught nothing here, which is the point of having them.**
The recommendation endpoint (198ms p95) is roughly twice the cost of the rating
write (120ms p95), and both sit inside their own budgets. Aggregated into a
single `http_req_duration`, a regression in either would have to be large enough
to move the whole distribution before anyone noticed; separately, either one can
be caught while it is still small.

**12,444 checks over 8,296 requests means every step was verified, every
iteration.** The journey does not merely generate traffic — each response is
asserted on, under load, including the correlation between the recommendation
and the rating that references it.

## What this does not show

The target held comfortably at 15 users, so this run says nothing about where it
stops holding: no threshold was approached, let alone breached. That question
belongs to the [stress curve](quickpizza-stress-curve.md).

It also measures a public demo service over the open internet from a GitHub
runner or a laptop — the absolute numbers include real network latency and are
not a measurement of QuickPizza's server-side performance in isolation. What
they are good for is *comparison over time*, which is why the same scenario runs
on a weekly schedule.
