import sqlite3
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import joblib
import numpy as np
from scipy.sparse import csr_matrix

from app.api import RecommendationRequest
from app.recommendations import RecommendationService
from app.recommender.content_based import ContentBasedRecommender


class RecommendationLookupTest(unittest.TestCase):
    def test_recommender_loads_titles_only_for_the_ranked_ids(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            database = root / "catalog.db"
            connect = sqlite3.connect
            with closing(connect(database)) as db, db:
                db.execute("CREATE TABLE movies(id INTEGER PRIMARY KEY, title TEXT)")
                db.executemany(
                    "INSERT INTO movies VALUES (?, ?)",
                    [(movie_id, f"Film {movie_id}") for movie_id in range(1, 18)],
                )
            vectors = root / "vectors.pkl"
            ids = root / "ids.npy"
            joblib.dump(csr_matrix([[1, 0]] * 5 + [[1, y] for y in range(11)] + [[0, 1]]), vectors)
            np.save(ids, np.arange(1, 18))
            queries = []

            def traced_connect(path, **kwargs):
                db = connect(path, **kwargs)
                db.set_trace_callback(queries.append)
                return db

            with patch("app.catalog.movies.sqlite3.connect", side_effect=traced_connect):
                ranker = ContentBasedRecommender(vectors, ids)
                service = RecommendationService(database, ranker)
                self.assertEqual(queries, [])
                payload = RecommendationRequest(movie_ids=[1, 2, 3, 4, 5])
                self.assertEqual(payload.limit, 11)
                rows = service.recommend(payload.movie_ids, payload.limit)
                self.assertIsNone(service.recommend([1, 2, 3, 4, 99], limit=2))

            self.assertEqual([row["movie_id"] for row in rows], list(range(6, 17)))
            self.assertEqual(rows[0], {"movie_id": 6, "title": "Film 6", "score": 1.0})
            self.assertEqual(queries, ["SELECT id, title FROM movies WHERE id IN (6,7,8,9,10,11,12,13,14,15,16)"])
