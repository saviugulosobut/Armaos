import FilePreview from "./FilePreview";
import { useEffect, useState } from "react";
import {
  Upload,
  Trash2,
  Download,
  File as Doc,
  Play,
  Pencil,
} from "lucide-react";
import { file, files, renameFile } from "../services/files";
export default function Files({
  notify,
  play,
}: {
  notify: (s: string) => void;
  play: (f: File) => void;
}) {
  const [preview, setPreview] = useState<File>();
  const [names, set] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState(false);
  const refresh = () =>
    files()
      .then(set)
      .catch(() => notify("Falha ao listar arquivos"));
  useEffect(() => {
    void refresh();
  }, []);
  async function operate(
    name: string,
    action: "add" | "delete" | "read" | "play" | "preview",
    value?: File,
  ) {
    try {
      if (action === "delete" && !confirm("Excluir " + name + "?")) return;
      const data = await file(
        name,
        action === "play" || action === "preview" ? "read" : action,
        value,
      );
      if (data) {
        if (action === "preview") {
          setPreview(data);
          return;
        }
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
  async function rename() {
    if (editing === null || renaming) return;
    const name = newName.trim();
    setRenaming(true);
    try {
      await renameFile(editing, name);
      setEditing(null);
      await refresh();
      notify("Arquivo renomeado: " + name);
    } catch (error) {
      notify(
        error instanceof DOMException && error.name === "ConstraintError"
          ? "Nome já existe: " + name
          : error instanceof Error && error.message === "Nome inválido"
            ? "Use um nome válido de até 255 caracteres, sem barras."
            : "Não foi possível renomear o arquivo.",
      );
    } finally {
      setRenaming(false);
    }
  }
  if (preview)
    return (
      <div className="pad">
        <FilePreview
          key={preview.name}
          file={preview}
          onClose={() => setPreview(undefined)}
        />
      </div>
    );
  async function importFiles(list: File[]) {
    for (const f of list) await operate(f.name, "add", f);
  }
  return (
    <div
      className="pad"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        void importFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <label className="primary">
        <Upload /> Importar
        <input
          hidden
          type="file"
          multiple
          onChange={async (e) => {
            const list = Array.from(e.target.files || []);
            e.target.value = "";
            await importFiles(list);
          }}
        />
      </label>
      <p>Armazenamento local deste navegador · {names.length} arquivo(s)</p>
      {names.map((name) => (
        <div className="row" key={name}>
          <Doc />
          {editing === name ? (
            <form
              className="file-rename"
              onSubmit={(event) => {
                event.preventDefault();
                void rename();
              }}
            >
              <input
                autoFocus
                aria-label="Novo nome do arquivo"
                value={newName}
                maxLength={255}
                onChange={(event) => setNewName(event.target.value)}
              />
              <button disabled={renaming} type="submit">
                Salvar
              </button>
              <button
                disabled={renaming}
                type="button"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </button>
            </form>
          ) : (
            <strong>
              <button
                className="fileName"
                title="Visualizar arquivo"
                onClick={() => operate(name, "preview")}
              >
                {name}
              </button>
            </strong>
          )}
          {editing !== name && (
            <button
              title="Renomear"
              onClick={() => {
                setNewName(name);
                setEditing(name);
              }}
            >
              <Pencil />
            </button>
          )}
          {editing !== name && (
            <>
              {/\.(mp3|wav|ogg|webm|mp4|m4a|mov)$/i.test(name) && (
                <button
                  title="Reproduzir"
                  onClick={() => operate(name, "play")}
                >
                  <Play />
                </button>
              )}
              <button title="Baixar" onClick={() => operate(name, "read")}>
                <Download />
              </button>
              <button title="Excluir" onClick={() => operate(name, "delete")}>
                <Trash2 />
              </button>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
