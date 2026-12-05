import { z } from "zod";
import { genreLabels } from "../constants/movie.constant.ts";

export const movieIdSchema = z.int().positive();
export const movieIdParamSchema = z.string().regex(/^\d+$/).transform(Number).pipe(movieIdSchema);

const movieFields = z.object({
  id: movieIdSchema,
  title: z.string().trim().min(1),
  year: z.int().nullable(),
  rating: z.string(),
  poster: z.string().nullable(),
});

const genreSchema = z.enum(Object.keys(genreLabels) as (keyof typeof genreLabels)[]);
export const movieSchema = movieFields.extend({ genres: z.array(genreSchema) });
export const catalogMovieSchema = movieFields.extend({ genres: z.array(z.string()) });
export type CatalogMovie = z.infer<typeof catalogMovieSchema>;
