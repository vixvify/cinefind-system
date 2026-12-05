import "server-only";
import { genreLabels, type Genre } from "../core/constants/movie.constant";
import type { Movie } from "../core/domain/movie";
import { API_ROUTES } from "../routes/routes";
import { serverConfig } from "./config";

type CatalogMovie = Omit<Movie, "genres"> & { genres: string[] };

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${serverConfig.aiServiceUrl}/catalog/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(9_000),
    ...options,
  });
  if (!response.ok) throw new Error("Movie catalog is unavailable.");
  return response.json();
}

function toMovie(movie: CatalogMovie): Movie {
  const genres = movie.genres
    .map(genre => genre === "Science Fiction" ? "Sci-Fi" : genre)
    .filter((genre): genre is Genre => Object.hasOwn(genreLabels, genre));
  const poster = movie.poster ?? (serverConfig.hasTmdbCredentials ? API_ROUTES.POSTER(movie.id) : null);
  return { ...movie, genres: genres.length ? genres : ["Unknown"], poster };
}

export async function searchCatalog(params = new URLSearchParams()) {
  const result = await request<{ movies: CatalogMovie[]; nextOffset: number | null }>(`search?${params}`);
  return { ...result, movies: result.movies.map(toMovie) };
}

export async function getMovies(ids: number[]): Promise<Movie[]> {
  if (!ids.length) return [];
  const result = await request<{ movies: CatalogMovie[] }>(`movies?ids=${ids.join(",")}`);
  return result.movies.map(toMovie);
}

export async function prepareSelection(movieIds: number[]) {
  return request("selection", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ movie_ids: movieIds }),
  });
}
