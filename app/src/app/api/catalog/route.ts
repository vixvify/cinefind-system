import { searchCatalog } from "@/lib/catalog.server";
import { genreLabels, type Genre } from "@/core/constants/movie.constant";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim().toLowerCase();
  const genre = (Object.keys(genreLabels) as Genre[]).find(
    key => key.toLowerCase() === query || genreLabels[key].toLowerCase() === query,
  );
  if (genre && !params.get("genre")) {
    params.set("genre", genre === "Sci-Fi" ? "Science Fiction" : genre);
    params.delete("q");
  }
  try {
    return Response.json(await searchCatalog(params));
  } catch {
    return Response.json({ error: "Catalog unavailable" }, { status: 503 });
  }
}
