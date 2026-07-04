// Smoke test: does the critical path work at all, under minimal load?
// Run this first, on every change — it's cheap and catches broken
// deployments before you bother running load/stress.
import { userJourney } from "../lib/journey.js"
import { thresholds } from "../lib/thresholds.js"

export const options = {
  vus: 1,
  iterations: 5,
  thresholds,
}

export default function () {
  userJourney()
}
