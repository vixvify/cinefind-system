import json
import sqlite3

from app.catalog.indexes import ensure_catalog_indexes


def initialize_import(conn: sqlite3.Connection) -> None:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS movies (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            overview TEXT,
            release_date TEXT,
            runtime INTEGER,
            original_language TEXT,
            popularity REAL,
            vote_average REAL,
            vote_count INTEGER,
            poster_path TEXT,
            genres TEXT,
            keywords TEXT,
            cast TEXT,
            crew TEXT
        )
    """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS import_processed (
            movie_id INTEGER PRIMARY KEY,
            status TEXT NOT NULL
        )
    """)

    conn.commit()
    ensure_catalog_indexes(conn)


def save_movie(conn: sqlite3.Connection, movie: dict) -> None:
    credits = movie.get("credits") or {}

    conn.execute("""
        INSERT OR REPLACE INTO movies (
            id, title, overview, release_date, runtime, original_language, popularity,
            vote_average, vote_count, poster_path, genres, keywords, cast, crew
        ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
    """, (
        movie["id"],
        movie["title"],
        movie.get("overview"),
        movie.get("release_date"),
        movie.get("runtime"),
        movie.get("original_language"),
        movie.get("popularity"),
        movie.get("vote_average"),
        movie.get("vote_count"),
        movie.get("poster_path"),
        json.dumps(movie.get("genres", []), ensure_ascii=False),
        json.dumps(
            (movie.get("keywords") or {}).get("keywords", []),
            ensure_ascii=False,
        ),
        json.dumps(credits.get("cast", []), ensure_ascii=False),
        json.dumps(credits.get("crew", []), ensure_ascii=False),
    ))


def imported_count(conn: sqlite3.Connection) -> int:
    return conn.execute("SELECT COUNT(*) FROM movies").fetchone()[0]


def processed_movie_ids(conn: sqlite3.Connection) -> set[int]:
    rows = conn.execute("SELECT movie_id FROM import_processed UNION SELECT id FROM movies")
    return {movie_id for (movie_id,) in rows}


def mark_processed(conn: sqlite3.Connection, movie_id: int, status: str) -> None:
    conn.execute(
        "INSERT OR REPLACE INTO import_processed (movie_id, status) VALUES (?, ?)",
        (movie_id, status),
    )
