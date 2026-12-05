"use client";

import { useEffect, useRef, useState } from "react";
import { catalogPageSchema, SEARCH_QUERY_LIMIT, type CatalogPage } from "@/core/schema/catalog.schema";
import { API_ROUTES } from "@/routes/routes";

const SEARCH_DEBOUNCE_MS = 250;

async function loadPage(key: string, offset: number, signal?: AbortSignal): Promise<CatalogPage> {
  const params = new URLSearchParams(key);
  params.set("offset", String(offset));
  const response = await fetch(`${API_ROUTES.CATALOG}?${params}`, { signal });
  if (!response.ok) throw new Error("Catalog unavailable");
  return catalogPageSchema.parse(await response.json());
}

export function useCatalogSearch(query: string, genre: string, initial: CatalogPage) {
  const key = new URLSearchParams({ q: query.trim().slice(0, SEARCH_QUERY_LIMIT), genre }).toString();
  const [state, setState] = useState<{ key: string; page: CatalogPage }>();
  const [failedKey, setFailedKey] = useState<string>();
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pendingMore = useRef<AbortController | null>(null);
  const isInitial = !query.trim() && !genre;
  const page = state?.key === key ? state.page : isInitial ? initial : undefined;

  useEffect(() => {
    const controller = new AbortController();
    const timer = isInitial ? undefined : setTimeout(() => {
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
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
      pendingMore.current?.abort();
      pendingMore.current = null;
    };
  }, [key, isInitial, attempt]);

  async function loadMore() {
    if (pendingMore.current || !page || page.nextOffset === null) return;
    const controller = new AbortController();
    pendingMore.current = controller;
    setLoadingMore(true);
    try {
      const next = await loadPage(key, page.nextOffset, controller.signal);
      if (controller.signal.aborted) return;
      const seen = new Set(page.movies.map(movie => movie.id));
      const movies = [...page.movies, ...next.movies.filter(movie => !seen.has(movie.id))];
      setState({ key, page: { ...next, movies } });
      setFailedKey(undefined);
    } catch {
      if (!controller.signal.aborted) setFailedKey(key);
    } finally {
      if (pendingMore.current === controller) pendingMore.current = null;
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
