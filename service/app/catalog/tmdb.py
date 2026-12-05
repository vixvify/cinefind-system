import gzip
import json
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests


class TMDBClient:
    def __init__(self, session: requests.Session, api_url: str, token: str, rate: float):
        self._session = session
        self._api_url = api_url.rstrip("/")
        self._token = token
        self._interval = 1 / rate
        self._last_request = 0.0

    def _get(self, url: str, **kwargs) -> requests.Response | None:
        for attempt in range(6):
            delay = self._interval - (time.monotonic() - self._last_request)
            time.sleep(max(0, delay))

            try:
                self._last_request = time.monotonic()
                response = self._session.get(url, timeout=60, **kwargs)
            except (requests.ConnectionError, requests.Timeout):
                time.sleep(2 ** attempt)
                continue

            if response.status_code == 429:
                retry_after = response.headers.get("Retry-After", "")
                time.sleep(int(retry_after) if retry_after.isdigit() else 2 ** attempt)
                continue
            if response.status_code >= 500:
                time.sleep(2 ** attempt)
                continue
            if response.status_code == 404:
                return None

            response.raise_for_status()
            return response

        raise RuntimeError("Request failed after retries")

    def fetch_movie(self, movie_id: int) -> dict | None:
        response = self._get(
            f"{self._api_url}/movie/{movie_id}",
            headers={"Authorization": f"Bearer {self._token}"},
            params={"language": "en-US", "append_to_response": "credits,keywords"},
        )
        return response.json() if response is not None else None

    def movie_ids(self, export_url: str, export_path: Path) -> list[int]:
        if export_path.exists():
            print(f"[CACHE] Using {export_path}")
        else:
            self._download_export(export_url.rstrip("/"), export_path)

        movies = []
        with gzip.open(export_path, "rt", encoding="utf-8") as export:
            for line in export:
                movie = json.loads(line)
                if not (movie.get("adult") or movie.get("video")):
                    movies.append(movie)

        movies.sort(key=lambda movie: movie.get("popularity") or 0, reverse=True)
        print(f"[READY] {len(movies):,} candidates")
        return [movie["id"] for movie in movies]

    def _download_export(self, export_url: str, export_path: Path) -> None:
        export_path.parent.mkdir(parents=True, exist_ok=True)
        today = datetime.now(timezone.utc).date()
        for offset in range(3):
            day = today - timedelta(days=offset)
            filename = f"movie_ids_{day:%m_%d_%Y}.json.gz"
            print(f"[DOWNLOAD] {filename}")

            response = self._get(f"{export_url}/{filename}")
            if response is None:
                continue

            gzip.decompress(response.content)
            temp_path = export_path.with_suffix(".tmp")
            temp_path.write_bytes(response.content)
            temp_path.replace(export_path)
            print(f"[SAVED] {export_path}")
            return

        raise RuntimeError("Movie ID export unavailable")
