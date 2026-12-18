import { useEffect, useState } from "react";
export default function Media({
  source,
  select,
}: {
  source?: File;
  select: (f: File) => void;
}) {
  const [url, set] = useState(""),
    [failed, error] = useState(false);
  useEffect(() => {
    if (!source) return;
    const link = URL.createObjectURL(source);
    error(false);
    set(link);
    return () => URL.revokeObjectURL(link);
  }, [source]);
  return (
    <div className="pad column">
      <div>
        <label className="primary">
          Abrir áudio ou vídeo
          <input
            type="file"
            accept="audio/*,video/*"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) select(e.target.files[0]);
            }}
          />
        </label>
      </div>
      <p>{source?.name}</p>
      {failed && <p role="alert">Não foi possível reproduzir este formato.</p>}
      {url && (
        <video
          key={url}
          controls
          autoPlay
          playsInline
          src={url}
          onError={() => error(true)}
        />
      )}
    </div>
  );
}
