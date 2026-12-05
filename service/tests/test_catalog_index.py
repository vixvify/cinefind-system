import csv
import unittest
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from fastapi import BackgroundTasks

from app import catalog_routes
from app.catalog import search, selection as catalog_selection
from app.catalog.database import connect
from app import tmdb
from app.recommender.index import RecommendationIndex
from app.schemas import Selection
from scripts.build_model import build_model
from scripts.import_catalog import import_catalog


class CatalogIndexTests(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        self.db = root / "catalog.sqlite3"
        self.model = root / "recommendations.joblib"
        movies = root / "movies.csv"
        credits = root / "credits.csv"
        with movies.open("w", encoding="utf-8", newline="") as file:
            writer = csv.writer(file)
            writer.writerow(["id", "title", "genres", "keywords", "overview", "release_date", "popularity"])
            for id in range(1, 8):
                writer.writerow([id, f"Lunar Film {id}", "Science Fiction", "moon", "lunar moon", "2020-01-01", 8 - id])
        credits.write_text('movie_id,cast,crew\n1,[],[]\n', encoding="utf-8")
        self.assertEqual(import_catalog(movies, credits, self.db), 7)
        self.assertEqual(import_catalog(movies, credits, self.db), 7)
        self.assertEqual(build_model(self.db, self.model), 7)
        self.index = RecommendationIndex(self.model, self.db)

        @contextmanager
        def test_connection():
            with connect(self.db) as db:
                yield db

        for module in (catalog_routes, search, catalog_selection):
            patched = patch.object(module, "connect", test_connection)
            patched.start()
            self.addCleanup(patched.stop)

    def test_search_works_without_credits_and_pages_by_popularity(self):
        self.assertEqual(catalog_routes.search("2020", offset=4)["movies"][0]["id"], 5)
        with patch("app.tmdb.search", return_value=[]):
            result = catalog_routes.search("nar", genre="Science Fiction")
        self.assertEqual([movie["id"] for movie in result["movies"]], list(range(1, 8)))

    def test_search_fallback_and_selection_update_both_sides_of_the_index(self):
        movie = {"id": 99, "title": "Lunar Moon", "overview": "lunar moon",
                 "genres": [{"name": "Science Fiction"}], "credits": {"cast": [], "crew": []}}
        baseline = self.model.read_bytes()
        self.index.recommend([1, 2, 3, 4, 5], 6)
        with patch("app.tmdb.search", return_value=[movie, movie]):
            self.assertEqual([item["id"] for item in catalog_routes.search("Lunar Moon")["movies"]], [99])
        self.assertEqual(catalog_routes.movies("99")["movies"], [])

        with patch("app.tmdb.details", return_value=movie) as details:
            selection = Selection(movie_ids=[1, 2, 3, 4, 99])
            catalog_routes.prepare_selection(selection, BackgroundTasks())
            catalog_routes.prepare_selection(selection, BackgroundTasks())
            details.assert_called_once_with(99)

        self.assertEqual(catalog_routes.movies("99")["movies"][0]["title"], "Lunar Moon")
        self.assertNotIn(99, dict(self.index.recommend([1, 2, 3, 4, 99], 6)))
        self.assertIn(99, dict(self.index.recommend([1, 2, 3, 4, 5], 6)))
        self.assertEqual(self.model.read_bytes(), baseline)
        self.assertEqual(build_model(self.db, self.model), 8)
        self.assertIn(99, dict(self.index.recommend([1, 2, 3, 4, 5], 6)))

    def test_api_failure_keeps_local_search_and_empty_credits_are_cached(self):
        with patch("app.tmdb.search", side_effect=tmdb.TmdbUnavailable):
            self.assertEqual(len(catalog_routes.search("Lunar")["movies"]), 7)

        selection = Selection(movie_ids=[1, 2, 3, 4, 5])
        tasks = BackgroundTasks()
        with patch.object(catalog_selection, "credit_attempts", {}):
            catalog_routes.prepare_selection(selection, tasks)
            self.assertEqual([task.args for task in tasks.tasks], [(2,), (3,), (4,), (5,)])
            with patch("app.tmdb.details", return_value={
                "id": 2, "title": "Lunar Film 2", "credits": {"cast": [], "crew": []},
            }):
                catalog_selection.enrich_credits(2)
        repeat = BackgroundTasks()
        catalog_routes.prepare_selection(selection, repeat)
        self.assertNotIn((2,), [task.args for task in repeat.tasks])


if __name__ == "__main__":
    unittest.main()
