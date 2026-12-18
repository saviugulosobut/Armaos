import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from "pdfjs-dist";
const assetBase = new URL(import.meta.env.BASE_URL + "pdf/", document.baseURI)
  .href;
GlobalWorkerOptions.workerSrc = assetBase + "worker.mjs";
export default function Pdf({ file }: { file: File }) {
  const [doc, set] = useState<PDFDocumentProxy>(),
    [page, go] = useState(1),
    [zoom, scale] = useState(1),
    [error, fail] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stopped = false;
    let loading: ReturnType<typeof getDocument> | undefined;
    void file
      .arrayBuffer()
      .then((data) => {
        if (stopped) return;
        loading = getDocument({
          data,
          enableXfa: false,
          wasmUrl: assetBase + "wasm/",
          cMapUrl: assetBase + "cmaps/",
          cMapPacked: true,
          standardFontDataUrl: assetBase + "standard_fonts/",
        });
        return loading.promise.then((pdf) => {
          if (!stopped) set(pdf);
        });
      })
      .catch(() => {
        if (!stopped) fail("Não foi possível ler o PDF. Use o botão Baixar.");
      });
    return () => {
      stopped = true;
      void loading?.destroy().catch(() => {});
    };
  }, [file]);
  useEffect(() => {
    if (!doc) return;
    let stopped = false,
      render: { cancel: () => void } | undefined;
    void doc
      .getPage(page)
      .then((p) => {
        if (stopped || !canvas.current) return;
        const c = canvas.current,
          base = p.getViewport({ scale: 1 });
        const width = Math.max(200, (body.current?.clientWidth || 340) - 12);
        const v = p.getViewport({
          scale: Math.min(
            (width / base.width) * zoom,
            1800 / Math.max(base.height, base.width),
          ),
        });
        c.width = Math.ceil(v.width);
        c.height = Math.ceil(v.height);
        const task = p.render({ canvas: c, viewport: v });
        render = task;
        return task.promise;
      })
      .catch(() => {
        if (!stopped) fail("Não foi possível renderizar esta página.");
      });
    return () => {
      stopped = true;
      render?.cancel();
    };
  }, [doc, page, zoom]);
  return (
    <>
      <div className="browserBar">
        <button disabled={page <= 1} onClick={() => go(page - 1)}>
          Anterior
        </button>
        <span>
          {doc
            ? page + " / " + doc.numPages
            : error
              ? "PDF indisponível"
              : "Carregando PDF…"}
        </span>
        <button
          disabled={!doc || page >= doc.numPages}
          onClick={() => go(page + 1)}
        >
          Próxima
        </button>
        <button
          aria-label="Diminuir zoom"
          disabled={!doc || zoom <= 0.5}
          onClick={() => scale(zoom - 0.25)}
        >
          −
        </button>
        <button
          aria-label="Aumentar zoom"
          disabled={!doc || zoom >= 2}
          onClick={() => scale(zoom + 0.25)}
        >
          +
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="fileCanvas" ref={body}>
        <canvas ref={canvas} aria-label="Página do PDF" />
      </div>
    </>
  );
}
