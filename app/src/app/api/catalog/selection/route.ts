import { parseRecommendationInput } from "@/core/schema/recommendation.schema";
import { prepareSelection } from "@/lib/catalog.server";

export async function POST(request: Request) {
  let ids: number[];
  try {
    ids = parseRecommendationInput(await request.json());
  } catch {
    return Response.json({ error: "Invalid selection" }, { status: 400 });
  }
  try {
    await prepareSelection(ids);
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Could not prepare selection" }, { status: 503 });
  }
}
