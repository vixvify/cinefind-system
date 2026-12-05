import { Analyzing } from "@/components/analyzing";
import { getFavorites, type FavoriteParams } from "@/lib/favorites.server";

export default async function AnalyzingPage({ searchParams }: { searchParams: FavoriteParams }) {
  return <Analyzing selected={await getFavorites(searchParams)} />;
}
