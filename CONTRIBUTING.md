# Contributing

[Home](README.md) › Contributing

Issues and pull requests are welcome, including "this benchmark is wrong
because…" — a performance repository that never gets contradicted is not being
read carefully.

## Getting set up

You need [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) to run
scenarios and Node 20+ to run the unit tests. There are no npm dependencies to
install.

```bash
npm test          # unit + architecture tests, no network, ~0.3s
npm run k6:smoke  # the real thing, against the public demo target
```

## What CI will check

- `npm test` — domain and application behaviour, plus the architecture fitness
  tests in `tests/architecture/`.
- `npm run check:links` — every relative link in the Markdown resolves.
- `npm run k6:smoke` — the journey still works against the live target, and
  every objective in the SLO catalog holds.

## House rules

**Keep the hexagon intact.** `src/domain` and `src/application` must not import
`k6`. That is not a style preference — it is what allows the journeys to be unit
tested, and `tests/architecture/hexagonal-boundaries.test.js` will fail the
build if it is broken. New runtime concerns go in `src/infrastructure`.

**Every threshold gets a rationale.** `ServiceLevelObjective` refuses to be
constructed without one. A limit nobody can justify will be tuned until it
passes, which makes it worse than no limit at all.

**Scenarios stay thin.** A scenario declares load shape and the agreement it is
held to, then delegates. Behaviour belongs in `src/application`.

**Numbers are generated, never typed.** Results in the documentation come from
`handleSummary` output, with the date of the run attached. If a number in a
document cannot be traced to a run, it should not be there.
