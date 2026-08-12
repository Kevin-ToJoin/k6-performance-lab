# Pre-launch checklist audit

[Home](../README.md) › Launch checklist

*A website launch checklist, applied honestly to a public repository.*

This repository was audited against a 19-point "before you launch" checklist
written for marketing websites. A repository is not a website, so about a third
of the items have no meaningful equivalent here — and the useful exercise is
deciding which is which, rather than inventing a box to tick.

Each item below is marked **Applied** (done, with a link), **Adapted** (the
underlying intent, translated to a repository) or **Not applicable** (with the
reason, and where the item *is* satisfied if it lives elsewhere).

| # | Checklist item | Status | How |
| --- | --- | --- | --- |
| 1 | Custom 404 page | **Adapted** | A repository cannot serve a 404 page, but it can ship dead links. [`scripts/check-links.mjs`](../scripts/check-links.mjs) resolves every relative link and heading anchor in every Markdown file and fails CI on a broken one. It caught two while this audit was being written. |
| 2 | CTA above the fold | **Applied** | The [README](../README.md) opens with what this is, a 30-second run command and where the real results are — before any prose. |
| 3 | Internal links | **Applied** | Every document carries a breadcrumb and a footer nav; the README links into architecture, SLOs, case studies, dashboards and FAQ; docs cross-link to the source files they describe. |
| 4 | Thank-you page | **Adapted** | [Credits](../README.md#credits) — Grafana for QuickPizza and k6. There is no conversion funnel to thank anyone at the end of. |
| 5 | Breadcrumbs | **Applied** | Every page under `docs/` starts with `Home › Section` and ends with sibling links. |
| 6 | Case studies | **Applied** | [Three](case-studies/), each from a real dated run with the command that produced it: a [load baseline](case-studies/quickpizza-load-baseline.md), a [stress curve](case-studies/quickpizza-stress-curve.md) and a [production availability watch](case-studies/tojoin-production-availability.md). |
| 7 | Five FAQs | **Applied** | [Seven](faq.md), including the two least comfortable ones: *isn't hexagonal architecture overkill here?* and *do these numbers rot?* |
| 8 | Response-time promise | **Applied** | Two business days (GMT-6), stated in the [README contact section](../README.md#contact), [SECURITY.md](../SECURITY.md) and the [issue template config](../.github/ISSUE_TEMPLATE/config.yml). |
| 9 | Sticky mobile CTA | **Not applicable** | GitHub renders the page; the repository controls no chrome, and no floating element is possible. The equivalent intent — the primary action always within reach — is met by keeping the run command in the first screenful. |
| 10 | robots.txt | **Not applicable** | Crawling of `github.com` is governed by GitHub's own `robots.txt`. A file in the repository would be inert. Discoverability is handled by repository topics and the README instead. |
| 11 | Unique page titles | **Applied** | Every Markdown file has exactly one `H1`, and no two are the same. |
| 12 | Meta descriptions | **Partly — one action left** | Each document carries a one-line italic summary under its title, and `package.json` has a `description`. The **repository description and topics are a GitHub setting** and must be set in the UI — the exact text is in [Actions still needed](#actions-still-needed-not-possible-from-a-commit). |
| 13 | Social share image | **Partly — one action left** | [`docs/assets/social-preview.png`](assets/social-preview.png) is generated at GitHub's 1280×640 spec from [a committed HTML source](assets/social-preview.html), so it can be regenerated when the numbers change. Uploading it is a repository setting. |
| 14 | Maps and directions | **Not applicable** | No physical location is being advertised. Time zone and availability are on [tojoin.org](https://tojoin.org), which is where a hiring conversation belongs. |
| 15 | Real reviews | **Adapted, deliberately partial** | Testimonials would be unverifiable here and inventing them is out of the question. What stands in their place is evidence anyone can check: reproducible runs, dated results, and third-party-verifiable credentials linked from [tojoin.org](https://tojoin.org). |
| 16 | Alt text on images | **Applied** | Both images in the README — the CI badge and the social preview — carry descriptive `alt` text. Diagrams are Mermaid, which renders as text. |
| 17 | Local schema (JSON-LD) | **Not applicable** | GitHub controls the HTML `<head>`; injected structured data is stripped. Schema.org markup for the author lives on [tojoin.org](https://tojoin.org), where it can actually be served. |
| 18 | Privacy policy page | **Applied** | [PRIVACY.md](../PRIVACY.md) — short, because this repository collects nothing. It also documents what the scheduled workflows send where, which is the part that actually matters. |
| 19 | Analytics | **Adapted** | No tracker can be injected into a GitHub page, and adding one to a repository would be theatre. GitHub's own traffic insights cover visitor data; the *measurement* this repository is actually about is the run telemetry — [reports](../reports), job summaries and [dashboards](dashboards.md). |

## Actions still needed (not possible from a commit)

Three items are repository **settings**, not files. They need a maintainer with
admin rights, in Settings → General:

1. **Description** (the "meta description" of a repository):

   > SLO-gated k6 performance testing lab — correlated user journeys, thresholds that fail the build, live Grafana dashboards, hexagonal architecture enforced by tests.

2. **Topics**: `k6`, `performance-testing`, `load-testing`, `sre`, `slo`,
   `grafana`, `hexagonal-architecture`, `qa-automation`, `testing`, `ci-cd`

3. **Social preview**: upload
   [`docs/assets/social-preview.png`](assets/social-preview.png)
   (Settings → General → Social preview). This is what renders when the
   repository is shared on LinkedIn or Slack — without it, a grey default card
   with the raw URL is used.

Optionally, set the repository's **website** field to `https://tojoin.org`.

---

[Architecture](architecture.md) · [FAQ](faq.md) · [Case studies](case-studies/)
