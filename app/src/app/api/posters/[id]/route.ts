import { getMovies } from "@/lib/catalog.server";
import { resolvePosterUrl } from "@/lib/tmdb";
import { serverConfig } from "@/lib/config";
import { CACHE_MAX_AGE_SECONDS } from "@/core/constants/tmdb.constant";
import { movieIdParamSchema } from "@/core/schema/movie.schema";

export const runtime = "nodejs";

function createUnavailableResponse(): Response {
  return new Response(null, {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
}

function createRedirectResponse(locationUrl: string): Response {
  return new Response(null, {
    status: 302,
    headers: {
      Location: locationUrl,
      "Cache-Control": `public, max-age=${CACHE_MAX_AGE_SECONDS}`,
    },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;

  const parsedId = movieIdParamSchema.safeParse(id);
  if (!parsedId.success) return createUnavailableResponse();
  const movieId = parsedId.data;

  if (!serverConfig.hasTmdbCredentials) {
    return createUnavailableResponse();
  }

  const token = serverConfig.tmdbReadAccessToken;
  const apiKey = serverConfig.tmdbApiKey;

  const movies = await getMovies([movieId]).catch(() => []);
  const existsInDataset = movies.length > 0;
  if (!existsInDataset) {
    return createUnavailableResponse();
  }

  const posterUrl = await resolvePosterUrl(
    movieId,
    { token, apiKey },
    (url, init) =>
      fetch(url, {
        ...init,
        cache: "force-cache",
        next: { revalidate: CACHE_MAX_AGE_SECONDS },
      }),
  );

  if (!posterUrl) {
    return createUnavailableResponse();
  }

  return createRedirectResponse(posterUrl);
}
