import { z } from "zod";
export const webUrl = z
  .string()
  .url()
  .refine((value) => {
    const u = new URL(value);
    return (
      ["http:", "https:"].includes(u.protocol) && !u.username && !u.password
    );
  });
export const bookmarksSchema = z
  .array(
    z.object({
      n: z.string().min(1).max(48),
      u: z.union([z.literal("note"), webUrl]),
      i: z.string().max(16).optional(),
    }),
  )
  .max(20);
export type Bookmark = z.infer<typeof bookmarksSchema>[number];
export const defaults: Bookmark[] = [
  { n: "Wikipédia", u: "https://pt.m.wikipedia.org/" },
  { n: "Mapa", u: "https://www.openstreetmap.org/" },
  { n: "Notas", u: "note" },
];
export function address(value: string, origin: string, search = true) {
  const s = value.trim();
  if (!s) throw Error("Digite um endereço");
  const host =
    /^(localhost|(?:[a-z0-9-]+\.)+[a-z0-9-]+)(?::\d+)?(?:[/?#]\S*)?$/i;
  const exact = host.test(s)
    ? "https://" + s
    : /^[a-z][a-z0-9+.-]*:/i.test(s)
      ? s
      : search
        ? "https://pt.wikipedia.org/w/index.php?search=" + encodeURIComponent(s)
        : s;
  const u = new URL(webUrl.parse(exact));
  if (u.origin === origin) throw Error("Use um endereço externo");
  return u.href;
}
