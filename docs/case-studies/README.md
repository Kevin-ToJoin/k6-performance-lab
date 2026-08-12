# Case studies

[Home](../../README.md) › [Docs](../architecture.md) › Case studies

*Real runs, dated, with the command that produced them.*

Every number in these documents came out of `handleSummary` on the run named in
the document. None of them were typed by hand, and none of them are averages of
"a few runs that looked good". Where a figure has been superseded by a later
run, the document says so instead of quietly replacing it.

| Study | Target | What it shows |
| --- | --- | --- |
| [QuickPizza load baseline](quickpizza-load-baseline.md) | `quickpizza.grafana.com` | Expected peak traffic held for 40s against six objectives |
| [Finding the bend, not the break](quickpizza-stress-curve.md) | `quickpizza.grafana.com` | Latency degradation from 15 to 100 concurrent users |
| [Production availability watch](tojoin-production-availability.md) | `tojoin.org` | Daily SLO check against a live site, in CI |

The runs below were executed with k6 v0.54.0. The same scenarios were verified
to produce identical reports on k6 v2.2.0, which is what CI installs — including
the threshold gate itself, which exits `99` on a breach rather than reporting a
failure and passing anyway.

## Reproducing them

```bash
npm run k6:load          # ~70s
npm run k6:stress        # ~75s
npm run k6:availability  # ~30s
```

Results land in `reports/`, which is git-ignored — the reports are outputs, not
sources. Numbers here are updated when a run supersedes them, with a new date.
