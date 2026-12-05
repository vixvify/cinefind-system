<div align="center">

<img src="assets/cinefind-logo.svg" alt="CineFind logo" width="104" height="104" />

# CineFind

**Pick five movies you love. Find your next favorite.**

CineFind helps you explore the TMDB movie catalog and get recommendations tailored to your taste.

[Get started](#get-started) · [Features](#features) · [How to use](#how-to-use) · [Configuration](#configuration)

</div>

## About

CineFind is a movie discovery and recommendation web app. The Next.js app in `app/` uses the FastAPI service in `service/` to search a SQLite catalog and get recommendations from five selected movies. The catalog combines the million-movie CSV with available cast and crew data. The model uses TF-IDF features and cosine similarity.

## Features

- **Discover movies:** Search the catalog by title, release year, or genre.
- **Choose five favorites:** Select exactly five movies to guide the recommendations.
- **Explore six recommendations:** View the results after the analysis screen and temporarily save movies you want to revisit during the session.
- **Find movies beyond the catalog:** With a TMDB credential, search automatically includes additional matches. Selecting a new title adds it to the catalog, and the service fills in missing credits on demand.
- **See movie posters:** Posters stored in the catalog work without an API key. Missing images use title cards.

## Get started

Place `tmdb_1m_movies.csv` and `tmdb_5000_credits.csv` in `service/data/raw/`. The large movie CSV is kept outside Git. For a local setup, use **Node.js 22.18+**, **Python 3.12+**, and npm.

### Docker Compose

Run from the repository root to import the catalog and build the initial model:

```sh
docker compose build service
docker compose run --rm service python -m scripts.import_catalog
docker compose run --rm service python -m scripts.build_model
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The API documentation is at [http://localhost:8000/docs](http://localhost:8000/docs).

For local edits, use `docker compose up --watch` to sync source changes. Set `CINEFIND_WEB_PORT` or `CINEFIND_SERVICE_PORT` in the root `.env` to change the published ports.

### Run the services locally

In the first terminal, set up the Python service, import the CSVs, and build the initial model:

```sh
cd service
python -m venv .venv
```

Activate the virtual environment with `source .venv/bin/activate` on macOS/Linux or `.\.venv\Scripts\Activate.ps1` in PowerShell. Then run:

```sh
python -m pip install -r requirements.txt
python -m scripts.import_catalog
python -m scripts.build_model
python -m uvicorn app.main:app --reload
```

In a second terminal, start the web app:

```sh
cd app
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). By default, the app connects to the AI service at `http://127.0.0.1:8000`.

## How to use

1. Search or browse the catalog and select five movies you like.
2. Request recommendations and wait for the analysis screen to finish.
3. Explore the suggested movies, or return to change your selection.

## Configuration

Set `TMDB_READ_ACCESS_TOKEN` or `TMDB_API_KEY` in the Python service environment to enable automatic search fallback and credit enrichment. With Docker Compose, set it in the repository root `.env`. For local development you can set it in the shell or place it in `service/.env` and start Uvicorn with `--env-file .env`. Get a credential from TMDB. [TMDB API settings](https://www.themoviedb.org/settings/api)

Set `AI_SERVICE_URL` in `app/.env.local` if the Python service runs at another address.

```text
app/       Next.js web app, API routes, and recommendation UI
service/   FastAPI service, movie data, and recommendation model
compose.yaml
```

## Refresh the model

The service applies the current TF-IDF weights to newly added movies and to movies whose credits have been filled in. These changes appear in recommendations without a full rebuild.

After a large catalog import, run `python -m scripts.build_model` from `service/` as a separate job. It learns new weights across the catalog and atomically replaces the model snapshot when the build finishes. Keep both `service/data/catalog.sqlite3` and `service/data/recommendations.joblib` on persistent storage.

## Checks

From `app/`, run:

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Run the catalog and index tests from `service/` with `python -m unittest discover -s tests -v`.
For notebook exploration, install `service/requirements-dev.txt` in the Python environment.

## License

Licensed under the [MIT License](LICENSE). The catalog uses TMDB movie data. The bundled credits come from the [TMDB 5000 Movie Dataset](https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata).
