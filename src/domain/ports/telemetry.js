/**
 * Driven port: how a journey reports what happened.
 *
 * Three capabilities, deliberately named after intent rather than after k6's
 * API (`group`, `check`, `Trend`), so the application layer stays readable as a
 * description of user behaviour:
 *
 *   step()            — a named part of the journey.
 *   verify()          — an expectation that must hold; returns whether it did.
 *   recordDuration()  — a per-step timing, tracked separately from the aggregate.
 *
 * @typedef {object} Telemetry
 * @property {<T>(name: string, body: () => T) => T} step
 * @property {(subject: unknown, expectations: Record<string, (subject: any) => boolean>) => boolean} verify
 * @property {(metric: string, milliseconds: number) => void} recordDuration
 */

const REQUIRED_METHODS = Object.freeze(["step", "verify", "recordDuration"])

/**
 * @param {unknown} candidate
 * @returns {Telemetry}
 */
export function assertIsTelemetry(candidate) {
  for (const method of REQUIRED_METHODS) {
    if (typeof (/** @type {any} */ (candidate)?.[method]) !== "function") {
      throw new Error(`Telemetry port violation: adapter is missing "${method}()"`)
    }
  }
  return /** @type {Telemetry} */ (candidate)
}
