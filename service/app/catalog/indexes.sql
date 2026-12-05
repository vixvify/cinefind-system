BEGIN IMMEDIATE;
CREATE INDEX IF NOT EXISTS catalog_popularity ON movies(popularity DESC, id);
CREATE INDEX IF NOT EXISTS catalog_release_date ON movies(release_date, id);
CREATE VIRTUAL TABLE IF NOT EXISTS catalog_movie_fts USING fts5(title, tokenize='trigram');
CREATE TABLE IF NOT EXISTS catalog_movie_genres (
    genre TEXT NOT NULL,
    movie_id INTEGER NOT NULL,
    PRIMARY KEY (genre, movie_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS catalog_genres_movie ON catalog_movie_genres(movie_id);

INSERT INTO catalog_movie_fts(rowid, title)
SELECT id, title FROM movies WHERE id NOT IN (SELECT rowid FROM catalog_movie_fts);
INSERT OR IGNORE INTO catalog_movie_genres(genre, movie_id)
SELECT entry.value ->> '$.name', m.id
FROM movies m, json_each(CASE WHEN json_valid(m.genres) THEN m.genres ELSE '[]' END) entry
WHERE entry.type = 'object' AND entry.value ->> '$.name' IS NOT NULL;

CREATE TRIGGER IF NOT EXISTS catalog_movies_insert AFTER INSERT ON movies BEGIN
    DELETE FROM catalog_movie_fts WHERE rowid = new.id;
    INSERT INTO catalog_movie_fts(rowid, title) VALUES (new.id, new.title);
    DELETE FROM catalog_movie_genres WHERE movie_id = new.id;
    INSERT OR IGNORE INTO catalog_movie_genres(genre, movie_id)
    SELECT value ->> '$.name', new.id
    FROM json_each(CASE WHEN json_valid(new.genres) THEN new.genres ELSE '[]' END)
    WHERE type = 'object' AND value ->> '$.name' IS NOT NULL;
END;
CREATE TRIGGER IF NOT EXISTS catalog_movies_update AFTER UPDATE OF title, genres ON movies BEGIN
    DELETE FROM catalog_movie_fts WHERE rowid = old.id;
    INSERT INTO catalog_movie_fts(rowid, title) VALUES (new.id, new.title);
    DELETE FROM catalog_movie_genres WHERE movie_id = old.id;
    INSERT OR IGNORE INTO catalog_movie_genres(genre, movie_id)
    SELECT value ->> '$.name', new.id
    FROM json_each(CASE WHEN json_valid(new.genres) THEN new.genres ELSE '[]' END)
    WHERE type = 'object' AND value ->> '$.name' IS NOT NULL;
END;
CREATE TRIGGER IF NOT EXISTS catalog_movies_delete AFTER DELETE ON movies BEGIN
    DELETE FROM catalog_movie_fts WHERE rowid = old.id;
    DELETE FROM catalog_movie_genres WHERE movie_id = old.id;
END;
COMMIT;
