import json
import sqlite3
from contextlib import closing

import pandas as pd


def extract_names(text):
    return [
        item["name"]
        for item in json.loads(text)
    ]


def extract_cast(text):
    return [
        item["name"]
        for item in json.loads(text)[:3]
    ]


def extract_director(text):
    for item in json.loads(text):
        if item.get("job") == "Director":
            return [item["name"]]

    return []


def remove_spaces(items):
    return [
        item.replace(" ", "")
        for item in items
    ]


def preprocess_movies(db_path: str):
    with closing(sqlite3.connect(db_path)) as conn:
        movies = pd.read_sql_query(
            """
            SELECT
                id AS movie_id,
                title,
                overview,
                genres,
                keywords,
                "cast",
                crew
            FROM movies
            ORDER BY id
            """,
            conn,
        )

    movies = movies.dropna()

    movies["genres"] = movies["genres"].apply(extract_names)
    movies["keywords"] = movies["keywords"].apply(extract_names)
    movies["cast"] = movies["cast"].apply(extract_cast)
    movies["crew"] = movies["crew"].apply(extract_director)

    movies["overview"] = movies["overview"].apply(
        lambda x: x.split()
    )

    for column in ["genres", "keywords", "cast", "crew"]:
        movies[column] = movies[column].apply(remove_spaces)

    movies["tags"] = (
        movies["overview"]
        + movies["genres"]
        + movies["keywords"]
        + movies["cast"]
        + movies["crew"]
    )

    movies["tags"] = movies["tags"].apply(
        lambda x: " ".join(x).lower()
    )

    return movies[
        ["movie_id", "title", "tags"]
    ].reset_index(drop=True)
