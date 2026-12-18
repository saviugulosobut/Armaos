import { Pinch, measure, type Point } from "../features/gestures";
import type { Pref } from "./state";
export function pointer(cursor: HTMLElement) {
  let target: Element | null = null,
    last: Point | null = null,
    start: Point | null = null;
  let scrolling = false,
    moved = false;
  const pinch = new Pinch();
  function emit(type: string) {
    if (target && last)
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          clientX: last.x,
          clientY: last.y,
          pointerId: 888,
          buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1,
          button: 0,
        }),
      );
  }
  function reset() {
    emit("pointercancel");
    pinch.reset();
    target = null;
    last = null;
    cursor.hidden = true;
    scrolling = false;
  }
  function frame(points: Point[], aspect: number, p: Pref, time: number) {
    if (!points.length) {
      reset();
      return;
    }
    const hand = measure(points, aspect);
    const axis = (n: number, size: number) =>
      Math.max(2, Math.min(size - 2, (0.5 + (n - 0.5) * p.speed) * size));
    const raw = { x: axis(hand.x, innerWidth), y: axis(hand.y, innerHeight) };
    const prev = last ?? raw;
    const distance = Math.hypot(raw.x - prev.x, raw.y - prev.y);
    const k = distance < 4 ? 0 : distance < 35 ? 0.32 : 0.65;
    const pos = {
      x: prev.x + (raw.x - prev.x) * k,
      y: prev.y + (raw.y - prev.y) * k,
    };
    last = pos;
    cursor.hidden = false;
    cursor.style.transform = "translate3d(" + pos.x + "px," + pos.y + "px,0)";
    const hit = document.elementFromPoint(pos.x, pos.y);
    const action = pinch.step(hand.ratio, time, p.pinch);
    const scroll =
      p.scroll && hand.two && !pinch.pressed && hand.ratio > p.pinch + 0.16;
    cursor.dataset.state = scroll ? "scroll" : pinch.pressed ? "pressed" : "";
    if (scroll && scrolling) {
      let el = hit;
      while (el && el.scrollHeight <= el.clientHeight) el = el.parentElement;
      el?.scrollBy(0, (prev.y - pos.y) * 2);
    }
    scrolling = scroll;
    if (action === "down" && hit) {
      target =
        hit.closest("[data-grip],button,a,label,input,textarea,select") ?? hit;
      start = pos;
      moved = false;
      if (p.drag && target.matches("[data-grip]") && !hit.closest("button"))
        emit("pointerdown");
    }
    if (target && start) {
      moved ||= Math.hypot(start.x - pos.x, start.y - pos.y) > 22;
      if (p.drag && target.matches("[data-grip]")) emit("pointermove");
      if (action === "up") {
        emit("pointerup");
        if (
          p.click &&
          !moved &&
          hit &&
          target.contains(hit) &&
          target instanceof HTMLElement
        ) {
          target.focus();
          target.click();
        }
        target = null;
      }
    }
    return hand.ratio;
  }
  return { frame, reset };
}
