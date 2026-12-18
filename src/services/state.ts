import { z } from "zod";
export const ids = [
  "browser",
  "files",
  "notes",
  "media",
  "settings",
  "performance",
  "bookmarks",
] as const;
export type Id = (typeof ids)[number];
const windowSchema = z.object({
  id: z.enum(ids),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  min: z.boolean(),
  max: z.boolean(),
});
export type Win = z.infer<typeof windowSchema>;
export const preferences = z.object({
  theme: z.enum(["Sistema", "Claro", "Escuro"]).catch("Escuro"),
  quality: z.enum(["Econômico", "Equilibrado", "Alto"]).catch("Equilibrado"),
  wall: z.enum(["Serra", "Violeta", "Oceano"]).catch("Serra"),
  speed: z.number().min(0.7).max(2).catch(1.25),
  pinch: z.number().min(0.12).max(0.6).catch(0.32),
  click: z.boolean().catch(true),
  drag: z.boolean().catch(true),
  scroll: z.boolean().catch(true),
  facing: z.enum(["user", "environment"]).catch("user"),
  dwell: z.boolean().catch(false),
  dwellTime: z.number().min(0.6).max(2.5).catch(1.3),
  hands: z.boolean().catch(true),
  ar: z.boolean().catch(false),
});
export type Pref = z.infer<typeof preferences>;
export const session = z
  .array(windowSchema)
  .refine((list) => new Set(list.map((w) => w.id)).size === list.length);
const protectedKeys = new Set<string>();

// A failed read must never turn an automatic save into data loss.
export function protectedStorageKeys() {
  return [...protectedKeys];
}

export function exportProtectedStorage() {
  return Object.fromEntries(
    protectedStorageKeys().map((key) => [
      key,
      localStorage.getItem("ar:1:" + key),
    ]),
  );
}

export function discardProtectedStorage() {
  for (const key of protectedKeys) {
    localStorage.removeItem("ar:1:" + key);
    protectedKeys.delete(key);
  }
}

export function read<T>(
  key: string,
  schema: z.ZodType<T>,
  fallback: T | (() => T),
  error: (msg: string) => void,
) {
  try {
    const raw = localStorage.getItem("ar:1:" + key);
    if (raw !== null) return schema.parse(JSON.parse(raw));
  } catch {
    protectedKeys.add(key);
    queueMicrotask(() =>
      error(
        "Falha ao recuperar " +
          key +
          ". Os dados foram protegidos; veja Ajustes.",
      ),
    );
  }
  return typeof fallback === "function" ? (fallback as () => T)() : fallback;
}
export function save(
  key: string,
  value: unknown,
  error: (msg: string) => void,
) {
  if (protectedKeys.has(key)) {
    error(
      "Dados de " +
        key +
        " protegidos. Exporte ou descarte em Ajustes antes de salvar.",
    );
    return false;
  }
  try {
    localStorage.setItem("ar:1:" + key, JSON.stringify(value));
    return true;
  } catch {
    error("Não foi possível salvar " + key);
    return false;
  }
}
