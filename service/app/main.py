from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import router
from app.catalog.indexes import prepare_catalog
from app.recommendations import RecommendationService
from app.recommender.content_based import ContentBasedRecommender
from app.settings import MOVIE_IDS_PATH, VECTORS_PATH, catalog_path, load_environment


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_environment()
    db_path = catalog_path()
    prepare_catalog(db_path)
    ranker = ContentBasedRecommender(VECTORS_PATH, MOVIE_IDS_PATH)
    app.state.recommendations = RecommendationService(db_path, ranker)
    yield


app = FastAPI(title="CineFind AI", version="1.1.0", lifespan=lifespan)
app.include_router(router)
