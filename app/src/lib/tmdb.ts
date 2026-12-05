import { z } from "zod";
import {
  TMDB_API_BASE,
  TMDB_IMAGE_BASE,
  POSTER_PATH_REGEX,
  REQUEST_TIMEOUT_MS,
} from "../core/constants/tmdb.constant.ts";
import type { TmdbCredentials } from "../core/domain/tmdb.ts";
import { movieIdSchema } from "../core/schema/movie.schema.ts";

const posterResponseSchema = z.object({ poster_path: z.string().regex(POSTER_PATH_REGEX) });

export type { TmdbCredentials };

export async function resolvePosterUrl(
  id: number,
  credentials: TmdbCredentials,
  customFetch: typeof fetch = fetch,
): Promise<string | null> {
  const token = credentials.token?.trim();
  const apiKey = credentials.apiKey?.trim();

  if (!movieIdSchema.safeParse(id).success || (!token && !apiKey)) {
    return null;
  }

  const url = new URL(`${TMDB_API_BASE}/${id}`);
  const headers: Record<string, string> = { Accept: "application/json" };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (apiKey) {
    url.searchParams.set("api_key", apiKey);
  }

  try {
    const response = await customFetch(url, {
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const result = posterResponseSchema.safeParse(await response.json());
    return result.success ? `${TMDB_IMAGE_BASE}${result.data.poster_path}` : null;
  } catch {
    return null;
  }
}
