import { useState } from "react";
import { Search, X } from "lucide-react";
import { browseGenres, genreLabels, MAX_SEARCH_LENGTH, SELECTION_LIMIT } from "@/core/constants/movie.constant";
import type { CatalogPage } from "@/core/domain/catalog";
import type { Genre } from "@/core/domain/genre";
import type { Movie } from "@/core/domain/movie";
import { CatalogResults } from "./catalog-results";

interface MovieCatalogProps {
  initialCatalog: CatalogPage;
  selectedIds: number[];
  onToggle: (movie: Movie) => void;
}

export function MovieCatalog({ initialCatalog, selectedIds, onToggle }: MovieCatalogProps) {
  const [selectedGenre, setSelectedGenre] = useState<Genre | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const query = searchQuery.trim();
  const genre = selectedGenre === "all" ? "" : selectedGenre;
  const filters = new URLSearchParams({ q: query, genre }).toString();
  const isSelectionReady = selectedIds.length === SELECTION_LIMIT;

  function handleResetFilters() {
    setSearchQuery("");
    setSelectedGenre("all");
  }

  return (
    <section id="discover" className="catalog">
      <div className="section-heading">
        <div>
          <h2>เลือกหนังที่ชอบ</h2>
        </div>
        <span
          className={`selection-count ${isSelectionReady ? "ready" : ""}`}
          aria-live="polite"
        >
          <strong>
            {selectedIds.length} / {SELECTION_LIMIT}
          </strong>
        </span>
      </div>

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
            maxLength={MAX_SEARCH_LENGTH}
            onChange={event => setSearchQuery(event.target.value)}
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

      <CatalogResults
        key={filters}
        filters={filters}
        initialPage={query || genre ? undefined : initialCatalog}
        selectedIds={selectedIds}
        onToggle={onToggle}
        onReset={handleResetFilters}
      />
    </section>
  );
}
