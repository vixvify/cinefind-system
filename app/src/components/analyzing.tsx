"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SELECTION_LIMIT } from "@/core/constants/movie.constant";
import type { Movie } from "@/core/domain/movie";
import { buildResultsUrl } from "@/routes/routes";
import { PageShell } from "./page-shell";
import { SelectionRequired } from "./selection-required";
import { RecommendationStatus } from "./recommendations/recommendation-status";
import { useRecommendations } from "./recommendations/use-recommendations";

export function Analyzing({ selected }: { selected: Movie[] }) {
  const router = useRouter();
  const result = useRecommendations(selected);
  const destination = buildResultsUrl(selected.map(movie => movie.id));

  useEffect(() => {
    if (result.status === "success") router.replace(destination);
  }, [result.status, destination, router]);

  return (
    <PageShell>
      {selected.length !== SELECTION_LIMIT ? <SelectionRequired /> : (
        <RecommendationStatus
          selected={selected}
          error={result.error}
          onRetry={result.retry}
        />
      )}
    </PageShell>
  );
}
