import logging
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
from time import monotonic
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query

from app import tmdb
from app.catalog import connect, find_movies, movie_record, public_movie, save_from_tmdb, search_movies
from app.schemas import Selection


router = APIRouter(prefix="/catalog")
logger = logging.getLogger(__name__)
credit_lock = Lock()
credit_attempts = {}


@router.get("/search")
def search(
    q: Annotated[str, Query(max_length=120)] = "",
    genre: Annotated[str, Query(max_length=30)] = "",
    offset: Annotated[int, Query(ge=0, le=1_000_000)] = 0,
):
    query = q.strip()
    with connect() as db:
        local = search_movies(db, query, genre, offset, 13)
        movies = local[:12]
        exact_title = any(movie["title"].casefold() == query.casefold() for movie in movies)
        if offset == 0 and len(query) >= 2 and not query.isdigit() and (len(local) < 12 or not exact_title):
            try:
                remote = [movie_record(movie) for movie in tmdb.search(query) if not movie.get("adult")]
            except tmdb.TmdbUnavailable:
                remote = []
            existing = {movie["id"] for movie in find_movies(db, [movie[0] for movie in remote])}
            for record in remote:
                if record[0] in existing:
                    continue
                mapped = public_movie(dict(zip(
                    ("id", "title", "original_title", "search_title", "year", "rating",
                     "popularity", "genres", "overview", "keywords", "poster_path", "adult"),
                    record,
                )))
                if genre and genre not in mapped["genres"]:
                    continue
                existing.add(record[0])
                movies.append(mapped)
            movies.sort(key=lambda movie: movie["title"].casefold() != query.casefold())
    return {"movies": movies, "nextOffset": offset + 12 if len(local) > 12 else None}


def parse_ids(value):
    parts = value.split(",")
    if len(parts) > 20 or any(not part.isascii() or not part.isdigit() or not 0 < int(part) <= 2**53 - 1
                              for part in parts):
        raise HTTPException(400, "Invalid movie IDs")
    return list(dict.fromkeys(map(int, parts)))


@router.get("/movies")
def movies(ids: Annotated[str, Query(max_length=340)]):
    with connect() as db:
        return {"movies": find_movies(db, parse_ids(ids))}


def movie_details(movie_id):
    movie = tmdb.details(movie_id)
    if not movie or movie.get("id") != movie_id or movie.get("adult"):
        raise HTTPException(422, "Movie not found")
    credits = movie.get("credits")
    if not isinstance(credits, dict) or not all(isinstance(credits.get(key), list) for key in ("cast", "crew")):
        credits = None
    movie["keywords"] = ", ".join(item["name"] for item in movie.get("keywords", {}).get("keywords", []))
    return movie_record(movie), credits


def enrich_credits(movie_id):
    with credit_lock:
        now = monotonic()
        for id in list(credit_attempts):
            if now - credit_attempts[id] > 300:
                del credit_attempts[id]
        if movie_id in credit_attempts:
            return
        credit_attempts[movie_id] = now
    try:
        movie, credits = movie_details(movie_id)
        with connect() as db:
            save_from_tmdb(db, movie, credits)
    except (tmdb.TmdbUnavailable, HTTPException) as error:
        logger.info("Could not enrich credits for %s: %s", movie_id, error)


@router.post("/selection")
def prepare_selection(payload: Selection, background: BackgroundTasks):
    ids = payload.movie_ids
    with connect() as db:
        existing = {movie["id"] for movie in find_movies(db, ids)}
    missing = [id for id in ids if id not in existing]
    if missing:
        try:
            with ThreadPoolExecutor(max_workers=len(missing)) as pool:
                discovered = list(pool.map(movie_details, missing))
        except tmdb.TmdbUnavailable:
            raise HTTPException(503, "Could not load selected movies") from None
        with connect() as db:
            for movie, credits in discovered:
                save_from_tmdb(db, movie, credits)

    with connect() as db:
        for id in ids:
            if not db.execute("SELECT 1 FROM credits WHERE movie_id=?", (id,)).fetchone():
                background.add_task(enrich_credits, id)
    return {"movie_ids": ids}
