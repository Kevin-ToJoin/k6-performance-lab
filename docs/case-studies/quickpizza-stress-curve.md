# Finding the bend, not the break

[Home](../../README.md) › [Case studies](README.md) › Stress curve

*From 15 to 100 concurrent users: the median barely moves, the tail more than
doubles.*

## The run

```bash
k6 run scenarios/quickpizza/stress.js
```

| | |
| --- | --- |
| Target | `https://quickpizza.grafana.com` |
| Date | 2026-08-12 06:26 UTC |
| k6 | v0.54.0 |
| Profile | `ramping-vus`: 0→30 (20s) → 60 (20s) → 100 (20s) → 0 (15s) |
| Exit code | 0 (the one guardrail held) |

## Result

**All 1 objective met.**

| Metric | Objective | Observed | Result |
| --- | --- | --- | --- |
| `http_req_failed` | `rate<0.15` | 0.00% | pass |

| Key numbers | |
| --- | --- |
| Requests | 30,239 (402.71/s) |
| Request duration median | 82.61ms |
| Request duration p95 | 268.61ms |
| Request duration p99 | 494.61ms |
| Checks passed | 45,357 / 45,359 |
| Peak VUs | 100 |

## Against the load baseline

Same journey, same code, same day — only the load profile differs. This is the
comparison the whole repository is built to make:

| | [15 VUs](quickpizza-load-baseline.md) | 100 VUs | Change |
| --- | --- | --- | --- |
| Throughput | 118.2 req/s | 402.71 req/s | +241% |
| Median | 89.24ms | 82.61ms | −7% |
| p95 | 177.18ms | 268.61ms | **+52%** |
| p99 | 206.92ms | 494.61ms | **+139%** |
| `pizza_recommendation_duration` p95 | 198.25ms | 430.21ms | **+117%** |
| `rating_submit_duration` p95 | 120.32ms | 230.53ms | +92% |
| Failed requests | 0.00% | 0.00% | — |

## Reading it

**The median is the wrong place to look, and this run proves it.** At almost
seven times the throughput, the median request is *fractionally faster* than it
was at 15 users — 82.61ms against 89.24ms, a difference that is within the noise
between two runs. A dashboard built on averages would have shown a system
under no stress at all. Meanwhile p99 went from 207ms to 495ms.

**The tail detaching from the median is the bend.** At 15 users, p99 sat 30ms
above p95: the slow requests were slow for the same reasons as the fast ones. At
100 users, that gap is 226ms. That separation is queueing — requests waiting for
a resource rather than using it — and it is the earliest honest signal that a
system is approaching its limit. It shows up long before error rates move, and
it is invisible to anything that reports an average.

**Per-step metrics say where.** The recommendation endpoint absorbed most of the
degradation (+117% at p95) while the rating write, which does less work, grew
about half as much in absolute terms. Aggregated together, both would have been
one blurred line. Separated, they point at which endpoint to profile first.

**Nothing broke.** Zero failed requests across 30,239, and 2 failed checks out of
45,359 (0.004%) — well inside the noise of a public service on the open
internet. QuickPizza is not the bottleneck at 100 virtual users from a single
generator, and this run does not find its breaking point. It finds where the
service starts to *bend*, which for capacity planning is the more useful number:
the point where latency stops being free is the point where headroom starts
being consumed.

## Honest limits of this run

- **One load generator, over the public internet.** Some of the p99 growth is
  the client and the network, not the server. Isolating that would need a
  generator inside the target's network, which is not available for a public
  demo — and the comparison against the baseline still holds, because both runs
  shared the same path.
- **75 seconds is short.** It is enough to see the curve bend; it is not enough
  to observe a memory leak, a connection-pool exhaustion or a cache that only
  degrades after an hour. A soak scenario is the right tool for that, and this
  repository does not currently have one.
- **The target is shared.** Other people's traffic is in these numbers. That is
  the price of a target anyone can reproduce against, and it is why the run is
  compared with a same-day baseline rather than a number from last month.
