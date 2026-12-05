import { searchCatalog } from "@/lib/catalog.server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    return Response.json(await searchCatalog(params));
  } catch {
    return Response.json({ error: "Catalog unavailable" }, { status: 503 });
  }
}
