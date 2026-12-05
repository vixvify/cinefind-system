import assert from "node:assert/strict";
import test from "node:test";
import { catalogPageSchema, catalogQuerySchema } from "../src/core/schema/catalog.schema.ts";
import { parseAiRecommendations, parseRecommendationInput } from "../src/core/schema/recommendation.schema.ts";
import { RecommendationError } from "../src/core/errors/recommendation.error.ts";

test("catalog query accepts empty search and page zero and rejects an invalid offset", () => {
  assert.deepEqual(catalogQuerySchema.parse({ offset: "0" }), { q: "", genre: "", offset: 0 });
  for (const offset of ["-1", "2.5", "foo", "1000001"]) {
    assert.equal(catalogQuerySchema.safeParse({ offset }).success, false);
  }
});

test("catalog page rejects malformed movie records before rendering", () => {
  const movie = { id: 1, title: "Moon", genres: ["Sci-Fi"], year: 2009, rating: "7.8", poster: null };
  assert.equal(catalogPageSchema.safeParse({ movies: [movie], nextOffset: null }).success, true);
  assert.equal(catalogPageSchema.safeParse({ movies: [{ ...movie, id: "1" }], nextOffset: null }).success, false);
});

test("recommendation schemas reject duplicate selections and invalid scores", () => {
  assert.throws(() => parseRecommendationInput({ movieIds: [1, 2, 3, 4, 4] }),
    (error: unknown) => error instanceof RecommendationError && error.code === "INVALID_SELECTION");
  assert.throws(() => parseAiRecommendations({ recommendations: [{ movie_id: 6, title: "Moon", score: 1.1 }] }, 6),
    (error: unknown) => error instanceof RecommendationError && error.code === "INVALID_AI_RESPONSE");
});
