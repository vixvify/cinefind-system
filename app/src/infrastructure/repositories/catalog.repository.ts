import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { DEFAULT_PAGE_SIZE, MAX_CATALOG_OFFSET, type Genre } from "../../core/constants/movie.constant.ts";
import type { CatalogPage, CatalogQuery } from "../../core/domain/catalog.ts";
import type { Movie } from "../../core/domain/movie.ts";
import { toMovie, type MovieRow } from "./sqlite-movie.mapper.ts";

const MOVIE_COLUMNS = "m.id, m.title, m.genres, m.release_date, m.vote_average, m.poster_path";

interface Predicate {
  sql: string;
  args: SQLInputValue[];
}

function titlePredicate(query: string, isYear: boolean, useTitleIndex: boolean): Predicate {
  if (isYear) {
    const nextYear = String(Number(query) + 1).padStart(4, "0");
    return {
      sql: "((m.release_date >= ? AND m.release_date < ?) OR instr(m.title, ?) > 0)",
      args: [query, nextYear, query],
    };
  }
  if (useTitleIndex) {
    return { sql: "catalog_movie_fts MATCH ?", args: [`"${query.replaceAll('"', '""')}"`] };
  }
  return { sql: "instr(lower(m.title), lower(?)) > 0", args: [query] };
}

function genrePredicate(genre: Genre, indexed: boolean): Predicate {
  return {
    sql: indexed
      ? "m.id IN (SELECT movie_id FROM catalog_movie_genres WHERE genre = ?)"
      : `EXISTS (
          SELECT 1 FROM json_each(CASE WHEN json_valid(m.genres) THEN m.genres ELSE '[]' END)
          WHERE CASE WHEN type = 'object' THEN json_extract(value, '$.name') END = ?
        )`,
    args: [genre === "Sci-Fi" ? "Science Fiction" : genre],
  };
}

export function lookupMovies(db: DatabaseSync, ids: number[]): Movie[] {
  if (!ids.length) return [];

  const placeholders = ids.map(() => "?").join(", ");
  const rows = db.prepare(
    `SELECT ${MOVIE_COLUMNS} FROM movies m WHERE m.id IN (${placeholders})`,
  ).all(...ids) as unknown as MovieRow[];

  const movies = new Map(rows.map(row => [row.id, toMovie(row)]));
  return ids.flatMap(id => {
    const movie = movies.get(id);
    return movie ? [movie] : [];
  });
}

export function queryCatalog(db: DatabaseSync, { q, genre, offset }: CatalogQuery): CatalogPage {
  const indexed = Boolean(
    (q || genre) && db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'catalog_movie_fts'").get(),
  );
  const isYear = /^\d{4}$/.test(q);
  const useTitleIndex = indexed && !isYear && Array.from(q).length >= 3;
  const from = useTitleIndex ? "catalog_movie_fts f CROSS JOIN movies m ON m.id = f.rowid" : "movies m";
  const predicates: Predicate[] = [];
  if (q) predicates.push(titlePredicate(q, isYear, useTitleIndex));
  if (genre) predicates.push(genrePredicate(genre, indexed));

  const where = predicates.length ? `WHERE ${predicates.map(item => item.sql).join(" AND ")}` : "";
  const args = predicates.flatMap(item => item.args);
  const rows = db.prepare(
    `SELECT ${MOVIE_COLUMNS}
     FROM ${from}
     ${where}
     ORDER BY m.popularity DESC, m.id ASC
     LIMIT ? OFFSET ?`,
  ).all(...args, DEFAULT_PAGE_SIZE + 1, offset) as unknown as MovieRow[];

  const nextOffset = offset + DEFAULT_PAGE_SIZE;
  const hasMore = rows.length > DEFAULT_PAGE_SIZE && nextOffset <= MAX_CATALOG_OFFSET;
  return {
    movies: rows.slice(0, DEFAULT_PAGE_SIZE).map(toMovie),
    nextOffset: hasMore ? nextOffset : null,
  };
}
