// Smoke — does the critical path work at all, under minimal load?
//
// Cheap enough to run on every push: one virtual user, five iterations, a few
// seconds. It answers "is this build broken?" before anyone spends 70 seconds
// on a load test whose numbers would be meaningless anyway.
import { QUICKPIZZA_JOURNEY_SLA } from "../../src/domain/slo-catalog.js"
import { quickPizzaOrderJourney, quickPizzaTarget } from "../../src/infrastructure/composition-root.js"
import { createSummaryHandler } from "../../src/infrastructure/reporting/handle-summary.js"

export const options = {
  vus: 1,
  iterations: 5,
  thresholds: QUICKPIZZA_JOURNEY_SLA.toK6Thresholds(),
  summaryTrendStats: QUICKPIZZA_JOURNEY_SLA.summaryTrendStats(),
}

export default quickPizzaOrderJourney

export const handleSummary = createSummaryHandler({
  name: "quickpizza-smoke",
  title: "QuickPizza — smoke",
  target: quickPizzaTarget,
})
