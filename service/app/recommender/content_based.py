from itertools import islice
from pathlib import Path

import joblib
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

from app.recommender.mmr import select_diverse


CANDIDATE_LIMIT = 100


class ContentBasedRecommender:
    def __init__(self, vectors_path: Path, movie_ids_path: Path):
        self._vectors = joblib.load(vectors_path)
        self._movie_ids = np.load(movie_ids_path, allow_pickle=False)
        self._indices = {int(movie_id): index for index, movie_id in enumerate(self._movie_ids)}
        if len(self._indices) != len(self._movie_ids) or len(self._movie_ids) != self._vectors.shape[0]:
            raise RuntimeError("Movie IDs and vectors are inconsistent")

    def rank(self, movie_ids: list[int], limit: int) -> dict[int, float] | None:
        try:
            selected_indices = [self._indices[movie_id] for movie_id in movie_ids]
        except KeyError:
            return None

        preference = np.asarray(self._vectors[selected_indices].mean(axis=0))
        scores = cosine_similarity(preference, self._vectors).ravel()
        excluded = set(selected_indices)
        by_relevance = scores.argsort(kind="stable")[::-1]
        candidates = list(islice((index for index in by_relevance if index not in excluded), CANDIDATE_LIMIT))
        if not candidates:
            return {}

        relevance = scores[candidates]
        similarity = cosine_similarity(self._vectors[candidates])
        selected = select_diverse(relevance, similarity, limit)
        return {
            int(self._movie_ids[candidates[position]]): round(float(relevance[position]), 3)
            for position in selected
        }
