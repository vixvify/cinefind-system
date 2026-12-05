from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query

from app.catalog.database import connect
from app.catalog.repository import find_movies
from app.catalog.search import search_catalog
from app.catalog.selection import MovieNotFound, enrich_credits, prepare_movies
from app.schemas import Selection
from app.settings import MAX_CATALOG_LOOKUP_IDS, MAX_CATALOG_OFFSET, MAX_GENRE_LENGTH, MAX_MOVIE_ID, MAX_SEARCH_QUERY_LENGTH
from app.tmdb import TmdbUnavailable


MAX_IDS_QUERY_LENGTH = (len(str(MAX_MOVIE_ID)) + 1) * MAX_CATALOG_LOOKUP_IDS
router = APIRouter(prefix="/catalog")


@router.get("/search")
def search(
    q: Annotated[str, Query(max_length=MAX_SEARCH_QUERY_LENGTH)] = "",
    genre: Annotated[str, Query(max_length=MAX_GENRE_LENGTH)] = "",
    offset: Annotated[int, Query(ge=0, le=MAX_CATALOG_OFFSET)] = 0,
):
    return search_catalog(q, genre, offset)


def parse_ids(value):
    parts = value.split(",")
    if len(parts) > MAX_CATALOG_LOOKUP_IDS or any(
        not part.isascii() or not part.isdigit() or not 0 < int(part) <= MAX_MOVIE_ID
        for part in parts
    ):
        raise HTTPException(400, "Invalid movie IDs")
    return list(dict.fromkeys(map(int, parts)))


@router.get("/movies")
def movies(ids: Annotated[str, Query(max_length=MAX_IDS_QUERY_LENGTH)]):
    with connect() as db:
        return {"movies": find_movies(db, parse_ids(ids))}


@router.post("/selection")
def prepare_selection(payload: Selection, background: BackgroundTasks):
    try:
        missing_credits = prepare_movies(payload.movie_ids)
    except MovieNotFound:
        raise HTTPException(422, "Movie not found") from None
    except TmdbUnavailable:
        raise HTTPException(503, "Could not load selected movies") from None

    for movie_id in missing_credits:
        background.add_task(enrich_credits, movie_id)
    return {"movie_ids": payload.movie_ids}
