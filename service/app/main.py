from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException

from app.catalog.database import connect, initialize
from app.catalog.repository import find_movies
from app.catalog_routes import router
from app.recommender.index import MissingMovie, RecommendationIndex
from app.schemas import RecommendationRequest


@asynccontextmanager
async def lifespan(_app):
    initialize()
    yield


app = FastAPI(title="CineFind AI", version="2.0.0", lifespan=lifespan)
app.include_router(router)
recommender = RecommendationIndex()


@app.get("/health")
def health():
    return {"status": "ok", "model_ready": recommender.path.is_file()}


@app.post("/recommendations")
def recommendations(request: RecommendationRequest):
    try:
        ranked = recommender.recommend(request.movie_ids, request.limit)
    except FileNotFoundError:
        raise HTTPException(503, "Build the recommendation index first") from None
    except MissingMovie:
        raise HTTPException(422, "Movie not found") from None
    with connect() as db:
        movies = {movie["id"]: movie for movie in find_movies(db, [id for id, _ in ranked])}
    return {"recommendations": [
        {"movie_id": id, "title": movies[id]["title"], "score": score}
        for id, score in ranked if id in movies
    ]}
