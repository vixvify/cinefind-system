import os
from pathlib import Path

from dotenv import load_dotenv


SERVICE_ROOT = Path(__file__).resolve().parents[1]
MODELS_DIR = SERVICE_ROOT / "models"
VECTORIZER_PATH = MODELS_DIR / "tfidf_vectorizer.pkl"
VECTORS_PATH = MODELS_DIR / "movie_vectors.pkl"
MOVIE_IDS_PATH = MODELS_DIR / "movie_ids.npy"


def load_environment() -> None:
    load_dotenv(SERVICE_ROOT / ".env")


def catalog_path() -> Path:
    return SERVICE_ROOT / os.getenv("MOVIE_DB_PATH", "data/catalog.db")
