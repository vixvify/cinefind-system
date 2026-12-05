import { searchCatalog } from "@/lib/catalog.server";
import { catalogQuerySchema } from "@/core/schema/catalog-query.schema";

export const runtime = "nodejs";

export function GET(request: Request) {
  const parsed = catalogQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({ error: "Invalid catalog query" }, { status: 400 });

  try {
    return Response.json(searchCatalog(parsed.data), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Catalog unavailable" }, { status: 503 });
  }
}
