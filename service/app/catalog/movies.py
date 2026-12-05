import sqlite3
from contextlib import closing
from pathlib import Path


def fetch_movie_titles(db_path: Path, movie_ids: list[int]) -> dict[int, str]:
    if not movie_ids:
        return {}

    placeholders = ",".join("?" for _ in movie_ids)
    query = f"SELECT id, title FROM movies WHERE id IN ({placeholders})"
    with closing(sqlite3.connect(f"{db_path.resolve().as_uri()}?mode=ro", uri=True)) as db:
        return dict(db.execute(query, movie_ids))
