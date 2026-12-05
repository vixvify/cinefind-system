import argparse
import csv
from pathlib import Path

from app.catalog.database import connect, initialize
from app.catalog.records import movie_record
from app.catalog.repository import INSERT_MOVIE
from app.settings import DATA_DIR, DB_PATH


def import_catalog(movies_path, credits_path, db_path=DB_PATH):
    initialize(db_path)
    with connect(db_path) as db, movies_path.open(encoding="utf-8-sig", newline="") as movies:
        reader = csv.DictReader(movies)
        if not {"id", "title", "genres", "keywords"}.issubset(reader.fieldnames or []):
            raise ValueError("Expected the TMDB 1M catalog CSV")
        db.execute("BEGIN IMMEDIATE")
        empty = not db.execute("SELECT 1 FROM movies LIMIT 1").fetchone()
        if empty:
            trigger = db.execute(
                "SELECT sql FROM sqlite_master WHERE name='movie_search_insert'"
            ).fetchone()[0]
            db.execute("DROP TRIGGER movie_search_insert")
        db.executemany(INSERT_MOVIE, (movie_record(movie) for movie in reader if movie["id"] and movie["title"]))
        if empty:
            db.execute("INSERT INTO titles(titles) VALUES('rebuild')")
            db.execute(trigger)
        with credits_path.open(encoding="utf-8-sig", newline="") as credits:
            db.executemany(
                """INSERT OR IGNORE INTO credits(movie_id, cast, crew)
                   SELECT id, ?, ? FROM movies WHERE id=?""",
                ((row["cast"], row["crew"], int(row["movie_id"])) for row in csv.DictReader(credits)),
            )
        return db.execute("SELECT COUNT(*) FROM movies").fetchone()[0]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--movies", type=Path, default=DATA_DIR / "raw/tmdb_1m_movies.csv")
    parser.add_argument("--credits", type=Path, default=DATA_DIR / "raw/tmdb_5000_credits.csv")
    args = parser.parse_args()
    print(f"Catalog contains {import_catalog(args.movies, args.credits):,} movies")


if __name__ == "__main__":
    main()
