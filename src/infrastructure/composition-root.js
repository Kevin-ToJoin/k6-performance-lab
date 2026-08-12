import { createPortfolioAvailabilityJourney } from "../application/portfolio-availability-journey.js"
import { createQuickPizzaOrderJourney } from "../application/quickpizza-order-journey.js"
import { CUSTOM_METRIC_NAMES } from "../domain/model/metric-name.js"
import { API_TOKEN, PORTFOLIO_BASE_URL, QUICKPIZZA_BASE_URL } from "./config/environment.js"
import { createK6HttpClient } from "./k6/k6-http-client.js"
import { createK6Telemetry } from "./k6/k6-telemetry.js"

/**
 * Composition root — the only module that knows both halves of the hexagon.
 *
 * Scenarios import a ready-made journey from here; adapters are constructed at
 * module scope, which under k6 is the init context, exactly where HTTP clients
 * and metric registrations belong. Swapping the k6 adapters for others (a
 * different runtime, a fake, a recorder) is a change to this file alone.
 */

const telemetry = createK6Telemetry({ customMetrics: CUSTOM_METRIC_NAMES })

export const quickPizzaTarget = QUICKPIZZA_BASE_URL
export const portfolioTarget = PORTFOLIO_BASE_URL

export const quickPizzaOrderJourney = createQuickPizzaOrderJourney({
  http: createK6HttpClient({
    baseUrl: QUICKPIZZA_BASE_URL,
    defaultHeaders: {
      "Content-Type": "application/json",
      Authorization: `Token ${API_TOKEN}`,
    },
  }),
  telemetry,
})

/** The public surface of tojoin.org that must never be down. */
export const PORTFOLIO_PAGES = Object.freeze([
  { name: "home", path: "/", mustContain: "Tojin" },
  { name: "certifications", path: "/certificaciones" },
  { name: "privacy", path: "/privacidad" },
])

export const portfolioAvailabilityJourney = createPortfolioAvailabilityJourney({
  http: createK6HttpClient({
    baseUrl: PORTFOLIO_BASE_URL,
    defaultHeaders: { "User-Agent": "k6-performance-lab availability watch (+https://tojoin.org)" },
  }),
  telemetry,
  pages: PORTFOLIO_PAGES,
})
