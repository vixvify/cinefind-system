import os
import sqlite3
from contextlib import closing
from datetime import date

import requests

from app.catalog.import_store import (
    imported_count,
    initialize_import,
    mark_processed,
    processed_movie_ids,
    save_movie,
)
from app.catalog.tmdb import TMDBClient
from app.settings import SERVICE_ROOT, catalog_path, load_environment


def is_valid(movie: dict | None) -> bool:
    required_fields = ("title", "overview", "genres", "runtime")
    if not movie or movie.get("adult") or movie.get("video"):
        return False
    if not all(movie.get(field) for field in required_fields):
        return False

    try:
        return date.fromisoformat(movie["release_date"]) <= date.today()
    except (ValueError, KeyError, TypeError):
        return False


def import_movies(
    conn: sqlite3.Connection, client: TMDBClient, movie_ids: list[int],
    imported: int, limit: int,
) -> None:
    processed = processed_movie_ids(conn)
    skipped = 0
    for movie_id in movie_ids:
        if imported >= limit:
            break
        if movie_id in processed:
            continue

        movie = client.fetch_movie(movie_id)
        title = (movie or {}).get("title") or "Unknown"
        year = ((movie or {}).get("release_date") or "")[:4]
        valid = is_valid(movie)
        with conn:
            if valid:
                save_movie(conn, movie)
            mark_processed(conn, movie_id, "imported" if valid else "skipped")

        processed.add(movie_id)
        if valid:
            imported += 1
            print(
                f"[IMPORTED] [{imported:,}/{limit:,}] {title} ({year}) "
                f"| ID: {movie_id} | {imported / limit:.2%}",
                flush=True,
            )
        else:
            skipped += 1
            print(f"[SKIPPED] {title} | ID: {movie_id} | Invalid metadata", flush=True)

    print("-" * 60)
    print(f"Finished. Total: {imported:,} movies")
    print(f"Skipped this run: {skipped:,}")
    if imported < limit:
        print("Warning: Not enough valid candidates.")


def main() -> None:
    load_environment()
    db_path = catalog_path()
    limit = int(os.getenv("MOVIE_IMPORT_LIMIT", "100000"))
    rate = float(os.getenv("MOVIE_IMPORT_RATE", "10"))
    if limit <= 0 or rate <= 0:
        raise ValueError("LIMIT and RATE must be positive")

    db_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        with closing(sqlite3.connect(db_path)) as conn, requests.Session() as session:
            initialize_import(conn)
            imported = imported_count(conn)
            if imported >= limit:
                print(f"Target already reached: {imported:,}")
                return

            client = TMDBClient(
                session, os.environ["TMDB_API_BASE_URL"], os.environ["TMDB_READ_ACCESS_TOKEN"], rate,
            )
            export_path = SERVICE_ROOT / os.getenv("TMDB_EXPORT_PATH", "data/exports/movie_ids.json.gz")
            print("Loading TMDB movie IDs...")
            movie_ids = client.movie_ids(os.environ["TMDB_EXPORT_BASE_URL"], export_path)

            print(f"Database:   {db_path}")
            print(f"Candidates: {len(movie_ids):,}")
            print(f"Existing:   {imported:,}")
            print(f"Target:     {limit:,}")
            print(f"Rate limit: {rate} req/s")
            print("-" * 60)
            import_movies(conn, client, movie_ids, imported, limit)
    except KeyboardInterrupt:
        print("\nStopped. Run again to resume.")


if __name__ == "__main__":
    main()
