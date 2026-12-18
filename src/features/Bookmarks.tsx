import { useState, type FormEvent } from "react";
import { ArrowUp, ArrowDown, Pencil, Trash2 } from "lucide-react";
import { address, defaults, type Bookmark } from "./bookmarks";
export default function Bookmarks({
  items,
  set,
}: {
  items: Bookmark[];
  set: (items: Bookmark[]) => void;
}) {
  const [editing, edit] = useState<number | null>(null),
    [name, n] = useState(""),
    [url, u] = useState(""),
    [icon, k] = useState(""),
    [error, fail] = useState("");
  const clear = () => {
    edit(null);
    n("");
    u("");
    k("");
    fail("");
  };
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      if (!name.trim()) throw Error();
      const next = {
        n: name.trim(),
        u:
          url.trim() === "note" ? "note" : address(url, location.origin, false),
        i: icon.trim(),
      };
      if (editing === null && items.length >= 20) {
        fail("Limite de 20 atalhos");
        return;
      }
      set(
        editing === null
          ? [...items, next]
          : items.map((item, i) => (i === editing ? next : item)),
      );
      clear();
    } catch {
      fail("Informe um nome e um endereço HTTP ou HTTPS, ou use note.");
    }
  }
  function move(i: number, delta: number) {
    const next = items.slice();
    [next[i], next[i + delta]] = [next[i + delta], next[i]];
    set(next);
    clear();
  }
  return (
    <div className="pad">
      <form className="bookmarkForm" onSubmit={submit}>
        <label>
          Nome
          <input
            maxLength={48}
            value={name}
            onChange={(e) => n(e.target.value)}
            required
          />
        </label>
        <label>
          Endereço ou note
          <input value={url} onChange={(e) => u(e.target.value)} required />
        </label>
        <label>
          Ícone opcional
          <input
            maxLength={8}
            value={icon}
            onChange={(e) => k(e.target.value)}
          />
        </label>
        <button className="primary">
          {editing === null ? "Adicionar" : "Salvar atalho"}
        </button>
        {editing !== null && (
          <button type="button" onClick={clear}>
            Cancelar
          </button>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
      {items.map((item, i) => (
        <div className="row" key={i}>
          <strong>{item.n}</strong>
          <button title="Subir" disabled={!i} onClick={() => move(i, -1)}>
            <ArrowUp />
          </button>
          <button
            title="Descer"
            disabled={i === items.length - 1}
            onClick={() => move(i, 1)}
          >
            <ArrowDown />
          </button>
          <button
            title="Editar"
            onClick={() => {
              edit(i);
              n(item.n);
              u(item.u);
              k(item.i ?? "");
              fail("");
            }}
          >
            <Pencil />
          </button>
          <button
            title="Excluir atalho"
            onClick={() => {
              set(items.filter((_, j) => j !== i));
              clear();
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button
        onClick={() => {
          if (confirm("Restaurar os atalhos originais?")) {
            set(defaults);
            clear();
          }
        }}
      >
        Restaurar atalhos
      </button>
    </div>
  );
}
