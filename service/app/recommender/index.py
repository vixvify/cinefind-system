from threading import Lock

import joblib
import numpy as np
from scipy.sparse import vstack

from app.catalog.database import connect
from app.catalog.records import feature_text
from app.catalog.repository import FEATURES
from app.recommender.ranking import rank_movies
from app.settings import DB_PATH, MODEL_PATH, VECTOR_CHANGE_BATCH_SIZE


class MissingMovie(Exception):
    pass


class RecommendationIndex:
    def __init__(self, path=MODEL_PATH, database=DB_PATH):
        self.path = path
        self.database = database
        self.lock = Lock()
        self.version = None

    def _reload_snapshot(self):
        info = self.path.stat()
        version = (info.st_mtime_ns, info.st_size, info.st_ino)
        if self.version != version:
            snapshot = joblib.load(self.path)
            self.ids = snapshot["ids"]
            self.vectors = snapshot["vectors"]
            self.vectorizer = snapshot["vectorizer"]
            self.revision = snapshot["revision"]
            self.delta = {}
            self.delta_ids = np.empty(0, dtype=np.int64)
            self.delta_vectors = None
            self.version = version

    def _apply_changes(self, db):
        updated = False
        while True:
            changes = db.execute(
                "SELECT revision, movie_id FROM vector_changes WHERE revision>? ORDER BY revision LIMIT ?",
                (self.revision, VECTOR_CHANGE_BATCH_SIZE),
            ).fetchall()
            if not changes:
                break
            ids = sorted({change["movie_id"] for change in changes})
            placeholders = ",".join("?" for _ in ids)
            rows = db.execute(f"{FEATURES} WHERE m.adult=0 AND m.id IN ({placeholders})", ids).fetchall()
            if rows:
                vectors = self.vectorizer.transform(feature_text(row) for row in rows)
                self.delta.update((row["id"], vectors[i]) for i, row in enumerate(rows))
                updated = True
            self.revision = changes[-1]["revision"]
        if updated:
            self.delta_ids = np.fromiter(self.delta, dtype=np.int64)
            self.delta_vectors = vstack(list(self.delta.values()), format="csr")

    def recommend(self, movie_ids, limit):
        with self.lock, connect(self.database) as db:
            db.execute("BEGIN")
            self._reload_snapshot()
            self._apply_changes(db)
            selected = []
            for id in movie_ids:
                if id in self.delta:
                    selected.append(self.delta[id])
                    continue
                index = np.searchsorted(self.ids, id)
                if index >= len(self.ids) or self.ids[index] != id:
                    raise MissingMovie(id)
                selected.append(self.vectors[index])

            ids, vectors = self.ids, self.vectors
            delta_ids, delta_vectors = self.delta_ids, self.delta_vectors

        return rank_movies(ids, vectors, delta_ids, delta_vectors, movie_ids, selected, limit)
