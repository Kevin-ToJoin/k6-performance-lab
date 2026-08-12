// Production availability watch — tojoin.org, the author's own live site.
//
// Runs on a schedule in CI and gates on real objectives: every public page must
// return 200, actually contain its content, and stay inside its latency budget.
// Deliberately gentle (2 VUs, 30 seconds): the goal is a trustworthy signal
// from production, not pressure on it. Load and stress work belongs on the
// QuickPizza target, which exists to be hammered.
import { PORTFOLIO_AVAILABILITY_SLA } from "../../src/domain/slo-catalog.js"
import { portfolioAvailabilityJourney, portfolioTarget } from "../../src/infrastructure/composition-root.js"
import { createSummaryHandler } from "../../src/infrastructure/reporting/handle-summary.js"

export const options = {
  scenarios: {
    availability_watch: {
      executor: "constant-vus",
      vus: 2,
      duration: "30s",
    },
  },
  thresholds: PORTFOLIO_AVAILABILITY_SLA.toK6Thresholds(),
  summaryTrendStats: PORTFOLIO_AVAILABILITY_SLA.summaryTrendStats(),
}

export default portfolioAvailabilityJourney

export const handleSummary = createSummaryHandler({
  name: "portfolio-availability",
  title: "tojoin.org — production availability",
  target: portfolioTarget,
})
