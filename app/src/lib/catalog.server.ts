import "server-only";
import { DatabaseSync } from "node:sqlite";
import { lookupMovies, queryCatalog } from "../infrastructure/repositories/catalog.repository";
import { serverConfig } from "./config";
import type { CatalogQuery } from "../core/domain/catalog";
import type { Movie } from "../core/domain/movie";
import { API_ROUTES } from "../routes/routes";

function readCatalog<T>(query: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(serverConfig.datasetPath, { readOnly: true });
  try {
    return query(db);
  } finally {
    db.close();
  }
}

function withPosterFallback(movie: Movie): Movie {
  return movie.poster || !serverConfig.hasTmdbCredentials
    ? movie : { ...movie, poster: API_ROUTES.POSTER(movie.id) };
}

export function searchCatalog(query: CatalogQuery = { q: "", genre: "", offset: 0 }) {
  const page = readCatalog(db => queryCatalog(db, query));
  return { ...page, movies: page.movies.map(withPosterFallback) };
}

export async function getMovies(ids: number[]) {
  return ids.length ? readCatalog(db => lookupMovies(db, ids)).map(withPosterFallback) : [];
}
