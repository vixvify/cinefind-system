<div align="center">

<img src="assets/cinefind-logo.svg" alt="CineFind logo" width="104" height="104" />

# CineFind

**Pick five movies you love. Find your next favorite.**

CineFind helps you explore the TMDB movie catalog and get recommendations tailored to your taste.

[Get started](#get-started) · [Features](#features) · [How to use](#how-to-use) · [Configuration](#configuration)

</div>

## About

CineFind is a movie discovery and recommendation web app. The Next.js frontend in `app/` lets you browse movies and view recommendations. The FastAPI service in `service/` accepts five selected movies in a single request and generates recommendations using a content-based model built from the TMDB 5000 Movie Dataset. The model uses TF-IDF features and cosine similarity.

## Features

- **Discover movies:** Search the catalog by title, release year, or genre.
- **Choose five favorites:** Select exactly five movies to guide the recommendations.
- **Explore six recommendations:** View the results after the analysis screen and temporarily save movies you want to revisit during the session.
- **Show TMDB posters:** Add a TMDB credential to display posters. Title cards remain available when a poster or credential is missing.

## Get started

You need **Node.js 22.18+**, **Python 3.12+**, and npm. The source CSV files are in `service/data/raw/`.

### Docker Compose

First, generate the model files using the [service setup steps](#run-the-services-locally). Then run this command from the repository root:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The API documentation is at [http://localhost:8000/docs](http://localhost:8000/docs).

### Run the services locally

In the first terminal, set up the Python service and generate the model files. Repeat the model build whenever the source data changes:

```sh
cd service
python -m venv .venv
```

Activate the virtual environment with `source .venv/bin/activate` on macOS/Linux or `.\.venv\Scripts\Activate.ps1` in PowerShell. Then run:

```sh
python -m pip install -r requirements.txt
python -c "from pathlib import Path; Path('data/processed').mkdir(parents=True, exist_ok=True); Path('models').mkdir(parents=True, exist_ok=True)"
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

Posters are optional. Copy `app/.env.example` to `app/.env.local`, then set `TMDB_READ_ACCESS_TOKEN` or `TMDB_API_KEY` from [TMDB API settings](https://www.themoviedb.org/settings/api). Keep the credential on the server.

Set `AI_SERVICE_URL` in `app/.env.local` if the AI service runs at another address. Set `MOVIE_DATASET_PATH` if you move `tmdb_5000_movies.csv`. See the [app guide](app/README.md) for more details.

```text
app/       Next.js web app, API routes, and recommendation UI
service/   FastAPI service, movie data, and recommendation model
compose.yaml
```

## Checks

From `app/`, run:

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

## License

Licensed under the [MIT License](LICENSE). Movie data comes from the [TMDB 5000 Movie Dataset](https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata).
