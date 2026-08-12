import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { createPortfolioAvailabilityJourney } from "../../src/application/portfolio-availability-journey.js"
import { MetricName } from "../../src/domain/model/metric-name.js"
import { fakeHttpClient, recordingTelemetry } from "../support/fakes.js"

const PAGES = [
  { name: "home", path: "/", mustContain: "Tojin" },
  { name: "privacy", path: "/privacidad" },
]

describe("the production availability journey", () => {
  it("visits every monitored page", () => {
    const http = fakeHttpClient({
      "GET /": { status: 200, body: "<html>Tojin</html>" },
      "GET /privacidad": { status: 200, body: "<html>Privacidad</html>" },
    })
    const telemetry = recordingTelemetry()

    createPortfolioAvailabilityJourney({ http, telemetry, pages: PAGES })()

    assert.deepEqual(telemetry.steps, ["visit home", "visit privacy"])
    assert.deepEqual(telemetry.failedChecks(), [])
    assert.deepEqual(
      telemetry.durations.map((duration) => duration.metric),
      [MetricName.PORTFOLIO_PAGE_DURATION, MetricName.PORTFOLIO_PAGE_DURATION],
    )
  })

  it("fails a page that answers 200 with an empty shell", () => {
    const http = fakeHttpClient({
      "GET /": { status: 200, body: "<html><body></body></html>" },
      "GET /privacidad": { status: 200, body: "ok" },
    })
    const telemetry = recordingTelemetry()

    createPortfolioAvailabilityJourney({ http, telemetry, pages: PAGES })()

    assert.deepEqual(telemetry.failedChecks(), ["home: rendered its content"])
  })

  it("fails a page that is down", () => {
    const http = fakeHttpClient({ "GET /privacidad": { status: 200, body: "ok" } })
    const telemetry = recordingTelemetry()

    createPortfolioAvailabilityJourney({ http, telemetry, pages: PAGES })()

    assert.deepEqual(telemetry.failedChecks(), ["home: status 200", "home: rendered its content"])
  })

  it("refuses to watch nothing", () => {
    assert.throws(
      () =>
        createPortfolioAvailabilityJourney({
          http: fakeHttpClient({}),
          telemetry: recordingTelemetry(),
          pages: [],
        }),
      /at least one page/,
    )
  })
})
