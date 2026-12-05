import sqlite3
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import joblib
import numpy as np
from scipy.sparse import csr_matrix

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
                db.executemany("INSERT INTO movies VALUES (?, ?)", [(id, f"Film {id}") for id in range(1, 9)])
            vectors = root / "vectors.pkl"
            ids = root / "ids.npy"
            joblib.dump(csr_matrix([[1, 0]] * 6 + [[0, 1], [0.5, 0.5]]), vectors)
            np.save(ids, np.arange(1, 9))
            queries = []

            def traced_connect(path, **kwargs):
                db = connect(path, **kwargs)
                db.set_trace_callback(queries.append)
                return db

            with patch("app.catalog.movies.sqlite3.connect", side_effect=traced_connect):
                ranker = ContentBasedRecommender(vectors, ids)
                service = RecommendationService(database, ranker)
                self.assertEqual(queries, [])
                rows = service.recommend([1, 2, 3, 4, 5], limit=2)
                self.assertIsNone(service.recommend([1, 2, 3, 4, 99], limit=2))

            self.assertEqual(rows, [
                {"movie_id": 6, "title": "Film 6", "score": 1.0},
                {"movie_id": 8, "title": "Film 8", "score": 0.707},
            ])
            self.assertEqual(queries, ["SELECT id, title FROM movies WHERE id IN (6,8)"])
