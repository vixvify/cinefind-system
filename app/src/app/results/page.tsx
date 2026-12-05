import { Results } from "@/components/results";
import { getFavorites, type FavoriteParams } from "@/lib/favorites.server";

export default async function ResultsPage({ searchParams }: { searchParams: FavoriteParams }) {
  return <Results selectedMovies={await getFavorites(searchParams)} />;
}
