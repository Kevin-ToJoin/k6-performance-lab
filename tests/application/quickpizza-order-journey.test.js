import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { createQuickPizzaOrderJourney } from "../../src/application/quickpizza-order-journey.js"
import { MetricName } from "../../src/domain/model/metric-name.js"
import { fakeHttpClient, recordingTelemetry } from "../support/fakes.js"

const HAPPY_PATH = {
  "GET /": { status: 200, body: "<html>QuickPizza</html>" },
  "GET /api/quotes": { status: 200, body: { quotes: ["Kneading is believing"] } },
  "POST /api/pizza": { status: 200, body: { pizza: { id: 99, name: "Truffle Mayhem" } }, durationMs: 210 },
  "POST /api/ratings": { status: 201, body: { id: 1 }, durationMs: 130 },
}

const runWith = (routes, { random = () => 0.5 } = {}) => {
  const http = fakeHttpClient(routes)
  const telemetry = recordingTelemetry()
  createQuickPizzaOrderJourney({ http, telemetry, random })()
  return { http, telemetry }
}

describe("the QuickPizza order journey", () => {
  it("walks the whole flow in order", () => {
    const { telemetry } = runWith(HAPPY_PATH)

    assert.deepEqual(telemetry.steps, [
      "browse homepage",
      "read a quote",
      "get a pizza recommendation",
      "rate the recommendation",
    ])
  })

  it("passes every expectation against a healthy service", () => {
    const { telemetry } = runWith(HAPPY_PATH)

    assert.deepEqual(telemetry.failedChecks(), [])
  })

  it("rates the pizza the service actually recommended", () => {
    const { http } = runWith(HAPPY_PATH)

    const rating = http.requests.find((request) => request.path === "/api/ratings")
    assert.equal(rating.body.pizza_id, 99, "the rating must reference the recommended pizza id")
  })

  it("records each step's latency under its own metric", () => {
    const { telemetry } = runWith(HAPPY_PATH)

    assert.deepEqual(telemetry.durations, [
      { metric: MetricName.RECOMMENDATION_DURATION, value: 210 },
      { metric: MetricName.RATING_SUBMIT_DURATION, value: 130 },
    ])
  })

  it("skips the rating when the recommendation failed, instead of inventing an id", () => {
    const { http, telemetry } = runWith({ ...HAPPY_PATH, "POST /api/pizza": { status: 503, body: "" } })

    assert.equal(
      http.requests.some((request) => request.path === "/api/ratings"),
      false,
      "one upstream failure must not cascade into a second, self-inflicted one",
    )
    assert.deepEqual(telemetry.failedChecks(), [
      "recommendation: status 200",
      "recommendation: response identifies a pizza",
    ])
  })

  it("treats a malformed body as a failed check, not a crashed virtual user", () => {
    const { telemetry } = runWith({ ...HAPPY_PATH, "GET /api/quotes": { status: 200, body: "<html>oops</html>" } })

    assert.deepEqual(telemetry.failedChecks(), ["quotes: body carries at least one quote"])
  })

  it("flags an empty quote list — a 200 that returned nothing is still wrong", () => {
    const { telemetry } = runWith({ ...HAPPY_PATH, "GET /api/quotes": { status: 200, body: { quotes: [] } } })

    assert.deepEqual(telemetry.failedChecks(), ["quotes: body carries at least one quote"])
  })

  it("only ever submits ratings inside the 1–5 scale", () => {
    for (const random of [() => 0, () => 0.999999, () => 0.5]) {
      const { http } = runWith(HAPPY_PATH, { random })
      const { stars } = http.requests.find((request) => request.path === "/api/ratings").body
      assert.ok(Number.isInteger(stars) && stars >= 1 && stars <= 5, `produced an invalid rating: ${stars}`)
    }
  })

  it("refuses to be wired with an adapter that does not satisfy the ports", () => {
    assert.throws(
      () => createQuickPizzaOrderJourney({ http: {}, telemetry: recordingTelemetry() }),
      /HttpClient port violation/,
    )
    assert.throws(
      () => createQuickPizzaOrderJourney({ http: fakeHttpClient({}), telemetry: { step() {} } }),
      /Telemetry port violation/,
    )
  })
})
