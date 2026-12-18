export type Point = { x: number; y: number };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function measure(p: Point[], aspect: number) {
  const d = (a: number, b: number) =>
    dist({ x: p[a].x * aspect, y: p[a].y }, { x: p[b].x * aspect, y: p[b].y });
  return {
    x: 1 - p[8].x,
    y: p[8].y,
    ratio: d(4, 8) / Math.max(0.01, d(5, 17)),
    point:
      d(8, 0) > d(6, 0) * 1.18 && d(12, 0) < d(10, 0) && d(16, 0) < d(14, 0),
    two:
      d(12, 0) > d(10, 0) * 1.18 &&
      d(8, 0) > d(6, 0) * 1.18 &&
      d(16, 0) < d(14, 0),
  };
}
export class Pinch {
  pressed = false;
  ready = false;
  since: number | null = null;
  reset() {
    this.pressed = false;
    this.ready = false;
    this.since = null;
  }
  step(ratio: number, t: number, threshold: number) {
    if (ratio > threshold + 0.16) {
      const up = this.pressed;
      this.reset();
      this.ready = true;
      if (up) return "up";
    } else if (!this.pressed && this.ready && ratio < threshold) {
      this.since ??= t;
      if (t - this.since >= 90) {
        this.pressed = true;
        return "down";
      }
    } else this.since = null;
  }
}
