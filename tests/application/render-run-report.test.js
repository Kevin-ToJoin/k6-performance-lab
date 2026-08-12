import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { renderRunReport } from "../../src/application/reporting/render-run-report.js"

const summaryFixture = ({ ok = true } = {}) => ({
  metrics: {
    http_reqs: { type: "counter", values: { count: 6820, rate: 97.4 } },
    http_req_failed: {
      type: "rate",
      values: { rate: 0 },
      thresholds: { "rate<0.01": { ok: true } },
    },
    http_req_duration: {
      type: "trend",
      values: { "p(95)": 201.64, "p(99)": 253.34, med: 88.2, avg: 96.1 },
      thresholds: { "p(95)<800": { ok }, "p(99)<1500": { ok: true } },
    },
    pizza_recommendation_duration: {
      type: "trend",
      values: { "p(95)": 241.79 },
      thresholds: { "p(95)<1000": { ok: true } },
    },
    checks: { type: "rate", values: { rate: 1, passes: 10230, fails: 0 } },
    vus_max: { type: "gauge", values: { max: 15 } },
  },
})

describe("the run report", () => {
  it("leads with the verdict when every objective held", () => {
    const report = renderRunReport(summaryFixture(), { title: "QuickPizza — load", target: "https://example.test" })

    assert.match(report, /## QuickPizza — load/)
    assert.match(report, /\*\*All 4 objectives met\.\*\*/)
  })

  it("leads with the breach count when one did not", () => {
    const report = renderRunReport(summaryFixture({ ok: false }), { title: "run", target: "https://example.test" })

    assert.match(report, /\*\*1 of 4 objectives breached\.\*\*/)
    assert.match(report, /\| `http_req_duration` \| `p\(95\)<800` \| 201\.64ms \| \*\*FAIL\*\* \|/)
  })

  it("puts the observed value next to the objective it was measured against", () => {
    const report = renderRunReport(summaryFixture(), { title: "run", target: "https://example.test" })

    assert.match(report, /\| `http_req_duration` \| `p\(99\)<1500` \| 253\.34ms \| pass \|/)
    assert.match(report, /\| `http_req_failed` \| `rate<0\.01` \| 0\.00% \| pass \|/)
  })

  it("reports per-step trends separately from the aggregate", () => {
    const report = renderRunReport(summaryFixture(), { title: "run", target: "https://example.test" })

    assert.match(report, /`pizza_recommendation_duration` p95 \| 241\.79ms/)
  })

  it("summarises the run's headline numbers", () => {
    const report = renderRunReport(summaryFixture(), { title: "run", target: "https://example.test" })

    assert.match(report, /\| Requests \| 6820 \(97\.4\/s\) \|/)
    assert.match(report, /\| Checks passed \| 10230 \/ 10230 \|/)
    assert.match(report, /\| Peak VUs \| 15 \|/)
  })

  it("still reads as a report when a version of k6 uses the older threshold field", () => {
    const summary = summaryFixture()
    summary.metrics.http_req_duration.thresholds = { "p(95)<800": { passed: true } }

    assert.match(renderRunReport(summary, { title: "run", target: "t" }), /`p\(95\)<800` \| 201\.64ms \| pass/)
  })

  it("says so plainly when a run declared no objectives at all", () => {
    const report = renderRunReport({ metrics: {} }, { title: "run", target: "t" })

    assert.match(report, /no thresholds declared/)
  })
})
