/**
 * Driven port: the HTTP capability the journeys need.
 *
 * The application layer talks to *this* shape, never to `k6/http`. That is what
 * makes the journeys runnable under the k6 adapter in a real test and under an
 * in-memory fake in a unit test — same code, no branching, no mocking library.
 *
 * This file intentionally contains only types and a contract check: ports are
 * declarations, and any behaviour that leaked in here would be an adapter
 * hiding in the domain.
 *
 * @typedef {object} HttpResponse
 * @property {number} status      HTTP status code.
 * @property {string} body        Raw response body.
 * @property {number} durationMs  Server-observed duration of the request.
 * @property {() => unknown} json Parsed body; throws/returns null on non-JSON.
 *
 * @typedef {object} RequestOptions
 * @property {Record<string, string>} [headers]
 * @property {Record<string, string>} [tags]
 *
 * @typedef {object} HttpClient
 * @property {(path: string, options?: RequestOptions) => HttpResponse} get
 * @property {(path: string, body: unknown, options?: RequestOptions) => HttpResponse} post
 */

const REQUIRED_METHODS = Object.freeze(["get", "post"])

/**
 * Fails fast at wiring time if an adapter does not satisfy the port.
 * A missing method should blow up in the composition root, not 40 seconds into
 * a ramping load test.
 *
 * @param {unknown} candidate
 * @returns {HttpClient}
 */
export function assertIsHttpClient(candidate) {
  for (const method of REQUIRED_METHODS) {
    if (typeof (/** @type {any} */ (candidate)?.[method]) !== "function") {
      throw new Error(`HttpClient port violation: adapter is missing "${method}()"`)
    }
  }
  return /** @type {HttpClient} */ (candidate)
}
