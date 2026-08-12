# Architecture

[Home](../README.md) › Architecture

*Why a load-testing repository is built as a hexagon, and what that buys.*

## The problem with the usual k6 script

The default shape of a k6 project is a handful of scripts that each import
`k6/http`, build a URL, assert a status code and record a metric. It works, and
it stops working the moment there is more than one of them: the journey logic,
the runtime calls and the load profile are fused into the same file, so the only
way to run the journey is to start a load test, the only way to test the test is
to read it, and the third scenario is a copy of the second with different
numbers.

This repository separates the three.

## The shape

```mermaid
flowchart LR
    subgraph driving["Driving side"]
        S["scenarios/<br/>load shape + which SLA applies"]
    end

    subgraph inside["Inside the hexagon — no runtime imports"]
        A["application/<br/>journeys as use cases"]
        D["domain/<br/>SLOs, correlation rules, metric names"]
    end

    subgraph driven["Driven side — adapters"]
        K["k6-http-client<br/>k6-telemetry"]
        F["fakeHttpClient<br/>recordingTelemetry"]
    end

    S -->|"composition root"| A
    A --> D
    A -->|"HttpClient / Telemetry ports"| K
    A -->|"same ports"| F
    K --> R(["k6 runtime<br/>real HTTP, real load"])
    F --> T(["npm test<br/>no network, 0.3s"])
```

| Layer | Contains | May import |
| --- | --- | --- |
| `src/domain` | SLOs, the correlation rule, metric names, port contracts | nothing |
| `src/application` | The journeys, as use cases over ports | `src/domain` |
| `src/infrastructure` | k6 adapters, environment config, the composition root | anything |
| `scenarios` | Load shape and the agreement to gate on | the composition root and the SLO catalog |
| `tests` | Domain, application (via fakes) and architecture rules | anything |

Dependencies point inwards, without exception. The domain does not know k6
exists; the application knows there is *an* HTTP client and *a* way to report,
not which one; only `src/infrastructure/composition-root.js` knows both halves.

## What it actually buys

**The journeys are unit tested.** `tests/application/` runs the exact code that
runs at 100 virtual users, against in-memory fakes, in under a second, with no
network and no mocking library. That is how a test like *"when the recommendation
fails, the journey does not invent a pizza id and submit a rating anyway"* can
exist at all — reproducing that against a live service would mean waiting for
the service to have a bad day.

**The load profile is the only thing a scenario owns.** `smoke.js`, `load.js`
and `stress.js` differ in their executor, their stages and the agreement they
are held to. Not one line of journey logic is duplicated between them, so a
change to the flow cannot be applied to two scenarios and forgotten in the
third.

**Retargeting is configuration.** The same journey runs against the public demo,
a local build or a staging deployment via `-e BASE_URL=…`, because the base URL
is an adapter concern and the journey never sees it.

**Reports are generated, not transcribed.** `renderRunReport` is a pure function
over k6's summary payload, so it is unit tested like anything else, and the same
renderer produces the terminal output, the CI job summary and the artefact.

## The rules are enforced, not documented

Layer diagrams decay. Not in one bad commit — in twenty small convenient ones,
each of which "just needs" one import.

[`tests/architecture/hexagonal-boundaries.test.js`](../tests/architecture/hexagonal-boundaries.test.js)
parses the imports of every file under `src/` and `scenarios/` and fails the
build when:

- anything in `src/domain` or `src/application` imports `k6` or `k6/*`;
- the domain reaches out to the application or infrastructure layer;
- the application depends on an adapter instead of a port;
- a scenario builds its own dependencies instead of asking the composition root;
- a scenario runs without an SLO gate at all.

That last one matters more than it looks: a scenario with no thresholds is a
traffic generator wearing a test's clothes. It can never fail, so it can never
tell you anything.

## Where things live

```
src/
  domain/
    model/
      metric-name.js               # the one place metric strings are spelled
      pizza-recommendation.js      # correlation as a domain rule, with validation
      service-level-objective.js   # SLO + SLA value objects, k6-agnostic
    ports/
      http-client.js               # the HTTP capability a journey needs
      telemetry.js                 # step / verify / recordDuration
    slo-catalog.js                 # every objective, each with its rationale
  application/
    quickpizza-order-journey.js    # the four-step correlated journey
    portfolio-availability-journey.js
    reporting/render-run-report.js # summary payload → Markdown, pure
  infrastructure/
    k6/k6-http-client.js           # HttpClient port, backed by k6/http
    k6/k6-telemetry.js             # Telemetry port, backed by group/check/Trend
    config/environment.js          # the only module that reads __ENV
    reporting/handle-summary.js    # k6's end-of-test hook
    composition-root.js            # the only module that knows both halves
scenarios/
  quickpizza/{smoke,load,stress}.js
  portfolio/availability.js
tests/
  domain/ application/ architecture/ support/
```

## Trade-offs

This is more structure than a three-script repository needs, and that is a fair
criticism to make of it. Two things justify the cost here: the journeys carry
real logic worth testing in isolation (correlation, failure handling, per-step
metrics), and the layout is the same one that survives at the scale this is
modelled on — a suite of journeys across dozens of services, maintained by a
team, gating a pipeline.

At three scripts and no logic, a flat layout is the right call. The moment a
second journey shares a step with the first, it stops being.

---

[Service level objectives](service-level-objectives.md) ·
[Case studies](case-studies/) · [Dashboards](dashboards.md) · [FAQ](faq.md)
