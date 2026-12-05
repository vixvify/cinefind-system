import json

from app.settings import TMDB_POSTER_BASE_URL


MOVIE_FIELDS = (
    "id", "title", "original_title", "search_title", "year", "rating",
    "popularity", "genres", "overview", "keywords", "poster_path", "adult",
)


def movie_record(movie):
    title = (movie.get("title") or "").strip()
    original = (movie.get("original_title") or "").strip()
    date = movie.get("release_date") or ""
    genres = movie.get("genres") or []
    if isinstance(genres, str):
        genres = [name.strip() for name in genres.split(",") if name.strip()]
    else:
        genres = [genre["name"] for genre in genres]
    return (
        int(movie["id"]), title, original, f"{title} {original}".casefold(),
        int(date[:4]) if len(date) >= 4 and date[:4].isdigit() else None,
        float(movie["vote_average"]) if movie.get("vote_average") not in (None, "") else None,
        float(movie.get("popularity") or 0), json.dumps(genres, ensure_ascii=False),
        movie.get("overview") or "", movie.get("keywords") or "",
        movie.get("poster_path") or None, str(movie.get("adult", "false")).lower() == "true",
    )


def public_movie(row):
    poster = row["poster_path"]
    return {
        "id": row["id"], "title": row["title"], "year": row["year"],
        "rating": f'{row["rating"]:.1f}' if row["rating"] is not None else "—",
        "genres": json.loads(row["genres"]),
        "poster": f"{TMDB_POSTER_BASE_URL}{poster}" if poster else None,
    }


def feature_text(row):
    cast = json.loads(row["cast"] or "[]")
    crew = json.loads(row["crew"] or "[]")
    names = [person.get("name", "") for person in cast[:5]]
    names += [person.get("name", "") for person in crew if person.get("job") == "Director"]
    credits = ["".join(name.split()) for name in names]
    return " ".join([row["title"], row["original_title"], row["overview"], row["keywords"],
                     *json.loads(row["genres"]), *credits])
