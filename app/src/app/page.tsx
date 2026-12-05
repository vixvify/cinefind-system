import { Discover } from "@/components/discover";
import { searchCatalog } from "@/lib/catalog.server";
import { getFavorites, type FavoriteParams } from "@/lib/favorites.server";

export default async function Home({
  searchParams,
}: {
  searchParams: FavoriteParams;
}) {
  const [catalog, favorites] = await Promise.all([
    searchCatalog(),
    getFavorites(searchParams),
  ]);
  return <Discover initialCatalog={catalog} favorites={favorites} />;
}
