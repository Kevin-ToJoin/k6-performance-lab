# k6-performance-lab

A real **k6** performance-testing setup: a correlated multi-step user journey (not a single-URL hammer), SLO-style thresholds that gate pass/fail, three test *types* (smoke/load/stress), and an optional Grafana + InfluxDB stack for live dashboards.

Target: [quickpizza.grafana.com](https://quickpizza.grafana.com) — Grafana's own public demo app, purpose-built for load-testing practice.

## Why this isn't just "loop a URL"

- **A correlated journey, not one endpoint.** `lib/journey.js` scripts a real flow: browse the homepage → read a quote → request a pizza recommendation → **rate that specific pizza**, extracting the `pizza.id` from the recommendation response and feeding it into the next request. That correlation step is the difference between a load test and a request-count exercise.
- **Thresholds as the test's assertions.** `lib/thresholds.js` defines SLOs (`p95 < 800ms`, `<1% errors`, `>99% checks passing`) shared across scenarios. k6 exits non-zero if they're breached — that's what lets CI actually gate on performance instead of just reporting numbers nobody reads.
- **Per-step custom metrics.** `pizza_recommendation_duration` and `rating_submit_duration` are tracked as their own `Trend` metrics, separate from the aggregate `http_req_duration`. An aggregate p95 can hide a slow step behind a fast one; these can't.
- **Three test types, one shared journey.** `smoke.js` (1 VU, does it work at all), `load.js` (ramp to expected peak, hold, confirm SLOs), `stress.js` (push past capacity to find where it actually breaks) — all reuse the same journey function instead of three copy-pasted scripts.

## Verified results (real runs against the live target)

**Smoke** — `k6 run scenarios/smoke.js`

```
checks_succeeded...: 100.00%  30 out of 30
http_req_failed....: 0.00%    0 out of 20
pizza_recommendation_duration...: p(95)=201.48ms  ✓ p(95)<1000
rating_submit_duration..........: p(95)=178.49ms  ✓ p(95)<600
```

**Load** — `k6 run scenarios/load.js` (ramp 0→15 VUs over 70s)

```
checks_succeeded...: 100.00%  10230 out of 10230
http_req_failed....: 0.00%    0 out of 6820
http_req_duration..: p(95)=201.64ms  ✓ p(95)<800   p(99)=253.34ms  ✓ p(99)<1500
pizza_recommendation_duration...: p(95)=241.79ms  ✓ p(95)<1000
rating_submit_duration..........: p(95)=176.34ms  ✓ p(95)<600
```

Both runs: every threshold green, zero failed checks.

**Stress** — `k6 run scenarios/stress.js` (ramp 0→100 VUs)

```
http_req_failed....: 0.00%   0 out of 20120
http_req_duration..: p(95)=425.9ms  (vs. 201ms at smoke load — real, measurable degradation under 100 VUs)
```

No failures even at 100 VUs — the public demo target holds up — but latency clearly degrades under load, which is exactly what a stress test is for: finding *where things start to bend*, not just whether they break.

## Run it

```bash
k6 run scenarios/smoke.js   # ~3s — run this first
k6 run scenarios/load.js    # ~70s — ramping VUs
k6 run scenarios/stress.js  # ~75s — finds the breaking point, run manually
```

## Live dashboards (optional)

```bash
docker compose up -d
k6 run --out influxdb=http://localhost:8086/k6 scenarios/load.js
# Grafana at http://localhost:3000 — dashboard auto-provisioned, anonymous admin access
```

## Project layout

```
lib/
  journey.js       # the correlated user journey + custom Trend metrics
  thresholds.js    # shared SLOs
scenarios/
  smoke.js         # 1 VU, 5 iterations — sanity check
  load.js          # ramping-vus, expected peak traffic
  stress.js        # ramping-vus, beyond capacity
grafana/provisioning/
  datasources/     # InfluxDB datasource, auto-provisioned
  dashboards/      # k6 results dashboard, auto-provisioned
```

## CI

`.github/workflows/smoke.yml` runs the smoke test on every push/PR via [`grafana/k6-action`](https://github.com/grafana/k6-action), plus weekly — cheap enough to run constantly, and it catches upstream API drift on a target you don't control.

---

Part of the [Tojin](https://tojoin.org) engineering portfolio — Kevin Alberto López Tojin, Senior QA Automation Engineer / SDET.
