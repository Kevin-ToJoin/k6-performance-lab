import http from "k6/http"

/**
 * Driven adapter: the HttpClient port, backed by k6's HTTP module.
 *
 * Everything k6-shaped that the journeys would otherwise have to know about is
 * absorbed here — base URL joining, JSON encoding, default headers, and the
 * translation of a k6 response into the port's response shape.
 *
 * @param {object} config
 * @param {string} config.baseUrl
 * @param {Record<string, string>} [config.defaultHeaders]
 * @returns {import("../../domain/ports/http-client.js").HttpClient}
 */
export function createK6HttpClient({ baseUrl, defaultHeaders = {} }) {
  if (!baseUrl) throw new Error("createK6HttpClient needs a baseUrl")
  const root = baseUrl.replace(/\/+$/, "")

  const absolute = (path) => (path.startsWith("http") ? path : `${root}${path.startsWith("/") ? path : `/${path}`}`)

  const adapt = (response) => ({
    status: response.status,
    body: typeof response.body === "string" ? response.body : "",
    durationMs: response.timings.duration,
    json: () => JSON.parse(typeof response.body === "string" ? response.body : "null"),
  })

  const paramsFor = (options = {}) => ({
    headers: { ...defaultHeaders, ...(options.headers ?? {}) },
    tags: options.tags,
  })

  return {
    get(path, options) {
      return adapt(http.get(absolute(path), paramsFor(options)))
    },
    post(path, body, options) {
      const payload = typeof body === "string" ? body : JSON.stringify(body)
      return adapt(http.post(absolute(path), payload, paramsFor(options)))
    },
  }
}
