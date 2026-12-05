# CineFind web app

The web app reads a page of up to 12 movies from SQLite, ordered by popularity. Search, genre filters, and Load More use the catalog endpoint. Your selected movies stay in the selection dock, and their IDs are kept in the URL so the analysis and results pages can look up just those titles.

See the [project setup guide](../README.md#get-started) to prepare the database and recommendation service. Use `MOVIE_DB_PATH` in `.env.local` for an alternate SQLite file and `AI_SERVICE_URL` for an alternate service URL. Docker Compose mounts the shared database read-only for the web app.

Posters use the paths stored in SQLite. You can optionally set `TMDB_READ_ACCESS_TOKEN` or `TMDB_API_KEY` in `.env.local` for posters missing from the catalog.

```sh
npm ci
npm run dev
npm test
npm run typecheck
```
