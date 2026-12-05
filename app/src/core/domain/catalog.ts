import type { Movie } from "./movie.ts";
import type { Genre } from "./genre.ts";

export interface CatalogQuery {
  q: string;
  genre: Genre | "";
  offset: number;
}

export interface CatalogPage {
  movies: Movie[];
  nextOffset: number | null;
}
