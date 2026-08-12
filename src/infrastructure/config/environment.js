/**
 * The one place that reads the outside world.
 *
 * Scenarios take their target from the environment so the same journey can be
 * pointed at a local build, a staging deployment or the public demo without a
 * code change: `k6 run -e BASE_URL=http://localhost:3333 scenarios/…`.
 */

/** k6 exposes `__ENV`; outside k6 (unit tests, tooling) fall back to an empty set. */
const env = typeof __ENV !== "undefined" ? __ENV : {}

export const QUICKPIZZA_BASE_URL = env.BASE_URL || "https://quickpizza.grafana.com"

export const PORTFOLIO_BASE_URL = env.PORTFOLIO_URL || "https://tojoin.org"

/**
 * QuickPizza's public demo accepts any non-empty bearer token; this is the
 * value Grafana publishes in its own examples, not a credential. Real targets
 * take theirs from `-e API_TOKEN=…`, which never lands in the repository.
 */
export const API_TOKEN = env.API_TOKEN || "abcdef0123456789"

/** Where `handleSummary` writes machine- and human-readable results. */
export const REPORT_DIR = env.REPORT_DIR || "reports"
