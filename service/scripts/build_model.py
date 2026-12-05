import os
from collections import Counter
from tempfile import NamedTemporaryFile

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

from app.catalog import DB_PATH, FEATURES, connect, feature_text
from app.recommender.index import MODEL_PATH


def build_model(database=DB_PATH, target=MODEL_PATH):
    ids = []
    tokenizer = TfidfVectorizer().build_analyzer()
    with connect(database) as db:
        db.execute("BEGIN")
        revision = db.execute("SELECT COALESCE(MAX(revision), 0) FROM vector_changes").fetchone()[0]

        def documents(collect_ids=False):
            for row in db.execute(f"{FEATURES} WHERE m.adult=0 ORDER BY m.id"):
                if collect_ids:
                    ids.append(row["id"])
                yield feature_text(row)

        frequencies = Counter()
        for document in documents():
            frequencies.update(tokenizer(document))
        vocabulary = [word for word, _ in frequencies.most_common(5000)]
        del frequencies
        if not vocabulary:
            raise ValueError("Import a non-empty movie catalog before building the model")
        vectorizer = TfidfVectorizer(vocabulary=vocabulary, dtype=np.float32)
        vectors = vectorizer.fit_transform(documents(collect_ids=True))

    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, prefix=".recommendations-", suffix=".tmp", delete=False) as temporary:
        temporary_path = temporary.name
    try:
        joblib.dump(
            {"ids": np.array(ids), "vectorizer": vectorizer, "vectors": vectors, "revision": revision},
            temporary_path,
        )
        os.replace(temporary_path, target)
    finally:
        if os.path.exists(temporary_path):
            os.unlink(temporary_path)
    return len(ids)


if __name__ == "__main__":
    print(f"Built vectors for {build_model():,} movies")
