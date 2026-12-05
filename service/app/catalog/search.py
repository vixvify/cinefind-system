from app import tmdb
from app.catalog.database import connect
from app.catalog.records import MOVIE_FIELDS, movie_record, public_movie
from app.catalog.repository import find_movies, search_movies
from app.settings import CATALOG_PAGE_SIZE, TMDB_MIN_QUERY_LENGTH


def search_catalog(query, genre, offset):
    query = query.strip()
    with connect() as db:
        local = search_movies(db, query, genre, offset, CATALOG_PAGE_SIZE + 1)
        movies = local[:CATALOG_PAGE_SIZE]
        exact_title = any(movie["title"].casefold() == query.casefold() for movie in movies)
        if offset == 0 and len(query) >= TMDB_MIN_QUERY_LENGTH and not query.isdigit() and (len(local) < CATALOG_PAGE_SIZE or not exact_title):
            try:
                remote = [movie_record(movie) for movie in tmdb.search(query) if not movie.get("adult")]
            except tmdb.TmdbUnavailable:
                remote = []
            seen = {movie["id"] for movie in movies}
            stored = {movie["id"]: movie for movie in find_movies(db, [movie[0] for movie in remote])}
            for record in remote:
                if record[0] in seen:
                    continue
                mapped = stored.get(record[0]) or public_movie(dict(zip(MOVIE_FIELDS, record)))
                if genre and genre not in mapped["genres"]:
                    continue
                seen.add(record[0])
                movies.append(mapped)
            movies.sort(key=lambda movie: movie["title"].casefold() != query.casefold())
    return {"movies": movies, "nextOffset": offset + CATALOG_PAGE_SIZE if len(local) > CATALOG_PAGE_SIZE else None}
