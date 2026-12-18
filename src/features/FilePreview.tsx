import { lazy, Suspense, useEffect, useState } from "react";
import { saveFile } from "../services/device";
import { csvPreview } from "./csv";
const Pdf = lazy(() => import("./Pdf"));
const classify = (f: File) => {
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "webp", "gif", "avif"].includes(ext))
    return "image";
  if (ext === "pdf") return "pdf";
  if (
    [
      "html",
      "htm",
      "json",
      "csv",
      "txt",
      "md",
      "log",
      "css",
      "js",
      "xml",
    ].includes(ext) ||
    f.type === "text/plain"
  )
    return "text";
  return "download";
};
export default function FilePreview({
  file,
  onClose,
  notify,
}: {
  file: File;
  onClose: () => void;
  notify: (message: string) => void;
}) {
  const kind = classify(file);
  const csv = file.name.toLowerCase().endsWith(".csv");
  const html = /\.html?$/i.test(file.name);
  const [source, showSource] = useState(false);
  const [url, setUrl] = useState(""),
    [text, setText] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    let alive = true;
    if (kind === "text")
      void file
        .slice(0, 1024 * 1024)
        .text()
        .then((t) => {
          if (!alive) return;
          if (
            file.name.toLowerCase().endsWith(".json") &&
            file.size <= 1024 * 1024
          )
            try {
              t = JSON.stringify(JSON.parse(t), null, 2);
            } catch {}
          setText(t);
        })
        .catch(() => {
          if (alive) fail(true);
        });
    return () => {
      alive = false;
      URL.revokeObjectURL(u);
    };
  }, [file, kind]);
  return (
    <div className="filePreview">
      <div className="row">
        <strong>{file.name}</strong>
        <button
          onClick={async () => {
            try {
              if (await saveFile(file, file.name))
                notify("Arquivo exportado: " + file.name);
            } catch {
              notify("Não foi possível exportar o arquivo.");
            }
          }}
        >
          Baixar
        </button>
        <button onClick={onClose}>Voltar aos arquivos</button>
      </div>
      {kind === "image" && url && (
        <img alt={file.name} src={url} onError={() => fail(true)} />
      )}
      {kind === "text" && (
        <>
          {file.size > 1024 * 1024 && <p>Exibindo somente o primeiro MB.</p>}
          {html && (
            <button onClick={() => showSource(!source)}>
              {source ? "Ver página" : "Ver código"}
            </button>
          )}
          {html && !source ? (
            <iframe
              title="Visualização HTML isolada"
              className="htmlPreview"
              sandbox=""
              srcDoc={
                `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">` +
                text
              }
            />
          ) : csv ? (
            <>
              <p>Até 100 linhas e 32 colunas</p>
              <div className="csvPreview">
                <table>
                  <tbody>
                    {csvPreview(text).map((row, i) => (
                      <tr key={i}>
                        {row.map((v, j) => (
                          <td key={j}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <pre>{text}</pre>
          )}
        </>
      )}
      {kind === "pdf" &&
        (file.size <= 50 * 1024 * 1024 ? (
          <Suspense fallback={<p>Carregando leitor…</p>}>
            <Pdf file={file} />
          </Suspense>
        ) : (
          <p>PDF acima de 50 MB. Baixe para abrir em outro aplicativo.</p>
        ))}
      {kind === "download" && (
        <p>
          Sem visualização para este formato. Baixe para abrir em outro
          aplicativo.
        </p>
      )}
      {error && <p role="alert">Não foi possível visualizar o arquivo.</p>}
    </div>
  );
}
