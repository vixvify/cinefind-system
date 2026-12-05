import json
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path


DATA_DIR = Path(__file__).resolve().parents[1] / "data"
DB_PATH = DATA_DIR / "catalog.sqlite3"
SCHEMA = """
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
"""

INSERT_MOVIE = """
INSERT INTO movies VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO NOTHING
"""
FEATURES = """
SELECT m.*, c.cast, c.crew FROM movies m LEFT JOIN credits c ON m.id = c.movie_id
"""
MOVIE_FIELDS = (
    "id", "title", "original_title", "search_title", "year", "rating",
    "popularity", "genres", "overview", "keywords", "poster_path", "adult",
)


@contextmanager
def connect(path=DB_PATH):
    with closing(sqlite3.connect(path, timeout=10)) as db, db:
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        yield db


def initialize(path=DB_PATH):
    path.parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as db:
        db.executescript(SCHEMA)


def movie_record(movie):
    title = (movie.get("title") or "").strip()
    original = (movie.get("original_title") or "").strip()
    date = movie.get("release_date") or ""
    genres = movie.get("genres") or []
    if isinstance(genres, str):
        genres = [name.strip() for name in genres.split(",") if name.strip()]
    else:
        genres = [genre["name"] for genre in genres]
    return (
        int(movie["id"]), title, original, f"{title} {original}".casefold(),
        int(date[:4]) if len(date) >= 4 and date[:4].isdigit() else None,
        float(movie["vote_average"]) if movie.get("vote_average") not in (None, "") else None,
        float(movie.get("popularity") or 0), json.dumps(genres, ensure_ascii=False),
        movie.get("overview") or "", movie.get("keywords") or "",
        movie.get("poster_path") or None, str(movie.get("adult", "false")).lower() == "true",
    )


def public_movie(row):
    poster = row["poster_path"]
    return {
        "id": row["id"], "title": row["title"], "year": row["year"],
        "rating": f'{row["rating"]:.1f}' if row["rating"] is not None else "—",
        "genres": json.loads(row["genres"]),
        "poster": f"https://image.tmdb.org/t/p/w500{poster}" if poster else None,
    }


def find_movies(db, ids):
    if not ids:
        return []
    placeholders = ",".join("?" for _ in ids)
    rows = db.execute(f"SELECT * FROM movies WHERE adult=0 AND id IN ({placeholders})", ids)
    mapped = {row["id"]: public_movie(row) for row in rows}
    return [mapped[id] for id in ids if id in mapped]


def search_movies(db, query, genre, offset, limit):
    source = "movies m"
    conditions = ["m.adult=0"]
    params = []
    if query:
        query = query.casefold()
        phrase = '"' + query.replace('"', '""') + '"'
        if len(query) == 4 and query.isascii() and query.isdigit():
            conditions.append("(m.year=? OR m.id IN (SELECT rowid FROM titles WHERE titles MATCH ?))")
            params.extend((int(query), phrase))
        elif len(query) >= 3:
            source = "titles JOIN movies m ON m.id=titles.rowid"
            conditions.append("titles MATCH ?")
            params.append(phrase)
        else:
            conditions.append("instr(m.search_title, ?) > 0")
            params.append(query)
    if genre:
        conditions.append("EXISTS (SELECT 1 FROM json_each(m.genres) WHERE value=?)")
        params.append(genre)
    rows = db.execute(
        f"SELECT m.* FROM {source} WHERE {' AND '.join(conditions)} "
        "ORDER BY m.popularity DESC, m.id LIMIT ? OFFSET ?",
        (*params, limit, offset),
    )
    return [public_movie(row) for row in rows]


def feature_text(row):
    cast = json.loads(row["cast"] or "[]")
    crew = json.loads(row["crew"] or "[]")
    names = [person.get("name", "") for person in cast[:5]]
    names += [person.get("name", "") for person in crew if person.get("job") == "Director"]
    credits = ["".join(name.split()) for name in names]
    return " ".join([row["title"], row["original_title"], row["overview"], row["keywords"],
                     *json.loads(row["genres"]), *credits])


def save_from_tmdb(db, movie, credits):
    db.execute(INSERT_MOVIE, movie)
    if credits is not None:
        db.execute(
            "INSERT INTO credits(movie_id, cast, crew) VALUES (?, ?, ?) ON CONFLICT(movie_id) DO NOTHING",
            (movie[0], json.dumps(credits["cast"]), json.dumps(credits["crew"])),
        )
