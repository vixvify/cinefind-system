import numpy as np
from scipy.sparse import vstack
from sklearn.preprocessing import normalize


def rank_movies(ids, vectors, delta_ids, delta_vectors, selected_ids, selected_vectors, limit):
    preference = normalize(np.asarray(vstack(selected_vectors).mean(axis=0))).ravel()
    if not preference.any():
        return []

    scores = vectors @ preference
    if len(delta_ids):
        replaced = np.searchsorted(ids, delta_ids)
        replaced = replaced[replaced < len(ids)]
        scores[replaced[np.isin(ids[replaced], delta_ids)]] = -np.inf
        scores = np.concatenate((scores, delta_vectors @ preference))
        ids = np.concatenate((ids, delta_ids))

    scores[np.isin(ids, selected_ids)] = -np.inf
    count = min(limit, len(scores))
    top = np.argpartition(scores, -count)[-count:]
    ranked = sorted((i for i in top if np.isfinite(scores[i])), key=lambda i: (-scores[i], ids[i]))
    return [(int(ids[i]), round(float(np.clip(scores[i], 0, 1)), 3)) for i in ranked]
