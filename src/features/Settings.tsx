import { useEffect, useState, type ReactNode } from "react";
import {
  discardProtectedStorage,
  exportProtectedStorage,
  protectedStorageKeys,
  type Pref,
} from "../services/state";
import type { TrackingMetrics } from "../services/camera";
export type Controls = {
  p: Pref;
  set: (patch: Partial<Pref>) => void;
  status: string;
  toggle: () => void;
  calibrate: () => void;
  notify: (message: string) => void;
};
export function Tracking({ p, set, status, toggle, calibrate }: Controls) {
  return (
    <>
      <div className="row">
        <strong>{status}</strong>
        <button className="primary" onClick={toggle}>
          {status === "Desligada" ? "Ativar câmera" : "Desligar"}
        </button>
      </div>
      <p>
        Use o indicador. Una o polegar e o indicador por um instante e solte
        para clicar. Mantenha a pinça para mover a barra da janela ou o canto
        inferior. Para rolar, estenda indicador e médio e dobre o anelar.
      </p>
      <label>
        Câmera
        <select
          value={p.facing}
          onChange={(e) =>
            set({
              facing: e.target.value === "environment" ? "environment" : "user",
            })
          }
        >
          <option value="user">Frontal</option>
          <option value="environment">Traseira</option>
        </select>
      </label>
      <label>
        Rastreamento de mãos
        <input
          type="checkbox"
          checked={p.hands}
          onChange={(e) => set({ hands: e.target.checked })}
        />
      </label>
      <label>
        Selecionar atalhos por permanência
        <input
          type="checkbox"
          checked={p.dwell}
          onChange={(e) => set({ dwell: e.target.checked })}
        />
      </label>
      {p.dwell && (
        <label>
          Tempo de seleção · {p.dwellTime.toFixed(1)} s
          <input
            type="range"
            min=".6"
            max="2.5"
            step=".1"
            value={p.dwellTime}
            onChange={(e) => set({ dwellTime: +e.target.value })}
          />
        </label>
      )}
      <button onClick={calibrate}>Calibrar com os dedos unidos</button>
      <label>
        Sensibilidade · {p.speed.toFixed(2)}×
        <input
          type="range"
          min=".7"
          max="2"
          step=".05"
          value={p.speed}
          onChange={(e) => set({ speed: +e.target.value })}
        />
      </label>
      <label>
        Limiar da pinça · {p.pinch.toFixed(2)}
        <input
          type="range"
          min=".12"
          max=".6"
          step=".01"
          value={p.pinch}
          onChange={(e) => set({ pinch: +e.target.value })}
        />
      </label>
      {(["click", "drag", "scroll", "ar"] as const).map((key, i) => (
        <label key={key}>
          {["Clique", "Arrastar", "Rolagem", "Câmera como fundo"][i]}
          <input
            type="checkbox"
            checked={p[key]}
            onChange={() => set({ [key]: !p[key] })}
          />
        </label>
      ))}
    </>
  );
}
export function Settings(c: Controls) {
  const [recoveryVersion, setRecoveryVersion] = useState(0);
  void recoveryVersion;
  const protectedKeys = protectedStorageKeys();
  function exportData() {
    try {
      const blob = new Blob(
        [JSON.stringify(exportProtectedStorage(), null, 2)],
        {
          type: "application/json",
        },
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "workspace-ar-dados-protegidos.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      c.notify("Não foi possível exportar os dados protegidos.");
    }
  }
  function discardData() {
    if (
      !confirm(
        "Descartar os dados protegidos? Exporte uma cópia antes se precisar recuperá-los.",
      )
    )
      return;
    try {
      discardProtectedStorage();
      setRecoveryVersion((version) => version + 1);
      c.notify(
        "Dados protegidos descartados. As próximas alterações poderão ser salvas.",
      );
    } catch {
      setRecoveryVersion((version) => version + 1);
      c.notify("Não foi possível descartar todos os dados protegidos.");
    }
  }
  const choice = (
    key: "theme" | "wall" | "quality",
    label: string,
    options: string[],
  ): ReactNode => (
    <label>
      {label}
      <select
        value={c.p[key]}
        onChange={(e) => c.set({ [key]: e.target.value })}
      >
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="pad">
      <h3>Ambiente</h3>
      {choice("theme", "Tema", ["Sistema", "Claro", "Escuro"])}
      {choice("wall", "Paisagem", ["Serra", "Violeta", "Oceano"])}
      {choice("quality", "Qualidade", ["Econômico", "Equilibrado", "Alto"])}
      <h3>Controle por gestos</h3>
      <Tracking {...c} />
      {protectedKeys.length > 0 && (
        <section aria-label="Recuperação de dados">
          <h3>Recuperação de dados</h3>
          <p>
            Não foi possível ler: {protectedKeys.join(", ")}. Esses dados
            permanecem preservados e o salvamento desses itens está suspenso.
          </p>
          <button onClick={exportData}>Exportar dados protegidos</button>
          <button onClick={discardData}>Descartar dados protegidos</button>
        </section>
      )}
    </div>
  );
}
export function Performance({
  p,
  status,
  getMetrics,
}: {
  p: Pref;
  status: string;
  getMetrics: () => TrackingMetrics | null;
}) {
  const [fps, set] = useState(0);
  const [tracking, setTracking] = useState<TrackingMetrics | null>(null);
  useEffect(() => {
    let last = performance.now(),
      count = 0,
      id = 0;
    function tick(t: number) {
      count++;
      if (t - last >= 1000) {
        set(Math.round((count * 1000) / (t - last)));
        const sample = getMetrics();
        setTracking(sample && t - sample.updated < 3000 ? sample : null);
        last = t;
        count = 0;
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [getMetrics]);
  return (
    <div className="pad">
      <h2>{fps} FPS</h2>
      <p>Quadros da interface por segundo</p>
      <label>
        Câmera <b>{status}</b>
      </label>
      <label>
        Qualidade <b>{p.quality}</b>
      </label>
      <label>
        Análise da câmera{" "}
        <b>{tracking ? `${tracking.rate.toFixed(1)} quadros/s` : "—"}</b>
      </label>
      <label>
        Tempo médio por quadro{" "}
        <b>{tracking ? `${Math.round(tracking.latency)} ms` : "—"}</b>
      </label>
    </div>
  );
}
