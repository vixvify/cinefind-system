import { ArrowDown, ArrowRight, Search } from "lucide-react";
import { SELECTION_LIMIT } from "@/core/constants/movie.constant";
import type { CatalogPage } from "@/core/domain/catalog";
import type { Movie } from "@/core/domain/movie";
import { MovieCard } from "./movie-card";
import { useCatalogSearch } from "./use-catalog-search";

const PAGINATION_LABELS = {
  idle: "ดูหนังเพิ่มเติม",
  loading: "กำลังโหลด…",
  error: "ลองอีกครั้ง",
};

interface CatalogResultsProps {
  filters: string;
  initialPage?: CatalogPage;
  selectedIds: number[];
  onToggle: (movie: Movie) => void;
  onReset: () => void;
}

export function CatalogResults({ filters, initialPage, selectedIds, onToggle, onReset }: CatalogResultsProps) {
  const { state, loadMore, retry } = useCatalogSearch(filters, initialPage);

  if (state.status === "loading") {
    return <p role="status" className="mt-6 text-muted">กำลังค้นหาหนัง…</p>;
  }

  if (state.status === "error") {
    return (
      <div className="empty-state" role="alert">
        <p>โหลดรายการหนังไม่สำเร็จ</p>
        <button type="button" className="text-button" onClick={retry}>ลองอีกครั้ง</button>
      </div>
    );
  }

  const { page, pagination } = state;
  if (page.movies.length === 0) {
    return (
      <div className="empty-state">
        <Search size={30} />
        <h3>ยังไม่เจอหนังที่ค้นหา</h3>
        <button type="button" className="text-button" onClick={onReset}>
          ดูหนังทั้งหมด <ArrowRight size={16} />
        </button>
      </div>
    );
  }

  const isSelectionReady = selectedIds.length === SELECTION_LIMIT;
  const isLoadingMore = pagination === "loading";

  return (
    <>
      <div className="movie-grid mt-6">
        {page.movies.map((movie, index) => {
          const isSelected = selectedIds.includes(movie.id);
          return (
            <MovieCard
              key={movie.id}
              movie={movie}
              isSelected={isSelected}
              isDisabled={isSelectionReady && !isSelected}
              onToggle={onToggle}
              eagerPoster={index < 6}
            />
          );
        })}
      </div>

      {pagination === "error" && (
        <p role="alert" className="mt-6 text-muted">โหลดรายการหนังเพิ่มเติมไม่สำเร็จ</p>
      )}

      {page.nextOffset !== null && (
        <button
          type="button"
          className="load-more"
          onClick={loadMore}
          disabled={isLoadingMore}
          aria-busy={isLoadingMore}
        >
          {PAGINATION_LABELS[pagination]}
          <ArrowDown size={16} />
        </button>
      )}
    </>
  );
}
