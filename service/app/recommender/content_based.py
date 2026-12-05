from itertools import islice
from pathlib import Path

import joblib
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity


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
        selected = set(movie_ids)
        candidates = (
            (int(self._movie_ids[index]), scores[index])
            for index in scores.argsort()[::-1]
        )
        unseen = ((movie_id, score) for movie_id, score in candidates if movie_id not in selected)
        return {
            movie_id: round(float(score), 3)
            for movie_id, score in islice(unseen, limit)
        }
