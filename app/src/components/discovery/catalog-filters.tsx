import { Search, X } from "lucide-react";
import { browseGenres, genreLabels, type Genre } from "@/core/constants/movie.constant";
import { SEARCH_QUERY_LIMIT } from "@/core/schema/catalog.schema";

interface CatalogFiltersProps {
  selectedGenre: Genre | "all";
  searchQuery: string;
  setSelectedGenre(genre: Genre | "all"): void;
  setSearchQuery(query: string): void;
}

export function CatalogFilters({
  selectedGenre, searchQuery, setSelectedGenre, setSearchQuery,
}: CatalogFiltersProps) {
  return (
    <div className="catalog-tools">
      <div className="genre-tabs" aria-label="กรองตามแนวหนัง">
        <button
          type="button"
          aria-pressed={selectedGenre === "all"}
          className={selectedGenre === "all" ? "active" : ""}
          onClick={() => setSelectedGenre("all")}
        >
          ทั้งหมด
        </button>
        {browseGenres.map((item) => (
          <button
            type="button"
            key={item}
            aria-pressed={selectedGenre === item}
            className={selectedGenre === item ? "active" : ""}
            onClick={() => setSelectedGenre(item)}
          >
            {genreLabels[item]}
          </button>
        ))}
      </div>

      <label className="search-box">
        <Search size={17} />
        <input
          aria-label="ค้นหาชื่อหนัง"
          placeholder="ค้นหาชื่อหนัง..."
          value={searchQuery}
          maxLength={SEARCH_QUERY_LIMIT}
          onChange={(event) => setSearchQuery(event.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="ล้างคำค้น"
          >
            <X size={14} />
          </button>
        )}
      </label>
    </div>
  );
}
