import { z } from "zod";
import {
  bookmarksSchema,
  type Bookmark,
  defaults,
} from "../features/bookmarks.ts";
const rawSettings = z.object({
  track: z.number().optional(),
  q: z.string().optional(),
  cam: z.string().optional(),
  dwell: z.boolean().optional(),
  dwt: z.number().optional(),
});
export function legacySettings(raw: unknown) {
  const s = rawSettings.safeParse(raw);
  if (!s.success) return {};
  const { track, q, cam, dwell, dwt } = s.data;
  const quality =
    q === "baixa"
      ? "Econômico"
      : q === "media"
        ? "Equilibrado"
        : q === "alta"
          ? "Alto"
          : undefined;
  return {
    speed: track,
    quality,
    facing:
      cam === "environment"
        ? "environment"
        : cam === "user"
          ? "user"
          : undefined,
    dwell,
    dwellTime: dwt,
  };
}
export function legacy<T>(
  key: "s" | "note" | "sc" | "h",
  parse: (value: unknown) => T,
  fallback: T,
) {
  try {
    const raw = localStorage.getItem("wsar." + key);
    return raw === null ? fallback : parse(JSON.parse(raw));
  } catch {
    return fallback;
  }
}
export function legacyBookmarks(value: unknown): Bookmark[] {
  if (!Array.isArray(value)) return defaults;
  return value.slice(0, 20).flatMap((item) => {
    const row = bookmarksSchema.safeParse([item]);
    return row.success ? row.data : [];
  });
}
