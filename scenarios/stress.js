// Stress test: push well past expected peak traffic to find where the
// system (or its rate limiter) actually breaks. Thresholds are intentionally
// looser here — the goal isn't "pass/fail", it's finding the breaking point,
// so this is typically run manually rather than gated in CI.
import { userJourney } from "../lib/journey.js"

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
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.15"], // expect degradation, not collapse
  },
}

export default function () {
  userJourney()
}
