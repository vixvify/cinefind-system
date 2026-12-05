"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight, Search } from "lucide-react";
import { SELECTION_LIMIT } from "@/core/constants/movie.constant";
import type { Genre } from "@/core/domain/genre";
import type { Movie } from "@/core/domain/movie";
import { API_ROUTES, buildAnalyzingUrl } from "@/routes/routes";
import { Header, Footer } from "./shell";
import { Poster } from "./poster";
import { useCatalogSearch } from "./use-catalog-search";
import type { CatalogPage } from "@/core/schema/catalog.schema";
import { CatalogFilters } from "./discovery/catalog-filters";
import { MovieCard } from "./discovery/movie-card";
import { SelectionDock } from "./discovery/selection-dock";

const EAGER_POSTER_COUNT = 6;
const HERO_POSTER_POSITIONS = [3, 0, 5];

export function Discover({ initialCatalog, favorites }: { initialCatalog: CatalogPage; favorites: Movie[] }) {
  const router = useRouter();
  const [selectedMovies, setSelectedMovies] = useState(favorites);
  const [selectedGenre, setSelectedGenre] = useState<Genre | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [prepareFailed, setPrepareFailed] = useState(false);

  const selectedIds = selectedMovies.map(movie => movie.id);
  const isSelectionReady = selectedIds.length === SELECTION_LIMIT;
  const genre = selectedGenre === "Sci-Fi" ? "Science Fiction" : selectedGenre === "all" ? "" : selectedGenre;
  const search = useCatalogSearch(searchQuery, genre, initialCatalog);

  const toggleMovie = useCallback((movie: Movie) => {
    if (preparing) return;
    setPrepareFailed(false);
    setSelectedMovies((current) => {
      if (current.some(item => item.id === movie.id)) {
        return current.filter((item) => item.id !== movie.id);
      }
      if (current.length < SELECTION_LIMIT) {
        return [...current, movie];
      }
      return current;
    });
  }, [preparing]);

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedGenre("all");
  }, []);

  async function handleProceed() {
    setPreparing(true);
    setPrepareFailed(false);
    try {
      const response = await fetch(API_ROUTES.CATALOG_SELECTION, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieIds: selectedIds }),
      });
      if (!response.ok) throw new Error("Could not prepare selection");
      router.push(buildAnalyzingUrl(selectedIds));
    } catch {
      setPrepareFailed(true);
      setPreparing(false);
    }
  }

  const heroMovies = HERO_POSTER_POSITIONS.map(index => initialCatalog.movies[index]).filter(Boolean);

  return (
    <>
      <Header />
      <main className="page discover-page">
        <section className="hero">
          <div className="hero-copy">
            <h1>
              คืนนี้ <em>ดูอะไรดี?</em>
            </h1>
            <p>เลือกหนังที่ชอบ {SELECTION_LIMIT} เรื่อง แล้วเจอเรื่องใหม่ที่ใช่</p>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-glow" />
            <div className="film-strip">
              {heroMovies.map((movie, index) => (
                <div
                  key={movie.id}
                  className={`hero-poster hero-poster-${index}`}
                >
                  <Poster movie={movie} eager />
                </div>
              ))}
            </div>
          </div>
        </section>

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

          <CatalogFilters
            selectedGenre={selectedGenre}
            searchQuery={searchQuery}
            setSelectedGenre={setSelectedGenre}
            setSearchQuery={setSearchQuery}
          />

          <div className="movie-grid mt-6" aria-busy={!search.page && !search.failed}>
            {search.page?.movies.map((movie, index) => {
              const isSelected = selectedIds.includes(movie.id);
              const isDisabled = preparing || (isSelectionReady && !isSelected);

              return (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isSelected={isSelected}
                  isDisabled={isDisabled}
                  onToggle={toggleMovie}
                  eagerPoster={index < EAGER_POSTER_COUNT}
                />
              );
            })}
          </div>

          {search.failed && (
            <div className="empty-state" role="status">
              <p>โหลดรายการหนังไม่สำเร็จ</p>
              <button type="button" className="text-button" onClick={search.retry}>ลองอีกครั้ง</button>
            </div>
          )}

          {!search.page && !search.failed && <p role="status" className="text-muted">กำลังค้นหา…</p>}

          {search.page?.movies.length === 0 && !search.failed && (
            <div className="empty-state">
              <Search size={30} />
              <h3>ยังไม่เจอหนังที่ค้นหา</h3>
              <button
                type="button"
                className="text-button"
                onClick={handleResetFilters}
              >
                ดูหนังทั้งหมด <ArrowRight size={16} />
              </button>
            </div>
          )}

          {search.page?.nextOffset != null && !search.failed && (
            <button
              type="button"
              className="load-more"
              disabled={search.loadingMore}
              onClick={search.loadMore}
            >
              ดูหนังเพิ่มเติม <ArrowDown size={16} />
            </button>
          )}
        </section>

        <Footer />
      </main>

      <SelectionDock
        selectedMovies={selectedMovies}
        preparing={preparing}
        prepareFailed={prepareFailed}
        toggleMovie={toggleMovie}
        handleProceed={handleProceed}
      />
    </>
  );
}
