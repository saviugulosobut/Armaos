import { useEffect, useRef, useState } from "react";
import { legacy } from "../services/legacy";
import { z } from "zod";
import { Plus, Trash2, Download, Upload } from "lucide-react";
import { read, save } from "../services/state";
const schema = z
  .object({
    pages: z.array(z.string()).min(1),
    index: z.number().int().nonnegative(),
  })
  .refine((n) => n.index < n.pages.length);
export default function Notes({ notify }: { notify: (s: string) => void }) {
  const [{ pages, index }, set] = useState(() =>
    read(
      "notas",
      schema,
      () => ({
        pages: [
          read(
            "nota",
            z.string(),
            () => legacy("note", (v) => z.string().parse(v), ""),
            notify,
          ),
        ],
        index: 0,
      }),
      notify,
    ),
  );
  const [ok, status] = useState(true);
  const current = useRef({ pages, index });
  const input = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function update(next: string[], i: number) {
    const model = { pages: next, index: i };
    current.current = model;
    set(model);
    status(save("notas", model, notify));
  }
  function exportNote() {
    try {
      const url = URL.createObjectURL(
        new Blob([pages[index]], { type: "text/plain;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `nota-${index + 1}.txt`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      notify("Não foi possível exportar a nota.");
    }
  }
  async function importNote(file: File) {
    if (file.size > 1024 * 1024) {
      notify("A nota deve ter no máximo 1 MB.");
      return;
    }
    try {
      const text = await file.text();
      if (!mounted.current) return;
      const next = [...current.current.pages, text];
      update(next, next.length - 1);
    } catch {
      if (mounted.current) notify("Não foi possível importar a nota.");
    }
  }
  function remove() {
    if (!confirm("Excluir esta nota?")) return;
    const next = pages.filter((_, i) => i !== index);
    update(next.length ? next : [""], Math.max(0, index - 1));
  }
  return (
    <div className="column">
      <div className="row noteTools">
        <select
          aria-label="Notas salvas"
          value={index}
          onChange={(e) => update(pages, +e.target.value)}
        >
          {pages.map((text, i) => (
            <option key={i} value={i}>
              {i + 1} ·{" "}
              {text.trim().split("\n", 1)[0].slice(0, 36) || "Sem título"}
            </option>
          ))}
        </select>
        <button
          title="Nova nota"
          onClick={() => update([...pages, ""], pages.length)}
        >
          <Plus />
        </button>
        <input
          ref={input}
          type="file"
          accept=".txt,text/plain"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importNote(file);
          }}
        />
        <button title="Importar nota" onClick={() => input.current?.click()}>
          <Upload />
        </button>
        <button title="Exportar nota" onClick={exportNote}>
          <Download />
        </button>
        <button title="Excluir nota" onClick={remove}>
          <Trash2 />
        </button>
      </div>
      <textarea
        aria-label="Nota"
        placeholder="Escreva uma nota…"
        value={pages[index]}
        onChange={(e) => {
          const next = pages.slice();
          next[index] = e.target.value;
          update(next, index);
        }}
      />
      <small>
        {pages[index].length} caracteres ·{" "}
        {ok
          ? "Salvo localmente"
          : "Erro ao salvar — copie o texto antes de fechar"}
      </small>
    </div>
  );
}
