import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { catalogQuerySchema } from "../src/core/schema/catalog-query.schema.ts";
import { parseFavoriteIds } from "../src/core/schema/favorite-ids.schema.ts";
import { lookupMovies, queryCatalog } from "../src/infrastructure/repositories/catalog.repository.ts";

test("a 100,000-movie SQLite catalog returns bounded, indexed pages and ordered ID lookups", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`CREATE TABLE movies (
      id INTEGER PRIMARY KEY, title TEXT, genres TEXT, release_date TEXT,
      vote_average REAL, popularity REAL, poster_path TEXT);
      WITH RECURSIVE ids(id) AS (SELECT 1 UNION ALL SELECT id + 1 FROM ids WHERE id < 100000)
      INSERT INTO movies SELECT id, 'Movie ' || id,
        CASE WHEN id % 2 = 0 THEN '[{"name":"Science Fiction"}]' ELSE '[{"name":"Drama"}]' END,
        '2024-01-01', 7.5, id, NULL FROM ids;
    `);
    db.exec(readFileSync(new URL("../../service/app/catalog/indexes.sql", import.meta.url), "utf8"));
    const first = queryCatalog(db, { q: "", genre: "", offset: 0 });
    const second = queryCatalog(db, { q: "", genre: "", offset: first.nextOffset! });
    assert.equal(first.movies.length, 12);
    assert.equal(second.movies.length, 12);
    assert.equal(second.movies[0].id, 99_988);
    const last = queryCatalog(db, { q: "", genre: "", offset: 99_996 });
    assert.equal(last.nextOffset, null);
    assert.equal(last.movies.length, 4);
    assert.deepEqual(queryCatalog(db, { q: "Movie 99999", genre: "Drama", offset: 0 }).movies.map(movie => movie.id), [99_999]);
    assert.ok(queryCatalog(db, { q: "", genre: "Sci-Fi", offset: 0 }).movies.every(movie => movie.id % 2 === 0));
    assert.deepEqual(queryCatalog(db, { q: '" OR true --', genre: "", offset: 0 }).movies, []);
    assert.deepEqual(lookupMovies(db, [50, 100_001, 1]).map(movie => movie.id), [50, 1]);

    db.exec("UPDATE movies SET title='Searchable replacement', genres='[]' WHERE id=1");
    assert.deepEqual(queryCatalog(db, { q: "Searchable replacement", genre: "", offset: 0 }).movies.map(movie => movie.id), [1]);
    assert.deepEqual(queryCatalog(db, { q: "Searchable replacement", genre: "Drama", offset: 0 }).movies, []);
  } finally {
    db.close();
  }
});

test("catalog boundaries reject invalid genre, offset, and unbounded favorites", () => {
  assert.deepEqual(catalogQuerySchema.parse({}), { q: "", genre: "", offset: 0 });
  assert.deepEqual(catalogQuerySchema.parse({ q: " SCI-FI " }), { q: "", genre: "Sci-Fi", offset: 0 });
  assert.deepEqual(catalogQuerySchema.parse({ q: "Drama", genre: "Comedy" }), { q: "Drama", genre: "Comedy", offset: 0 });
  for (const input of [{ offset: "-1" }, { offset: "1000001" }, { genre: "fake" }, { q: "x".repeat(121) }]) {
    assert.equal(catalogQuerySchema.safeParse(input).success, false);
  }
  assert.deepEqual(parseFavoriteIds("9,9,no,2,1e3,3,4,5,6"), [9, 2, 3, 4, 5]);
  assert.deepEqual(parseFavoriteIds(["1", "2"]), []);
  assert.deepEqual(parseFavoriteIds("0,9007199254740992, 2"), [2]);
});
