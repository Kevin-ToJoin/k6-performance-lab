// Load test: simulate expected real-world traffic and confirm the SLOs in
// thresholds.js hold under it — ramp up, hold, ramp down.
import { userJourney } from "../lib/journey.js"
import { thresholds } from "../lib/thresholds.js"

export const options = {
  scenarios: {
    ramping_traffic: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "20s", target: 15 }, // ramp-up
        { duration: "40s", target: 15 }, // hold — steady state
        { duration: "10s", target: 0 }, // ramp-down
      ],
    },
  },
  thresholds,
}

export default function () {
  userJourney()
}
