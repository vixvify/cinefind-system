import { searchCatalog } from "@/lib/catalog.server";
import { genreLabels, type Genre } from "@/core/constants/movie.constant";
import { catalogQuerySchema } from "@/core/schema/catalog.schema";

export async function GET(request: Request) {
  const parsed = catalogQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return Response.json({ error: "Invalid catalog query" }, { status: 400 });
  }

  const { q, genre, offset } = parsed.data;
  const params = new URLSearchParams({ q, genre });
  if (offset !== undefined) params.set("offset", String(offset));
  const query = q.toLowerCase();
  const matchingGenre = (Object.keys(genreLabels) as Genre[]).find(
    key => key.toLowerCase() === query || genreLabels[key].toLowerCase() === query,
  );
  if (matchingGenre && !genre) {
    params.set("genre", matchingGenre === "Sci-Fi" ? "Science Fiction" : matchingGenre);
    params.delete("q");
  }
  try {
    return Response.json(await searchCatalog(params));
  } catch {
    return Response.json({ error: "Catalog unavailable" }, { status: 503 });
  }
}
