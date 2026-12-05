from pathlib import Path
from typing import TypedDict

from app.catalog.movies import fetch_movie_titles
from app.recommender.content_based import ContentBasedRecommender


class Recommendation(TypedDict):
    movie_id: int
    title: str
    score: float


class RecommendationService:
    def __init__(self, db_path: Path, ranker: ContentBasedRecommender):
        self._db_path = db_path
        self._ranker = ranker

    def recommend(self, movie_ids: list[int], limit: int) -> list[Recommendation] | None:
        ranked = self._ranker.rank(movie_ids, limit)
        if ranked is None:
            return None

        titles = fetch_movie_titles(self._db_path, list(ranked))
        return [
            {"movie_id": movie_id, "title": titles[movie_id], "score": score}
            for movie_id, score in ranked.items()
            if movie_id in titles
        ]
