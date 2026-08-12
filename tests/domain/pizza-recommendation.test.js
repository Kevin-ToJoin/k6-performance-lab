import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { PizzaRecommendation } from "../../src/domain/model/pizza-recommendation.js"

describe("PizzaRecommendation", () => {
  it("is built from the id the API returned", () => {
    const recommendation = PizzaRecommendation.fromApiResponse({ pizza: { id: 17, name: "Fungi Special" } })

    assert.equal(recommendation.id, 17)
    assert.equal(recommendation.name, "Fungi Special")
  })

  it("returns null when the response carries no pizza, so the caller can decide", () => {
    assert.equal(PizzaRecommendation.fromApiResponse({}), null)
    assert.equal(PizzaRecommendation.fromApiResponse({ pizza: {} }), null)
    assert.equal(PizzaRecommendation.fromApiResponse(null), null)
    assert.equal(PizzaRecommendation.fromApiResponse("not json at all"), null)
  })

  it("cannot exist without an id — an uncorrelated rating is not a journey", () => {
    assert.throws(() => new PizzaRecommendation({ id: undefined }), /cannot be correlated/)
    assert.throws(() => new PizzaRecommendation({ id: "" }), /cannot be correlated/)
  })

  it("builds a rating payload that references this exact pizza", () => {
    const recommendation = new PizzaRecommendation({ id: 42 })

    assert.deepEqual(recommendation.toRatingPayload(4), { stars: 4, pizza_id: 42 })
  })

  it("rejects star ratings outside the scale a real client could send", () => {
    const recommendation = new PizzaRecommendation({ id: 42 })

    assert.throws(() => recommendation.toRatingPayload(0), /between 1 and 5/)
    assert.throws(() => recommendation.toRatingPayload(6), /between 1 and 5/)
    assert.throws(() => recommendation.toRatingPayload(3.5), /between 1 and 5/)
  })
})
