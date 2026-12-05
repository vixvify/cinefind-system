import { z } from "zod";
import { catalogMovieSchema, movieSchema } from "./movie.schema.ts";

export const SEARCH_QUERY_LIMIT = 120;
const GENRE_LIMIT = 30;
const MAX_CATALOG_OFFSET = 1_000_000;

const nextOffset = z.int().nonnegative().nullable();
export const catalogPageSchema = z.object({ movies: z.array(movieSchema), nextOffset });
export const upstreamCatalogPageSchema = z.object({ movies: z.array(catalogMovieSchema), nextOffset });
export const upstreamMoviesSchema = z.object({ movies: z.array(catalogMovieSchema) });
export const catalogQuerySchema = z.object({
  q: z.string().trim().max(SEARCH_QUERY_LIMIT).default(""),
  genre: z.string().max(GENRE_LIMIT).default(""),
  offset: z.string().regex(/^\d+$/).transform(Number)
    .pipe(z.int().min(0).max(MAX_CATALOG_OFFSET)).optional(),
});

export type CatalogPage = z.infer<typeof catalogPageSchema>;
