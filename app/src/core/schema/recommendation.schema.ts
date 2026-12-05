import { z } from "zod";
import { SELECTION_LIMIT } from "../constants/movie.constant.ts";
import type { SimilarMovie } from "../domain/recommendation.ts";
import { RecommendationError } from "../errors/recommendation.error.ts";
import { movieIdSchema, movieSchema } from "./movie.schema.ts";

const selectionSchema = z.object({
  movieIds: z.array(movieIdSchema).length(SELECTION_LIMIT)
    .refine(ids => new Set(ids).size === ids.length),
});

const scoreSchema = z.number().min(0).max(1);
const aiMovieSchema = z.object({
  movie_id: movieIdSchema,
  title: z.string().min(1).max(1000).refine(title => title.trim().length > 0),
  score: scoreSchema,
});

export const recommendationResultSchema = z.object({
  recommendations: z.array(movieSchema.extend({ score: scoreSchema, reason: z.string() })),
});

export function parseRecommendationInput(value: unknown): number[] {
  const result = selectionSchema.safeParse(value);
  if (!result.success) throw new RecommendationError("INVALID_SELECTION");
  return result.data.movieIds;
}

export function parseAiRecommendations(value: unknown, limit: number): SimilarMovie[] {
  const result = z.object({ recommendations: z.array(aiMovieSchema).max(limit) }).safeParse(value);
  if (!result.success) throw new RecommendationError("INVALID_AI_RESPONSE");
  return result.data.recommendations.map(({ movie_id, title, score }) => ({ movieId: movie_id, title, score }));
}
