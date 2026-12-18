import { useEffect, useState } from "react";
import { Upload, Trash2, Download, File as Doc, Play } from "lucide-react";
import { file, files } from "../services/files";
export default function Files({
  notify,
  play,
}: {
  notify: (s: string) => void;
  play: (f: File) => void;
}) {
  const [names, set] = useState<string[]>([]);
  const refresh = () =>
    files()
      .then(set)
      .catch(() => notify("Falha ao listar arquivos"));
  useEffect(() => {
    void refresh();
  }, []);
  async function operate(
    name: string,
    action: "add" | "delete" | "read" | "play",
    value?: File,
  ) {
    try {
      if (action === "delete" && !confirm("Excluir " + name + "?")) return;
      const data = await file(name, action === "play" ? "read" : action, value);
      if (data) {
        if (action === "play") {
          play(data);
          return;
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(data);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      } else {
        await refresh();
        notify(action === "add" ? "Importado: " + name : "Excluído: " + name);
      }
    } catch (e) {
      notify(
        e instanceof DOMException && e.name === "ConstraintError"
          ? "Nome já existe: " + name
          : "Erro no arquivo: " + name,
      );
    }
  }
  return (
    <div className="pad">
      <label className="primary">
        <Upload /> Importar
        <input
          hidden
          type="file"
          multiple
          onChange={async (e) => {
            const list = Array.from(e.target.files || []);
            e.target.value = "";
            for (const f of list) await operate(f.name, "add", f);
          }}
        />
      </label>
      <p>Armazenamento local deste navegador · {names.length} arquivo(s)</p>
      {names.map((name) => (
        <div className="row" key={name}>
          <Doc />
          <strong>{name}</strong>
          {/\.(mp3|wav|ogg|webm|mp4|m4a|mov)$/i.test(name) && (
            <button title="Reproduzir" onClick={() => operate(name, "play")}>
              <Play />
            </button>
          )}
          <button title="Baixar" onClick={() => operate(name, "read")}>
            <Download />
          </button>
          <button title="Excluir" onClick={() => operate(name, "delete")}>
            <Trash2 />
          </button>
        </div>
      ))}
    </div>
  );
}
