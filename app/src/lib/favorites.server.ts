import "server-only";
import { SELECTION_LIMIT } from "@/core/constants/movie.constant";
import { getMovies } from "./catalog.server";
import { parseMovieIds } from "./movies";

export type FavoriteParams = Promise<{ favorites?: string | string[] }>;

export async function getFavorites(params: FavoriteParams) {
  const { favorites } = await params;
  const ids = parseMovieIds(typeof favorites === "string" ? favorites : null);
  return getMovies(ids.slice(0, SELECTION_LIMIT));
}
