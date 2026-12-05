import "server-only";
import { genreLabels, type Genre } from "../core/constants/movie.constant";
import type { Movie } from "../core/domain/movie";
import { API_ROUTES } from "../routes/routes";
import { serverConfig } from "./config";
import type { CatalogMovie } from "../core/schema/movie.schema";
import { upstreamCatalogPageSchema, upstreamMoviesSchema } from "../core/schema/catalog.schema";

async function request(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(`${serverConfig.aiServiceUrl}/catalog/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(serverConfig.aiServiceTimeoutMs),
    ...options,
  });
  if (!response.ok) throw new Error("Movie catalog is unavailable.");
  return response;
}

function toMovie(movie: CatalogMovie): Movie {
  const genres = movie.genres
    .map(genre => genre === "Science Fiction" ? "Sci-Fi" : genre)
    .filter((genre): genre is Genre => Object.hasOwn(genreLabels, genre));
  const poster = movie.poster ?? (serverConfig.hasTmdbCredentials ? API_ROUTES.POSTER(movie.id) : null);
  return { ...movie, genres: genres.length ? genres : ["Unknown"], poster };
}

export async function searchCatalog(params = new URLSearchParams()) {
  const response = await request(`search?${params}`);
  const result = upstreamCatalogPageSchema.parse(await response.json());
  return { ...result, movies: result.movies.map(toMovie) };
}

export async function getMovies(ids: number[]): Promise<Movie[]> {
  if (!ids.length) return [];
  const response = await request(`movies?ids=${ids.join(",")}`);
  const result = upstreamMoviesSchema.parse(await response.json());
  return result.movies.map(toMovie);
}

export async function prepareSelection(movieIds: number[]) {
  await request("selection", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ movie_ids: movieIds }),
  });
}
