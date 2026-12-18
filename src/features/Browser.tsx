import { isAndroid, openExternal } from "../services/device";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  RotateCw,
  ArrowUp,
  Plus,
  X,
  Star,
  House,
  History,
  Copy,
} from "lucide-react";
import { z } from "zod";
import { read, save } from "../services/state";
import { address, webUrl, type Bookmark } from "./bookmarks";
import BookmarkLinks from "../components/BookmarkLinks";
import { legacy } from "../services/legacy";
const recentSchema = z.array(webUrl).max(60);
type Tab = { id: number; entries: string[]; at: number; rev: number };
export type Navigation = { url: string };
export default function Browser({
  request,
  items,
  add,
  notify,
}: {
  request?: Navigation;
  items: Bookmark[];
  add: (item: Bookmark) => void;
  notify: (text: string) => void;
}) {
  const [tabs, set] = useState<Tab[]>([{ id: 1, entries: [], at: -1, rev: 0 }]),
    [active, choose] = useState(1);
  const seq = useRef(1),
    last = useRef<Navigation | undefined>(undefined);
  const [recent, setRecent] = useState(() =>
      read(
        "histórico",
        recentSchema,
        () =>
          legacy(
            "h",
            (value) =>
              Array.isArray(value)
                ? value
                    .flatMap((row) =>
                      webUrl.safeParse(row?.u).success ? [row.u as string] : [],
                    )
                    .slice(0, 60)
                : [],
            [],
          ),
        notify,
      ),
    ),
    [show, history] = useState(false);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0],
    url = tab.entries[tab.at];
  function fresh() {
    return { id: ++seq.current, entries: [], at: -1, rev: 0 };
  }
  function patch(update: (t: Tab) => Tab) {
    set((list) => list.map((t) => (t.id === tab.id ? update(t) : t)));
  }
  function record(u: string) {
    setRecent((all) => [u, ...all.filter((item) => item !== u)].slice(0, 60));
  }
  useEffect(() => {
    save("histórico", recent, notify);
  }, [recent, notify]);
  function go(raw: string) {
    const u = address(raw, location.origin);
    record(u);
    history(false);
    patch((t) =>
      u === t.entries[t.at]
        ? { ...t, rev: t.rev + 1 }
        : {
            ...t,
            entries: [...t.entries.slice(0, t.at + 1), u].slice(-60),
            at: Math.min(t.at + 1, 59),
          },
    );
  }
  useEffect(() => {
    if (!request || last.current === request) return;
    last.current = request;
    try {
      const u = address(request.url, location.origin);
      record(u);
      const next = { ...fresh(), entries: [u], at: 0 };
      set((all) =>
        all.length >= 6
          ? [...all.slice(0, -1), next]
          : all.length === 1 && all[0].at === -1
            ? [next]
            : [...all, next],
      );
      choose(next.id);
    } catch {
      notify("Endereço de atalho inválido.");
    }
  }, [request]);
  function close(id: number) {
    const rest = tabs.filter((t) => t.id !== id);
    if (!rest.length) rest.push(fresh());
    set(rest);
    if (id === active) choose(rest.at(-1)!.id);
  }
  const blocked =
    url && location.protocol === "https:" && url.startsWith("http:");
  return (
    <div className="column browserApp">
      <div className="tabStrip" aria-label="Abas abertas">
        {tabs.map((t) => (
          <div key={t.id} className={t.id === tab.id ? "selectedTab" : ""}>
            <button aria-pressed={t.id === tab.id} onClick={() => choose(t.id)}>
              {t.entries[t.at] ? new URL(t.entries[t.at]).hostname : "Nova aba"}
            </button>
            <button title="Fechar aba" onClick={() => close(t.id)}>
              <X />
            </button>
          </div>
        ))}
        <button
          title="Nova aba"
          disabled={tabs.length >= 6}
          onClick={() => {
            const next = fresh();
            set([...tabs, next]);
            choose(next.id);
          }}
        >
          <Plus />
        </button>
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const inp = e.currentTarget.elements.namedItem(
            "url",
          ) as HTMLInputElement;
          try {
            go(inp.value);
          } catch {
            inp.setCustomValidity(
              "Endereço inválido ou protocolo não permitido",
            );
            inp.reportValidity();
          }
        }}
      >
        <input
          aria-label="Endereço"
          name="url"
          key={tab.id + ":" + tab.at + ":" + tab.rev + ":" + url}
          defaultValue={url ?? ""}
          placeholder="Pesquisar ou digitar endereço"
          autoCapitalize="none"
          required
          onInput={(e) => e.currentTarget.setCustomValidity("")}
        />
        <button title="Ir">
          <ArrowUp />
        </button>
      </form>
      <div className="browserBar">
        <button
          title="Voltar"
          disabled={tab.at < 0}
          onClick={() => patch((t) => ({ ...t, at: t.at - 1 }))}
        >
          <ArrowLeft />
        </button>
        <button
          title="Avançar"
          disabled={tab.at >= tab.entries.length - 1}
          onClick={() => patch((t) => ({ ...t, at: t.at + 1 }))}
        >
          <ArrowRight />
        </button>
        <button
          title="Recarregar"
          disabled={!url}
          onClick={() => patch((t) => ({ ...t, rev: t.rev + 1 }))}
        >
          <RotateCw />
        </button>
        <button
          title="Página inicial"
          onClick={() => patch((t) => ({ ...t, at: -1 }))}
        >
          <House />
        </button>
        <button
          title="Adicionar aos atalhos"
          disabled={!url}
          onClick={() =>
            url && add({ u: url, n: new URL(url).hostname.slice(0, 48) })
          }
        >
          <Star />
        </button>
        <button
          title="Histórico"
          aria-pressed={show}
          onClick={() => history(!show)}
        >
          <History />
        </button>
        {url && (
          <>
            <a
              title="Abrir em outra aba"
              href={url}
              onClick={(e) => {
                if (isAndroid()) {
                  e.preventDefault();
                  void openExternal(url).catch(() =>
                    notify("Não foi possível abrir o navegador externo."),
                  );
                }
              }}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink />
            </a>
            <button
              title="Copiar endereço"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  notify("Endereço copiado");
                } catch {
                  notify("Não foi possível copiar");
                }
              }}
            >
              <Copy />
            </button>
          </>
        )}
      </div>
      {show ? (
        <div className="pad browserHome">
          <button onClick={() => setRecent([])}>Limpar histórico</button>
          {recent.map((u) => (
            <button className="historyItem" key={u} onClick={() => go(u)}>
              {u}
            </button>
          ))}
        </div>
      ) : url ? (
        <>
          <small>
            {blocked
              ? "Páginas HTTP não podem ser incorporadas nesta conexão HTTPS. Abra em outra aba."
              : "Se a página estiver vazia, o site pode bloquear a incorporação. Abra em outra aba."}
          </small>
          {!blocked && (
            <iframe
              title="Página externa"
              key={tab.id + ":" + tab.rev}
              src={url}
              sandbox="allow-forms allow-scripts"
              referrerPolicy="no-referrer"
            />
          )}
        </>
      ) : (
        <div className="pad browserHome">
          <h2>Navegue no seu espaço</h2>
          <p>Digite um endereço ou pesquise na Wikipédia.</p>
          <BookmarkLinks
            items={items.filter((i) => i.u !== "note")}
            open={(item) => go(item.u)}
          />
        </div>
      )}
    </div>
  );
}
