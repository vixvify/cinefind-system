import { genreLabels, type Genre } from "../../core/constants/movie.constant.ts";
import { POSTER_PATH_REGEX, TMDB_IMAGE_BASE } from "../../core/constants/tmdb.constant.ts";
import type { Movie } from "../../core/domain/movie.ts";

export interface MovieRow {
  id: number;
  title: string;
  genres: string | null;
  release_date: string | null;
  vote_average: number | null;
  poster_path: string | null;
}

function parseGenres(value: string | null): Genre[] {
  let entries: unknown;
  try {
    entries = JSON.parse(value ?? "[]");
  } catch {
    return ["Unknown"];
  }
  if (!Array.isArray(entries)) return ["Unknown"];

  const genres = new Set<Genre>();
  for (const entry of entries) {
    if (typeof entry !== "object" || entry === null) continue;
    const name: unknown = entry.name;
    const genre = name === "Science Fiction" ? "Sci-Fi" : name;
    if (typeof genre === "string" && Object.hasOwn(genreLabels, genre)) {
      genres.add(genre as Genre);
    }
  }
  return genres.size ? [...genres] : ["Unknown"];
}

export function toMovie(row: MovieRow): Movie {
  const year = /^\d{4}/.exec(row.release_date ?? "");
  const posterPath = row.poster_path;
  return {
    id: row.id,
    title: row.title,
    year: year ? Number(year[0]) : null,
    genres: parseGenres(row.genres),
    rating: row.vote_average?.toFixed(1) ?? "—",
    poster: posterPath && POSTER_PATH_REGEX.test(posterPath) ? `${TMDB_IMAGE_BASE}${posterPath}` : null,
  };
}
