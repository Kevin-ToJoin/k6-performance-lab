import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { MetricName } from "../../src/domain/model/metric-name.js"
import { ServiceLevelAgreement, ServiceLevelObjective } from "../../src/domain/model/service-level-objective.js"
import { QUICKPIZZA_JOURNEY_SLA, QUICKPIZZA_STRESS_SLA } from "../../src/domain/slo-catalog.js"

const anObjective = (overrides = {}) =>
  new ServiceLevelObjective({
    metric: MetricName.HTTP_REQ_DURATION,
    statistic: "p",
    percentile: 95,
    comparison: "<",
    limit: 800,
    unit: "ms",
    rationale: "keeps the journey inside a perceptible budget",
    ...overrides,
  })

describe("ServiceLevelObjective", () => {
  it("renders the k6 threshold expression for a percentile objective", () => {
    assert.equal(anObjective().toThresholdExpression(), "p(95)<800")
  })

  it("renders the k6 threshold expression for a rate objective", () => {
    const objective = anObjective({ metric: MetricName.HTTP_REQ_FAILED, statistic: "rate", percentile: undefined, limit: 0.01 })
    assert.equal(objective.toThresholdExpression(), "rate<0.01")
  })

  it("describes itself for humans, units included", () => {
    assert.equal(anObjective().describe(), "http_req_duration p(95) < 800ms")
  })

  it("refuses a percentile objective with no percentile", () => {
    assert.throws(() => anObjective({ percentile: undefined }), /no percentile/)
  })

  it("refuses a budget nobody justified", () => {
    assert.throws(() => anObjective({ rationale: "" }), /rationale/)
  })

  it("refuses statistics and comparisons k6 would not understand", () => {
    assert.throws(() => anObjective({ statistic: "p99" }), /Unsupported statistic/)
    assert.throws(() => anObjective({ comparison: "=<" }), /Unsupported comparison/)
  })

  it("is immutable once built", () => {
    const objective = anObjective()
    assert.throws(() => {
      objective.limit = 5000
    }, TypeError)
  })
})

describe("ServiceLevelAgreement", () => {
  it("collapses several objectives on one metric into a single k6 threshold array", () => {
    const sla = new ServiceLevelAgreement("two budgets, one metric", [
      anObjective(),
      anObjective({ percentile: 99, limit: 1500, rationale: "the tail still has to fit a timeout" }),
    ])

    assert.deepEqual(sla.toK6Thresholds(), { http_req_duration: ["p(95)<800", "p(99)<1500"] })
  })

  it("refuses an agreement with nothing to breach", () => {
    assert.throws(() => new ServiceLevelAgreement("empty", []), /cannot fail/)
  })

  it("asks the summary for every percentile it gates on", () => {
    const sla = new ServiceLevelAgreement("tails", [
      anObjective(),
      anObjective({ percentile: 99, limit: 1500, rationale: "the tail still has to fit a timeout" }),
      anObjective({ metric: MetricName.HTTP_REQ_FAILED, statistic: "rate", percentile: undefined, limit: 0.01 }),
    ])

    assert.deepEqual(sla.summaryTrendStats(), ["avg", "min", "med", "max", "p(95)", "p(99)"])
  })

  it("documents itself as a Markdown table", () => {
    const table = new ServiceLevelAgreement("one", [anObjective()]).toMarkdownTable()
    assert.match(table, /\| Metric \| Objective \| Rationale \|/)
    assert.match(table, /http_req_duration p\(95\) < 800ms/)
  })

  it("relaxes only the objectives named, and drops the rest", () => {
    const relaxed = QUICKPIZZA_JOURNEY_SLA.relaxedTo("stress", {
      [MetricName.HTTP_REQ_FAILED]: { limit: 0.15, rationale: "degradation is expected, collapse is not" },
    })

    assert.deepEqual(relaxed.toK6Thresholds(), { http_req_failed: ["rate<0.15"] })
  })
})

describe("the SLO catalog", () => {
  it("gates the load scenario on latency, errors and functional checks", () => {
    const thresholds = QUICKPIZZA_JOURNEY_SLA.toK6Thresholds()

    assert.deepEqual(thresholds[MetricName.HTTP_REQ_DURATION], ["p(95)<800", "p(99)<1500"])
    assert.deepEqual(thresholds[MetricName.HTTP_REQ_FAILED], ["rate<0.01"])
    assert.deepEqual(thresholds[MetricName.CHECKS], ["rate>0.99"])
  })

  it("keeps a per-step budget for every custom metric the journey records", () => {
    const thresholds = QUICKPIZZA_JOURNEY_SLA.toK6Thresholds()

    assert.ok(thresholds[MetricName.RECOMMENDATION_DURATION], "recommendation step has no budget")
    assert.ok(thresholds[MetricName.RATING_SUBMIT_DURATION], "rating step has no budget")
  })

  it("lets the stress run degrade without letting it collapse", () => {
    const thresholds = QUICKPIZZA_STRESS_SLA.toK6Thresholds()

    assert.deepEqual(Object.keys(thresholds), [MetricName.HTTP_REQ_FAILED])
    assert.deepEqual(thresholds[MetricName.HTTP_REQ_FAILED], ["rate<0.15"])
  })

  it("explains every budget it declares", () => {
    for (const objective of QUICKPIZZA_JOURNEY_SLA.objectives) {
      assert.ok(objective.rationale.length > 20, `${objective.metric} has a token rationale`)
    }
  })
})
