import { useEffect, useRef, useState } from "react";
import type { CatalogPage } from "@/core/domain/catalog";
import { API_ROUTES } from "@/routes/routes";

const SEARCH_DELAY_MS = 250;

type CatalogState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; page: CatalogPage; pagination: "idle" | "loading" | "error" };

async function fetchPage(filters: string, offset: number, signal: AbortSignal): Promise<CatalogPage> {
  const params = new URLSearchParams(filters);
  params.set("offset", String(offset));
  const response = await fetch(`${API_ROUTES.CATALOG}?${params}`, { signal });
  if (!response.ok) throw new Error("Could not load catalog");
  return response.json();
}

export function useCatalogSearch(filters: string, initialPage?: CatalogPage) {
  const [state, setState] = useState<CatalogState>(
    initialPage ? { status: "ready", page: initialPage, pagination: "idle" } : { status: "loading" },
  );
  const [attempt, setAttempt] = useState(0);
  const paginationRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadFirstPage() {
      try {
        const page = await fetchPage(filters, 0, controller.signal);
        if (!controller.signal.aborted) setState({ status: "ready", page, pagination: "idle" });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    }

    const timer = initialPage ? undefined : setTimeout(loadFirstPage, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
      paginationRequest.current?.abort();
      paginationRequest.current = null;
    };
  }, [filters, initialPage, attempt]);

  async function loadMore() {
    if (state.status !== "ready" || paginationRequest.current) return;
    const { page } = state;
    const { nextOffset } = page;
    if (nextOffset === null) return;

    const controller = new AbortController();
    paginationRequest.current = controller;
    setState({ status: "ready", page, pagination: "loading" });

    try {
      const nextPage = await fetchPage(filters, nextOffset, controller.signal);
      if (controller.signal.aborted) return;

      const seen = new Set(page.movies.map(movie => movie.id));
      const movies = [...page.movies, ...nextPage.movies.filter(movie => !seen.has(movie.id))];
      setState({ status: "ready", page: { movies, nextOffset: nextPage.nextOffset }, pagination: "idle" });
    } catch {
      if (!controller.signal.aborted) setState({ status: "ready", page, pagination: "error" });
    } finally {
      if (paginationRequest.current === controller) paginationRequest.current = null;
    }
  }

  function retry() {
    setState({ status: "loading" });
    setAttempt(current => current + 1);
  }

  return { state, loadMore, retry };
}
