import json

from app.catalog.records import public_movie


INSERT_MOVIE = """
INSERT INTO movies VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO NOTHING
"""
FEATURES = """
SELECT m.*, c.cast, c.crew FROM movies m LEFT JOIN credits c ON m.id = c.movie_id
"""


def find_movies(db, ids):
    if not ids:
        return []
    placeholders = ",".join("?" for _ in ids)
    rows = db.execute(f"SELECT * FROM movies WHERE adult=0 AND id IN ({placeholders})", ids)
    mapped = {row["id"]: public_movie(row) for row in rows}
    return [mapped[id] for id in ids if id in mapped]


def search_movies(db, query, genre, offset, limit):
    source = "movies m"
    conditions = ["m.adult=0"]
    params = []
    if query:
        query = query.casefold()
        phrase = '"' + query.replace('"', '""') + '"'
        if len(query) == 4 and query.isascii() and query.isdigit():
            conditions.append("(m.year=? OR m.id IN (SELECT rowid FROM titles WHERE titles MATCH ?))")
            params.extend((int(query), phrase))
        elif len(query) >= 3:
            source = "titles CROSS JOIN movies m ON m.id=titles.rowid"
            conditions.append("titles MATCH ?")
            params.append(phrase)
        else:
            conditions.append("instr(m.search_title, ?) > 0")
            params.append(query)
    if genre:
        conditions.append("EXISTS (SELECT 1 FROM json_each(m.genres) WHERE value=?)")
        params.append(genre)
    rows = db.execute(
        f"SELECT m.* FROM {source} WHERE {' AND '.join(conditions)} "
        "ORDER BY m.popularity DESC, m.id LIMIT ? OFFSET ?",
        (*params, limit, offset),
    )
    return [public_movie(row) for row in rows]


def save_from_tmdb(db, movie, credits):
    db.execute(INSERT_MOVIE, movie)
    if credits is not None:
        db.execute(
            "INSERT INTO credits(movie_id, cast, crew) VALUES (?, ?, ?) ON CONFLICT(movie_id) DO NOTHING",
            (movie[0], json.dumps(credits["cast"]), json.dumps(credits["crew"])),
        )


def missing_credit_ids(db, ids):
    if not ids:
        return []
    placeholders = ",".join("?" for _ in ids)
    rows = db.execute(f"SELECT movie_id FROM credits WHERE movie_id IN ({placeholders})", ids)
    credited = {row["movie_id"] for row in rows}
    return [id for id in ids if id not in credited]
