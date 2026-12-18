import { test } from "node:test";
import assert from "node:assert/strict";
import { manage, fit } from "../src/features/windows.ts";
import { Pinch } from "../src/features/gestures.ts";
import { preferences, session } from "../src/services/state.ts";
const area = { w: 980, h: 640 };
test("focus, minimize, reopen, maximize, restore and close", () => {
  const a = manage([], "notes", "open", area);
  const b = manage(a, "files", "open", area);
  const c = manage(b, "notes", "focus", area);
  assert.equal(c[1].id, "notes");
  const d = manage(c, "notes", "min", area);
  assert.ok(d[1].min);
  const e = manage(d, "notes", "open", area);
  assert.deepEqual(e, c);
  const f = manage(e, "notes", "max", area);
  assert.ok(f[1].max);
  assert.deepEqual(manage(f, "notes", "max", area), e);
  assert.deepEqual(manage(f, "files", "close", area).length, 1);
});
test("bounds after rotation and malformed dimensions", () => {
  for (const w of [240, 320, 680])
    for (const h of [180, 440]) {
      const win = fit(
        {
          x: -20,
          y: 780,
          w: 1200,
          h: -10,
          id: "files",
          max: false,
          min: false,
        },
        { w, h },
      );
      assert.ok(
        win.x >= 0 &&
          win.y >= 0 &&
          win.x + win.w <= w &&
          win.y + win.h <= h &&
          win.h > 0,
      );
    }
});
test("pinch needs open hand, sustained contact and distinct release", () => {
  const gesture = new Pinch();
  const step = (n: number, t: number) => gesture.step(n, t, 0.32);
  assert.equal(step(0.1, 0), undefined);
  step(0.6, 10);
  step(0.1, 20);
  step(0.4, 60);
  assert.equal(step(0.1, 120), undefined);
  assert.equal(step(0.1, 220), "down");
  assert.equal(step(0.39, 240), undefined);
  assert.equal(step(0.52, 300), "up");
  gesture.reset();
  assert.equal(step(0.1, 500), undefined);
});
test("reject corrupt or duplicated windows and normalize old settings", () => {
  const list = manage([], "notes", "open", area);
  assert.ok(!session.safeParse([...list, ...list]).success);
  assert.ok(!session.safeParse([{ id: "bad" }]).success);
  assert.equal(
    preferences.parse({ quality: "invalid", speed: 60 }).speed,
    1.25,
  );
});
