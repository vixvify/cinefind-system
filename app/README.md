# CineFind web app

The Next.js app calls the FastAPI catalog and recommendation service. See the [project setup guide](../README.md#get-started) to import the catalog, build the model, and start both services.

```sh
npm ci
npm run dev
```

Set `AI_SERVICE_URL` in `.env.local` if FastAPI is hosted somewhere other than `http://127.0.0.1:8000`.

The catalog supplies existing poster paths. To look up missing posters through the Next.js poster route, optionally set `TMDB_READ_ACCESS_TOKEN` or `TMDB_API_KEY` in `.env.local`. Set the same credential in the Python service environment to enable remote search and credit lookup.

```sh
npm test
npm run lint
npm run typecheck
```
