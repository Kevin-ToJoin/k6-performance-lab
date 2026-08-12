/**
 * In-memory stand-ins for the driven ports.
 *
 * These are the reason the ports exist. With them, the journeys — the exact
 * code that runs at 100 virtual users — can be exercised in a Node test in
 * milliseconds, with no k6, no network and no mocking framework.
 */

/**
 * @param {Record<string, {status: number, body: unknown, durationMs?: number}>} routes
 *        Keyed by `"<METHOD> <path>"`.
 * @returns {import("../../src/domain/ports/http-client.js").HttpClient & {requests: {method: string, path: string, body?: unknown}[]}}
 */
export function fakeHttpClient(routes) {
  const requests = []

  const respond = (method, path, body) => {
    requests.push({ method, path, body })
    const route = routes[`${method} ${path}`]
    if (!route) return { status: 404, body: "", durationMs: 1, json: () => null }
    const serialised = typeof route.body === "string" ? route.body : JSON.stringify(route.body)
    return {
      status: route.status,
      body: serialised,
      durationMs: route.durationMs ?? 42,
      json: () => JSON.parse(serialised),
    }
  }

  return {
    requests,
    get: (path) => respond("GET", path),
    post: (path, body) => respond("POST", path, body),
  }
}

/**
 * Records everything a journey reports, so a test can assert on the observable
 * behaviour of the run rather than on internal calls.
 * @returns {import("../../src/domain/ports/telemetry.js").Telemetry & {steps: string[], checks: {name: string, passed: boolean}[], durations: {metric: string, value: number}[], failedChecks: () => string[]}}
 */
export function recordingTelemetry() {
  const steps = []
  const checks = []
  const durations = []

  return {
    steps,
    checks,
    durations,
    failedChecks: () => checks.filter((check) => !check.passed).map((check) => check.name),

    step(name, body) {
      steps.push(name)
      return body()
    },

    verify(subject, expectations) {
      let allPassed = true
      for (const [name, predicate] of Object.entries(expectations)) {
        let passed = false
        try {
          passed = Boolean(predicate(subject))
        } catch {
          passed = false
        }
        checks.push({ name, passed })
        if (!passed) allPassed = false
      }
      return allPassed
    },

    recordDuration(metric, value) {
      durations.push({ metric, value })
    },
  }
}
