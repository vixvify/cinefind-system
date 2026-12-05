import logging
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
from time import monotonic

from app import tmdb
from app.catalog.database import connect
from app.catalog.records import movie_record
from app.catalog.repository import find_movies, missing_credit_ids, save_from_tmdb
from app.settings import CREDIT_RETRY_SECONDS, TMDB_MAX_CONCURRENT_REQUESTS


class MovieNotFound(Exception):
    pass


logger = logging.getLogger(__name__)
credit_lock = Lock()
credit_attempts = {}


def movie_details(movie_id):
    movie = tmdb.details(movie_id)
    if not movie or movie.get("id") != movie_id or movie.get("adult"):
        raise MovieNotFound(movie_id)
    credits = movie.get("credits")
    if not isinstance(credits, dict) or not all(isinstance(credits.get(key), list) for key in ("cast", "crew")):
        credits = None
    movie["keywords"] = ", ".join(item["name"] for item in movie.get("keywords", {}).get("keywords", []))
    return movie_record(movie), credits


def enrich_credits(movie_id):
    with credit_lock:
        now = monotonic()
        for id in list(credit_attempts):
            if now - credit_attempts[id] > CREDIT_RETRY_SECONDS:
                del credit_attempts[id]
        if movie_id in credit_attempts:
            return
        credit_attempts[movie_id] = now
    try:
        movie, credits = movie_details(movie_id)
        with connect() as db:
            save_from_tmdb(db, movie, credits)
    except (tmdb.TmdbUnavailable, MovieNotFound) as error:
        logger.info("Could not enrich credits for %s: %s", movie_id, error)


def prepare_movies(ids):
    with connect() as db:
        existing = {movie["id"] for movie in find_movies(db, ids)}
    missing = [id for id in ids if id not in existing]
    if missing:
        with ThreadPoolExecutor(max_workers=min(len(missing), TMDB_MAX_CONCURRENT_REQUESTS)) as pool:
            discovered = list(pool.map(movie_details, missing))
        with connect() as db:
            for movie, credits in discovered:
                save_from_tmdb(db, movie, credits)

    with connect() as db:
        return missing_credit_ids(db, ids)
