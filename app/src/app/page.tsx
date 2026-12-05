import { Discover } from "@/components/discover";
import { searchCatalog } from "@/lib/catalog.server";
import { getFavorites, type FavoriteParams } from "@/lib/favorites.server";

export default async function Home({
  searchParams,
}: {
  searchParams: FavoriteParams;
}) {
  return (
    <Discover
      initialCatalog={searchCatalog()}
      favorites={await getFavorites(searchParams)}
    />
  );
}
