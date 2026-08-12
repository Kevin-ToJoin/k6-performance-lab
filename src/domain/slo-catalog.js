import { MetricName } from "./model/metric-name.js"
import { ServiceLevelAgreement, ServiceLevelObjective } from "./model/service-level-objective.js"

/**
 * Every objective this lab gates on, in one place, each with the reasoning that
 * produced the number. If a limit here changes, the change is visible in a diff
 * and has to be justified in the same line — which is the whole point.
 */

export const QUICKPIZZA_JOURNEY_SLA = new ServiceLevelAgreement("QuickPizza order journey", [
  new ServiceLevelObjective({
    metric: MetricName.HTTP_REQ_FAILED,
    statistic: "rate",
    comparison: "<",
    limit: 0.01,
    unit: "",
    rationale: "Under expected peak, fewer than 1% of requests may fail — anything above is user-visible.",
  }),
  new ServiceLevelObjective({
    metric: MetricName.HTTP_REQ_DURATION,
    statistic: "p",
    percentile: 95,
    comparison: "<",
    limit: 800,
    unit: "ms",
    rationale: "95% of requests inside 800ms keeps a four-step journey under a ~3s perceived total.",
  }),
  new ServiceLevelObjective({
    metric: MetricName.HTTP_REQ_DURATION,
    statistic: "p",
    percentile: 99,
    comparison: "<",
    limit: 1500,
    unit: "ms",
    rationale: "The tail matters: the slowest 1% still has to stay inside a request timeout budget.",
  }),
  new ServiceLevelObjective({
    metric: MetricName.RECOMMENDATION_DURATION,
    statistic: "p",
    percentile: 95,
    comparison: "<",
    limit: 1000,
    unit: "ms",
    rationale: "The recommendation call does real work; it gets a wider budget than a static page.",
  }),
  new ServiceLevelObjective({
    metric: MetricName.RATING_SUBMIT_DURATION,
    statistic: "p",
    percentile: 95,
    comparison: "<",
    limit: 600,
    unit: "ms",
    rationale: "A write with no computation behind it should be fast; 600ms is already generous.",
  }),
  new ServiceLevelObjective({
    metric: MetricName.CHECKS,
    statistic: "rate",
    comparison: ">",
    limit: 0.99,
    unit: "",
    rationale: "Functional expectations must hold under load, not only at rest.",
  }),
])

/**
 * A stress run explores the failure boundary, so gating it on the production
 * SLA would only report the obvious. It keeps one guardrail — total collapse is
 * still a failure — and lets latency degrade freely so the curve is observable.
 */
export const QUICKPIZZA_STRESS_SLA = QUICKPIZZA_JOURNEY_SLA.relaxedTo("QuickPizza beyond capacity", {
  [MetricName.HTTP_REQ_FAILED]: {
    limit: 0.15,
    rationale: "Past capacity, degradation is expected and collapse is not: >15% errors ends the run.",
  },
})

/**
 * Objectives for the production availability watch against tojoin.org.
 * Tighter error budget (it is a static-ish Next.js site on a CDN), looser
 * latency (cold starts on an edge deployment are real and not a defect).
 */
export const PORTFOLIO_AVAILABILITY_SLA = new ServiceLevelAgreement("tojoin.org availability", [
  new ServiceLevelObjective({
    metric: MetricName.HTTP_REQ_FAILED,
    statistic: "rate",
    comparison: "<",
    limit: 0.01,
    unit: "",
    rationale: "A portfolio that fails to serve is worse than a slow one: the error budget is near zero.",
  }),
  new ServiceLevelObjective({
    metric: MetricName.PORTFOLIO_PAGE_DURATION,
    statistic: "p",
    percentile: 95,
    comparison: "<",
    limit: 2500,
    unit: "ms",
    rationale: "Edge cold starts inflate the first hit; 2.5s p95 flags a regression without crying wolf.",
  }),
  new ServiceLevelObjective({
    metric: MetricName.CHECKS,
    statistic: "rate",
    comparison: ">",
    limit: 0.99,
    unit: "",
    rationale: "Every public page must return 200 and actually contain its content.",
  }),
])
