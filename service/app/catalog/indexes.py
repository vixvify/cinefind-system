from contextlib import closing
import sqlite3
from pathlib import Path


SCHEMA_PATH = Path(__file__).with_name("indexes.sql")


def ensure_catalog_indexes(connection: sqlite3.Connection) -> None:
    if not connection.execute(
        "SELECT 1 FROM sqlite_master WHERE name = 'catalog_movies_delete'"
    ).fetchone():
        connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))


def prepare_catalog(db_path: Path) -> None:
    with closing(sqlite3.connect(db_path)) as connection:
        ensure_catalog_indexes(connection)
