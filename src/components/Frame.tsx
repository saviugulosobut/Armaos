import {
  memo,
  useRef,
  type ReactNode,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import { X, Minus, Square, Copy } from "lucide-react";
import { fit, type Area } from "../features/windows";
import type { Win, Id } from "../services/state";
import { apps } from "./icons";
type Props = {
  win: Win;
  area: Area;
  active: boolean;
  children: ReactNode;
  command: (id: Id, a: "min" | "max" | "close" | "focus") => void;
  update: (win: Win) => void;
};
export default memo(function Frame({
  win,
  area,
  active,
  children,
  command,
  update,
}: Props) {
  const { id, max } = win;
  const rect = fit(win, area);
  const start = useRef<{
    x: number;
    y: number;
    rect: Win;
    resize: boolean;
    id: number;
  } | null>(null);
  function down(e: PointerEvent, resize = false) {
    if (
      max ||
      e.button !== 0 ||
      start.current ||
      (e.target as Element).closest("button")
    )
      return;
    if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
    start.current = {
      x: e.clientX,
      y: e.clientY,
      rect,
      resize,
      id: e.pointerId,
    };
  }
  function move(e: PointerEvent) {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x,
      dy = e.clientY - s.y,
      r = s.rect;
    update(
      fit(
        s.resize
          ? {
              ...r,
              w: Math.min(area.w - r.x, r.w + dx),
              h: Math.min(area.h - r.y, r.h + dy),
            }
          : { ...r, x: r.x + dx, y: r.y + dy },
        area,
      ),
    );
  }
  function end(e: PointerEvent) {
    if (e.pointerId === start.current?.id) start.current = null;
  }
  function resizeWithKeyboard(e: KeyboardEvent) {
    const direction: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const delta = direction[e.key];
    if (!delta) return;
    e.preventDefault();
    const step = e.shiftKey ? 40 : 10;
    update(
      fit(
        {
          ...rect,
          w: Math.min(area.w - rect.x, rect.w + delta[0] * step),
          h: Math.min(area.h - rect.y, rect.h + delta[1] * step),
        },
        area,
      ),
    );
  }
  const { Icon, label } = apps[id];
  return (
    <section
      aria-label={label}
      hidden={win.min}
      className={"frame " + (active ? "active" : "")}
      style={
        max
          ? { inset: 0 }
          : {
              width: rect.w,
              height: rect.h,
              transform: "translate3d(" + rect.x + "px," + rect.y + "px,0)",
            }
      }
      onPointerDownCapture={() => command(id, "focus")}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <header
        data-grip
        onPointerDown={(e) => down(e)}
        onDoubleClick={(e) => {
          if (!(e.target as Element).closest("button")) command(id, "max");
        }}
      >
        <Icon size={18} />
        <strong>{label}</strong>
        <button title="Minimizar" onClick={() => command(id, "min")}>
          <Minus />
        </button>
        <button
          title={max ? "Restaurar" : "Maximizar"}
          onClick={() => command(id, "max")}
        >
          {max ? <Copy /> : <Square />}
        </button>
        <button title="Fechar" onClick={() => command(id, "close")}>
          <X />
        </button>
      </header>
      <div className="body">{children}</div>
      {!max && (
        <div
          data-grip
          className="resize"
          role="button"
          aria-label="Redimensionar janela"
          title="Redimensionar com as setas"
          tabIndex={0}
          onFocus={() => command(id, "focus")}
          onKeyDown={resizeWithKeyboard}
          onPointerDown={(e) => down(e, true)}
        />
      )}
    </section>
  );
});
