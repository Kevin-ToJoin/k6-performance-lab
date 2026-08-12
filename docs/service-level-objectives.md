# Service level objectives

[Home](../README.md) › Service level objectives

*Every objective this lab gates on, what it is, and why that number.*

An SLO here is not a string in a config file — it is a
[`ServiceLevelObjective`](../src/domain/model/service-level-objective.js) value
object that refuses to exist without a rationale, and renders itself into the
form k6 enforces. One definition drives three things: the threshold that fails
the build, the row in the run report, and the table below.

**The tables below are generated from
[`src/domain/slo-catalog.js`](../src/domain/slo-catalog.js)** by
`npm run docs:slo`. CI runs the same script with `--check`, so a threshold that
changes in code without changing here fails the build.

<!-- generated:slo-catalog -->

### QuickPizza order journey

Gates: `smoke.js`, `load.js`

| Metric | Objective | Rationale |
| --- | --- | --- |
| `http_req_failed` | http_req_failed rate < 0.01 | Under expected peak, fewer than 1% of requests may fail — anything above is user-visible. |
| `http_req_duration` | http_req_duration p(95) < 800ms | 95% of requests inside 800ms keeps a four-step journey under a ~3s perceived total. |
| `http_req_duration` | http_req_duration p(99) < 1500ms | The tail matters: the slowest 1% still has to stay inside a request timeout budget. |
| `pizza_recommendation_duration` | pizza_recommendation_duration p(95) < 1000ms | The recommendation call does real work; it gets a wider budget than a static page. |
| `rating_submit_duration` | rating_submit_duration p(95) < 600ms | A write with no computation behind it should be fast; 600ms is already generous. |
| `checks` | checks rate > 0.99 | Functional expectations must hold under load, not only at rest. |

### QuickPizza beyond capacity

Gates: `stress.js`

| Metric | Objective | Rationale |
| --- | --- | --- |
| `http_req_failed` | http_req_failed rate < 0.15 | Past capacity, degradation is expected and collapse is not: >15% errors ends the run. |

### tojoin.org availability

Gates: `availability.js`

| Metric | Objective | Rationale |
| --- | --- | --- |
| `http_req_failed` | http_req_failed rate < 0.01 | A portfolio that fails to serve is worse than a slow one: the error budget is near zero. |
| `portfolio_page_duration` | portfolio_page_duration p(95) < 2500ms | Edge cold starts inflate the first hit; 2.5s p95 flags a regression without crying wolf. |
| `checks` | checks rate > 0.99 | Every public page must return 200 and actually contain its content. |

<!-- /generated:slo-catalog -->

## Why per-step metrics exist

`http_req_duration` is an aggregate across every request in the journey. A
homepage that answers in 80ms and a recommendation endpoint that answers in
900ms average out to something that looks fine, and the p95 of the aggregate can
sit comfortably under budget while one step of the flow is quietly falling over.

`pizza_recommendation_duration` and `rating_submit_duration` are `Trend` metrics
recorded per step, with their own objectives. They cannot hide behind each
other, and when one of them moves it is immediately clear which part of the
journey regressed.

## Why the stress scenario relaxes them

Gating a stress run on the production SLA would only tell you what you already
knew: past capacity, the SLA breaks. That is the *point* of the run.

`QUICKPIZZA_STRESS_SLA` is derived from the production agreement with
`relaxedTo()` — it keeps one guardrail (a run that collapses entirely is still a
failure) and drops the latency budgets so the degradation curve is observable
across the full ramp instead of being truncated at the first breach.

---

[Architecture](architecture.md) · [Case studies](case-studies/) · [FAQ](faq.md)
