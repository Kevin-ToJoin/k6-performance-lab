import { check, group } from "k6"
import { Trend } from "k6/metrics"

/**
 * Driven adapter: the Telemetry port, backed by k6's group/check/Trend.
 *
 * The custom Trends are constructed here, once, when this factory is called
 * from the composition root at module scope — k6 only allows metric
 * registration in the init context, and doing it lazily on first use throws
 * mid-run. Registering every known custom metric up front also means a metric
 * that is never recorded still exists, so a threshold on it fails loudly
 * instead of being silently ignored.
 *
 * @param {object} config
 * @param {readonly string[]} config.customMetrics
 * @returns {import("../../domain/ports/telemetry.js").Telemetry}
 */
export function createK6Telemetry({ customMetrics }) {
  /** @type {Record<string, Trend>} */
  const trends = {}
  for (const name of customMetrics) {
    trends[name] = new Trend(name, true)
  }

  return {
    step(name, body) {
      // k6's group() is called for its side effects; capture the result in the
      // closure so the port can still return a value to the use case.
      let result
      group(name, () => {
        result = body()
      })
      return /** @type {any} */ (result)
    },

    verify(subject, expectations) {
      return check(subject, expectations)
    },

    recordDuration(metric, milliseconds) {
      const trend = trends[metric]
      if (!trend) {
        throw new Error(
          `Unregistered metric "${metric}". Add it to CUSTOM_METRIC_NAMES so it exists before the run starts.`,
        )
      }
      trend.add(milliseconds)
    },
  }
}
