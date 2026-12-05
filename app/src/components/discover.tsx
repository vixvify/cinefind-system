"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight, Check, Plus, Search, X } from "lucide-react";
import {
  browseGenres,
  genreLabels,
  SELECTION_LIMIT,
} from "@/core/constants/movie.constant";
import type { Genre } from "@/core/domain/genre";
import type { Movie } from "@/core/domain/movie";
import { buildAnalyzingUrl } from "@/routes/routes";
import { Header, Footer } from "./shell";
import { Poster } from "./poster";
import { useCatalogSearch, type CatalogPage } from "./use-catalog-search";

interface MovieCardProps {
  movie: Movie;
  isSelected: boolean;
  isDisabled: boolean;
  onToggle: (movie: Movie) => void;
  eagerPoster: boolean;
}

function MovieCard({
  movie,
  isSelected,
  isDisabled,
  onToggle,
  eagerPoster,
}: MovieCardProps) {
  return (
    <button
      type="button"
      className={`movie-card ${isSelected ? "selected" : ""}`}
      aria-label={`${isSelected ? "นำออก" : "เลือก"} ${movie.title}`}
      aria-pressed={isSelected}
      disabled={isDisabled}
      onClick={() => onToggle(movie)}
    >
      <div className="movie-image">
        <Poster movie={movie} eager={eagerPoster} />
        <span className="select-mark">
          {isSelected ? (
            <Check size={18} strokeWidth={3} />
          ) : (
            <Plus size={19} />
          )}
        </span>
      </div>
      <h3>{movie.title}</h3>
      <div className="movie-meta">
        {movie.year && <span>{movie.year}</span>}
        {movie.year && movie.genres.length > 0 && <span>·</span>}
        {movie.genres.length > 0 && <span>{genreLabels[movie.genres[0]]}</span>}
      </div>
    </button>
  );
}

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
      const response = await fetch("/api/catalog/selection", {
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

  const heroMovies = useMemo(() => {
    const movies = initialCatalog.movies;
    return [movies[3], movies[0], movies[5]].filter(Boolean);
  }, [initialCatalog]);

  return (
    <>
      <Header />
      <main className="page discover-page">
        <section className="hero">
          <div className="hero-copy">
            <h1>
              คืนนี้ <em>ดูอะไรดี?</em>
            </h1>
            <p>เลือกหนังที่ชอบ 5 เรื่อง แล้วเจอเรื่องใหม่ที่ใช่</p>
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
                maxLength={120}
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
                  eagerPoster={index < 6}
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

      <section className="selection-dock" aria-label="หนังที่เลือก">
        <div className="dock-inner">
          <div className="dock-intro">
            <h3 aria-live="polite">
              {isSelectionReady
                ? "ครบ 5 เรื่องแล้ว"
                : `เลือกอีก ${SELECTION_LIMIT - selectedIds.length} เรื่อง`}
            </h3>
          </div>

          <div className="selected-slots">
            {Array.from({ length: SELECTION_LIMIT }, (_, index) => {
              const movie = selectedMovies[index];
              return movie ? (
                <button
                  type="button"
                  key={movie.id}
                  className="selected-slot filled"
                  onClick={() => toggleMovie(movie)}
                  disabled={preparing}
                  aria-label={`นำ ${movie.title} ออกจากรายการ`}
                  title={`นำ ${movie.title} ออก`}
                >
                  <Poster movie={movie} />
                  <span className="slot-remove">
                    <X size={12} />
                  </span>
                </button>
              ) : (
                <div key={`empty-${index}`} className="selected-slot">
                  <Plus size={16} />
                  <span>0{index + 1}</span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="primary-button discover-button"
            disabled={!isSelectionReady || preparing}
            onClick={handleProceed}
          >
            {preparing ? "กำลังเตรียมรายการ…" : "ถัดไป"} <ArrowRight size={17} />
          </button>
          {prepareFailed && <p role="alert" className="text-sm">เตรียมรายการไม่สำเร็จ ลองอีกครั้ง</p>}
        </div>
      </section>
    </>
  );
}
