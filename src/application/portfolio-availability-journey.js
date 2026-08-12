import { MetricName } from "../domain/model/metric-name.js"
import { assertIsHttpClient } from "../domain/ports/http-client.js"
import { assertIsTelemetry } from "../domain/ports/telemetry.js"

/**
 * Use case: prove the public pages of a real production site are up, correct
 * and fast enough — continuously, on a schedule, against live traffic-serving
 * infrastructure.
 *
 * This is deliberately *not* a load test. It runs at single-digit VUs against a
 * site the author owns; the objective is a trustworthy availability signal with
 * latency attached, not pressure. Load work belongs on the QuickPizza target,
 * which exists to be hammered.
 *
 * @typedef {object} MonitoredPage
 * @property {string} path
 * @property {string} name
 * @property {string} [mustContain] Substring proving the page rendered, not just responded.
 */

/**
 * @param {object} dependencies
 * @param {import("../domain/ports/http-client.js").HttpClient} dependencies.http
 * @param {import("../domain/ports/telemetry.js").Telemetry} dependencies.telemetry
 * @param {MonitoredPage[]} dependencies.pages
 * @returns {() => void}
 */
export function createPortfolioAvailabilityJourney({ http, telemetry, pages }) {
  assertIsHttpClient(http)
  assertIsTelemetry(telemetry)
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error("The availability journey needs at least one page to monitor")
  }

  return function runJourney() {
    for (const page of pages) {
      telemetry.step(`visit ${page.name}`, () => {
        const response = http.get(page.path, { tags: { page: page.name } })
        telemetry.recordDuration(MetricName.PORTFOLIO_PAGE_DURATION, response.durationMs)

        /** @type {Record<string, (r: any) => boolean>} */
        const expectations = {
          [`${page.name}: status 200`]: (r) => r.status === 200,
        }
        if (page.mustContain) {
          // A 200 that renders an empty shell is still an outage for the reader.
          expectations[`${page.name}: rendered its content`] = (r) => r.body.includes(page.mustContain)
        }
        telemetry.verify(response, expectations)
      })
    }
  }
}
