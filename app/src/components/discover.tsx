"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SELECTION_LIMIT } from "@/core/constants/movie.constant";
import type { CatalogPage } from "@/core/domain/catalog";
import type { Movie } from "@/core/domain/movie";
import { buildAnalyzingUrl } from "@/routes/routes";
import { MovieCatalog } from "./catalog/movie-catalog";
import { Poster } from "./poster";
import { SelectionDock } from "./selection-dock";
import { Footer, Header } from "./shell";

interface DiscoverProps {
  initialCatalog: CatalogPage;
  favorites: Movie[];
}

export function Discover({ initialCatalog, favorites }: DiscoverProps) {
  const router = useRouter();
  const [selectedMovies, setSelectedMovies] = useState(favorites);
  const selectedIds = selectedMovies.map(movie => movie.id);
  const favoritesKey = selectedIds.join(",");
  const heroMovies = initialCatalog.movies.slice(0, 3);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (favoritesKey) {
      url.searchParams.set("favorites", favoritesKey);
    } else {
      url.searchParams.delete("favorites");
    }
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [favoritesKey]);

  function removeMovie(id: number) {
    setSelectedMovies(current => current.filter(movie => movie.id !== id));
  }

  function toggleMovie(movie: Movie) {
    setSelectedMovies(current => {
      if (current.some(item => item.id === movie.id)) {
        return current.filter(item => item.id !== movie.id);
      }
      return current.length < SELECTION_LIMIT ? [...current, movie] : current;
    });
  }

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

        <MovieCatalog
          initialCatalog={initialCatalog}
          selectedIds={selectedIds}
          onToggle={toggleMovie}
        />

        <Footer />
      </main>

      <SelectionDock
        movies={selectedMovies}
        onRemove={removeMovie}
        onProceed={() => router.push(buildAnalyzingUrl(selectedIds))}
      />
    </>
  );
}
