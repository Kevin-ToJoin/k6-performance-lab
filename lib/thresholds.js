// Shared SLO-style thresholds. k6 fails the run (non-zero exit code) if any
// of these are breached — this is what makes a load test a *test*, not just
// a traffic generator: CI can gate on it the same way it gates on assertions.
export const thresholds = {
  http_req_failed: ["rate<0.01"], // <1% errors across the whole run
  http_req_duration: ["p(95)<800", "p(99)<1500"],
  pizza_recommendation_duration: ["p(95)<1000"],
  rating_submit_duration: ["p(95)<600"],
  checks: ["rate>0.99"],
}
