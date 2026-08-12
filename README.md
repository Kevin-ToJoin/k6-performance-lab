<img src="docs/assets/social-preview.png" alt="k6 Performance Lab — SLO-gated load testing. 30,239 requests at 100 virtual users, 0.00% failed, 73 unit and architecture tests." width="100%">

# k6 Performance Lab

**Performance testing that can fail a build.** Correlated user journeys, service
level objectives that gate CI, generated reports, live Grafana dashboards — on a
hexagonal architecture whose boundaries are enforced by tests rather than by a
diagram.

[![CI status](https://github.com/Kevin-ToJoin/k6-performance-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/Kevin-ToJoin/k6-performance-lab/actions/workflows/ci.yml)
[![Production availability watch against tojoin.org](https://github.com/Kevin-ToJoin/k6-performance-lab/actions/workflows/production-availability.yml/badge.svg)](https://github.com/Kevin-ToJoin/k6-performance-lab/actions/workflows/production-availability.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

```bash
git clone https://github.com/Kevin-ToJoin/k6-performance-lab.git
cd k6-performance-lab
npm test            # 73 unit + architecture tests, no network, ~0.4s
npm run k6:smoke    # a real run against a live target, ~3s
```

No dependencies to install, no credentials, no environment to set up. Then read
the [case studies](docs/case-studies/) — three dated runs with the commands that
produced them.

**Contents** · [What makes it a test](#what-makes-this-a-test-and-not-a-traffic-generator)
· [Results](#results-from-real-runs) · [Architecture](#architecture)
· [Running it](#running-it) · [Dashboards](#live-dashboards)
· [CI](#what-runs-in-ci) · [Docs](#documentation) · [Contact](#contact)

---

## What makes this a test, and not a traffic generator

**The journey is correlated.** Each iteration browses the homepage, reads a
quote, requests a pizza recommendation, then rates *that specific pizza* — the id
comes out of the recommendation response and goes into the rating request, the
way a real client would. Hammering one static URL measures a CDN; only a flow
that carries state between steps exercises session handling, write paths and
caches. The rule is enforced in the domain: `PizzaRecommendation` cannot be
constructed without an id, and when the recommendation fails the rating step is
skipped rather than fabricating one.

**Thresholds are the assertions.** [Every objective](docs/service-level-objectives.md)
is a value object that refuses to exist without a written rationale, and renders
itself into the threshold k6 enforces. A breach exits non-zero, which is what
lets a pipeline gate on performance instead of publishing numbers nobody reads.

**Per-step metrics can't hide behind each other.** `pizza_recommendation_duration`
and `rating_submit_duration` are separate `Trend` metrics with their own budgets.
An aggregate p95 will happily conceal one slow step behind three fast ones.

**Reports are generated, never transcribed.** A pure renderer turns k6's summary
into the terminal output, the CI job summary and the committed artefact. No
number in this repository was typed by hand.

**The journeys are unit tested.** Because they depend on ports rather than on
`k6/http`, the exact code that runs at 100 virtual users also runs in `npm test`
against in-memory fakes, in under a second, with no network — so *"the
recommendation service is down"* is an ordinary test case instead of something
you wait for production to demonstrate.

## Results from real runs

All three ran on 2026-08-12 against live targets with k6 v0.54.0. Full write-ups,
including what each run does **not** show, are in [docs/case-studies/](docs/case-studies/).

| Run | Load | Result | Detail |
| --- | --- | --- | --- |
| [Load baseline](docs/case-studies/quickpizza-load-baseline.md) | 15 VUs, 40s steady state | 8,296 requests · p95 **177ms** · p99 **207ms** · 0.00% failed · 12,444/12,444 checks | All 6 objectives met |
| [Stress curve](docs/case-studies/quickpizza-stress-curve.md) | ramp to 100 VUs | 30,239 requests at 403 req/s · p95 **269ms** · p99 **495ms** · 0.00% failed | Guardrail held |
| [Production watch](docs/case-studies/tojoin-production-availability.md) | 2 VUs, 30s, daily in CI | 456 requests against [tojoin.org](https://tojoin.org) · p95 **176ms** · 608/608 checks | All 3 objectives met |

**The comparison is the point.** Between 15 and 100 virtual users, throughput
rose 241% and the median got *marginally faster* — while p99 more than doubled,
from 207ms to 495ms. A dashboard built on averages would have shown a system
under no stress at all. The tail detaching from the median is queueing, and it is
the earliest honest signal that a system is nearing its limit. Per-step metrics
then say where: the recommendation endpoint absorbed +117% at p95, the rating
write +92%.

## Architecture

```mermaid
flowchart LR
    S["scenarios/<br/>load shape + which SLA applies"]
    A["application/<br/>journeys as use cases"]
    D["domain/<br/>SLOs, correlation, metric names"]
    K["k6 adapters<br/>http · group/check/Trend"]
    F["test fakes<br/>in-memory"]

    S -->|composition root| A
    A --> D
    A -->|ports| K
    A -->|same ports| F
    K --> R(["k6 runtime — real load"])
    F --> T(["npm test — 0.4s, no network"])
```

Dependencies point inwards without exception: the domain does not know k6
exists, the application knows there is *an* HTTP client and *a* way to report but
not which one, and only the composition root knows both halves. Scenarios own
one thing — the load profile and the agreement they are held to.

That is not enforced by good intentions.
[`tests/architecture/hexagonal-boundaries.test.js`](tests/architecture/hexagonal-boundaries.test.js)
parses every import in `src/` and `scenarios/` and fails the build when the
domain imports the runtime, when a layer reaches outwards, when a scenario builds
its own dependencies — or when a scenario runs with no SLO gate at all, which
would make it a traffic generator wearing a test's clothes.

Full reasoning, including the [trade-offs](docs/architecture.md#trade-offs) and
where this layout is *not* worth it: [docs/architecture.md](docs/architecture.md).

## Running it

```bash
npm run k6:smoke         # ~3s   — 1 VU, the critical path. Run this first.
npm run k6:load          # ~70s  — ramp to expected peak and hold
npm run k6:stress        # ~75s  — past capacity, to find where it bends
npm run k6:availability  # ~30s  — production SLO check against tojoin.org
```

Point any scenario somewhere else without touching the code:

```bash
k6 run -e BASE_URL=https://staging.example.com scenarios/quickpizza/load.js
```

Only against targets you are authorised to test — see [SECURITY.md](SECURITY.md).

Every run writes `reports/<scenario>.md` and `reports/<scenario>.json` next to
the terminal summary.

## Live dashboards

```bash
docker compose up -d
k6 run --out influxdb=http://localhost:8086/k6 scenarios/quickpizza/load.js
# Grafana at http://localhost:3000 — datasource and dashboard auto-provisioned
```

Three rows: the verdict, the latency curve with median/p95/p99 on one axis
against the VU ramp, and the per-step timings. Details and limits in
[docs/dashboards.md](docs/dashboards.md).

## What runs in CI

| Workflow | When | What it gates on |
| --- | --- | --- |
| [CI](.github/workflows/ci.yml) | every push and PR, weekly | Unit, application and architecture tests; documentation links; SLO docs match the catalog; then a live smoke run |
| [Production availability](.github/workflows/production-availability.yml) | daily | Every public page of [tojoin.org](https://tojoin.org) returns 200, renders its content and stays inside its latency budget |
| [Load test](.github/workflows/load-test.yml) | manual, plus a weekly baseline | The full load or stress profile, with the objectives table published to the job summary |

The load profile is deliberately not on every push: a load test that runs
constantly against a shared public target teaches you about the target's
neighbours, not about your changes.

## Documentation

| | |
| --- | --- |
| [Architecture](docs/architecture.md) | Why a hexagon, what it buys, and when it is overkill |
| [Service level objectives](docs/service-level-objectives.md) | Every objective and the reasoning behind its number — generated from code |
| [Case studies](docs/case-studies/) | Three real dated runs, and what each one does not show |
| [Dashboards](docs/dashboards.md) | The live Grafana stack, and its limits |
| [FAQ](docs/faq.md) | Seven questions, including the uncomfortable ones |
| [Launch checklist audit](docs/launch-checklist.md) | A website launch checklist applied honestly to a repository |
| [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Privacy](PRIVACY.md) | House rules, safe use, and what is collected (nothing) |

## Project layout

```
src/
  domain/          # SLOs, correlation rules, metric names, port contracts — no k6
  application/     # the journeys, as use cases over ports — no k6
  infrastructure/  # k6 adapters, config, reporting, composition root
scenarios/
  quickpizza/      # smoke · load · stress
  portfolio/       # production availability watch
tests/
  domain/ application/ architecture/ infrastructure/
docs/              # architecture, SLOs, case studies, dashboards, FAQ
grafana/           # auto-provisioned datasource and dashboard
scripts/           # link checker, SLO documentation generator
```

## Credits

[QuickPizza](https://github.com/grafana/quickpizza) and
[k6](https://github.com/grafana/k6) are built and published by
[Grafana Labs](https://grafana.com). QuickPizza exists so that people can
practise load testing against something real without pointing traffic at
somebody's production — this repository is a direct beneficiary of that, and the
reason every number here is reproducible by anyone in two minutes.

## Contact

**Kevin Alberto López Tojin** — Senior QA Automation Engineer / SDET, based in
Guatemala (GMT-6). Quality architecture for high-transaction, cloud-native
banking systems: automation frameworks across web, mobile and API, CI/CD
integration, performance engineering.

- **Email:** [kevin@tojoin.org](mailto:kevin@tojoin.org) — **replies within two business days**
- **Portfolio:** [tojoin.org](https://tojoin.org)
- **LinkedIn:** [kevin-alberto-lopez-tojin](https://www.linkedin.com/in/kevin-alberto-lopez-tojin-7101a91b6/)

Open to selective remote and international opportunities.

## License

[MIT](LICENSE) © 2026 Kevin Alberto López Tojin
