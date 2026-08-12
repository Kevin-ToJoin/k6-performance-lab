# Production availability watch

[Home](../../README.md) › [Case studies](README.md) › Production availability

*A daily SLO check against a live site, not a demo.*

## Why this scenario exists

The rest of this lab points at a target built to be load-tested. This one points
at [tojoin.org](https://tojoin.org) — a real Next.js site on Vercel, owned by
the author, serving real visitors — and asks a different question: *is it up, is
it correct, and is it fast enough?*, every day, automatically, with a build that
fails when the answer is no.

It is deliberately gentle: two virtual users for thirty seconds. Availability
monitoring is a signal from production, not pressure on it. The distinction
matters — a "monitor" that puts meaningful load on the thing it watches is an
outage waiting for a bad afternoon.

## The run

```bash
k6 run scenarios/portfolio/availability.js
```

| | |
| --- | --- |
| Target | `https://tojoin.org` |
| Date | 2026-08-12 06:22 UTC |
| k6 | v0.54.0 |
| Profile | `constant-vus`: 2 VUs, 30s |
| Pages | `/`, `/certificaciones`, `/privacidad` |
| Schedule | Daily at 13:00 UTC, plus manual dispatch |
| Exit code | 0 (every threshold met) |

## Result

**All 3 objectives met.**

| Metric | Objective | Observed | Result |
| --- | --- | --- | --- |
| `checks` | `rate>0.99` | 100.00% | pass |
| `http_req_failed` | `rate<0.01` | 0.00% | pass |
| `portfolio_page_duration` | `p(95)<2500` | 175.97ms | pass |

| Key numbers | |
| --- | --- |
| Requests | 456 (15.07/s) |
| Page duration median | 121.65ms |
| Failed requests | 0.00% |
| Checks passed | 608 / 608 |
| Iterations | 152 |

## Reading it

**A 200 is not the same as a working page.** Each page is checked for a marker
in its rendered body, not just its status code. A Next.js deployment that
answers 200 with an empty shell — a failed data fetch, a broken build that still
serves — passes a naive ping check and fails this one. `608` checks over `456`
requests is that second assertion doing its work.

**The latency budget is set for the platform, not for a benchmark.** 2.5s at p95
looks generous next to an observed 176ms, and that is intentional: edge
deployments have cold starts, and a budget tight enough to trip on one is a
budget that gets ignored within a fortnight. The objective is to catch a real
regression — a page that went from 176ms to two seconds — without generating a
daily false alarm. An alert nobody trusts is worse than no alert.

**The measured p95 is roughly fourteen times inside its budget.** That headroom
is the useful part: it means a genuine regression has somewhere obvious to show
up long before users would describe the site as slow.

## What runs in CI

[`.github/workflows/production-availability.yml`](../../.github/workflows/production-availability.yml)
runs this daily, publishes the objectives table to the run's job summary and
keeps the raw payload as an artefact for 90 days. A breached objective fails the
workflow, which is the difference between monitoring and merely observing.
