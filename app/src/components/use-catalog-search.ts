"use client";

import { useEffect, useState } from "react";
import type { Movie } from "@/core/domain/movie";

export interface CatalogPage {
  movies: Movie[];
  nextOffset: number | null;
}

async function loadPage(key: string, offset: number, signal?: AbortSignal): Promise<CatalogPage> {
  const params = new URLSearchParams(key);
  params.set("offset", String(offset));
  const response = await fetch(`/api/catalog?${params}`, { signal });
  if (!response.ok) throw new Error("Catalog unavailable");
  return response.json();
}

export function useCatalogSearch(query: string, genre: string, initial: CatalogPage) {
  const key = new URLSearchParams({ q: query.trim().slice(0, 120), genre }).toString();
  const [state, setState] = useState<{ key: string; page: CatalogPage }>();
  const [failedKey, setFailedKey] = useState<string>();
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isInitial = !query.trim() && !genre;
  const page = state?.key === key ? state.page : isInitial ? initial : undefined;

  useEffect(() => {
    if (isInitial) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadPage(key, 0, controller.signal).then(
        page => {
          if (!controller.signal.aborted) {
            setState({ key, page });
            setFailedKey(undefined);
          }
        },
        () => {
          if (!controller.signal.aborted) setFailedKey(key);
        },
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, isInitial, attempt]);

  async function loadMore() {
    if (loadingMore || !page || page.nextOffset === null) return;
    setLoadingMore(true);
    try {
      const next = await loadPage(key, page.nextOffset);
      setState(current => {
        if (current && current.key !== key && current.page !== page && !isInitial) return current;
        const seen = new Set(page.movies.map(movie => movie.id));
        return { key, page: { ...next, movies: [...page.movies, ...next.movies.filter(movie => !seen.has(movie.id))] } };
      });
      setFailedKey(undefined);
    } catch {
      setFailedKey(key);
    } finally {
      setLoadingMore(false);
    }
  }

  function retry() {
    setFailedKey(undefined);
    if (page) void loadMore();
    else setAttempt(value => value + 1);
  }

  return { page, failed: failedKey === key, loadingMore, loadMore, retry };
}
