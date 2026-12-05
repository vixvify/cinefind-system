import { z } from "zod";
import { genreLabels, MAX_CATALOG_OFFSET, MAX_SEARCH_LENGTH, type Genre } from "../constants/movie.constant.ts";
import type { CatalogQuery } from "../domain/catalog.ts";

const genres = Object.keys(genreLabels) as Genre[];

export const catalogQuerySchema = z.object({
  q: z.string().trim().max(MAX_SEARCH_LENGTH).default(""),
  genre: z.union([z.literal(""), z.enum(genres)]).default(""),
  offset: z.string().regex(/^\d{1,7}$/).default("0")
    .transform(Number).pipe(z.int().min(0).max(MAX_CATALOG_OFFSET)),
}).transform((query): CatalogQuery => {
  if (query.genre || !query.q) return query;

  const normalized = query.q.toLowerCase();
  const genre = genres.find(name => name.toLowerCase() === normalized || genreLabels[name] === query.q);
  return genre ? { ...query, q: "", genre } : query;
});
