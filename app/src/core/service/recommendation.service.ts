import { RECOMMENDATION_LIMIT } from "../constants/movie.constant.ts";
import type { Movie, RecommendedMovie } from "../domain/movie.ts";
import type { RecommendationSource } from "../ports/recommendation-source.ts";
import { RecommendationError } from "../errors/recommendation.error.ts";
import { parseRecommendationInput } from "../schema/recommendation.schema.ts";

interface Dependencies {
  loadMovies(ids: number[]): Promise<Movie[]>;
  source: RecommendationSource;
}

export function createRecommendationService({
  loadMovies,
  source,
}: Dependencies) {
  return {
    async recommend(
      movieIds: number[],
      signal: AbortSignal,
    ): Promise<RecommendedMovie[]> {
      const ids = parseRecommendationInput({ movieIds });
      const selectedIds = new Set((await loadMovies(ids)).map(movie => movie.id));
      if (ids.some(id => !selectedIds.has(id))) {
        throw new RecommendationError("INVALID_SELECTION");
      }

      const candidates = await source.recommend(ids, RECOMMENDATION_LIMIT, signal);
      const scores = new Map<number, number>();
      for (const { movieId, score } of candidates) {
        if (!selectedIds.has(movieId) && !scores.has(movieId)) {
          scores.set(movieId, score);
        }
      }
      if (scores.size === 0) return [];

      const movies = await loadMovies([...scores.keys()]);
      const byId = new Map(movies.map(movie => [movie.id, movie]));
      return [...scores].flatMap(([id, score]) => {
        const movie = byId.get(id);
        return movie ? [{ ...movie, score, reason: "จากหนัง 5 เรื่องที่คุณเลือก" }] : [];
      });
    },
  };
}
