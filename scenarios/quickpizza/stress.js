// Stress — push past expected peak until the shape of the latency curve changes.
//
// The question is not "does it pass?" but "where does it start to bend, and
// does it bend or break?". Only one guardrail is kept (a run that collapses
// entirely is a failure); latency is deliberately ungated so the degradation is
// observable rather than truncated at the first breach.
import { QUICKPIZZA_STRESS_SLA } from "../../src/domain/slo-catalog.js"
import { quickPizzaOrderJourney, quickPizzaTarget } from "../../src/infrastructure/composition-root.js"
import { createSummaryHandler } from "../../src/infrastructure/reporting/handle-summary.js"

export const options = {
  scenarios: {
    beyond_capacity: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "20s", target: 30 },
        { duration: "20s", target: 60 },
        { duration: "20s", target: 100 },
        { duration: "15s", target: 0 },
      ],
      gracefulRampDown: "10s",
    },
  },
  thresholds: QUICKPIZZA_STRESS_SLA.toK6Thresholds(),
  // Not gated on latency, but very much interested in it: report the whole
  // curve so the shape of the degradation is visible in the summary.
  summaryTrendStats: QUICKPIZZA_STRESS_SLA.summaryTrendStats([
    "avg",
    "min",
    "med",
    "p(90)",
    "p(95)",
    "p(99)",
    "max",
  ]),
}

export default quickPizzaOrderJourney

export const handleSummary = createSummaryHandler({
  name: "quickpizza-stress",
  title: "QuickPizza — stress",
  target: quickPizzaTarget,
})
