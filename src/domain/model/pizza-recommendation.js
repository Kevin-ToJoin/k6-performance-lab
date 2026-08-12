import { MetricName } from "./metric-name.js"

/**
 * The correlated part of the journey, modelled explicitly.
 *
 * A load test only proves something if step N+1 uses data produced by step N.
 * Making that a domain object — with its own validation — means the journey
 * cannot silently degrade into "fire two unrelated requests and call it a flow":
 * `fromApiResponse` refuses to build a recommendation without an id, and the
 * rating step cannot run without one.
 */
export class PizzaRecommendation {
  /**
   * @param {object} spec
   * @param {number|string} spec.id
   * @param {string} [spec.name]
   */
  constructor({ id, name = "" }) {
    if (id === undefined || id === null || id === "") {
      throw new Error("A pizza recommendation without an id cannot be correlated to a rating")
    }
    this.id = id
    this.name = name
    Object.freeze(this)
  }

  /**
   * @param {unknown} body Parsed body of `POST /api/pizza`.
   * @returns {PizzaRecommendation|null} null when the response carried no pizza.
   */
  static fromApiResponse(body) {
    const pizza = body && typeof body === "object" ? /** @type {any} */ (body).pizza : undefined
    if (!pizza || pizza.id === undefined || pizza.id === null) return null
    return new PizzaRecommendation({ id: pizza.id, name: pizza.name ?? "" })
  }

  /** The payload a real client would send back, referencing *this* pizza. */
  toRatingPayload(stars) {
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      throw new Error(`Rating must be an integer between 1 and 5, received "${stars}"`)
    }
    return { stars, pizza_id: this.id }
  }
}

export const RECOMMENDATION_METRIC = MetricName.RECOMMENDATION_DURATION
export const RATING_METRIC = MetricName.RATING_SUBMIT_DURATION
