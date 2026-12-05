import { z } from "zod";
import { SELECTION_LIMIT } from "../constants/movie.constant.ts";

const favoriteIdsParam = z.string().max(256);
const favoriteId = z.string().trim().regex(/^\d+$/).transform(Number).pipe(z.int().positive());

export function parseFavoriteIds(value: unknown): number[] {
  const param = favoriteIdsParam.safeParse(value);
  if (!param.success) return [];

  const ids = new Set<number>();
  for (const part of param.data.split(",")) {
    const id = favoriteId.safeParse(part);
    if (id.success) ids.add(id.data);
    if (ids.size === SELECTION_LIMIT) break;
  }
  return [...ids];
}
