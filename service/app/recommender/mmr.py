import numpy as np


RELEVANCE_WEIGHT = 0.7


def select_diverse(
    relevance: np.ndarray,
    similarity: np.ndarray,
    limit: int,
) -> list[int]:
    selected: list[int] = []
    weighted_relevance = RELEVANCE_WEIGHT * relevance

    for _ in range(min(limit, relevance.size)):
        scores = weighted_relevance.copy()
        if selected:
            redundancy = similarity[:, selected].max(axis=1)
            scores -= (1 - RELEVANCE_WEIGHT) * redundancy
            scores[selected] = -np.inf

        selected.append(int(scores.argmax()))

    return selected
