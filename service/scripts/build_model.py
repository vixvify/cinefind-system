import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

from app.recommender.preprocess import preprocess_movies
from app.settings import (
    MODELS_DIR,
    MOVIE_IDS_PATH,
    VECTORIZER_PATH,
    VECTORS_PATH,
    catalog_path,
    load_environment,
)


def main() -> None:
    load_environment()
    db_path = catalog_path()
    if not db_path.exists():
        raise FileNotFoundError(db_path)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    print("Loading movies from database...")

    movies = preprocess_movies(str(db_path))

    print("Building TF-IDF...")

    tfidf = TfidfVectorizer(
        max_features=5000,
        stop_words="english",
        dtype=np.float32,
    )

    vectors = tfidf.fit_transform(
        movies["tags"]
    )

    print(f"Movies: {len(movies):,}")
    print(f"Vector shape: {vectors.shape}")

    print("Saving model artifacts...")

    joblib.dump(tfidf, VECTORIZER_PATH)
    joblib.dump(vectors, VECTORS_PATH)

    np.save(
        MOVIE_IDS_PATH,
        movies["movie_id"].to_numpy(dtype=np.int64),
    )

    print("Done!")


if __name__ == "__main__":
    main()
