// Load — expected peak traffic, held long enough to mean something.
//
// Ramp to 15 concurrent users, hold for 40s, ramp down. The hold is the part
// that matters: a spike can be absorbed by buffers and connection pools, a
// sustained plateau cannot, so the steady-state window is where the SLOs are
// actually earned.
import { QUICKPIZZA_JOURNEY_SLA } from "../../src/domain/slo-catalog.js"
import { quickPizzaOrderJourney, quickPizzaTarget } from "../../src/infrastructure/composition-root.js"
import { createSummaryHandler } from "../../src/infrastructure/reporting/handle-summary.js"

export const options = {
  scenarios: {
    ramping_traffic: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "20s", target: 15 }, // ramp up
        { duration: "40s", target: 15 }, // steady state — the measurement window
        { duration: "10s", target: 0 }, // ramp down
      ],
      gracefulRampDown: "10s",
    },
  },
  thresholds: QUICKPIZZA_JOURNEY_SLA.toK6Thresholds(),
  summaryTrendStats: QUICKPIZZA_JOURNEY_SLA.summaryTrendStats(),
}

export default quickPizzaOrderJourney

export const handleSummary = createSummaryHandler({
  name: "quickpizza-load",
  title: "QuickPizza — load",
  target: quickPizzaTarget,
})
