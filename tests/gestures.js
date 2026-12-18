(async () => {
  const { pointer } = await import("/src/services/input.ts");
  const q = (s) => document.querySelector(s);
  const input = pointer(q(".cursor"));
  const prefs = {
    speed: 1,
    pinch: 0.32,
    click: true,
    drag: true,
    scroll: true,
  };
  let t = 0;
  const wait = () => new Promise((r) => setTimeout(r, 260));
  function frame(x, y, closed, two = false) {
    const pts = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
    pts[8] = { x: 1 - x / innerWidth, y: y / innerHeight };
    pts[4] = { x: pts[8].x + (closed ? 0.01 : 0.2), y: pts[8].y };
    pts[5].x = 0.2;
    if (two) {
      pts[12].x = 0.3;
      pts[14].y = 0.3;
    }
    input.frame(pts, 1, prefs, (t += 100));
  }
  function start(sel) {
    const r = q(sel).getBoundingClientRect(),
      x = r.x + r.width / 2,
      y = r.y + r.height / 2;
    input.reset();
    frame(x, y, false);
    frame(x, y, true);
    frame(x, y, true);
    return { x, y };
  }
  try {
    const a = start("footer [title=Ajustes]");
    frame(a.x, a.y, false);
    await wait();
    const left = () => q(".active").getBoundingClientRect().x;
    const old = left();
    const b = start("header");
    frame(b.x + 150, b.y, true);
    await wait();
    if (left() <= old) throw Error("drag");
    const after = left();
    input.frame([], 1, prefs, (t += 100));
    frame(b.x, b.y, true);
    await wait();
    if (left() !== after) throw Error("tracking loss");
    input.reset();
    const body = q(".active .body"),
      rect = body.getBoundingClientRect();
    frame(rect.x + 30, rect.y + 170, false, true);
    frame(rect.x + 30, rect.y + 100, false, true);
    if (!body.scrollTop) throw Error("scroll");
    return "pinch, drag, loss and scroll OK";
  } finally {
    input.reset();
    q(".active [title=Fechar]")?.click();
  }
})();
