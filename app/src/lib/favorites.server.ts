import "server-only";
import { getMovies } from "./catalog.server";
import { parseFavoriteIds } from "../core/schema/favorite-ids.schema";

export type FavoriteParams = Promise<{ favorites?: string | string[] }>;

export async function getFavorites(params: FavoriteParams) {
  return getMovies(parseFavoriteIds((await params).favorites));
}
