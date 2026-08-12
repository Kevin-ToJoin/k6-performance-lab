/**
 * Metric names the domain reasons about.
 *
 * Built-in names are k6's own; custom names are ours. They live here — not
 * scattered across scenarios — because an SLO, a Trend and a Grafana panel all
 * have to agree on the exact string, and a typo silently produces a threshold
 * that can never fail.
 */
export const MetricName = Object.freeze({
  // k6 built-ins
  HTTP_REQ_DURATION: "http_req_duration",
  HTTP_REQ_FAILED: "http_req_failed",
  CHECKS: "checks",

  // custom, per-step timings
  RECOMMENDATION_DURATION: "pizza_recommendation_duration",
  RATING_SUBMIT_DURATION: "rating_submit_duration",
  PORTFOLIO_PAGE_DURATION: "portfolio_page_duration",
})

/** Custom metrics have to be registered with the runtime before first use. */
export const CUSTOM_METRIC_NAMES = Object.freeze([
  MetricName.RECOMMENDATION_DURATION,
  MetricName.RATING_SUBMIT_DURATION,
  MetricName.PORTFOLIO_PAGE_DURATION,
])
