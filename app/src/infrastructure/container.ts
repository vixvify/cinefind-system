import "server-only";
import { getMovies } from "../lib/catalog.server";
import { serverConfig } from "../lib/config";
import { createAiClient } from "./clients/ai.client";
import { createRecommendationService } from "../core/service/recommendation.service";

export function getRecommendationService() {
  return createRecommendationService({
    loadMovies: getMovies,
    source: createAiClient({
      baseUrl: serverConfig.aiServiceUrl,
      timeoutMs: serverConfig.aiServiceTimeoutMs,
    }),
  });
}
