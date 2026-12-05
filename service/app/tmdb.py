import json
import os
from threading import BoundedSemaphore
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.settings import (
    TMDB_API_URL,
    TMDB_MAX_CONCURRENT_REQUESTS,
    TMDB_SLOT_TIMEOUT_SECONDS,
    TMDB_TIMEOUT_SECONDS,
)


class TmdbUnavailable(Exception):
    pass


GENRES = dict(zip(
    (28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 10770, 53, 10752, 37),
    ("Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary", "Drama", "Family",
     "Fantasy", "History", "Horror", "Music", "Mystery", "Romance", "Science Fiction",
     "TV Movie", "Thriller", "War", "Western"),
))
slots = BoundedSemaphore(TMDB_MAX_CONCURRENT_REQUESTS)


def request(path, **params):
    token = os.environ.get("TMDB_READ_ACCESS_TOKEN")
    key = os.environ.get("TMDB_API_KEY")
    if not token and not key:
        raise TmdbUnavailable("TMDB credentials are missing")
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    else:
        params["api_key"] = key
    url = f"{TMDB_API_URL}/{path}?{urlencode(params)}"
    if not slots.acquire(timeout=TMDB_SLOT_TIMEOUT_SECONDS):
        raise TmdbUnavailable("TMDB request capacity reached")
    try:
        with urlopen(Request(url, headers=headers), timeout=TMDB_TIMEOUT_SECONDS) as response:
            return json.load(response)
    except HTTPError as error:
        if error.code == 404:
            return None
        raise TmdbUnavailable(f"TMDB returned {error.code}") from None
    except (URLError, OSError, ValueError):
        raise TmdbUnavailable("TMDB request failed") from None
    finally:
        slots.release()


def search(query):
    results = request("search/movie", query=query, include_adult="false") or {}
    for movie in results.get("results", []):
        movie["genres"] = [{"name": GENRES[id]} for id in movie.get("genre_ids", []) if id in GENRES]
        yield movie


def details(movie_id):
    return request(f"movie/{movie_id}", append_to_response="credits,keywords")
