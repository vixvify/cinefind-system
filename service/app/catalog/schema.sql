PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, original_title TEXT NOT NULL,
    search_title TEXT NOT NULL, year INTEGER, rating REAL, popularity REAL NOT NULL,
    genres TEXT NOT NULL, overview TEXT NOT NULL, keywords TEXT NOT NULL,
    poster_path TEXT, adult INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS movies_popularity ON movies(adult, popularity DESC, id);
CREATE INDEX IF NOT EXISTS movies_year ON movies(adult, year, popularity DESC, id);
CREATE TABLE IF NOT EXISTS credits (
    movie_id INTEGER PRIMARY KEY REFERENCES movies(id), cast TEXT NOT NULL,
    crew TEXT NOT NULL, fetched_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS vector_changes (
    revision INTEGER PRIMARY KEY, movie_id INTEGER NOT NULL REFERENCES movies(id)
);
CREATE VIRTUAL TABLE IF NOT EXISTS titles USING fts5(search_title, content='movies', content_rowid='id', tokenize='trigram');
CREATE TRIGGER IF NOT EXISTS movie_search_insert AFTER INSERT ON movies BEGIN
    INSERT INTO titles(rowid, search_title) VALUES(new.id, new.search_title);
    INSERT INTO vector_changes(movie_id) VALUES(new.id);
END;
CREATE TRIGGER IF NOT EXISTS credits_insert AFTER INSERT ON credits BEGIN
    INSERT INTO vector_changes(movie_id) VALUES(new.movie_id);
END;
CREATE TRIGGER IF NOT EXISTS movie_search_update AFTER UPDATE OF search_title ON movies BEGIN
    INSERT INTO titles(titles, rowid, search_title) VALUES('delete', old.id, old.search_title);
    INSERT INTO titles(rowid, search_title) VALUES(new.id, new.search_title);
END;
