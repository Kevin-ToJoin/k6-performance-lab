import { MetricName } from "../domain/model/metric-name.js"
import { PizzaRecommendation } from "../domain/model/pizza-recommendation.js"
import { assertIsHttpClient } from "../domain/ports/http-client.js"
import { assertIsTelemetry } from "../domain/ports/telemetry.js"

/**
 * Use case: one realistic QuickPizza customer, start to finish.
 *
 *   browse the homepage → read a quote → ask for a recommendation → rate *that*
 *   pizza, by the id the recommendation returned.
 *
 * There is not a single k6 import in this file. It receives an HttpClient and a
 * Telemetry implementation and knows nothing about which one it got — so the
 * exact code path that runs at 100 VUs also runs in `npm test` against
 * in-memory fakes, in milliseconds, with no network.
 */

const DEFAULT_RECOMMENDATION_CRITERIA = Object.freeze({
  maxCaloriesPerSlice: 1000,
  mustBeVegetarian: false,
  excludedIngredients: [],
  excludedTools: [],
  maxNumberOfToppings: 5,
  minNumberOfToppings: 2,
})

/**
 * @param {object} dependencies
 * @param {import("../domain/ports/http-client.js").HttpClient} dependencies.http
 * @param {import("../domain/ports/telemetry.js").Telemetry} dependencies.telemetry
 * @param {() => number} [dependencies.random] Injected so tests are deterministic.
 * @returns {() => void} The journey, ready to be called once per iteration.
 */
export function createQuickPizzaOrderJourney({ http, telemetry, random = Math.random }) {
  assertIsHttpClient(http)
  assertIsTelemetry(telemetry)

  return function runJourney() {
    telemetry.step("browse homepage", () => {
      const response = http.get("/")
      telemetry.verify(response, {
        "homepage: status 200": (r) => r.status === 200,
      })
    })

    telemetry.step("read a quote", () => {
      const response = http.get("/api/quotes")
      telemetry.verify(response, {
        "quotes: status 200": (r) => r.status === 200,
        "quotes: body carries at least one quote": (r) => hasQuotes(r),
      })
    })

    const recommendation = telemetry.step("get a pizza recommendation", () => {
      const response = http.post("/api/pizza", DEFAULT_RECOMMENDATION_CRITERIA)
      telemetry.recordDuration(MetricName.RECOMMENDATION_DURATION, response.durationMs)

      const pizza = safely(() => PizzaRecommendation.fromApiResponse(response.json()))
      telemetry.verify(response, {
        "recommendation: status 200": (r) => r.status === 200,
        "recommendation: response identifies a pizza": () => pizza !== null,
      })
      return pizza
    })

    telemetry.step("rate the recommendation", () => {
      // No id means the previous step failed. Rating a pizza we were never
      // recommended would turn one upstream failure into two, and the second
      // one would be ours.
      if (!recommendation) return

      const stars = 1 + Math.floor(random() * 5)
      const response = http.post("/api/ratings", recommendation.toRatingPayload(stars))
      telemetry.recordDuration(MetricName.RATING_SUBMIT_DURATION, response.durationMs)
      telemetry.verify(response, {
        "rating: status 201": (r) => r.status === 201,
      })
    })
  }
}

/** @param {import("../domain/ports/http-client.js").HttpResponse} response */
function hasQuotes(response) {
  const body = safely(() => response.json())
  return Array.isArray(/** @type {any} */ (body)?.quotes) && /** @type {any} */ (body).quotes.length > 0
}

/**
 * A malformed body is a failed check, not a crashed virtual user: an exception
 * inside an iteration is reported as a script error and muddies the results.
 * @template T @param {() => T} body @returns {T|null}
 */
function safely(body) {
  try {
    return body()
  } catch {
    return null
  }
}
