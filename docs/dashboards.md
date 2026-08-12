# Live dashboards

[Home](../README.md) › Dashboards

*Watching a run happen, instead of reading about it afterwards.*

The terminal summary tells you how a run ended. A dashboard tells you *when*
during the run things changed — which is where the useful information is, since
the moment latency starts climbing is usually a different moment from the one
where it breaches a threshold.

## Start it

```bash
docker compose up -d
k6 run --out influxdb=http://localhost:8086/k6 scenarios/quickpizza/load.js
```

Open <http://localhost:3000> — Grafana provisions the datasource and the
dashboard on boot, so there is nothing to import. When you are done:

```bash
docker compose down -v
```

## What the dashboard shows

| Row | Panels | Why it is there |
| --- | --- | --- |
| **Verdict** | failed requests, checks succeeded, requests/sec, virtual users | The four numbers that decide whether the run passed, colour-coded against the same budgets the thresholds enforce. |
| **Latency** | median vs p95 vs p99, load applied | The gap between the median and the tail is the early warning: when p99 detaches from p95, requests are queueing. Plotted against the VU curve, so cause and effect line up on the same time axis. |
| **Per-step timings** | recommendation p95, rating p95, portfolio page p95, failed checks | Which part of the journey moved. An aggregate p95 can hide a slow step behind a fast one; these cannot. |

The stress case study is the clearest example of why the median panel and the
p99 panel are on the same axis: at seven times the load,
[the median got marginally faster while p99 more than doubled](case-studies/quickpizza-stress-curve.md).

## How it is wired

```
k6 ──stream──▶ InfluxDB 1.8 ──query──▶ Grafana
                (database: k6)          (auto-provisioned)
```

- [`docker-compose.yml`](../docker-compose.yml) — the two containers, with a
  healthcheck so Grafana does not start querying a database that is not up yet.
- [`grafana/provisioning/datasources/influxdb.yml`](../grafana/provisioning/datasources/influxdb.yml)
  — the datasource, pinned to the uid `k6-influxdb`. The uid matters: the
  dashboard references the datasource by it, and a generated one would leave
  every panel reporting *"datasource not found"*.
- [`grafana/provisioning/dashboards/k6-load-test.json`](../grafana/provisioning/dashboards/k6-load-test.json)
  — the dashboard itself, in version control, reviewable in a diff.

[`tests/infrastructure/grafana-provisioning.test.js`](../tests/infrastructure/grafana-provisioning.test.js)
runs in CI and fails the build if a panel points at an unprovisioned datasource,
queries a metric no scenario records, or if a custom metric is recorded but
never charted anywhere.

## Notes and limits

- **This stack is for a laptop, not a network.** Anonymous admin access and an
  unauthenticated database are deliberate conveniences for local use, and are
  called out in [SECURITY.md](../SECURITY.md). Do not expose these ports.
- **InfluxDB 1.8 is what k6's built-in `--out influxdb` speaks.** It is old, and
  it is still the shortest path from a local run to a live graph with no
  additional binaries. For a longer-lived setup, k6 also supports Prometheus
  remote-write (`--out experimental-prometheus-rw`), which is the better choice
  when the metrics need to outlive the laptop.
- **Nothing in CI depends on this.** The pipeline gates on thresholds and
  publishes generated reports; dashboards are for watching, not for gating.

---

[Architecture](architecture.md) · [Service level objectives](service-level-objectives.md) ·
[Case studies](case-studies/) · [FAQ](faq.md)
