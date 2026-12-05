import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path

from app.settings import DB_PATH, SQLITE_BUSY_TIMEOUT_SECONDS


SCHEMA_PATH = Path(__file__).with_name("schema.sql")


@contextmanager
def connect(path=DB_PATH):
    with closing(sqlite3.connect(path, timeout=SQLITE_BUSY_TIMEOUT_SECONDS)) as db, db:
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        yield db


def initialize(path=DB_PATH):
    path.parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as db:
        db.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
