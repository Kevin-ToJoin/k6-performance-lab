# Security policy

## Reporting a vulnerability

Email **kevin@tojoin.org** with the details. Expect an acknowledgement within
two business days (GMT-6) and an assessment within five.

Please do not open a public issue for anything exploitable.

## Scope and safe use

This repository is a load-testing lab. Two things follow from that, and both
matter more than the code itself:

- **Only run these scenarios against targets you are authorised to test.**
  The defaults point at [quickpizza.grafana.com](https://quickpizza.grafana.com),
  Grafana's public demo application, which exists to be load-tested, and at
  [tojoin.org](https://tojoin.org), which belongs to the author. Pointing a
  stress scenario at infrastructure you do not own is, in most jurisdictions, a
  denial-of-service attack, and nothing in this repository makes it otherwise.
- **The scenarios against tojoin.org are deliberately gentle** — two virtual
  users for thirty seconds. It is an availability signal from production, not
  pressure on production. Keep it that way if you fork this.

## Credentials

There are no secrets in this repository and none are needed to run it.

The `API_TOKEN` default in `src/infrastructure/config/environment.js` is the
placeholder value Grafana publishes in QuickPizza's own examples — the demo
accepts any non-empty bearer token. Real targets take theirs from the
environment (`k6 run -e API_TOKEN=…`) or from a CI secret, and never from a
committed file.
