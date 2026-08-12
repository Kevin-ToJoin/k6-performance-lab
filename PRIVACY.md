# Privacy

[Home](README.md) › Privacy

*What this repository collects: nothing.*

## From you

This repository contains no tracking, no analytics, no telemetry and no
third-party scripts. Cloning it, reading it or running it sends nothing to the
author.

Visitor statistics for the GitHub page itself (views, clones, referrers) are
collected by GitHub under
[its own privacy statement](https://docs.github.com/site-policy/privacy-policies/github-privacy-statement)
and are visible only to the repository's maintainers. Nothing in this
repository adds to them.

## From runs you perform

Running a scenario sends HTTP requests from *your* machine to whichever target
you point it at, and writes results to `reports/` on your disk. Nothing is
transmitted to the author. If you stream metrics with `--out influxdb=…`, they
go to the InfluxDB instance you specify — with the provided `docker-compose.yml`,
that is a container on your own machine.

## From the scheduled workflows

The workflows in [`.github/workflows/`](.github/workflows/) run on GitHub's
infrastructure under the repository owner's account and send requests to two
targets: `quickpizza.grafana.com` (Grafana's public demo) and `tojoin.org` (the
author's own site). Results are stored as GitHub Actions artefacts and job
summaries, visible to anyone who can see the repository, and expire on the
retention windows set in each workflow (30–90 days). They contain timing data
only — no personal data is collected, and none could be, since the requests
carry no user identity.

## Contact

Questions about this, or about the site at [tojoin.org](https://tojoin.org)
(which has its own [privacy notice](https://tojoin.org/privacidad)):
**kevin@tojoin.org**, answered within two business days (GMT-6).
