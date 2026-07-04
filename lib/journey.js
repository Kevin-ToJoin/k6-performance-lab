import http from "k6/http"
import { check, group } from "k6"
import { Trend } from "k6/metrics"

export const BASE_URL = __ENV.BASE_URL || "https://quickpizza.grafana.com"

// QuickPizza's public demo accepts any non-empty bearer token — this is the
// documented demo credential, not a real secret.
const AUTH_HEADERS = {
  "Content-Type": "application/json",
  Authorization: "Token abcdef0123456789",
}

// Per-step timing, tracked separately from the built-in aggregate so a
// regression in one step of the journey doesn't hide inside an averaged total.
export const recommendationTrend = new Trend("pizza_recommendation_duration", true)
export const ratingTrend = new Trend("rating_submit_duration", true)

/**
 * One realistic user journey: land on the homepage, read a quote, ask for a
 * pizza recommendation, then rate it. Steps 3-4 are correlated — the rating
 * references the pizza ID returned by the recommendation call, the way a
 * real client would.
 */
export function userJourney() {
  group("browse homepage", () => {
    const res = http.get(`${BASE_URL}/`)
    check(res, { "homepage: status 200": (r) => r.status === 200 })
  })

  group("read a quote", () => {
    const res = http.get(`${BASE_URL}/api/quotes`)
    check(res, {
      "quotes: status 200": (r) => r.status === 200,
      "quotes: has content": (r) => JSON.parse(r.body).quotes?.length > 0,
    })
  })

  let pizzaId
  group("get a pizza recommendation", () => {
    const payload = JSON.stringify({
      maxCaloriesPerSlice: 1000,
      mustBeVegetarian: false,
      excludedIngredients: [],
      excludedTools: [],
      maxNumberOfToppings: 5,
      minNumberOfToppings: 2,
    })
    const res = http.post(`${BASE_URL}/api/pizza`, payload, { headers: AUTH_HEADERS })
    recommendationTrend.add(res.timings.duration)
    const ok = check(res, {
      "recommendation: status 200": (r) => r.status === 200,
      "recommendation: has a pizza": (r) => Boolean(JSON.parse(r.body).pizza?.id),
    })
    if (ok) pizzaId = JSON.parse(res.body).pizza.id
  })

  group("rate the recommendation", () => {
    if (!pizzaId) return // upstream step failed — don't cascade a false negative
    const payload = JSON.stringify({ stars: Math.ceil(Math.random() * 5), pizza_id: pizzaId })
    const res = http.post(`${BASE_URL}/api/ratings`, payload, { headers: AUTH_HEADERS })
    ratingTrend.add(res.timings.duration)
    check(res, { "rating: status 201": (r) => r.status === 201 })
  })
}
