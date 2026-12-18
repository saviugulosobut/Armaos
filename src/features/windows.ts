import type { Win, Id } from "../services/state.ts";
export type Area = { w: number; h: number };
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));
export function fit(win: Win, area: Area) {
  const w = clamp(win.w, Math.min(316, area.w), area.w),
    h = clamp(win.h, Math.min(240, area.h), area.h);
  return {
    ...win,
    w,
    h,
    x: clamp(win.x, 0, area.w - w),
    y: clamp(win.y, 0, area.h - h),
  };
}
export function manage(
  list: Win[],
  id: Id,
  action: "open" | "min" | "max" | "close" | "focus",
  area: Area,
) {
  const prev = list.find((w) => w.id === id);
  const rest = list.filter((w) => w.id !== id);
  if (action === "close") return rest;
  if (!prev) {
    if (action !== "open") return list;
    const offset = list.length * 24;
    const w = Math.min(area.w - 48, id === "browser" ? 900 : 620),
      h = Math.min(area.h - 60, 490);
    return [
      ...list,
      fit(
        {
          id,
          w,
          h,
          x: (area.w - w) / 2 + offset,
          y: (area.h - h) / 2 + offset,
          min: false,
          max: area.w < 560,
        },
        area,
      ),
    ];
  }
  if (action === "min")
    return list.map((w) => (w === prev ? { ...w, min: true } : w));
  if (action === "focus" && list.at(-1) === prev) return list;
  return [
    ...rest,
    { ...prev, min: false, max: action === "max" ? !prev.max : prev.max },
  ];
}
