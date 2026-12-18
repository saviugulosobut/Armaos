import { lazy, useCallback, useMemo, useEffect, useRef, useState } from "react";
import {
  Layers3,
  Hand,
  Bell,
  Settings2,
  LayoutGrid,
  PanelsTopLeft,
  X,
  Trash2,
  Check,
} from "lucide-react";
import {
  ids,
  preferences,
  read,
  save,
  session,
  type Id,
  type Win,
} from "../services/state";
import { manage } from "../features/windows";
import { apps, Tile } from "../components/icons";
import AppBoundary from "../components/AppBoundary";
import Clock from "../components/Clock";
import Spatial from "../features/Spatial";
import GestureKeyboard from "../components/GestureKeyboard";
import Frame from "../components/Frame";
import { Settings, Tracking, Performance } from "../features/Settings";
import { useTracking } from "../features/useTracking";
import BookmarkLinks from "../components/BookmarkLinks";
import {
  bookmarksSchema,
  defaults,
  type Bookmark,
} from "../features/bookmarks";
import { legacy, legacySettings, legacyBookmarks } from "../services/legacy";
import type { Navigation } from "../features/Browser";
const Bookmarks = lazy(() => import("../features/Bookmarks"));
const Browser = lazy(() => import("../features/Browser"));
const Files = lazy(() => import("../features/Files"));
const Media = lazy(() => import("../features/Media"));
const Notes = lazy(() => import("../features/Notes"));
const panels = {
  menu: "Aplicativos",
  hands: "Controle por gestos",
  bell: "Notificações",
  windows: "Janelas",
};
type Panel = keyof typeof panels;
export default function App() {
  const [panel, show] = useState<Panel | null>(null);
  const [messages, log] = useState<string[]>([]);
  const [toast, say] = useState("");
  const notify = useCallback((s: string) => {
    say(s);
    log((arr) => [s, ...arr].slice(0, 40));
  }, []);
  useEffect(() => {
    const id = setTimeout(() => say(""), 4200);
    return () => clearTimeout(id);
  }, [toast]);
  const [p, change] = useState(() =>
    read(
      "preferências",
      preferences,
      () => preferences.parse(legacy("s", legacySettings, {})),
      notify,
    ),
  );
  const { video, cursor, controls, status, on, getMetrics, power } =
    useTracking(p, change, notify);
  useEffect(() => {
    save("preferências", p, notify);
  }, [p, notify]);
  const [wins, setWins] = useState(() => read("janelas", session, [], notify));
  const [area, size] = useState({
    w: innerWidth,
    h: Math.max(1, innerHeight - 160),
  });
  const [bookmarks, setBookmarks] = useState(() =>
    read(
      "atalhos",
      bookmarksSchema,
      () => legacy("sc", legacyBookmarks, defaults),
      notify,
    ),
  );
  const [navigation, navigate] = useState<Navigation>();
  const storeBookmarks = useCallback(
    (values: Bookmark[]) => {
      setBookmarks(values);
      save("atalhos", values, notify);
    },
    [notify],
  );
  const workspace = useRef<HTMLElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const [source, select] = useState<File>();
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) =>
      size({ w: r.width, h: r.height }),
    );
    observer.observe(desk.current!);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(null);
    };
    window.addEventListener("keydown", escape);
    return () => {
      observer.disconnect();
      window.removeEventListener("keydown", escape);
    };
  }, []);
  useEffect(() => {
    const persist = () => save("janelas", wins, notify);
    const timer = setTimeout(persist, 180);
    window.addEventListener("pagehide", persist);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", persist);
    };
  }, [wins, notify]);
  const command = useCallback(
    (id: Id, a: Parameters<typeof manage>[2] = "open") => {
      show(null);
      if (id === "media" && a === "close") select(undefined);
      setWins((list) => manage(list, id, a, area));
    },
    [area],
  );
  const openBookmark = (item: Bookmark) => {
    if (item.u === "note") command("notes");
    else {
      navigate({ url: item.u });
      command("browser");
    }
  };
  const addBookmark = (item: Bookmark) => {
    if (bookmarks.some((b) => b.u === item.u)) {
      notify("Endereço já nos atalhos");
      return;
    }
    if (bookmarks.length >= 20) {
      notify("Limite de 20 atalhos");
      return;
    }
    storeBookmarks([...bookmarks, item]);
    notify("Atalho adicionado");
  };
  const update = useCallback(
    (win: Win) =>
      setWins((list) => list.map((w) => (w.id === win.id ? win : w))),
    [],
  );
  const active = wins.filter((w) => !w.min).at(-1)?.id;
  const toggle = (key: Panel) => show(panel === key ? null : key);
  const minimized = wins.find((w) => w.id === "performance")?.min;
  const content = useMemo(() => {
    function render(id: Id) {
      switch (id) {
        case "files":
          return (
            <Files
              notify={notify}
              play={(f) => {
                select(f);
                command("media");
              }}
            />
          );
        case "media":
          return <Media source={source} select={select} />;
        case "browser":
          return (
            <Browser
              request={navigation}
              items={bookmarks}
              add={addBookmark}
              notify={notify}
            />
          );
        case "bookmarks":
          return <Bookmarks items={bookmarks} set={storeBookmarks} />;
        case "notes":
          return <Notes notify={notify} />;
        case "settings":
          return <Settings {...controls} />;
        case "performance":
          return (
            !minimized && (
              <Performance p={p} status={status} getMetrics={getMetrics} />
            )
          );
      }
    }
    return Object.fromEntries(
      ids.map((id) => [id, <AppBoundary>{render(id)}</AppBoundary>]),
    );
  }, [
    minimized,
    source,
    p,
    status,
    notify,
    command,
    on,
    getMetrics,
    bookmarks,
    navigation,
    storeBookmarks,
  ]);
  function shortcut(id: Id) {
    return (
      <button
        key={id}
        className="shortcut"
        data-dwell
        onClick={() => command(id)}
      >
        <Tile id={id} />
        {apps[id].label}
      </button>
    );
  }
  return (
    <main
      ref={workspace}
      data-theme={p.theme}
      data-quality={p.quality}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest("aside,nav,footer")) show(null);
      }}
    >
      <div className={"wall " + p.wall} />
      <video
        muted
        playsInline
        ref={video}
        className={
          "camera " +
          (p.ar ? "background " : "") +
          (p.facing === "environment" ? "rear" : "")
        }
        hidden={!on}
      />
      <nav>
        <button
          className="brand"
          title="Aplicativos"
          onClick={() => toggle("menu")}
        >
          <Layers3 /> Workspace AR
        </button>
        <button
          className={"hands " + (on ? "on" : "")}
          title="Controle por gestos"
          onClick={() => toggle("hands")}
        >
          <Hand />
          <span>{on ? status : "Gestos"}</span>
          <i />
        </button>
        <button title="Notificações" onClick={() => toggle("bell")}>
          <Bell />
          {messages.length > 0 && <i />}
        </button>
        <button title="Ajustes" onClick={() => command("settings")}>
          <Settings2 />
        </button>
        <Clock small />
      </nav>
      <div className="desktop">
        <Clock />
        <div className="shortcuts">{ids.slice(0, 4).map(shortcut)}</div>
        {!active && (
          <div className="launchCard">
            <div className="launchTitle">
              <span>WORKSPACE AR</span>
              <button
                title="Gerenciar atalhos"
                onClick={() => command("bookmarks")}
              >
                <Settings2 size={15} />
              </button>
            </div>
            <h2>Seu espaço</h2>
            <BookmarkLinks items={bookmarks.slice(0, 4)} open={openBookmark} />
          </div>
        )}
      </div>
      <div className="desk" ref={desk}>
        {wins.map((win) => (
          <Frame
            key={win.id}
            {...{ win, area, command, update }}
            active={win.id === active}
          >
            {content[win.id]}
          </Frame>
        ))}
      </div>
      <footer>
        <button title="Aplicativos" onClick={() => toggle("menu")}>
          <LayoutGrid />
        </button>
        <hr />
        {ids
          .filter(
            (id) =>
              !["performance", "bookmarks"].includes(id) ||
              wins.some((w) => w.id === id),
          )
          .map((id) => (
            <button
              key={id}
              title={apps[id].label}
              data-running={wins.some((w) => w.id === id)}
              className={active === id ? "current" : ""}
              onClick={() => command(id, active === id ? "min" : "open")}
            >
              <Tile id={id} />
            </button>
          ))}
        <hr />
        <button title="Janelas" onClick={() => toggle("windows")}>
          <PanelsTopLeft />
        </button>
      </footer>
      {
        <aside className={panel ?? undefined} hidden={!panel}>
          <div className="row">
            <h3>{panel && panels[panel]}</h3>
            <button title="Fechar painel" onClick={() => show(null)}>
              <X />
            </button>
          </div>
          {panel === "menu" && (
            <>
              <div className="grid">{ids.map(shortcut)}</div>
              <h3>Favoritos</h3>
              <BookmarkLinks items={bookmarks} open={openBookmark} />
            </>
          )}
          {panel === "hands" && <Tracking {...controls} />}
          <div hidden={panel !== "hands"}>
            <Spatial
              root={workspace}
              stopCamera={() => power(false)}
              notify={notify}
            />
          </div>
          {panel === "bell" &&
            (messages.length ? (
              <>
                <button onClick={() => log([])}>
                  <Trash2 />
                  Limpar
                </button>
                {messages.map((s, i) => (
                  <p key={i}>{s}</p>
                ))}
              </>
            ) : (
              <p>Nenhuma notificação</p>
            ))}
          {panel === "windows" &&
            (wins.length ? (
              wins.map(({ id, min }) => (
                <div className="row" key={id}>
                  <button onClick={() => command(id)}>
                    {active === id && <Check />}
                    {apps[id].label}
                    {min ? " · minimizada" : ""}
                  </button>
                  <button title="Fechar" onClick={() => command(id, "close")}>
                    <X />
                  </button>
                </div>
              ))
            ) : (
              <p>Nenhuma janela aberta</p>
            ))}
        </aside>
      }
      {toast && <output onClick={() => say("")}>{toast}</output>}
      {on && <GestureKeyboard />}
      <div ref={cursor} className="cursor" hidden />
    </main>
  );
}
