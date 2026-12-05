import {
  genreLabels,
  SELECTION_LIMIT,
  RECOMMENDATION_LIMIT,
  DEFAULT_PAGE_SIZE,
  browseGenres,
  ANALYSIS_STAGES,
  ANALYSIS_DURATION_MS,
  ANALYSIS_TICK_MS,
  type Genre,
} from "../core/constants/movie.constant.ts";
import type { Movie, RecommendedMovie } from "../core/domain/movie.ts";
import { movieIdParamSchema } from "../core/schema/movie.schema.ts";

export {
  genreLabels,
  browseGenres,
  SELECTION_LIMIT,
  RECOMMENDATION_LIMIT,
  DEFAULT_PAGE_SIZE,
  ANALYSIS_STAGES,
  ANALYSIS_DURATION_MS,
  ANALYSIS_TICK_MS,
};

export type { Genre, Movie, RecommendedMovie };

export function parseMovieIds(value: string | null): number[] {
  if (!value) return [];
  const ids = value
    .split(",")
    .map((s) => s.trim())
    .map(id => movieIdParamSchema.safeParse(id))
    .flatMap(result => result.success ? [result.data] : []);
  return [...new Set(ids)];
}

export function parseSelection(value: string | null, movies: Movie[]): Movie[] {
  const uniqueIds = parseMovieIds(value);
  const movieMap = new Map(movies.map((movie) => [movie.id, movie]));

  const result: Movie[] = [];
  for (const id of uniqueIds) {
    const movie = movieMap.get(id);
    if (movie) {
      result.push(movie);
      if (result.length >= SELECTION_LIMIT) break;
    }
  }

  return result;
}

