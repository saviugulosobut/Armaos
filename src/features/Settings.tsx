import { useEffect, useState, type ReactNode } from "react";
import type { Pref } from "../services/state";
export type Controls = {
  p: Pref;
  set: (patch: Partial<Pref>) => void;
  status: string;
  toggle: () => void;
  calibrate: () => void;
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
    </div>
  );
}
export function Performance({ p, status }: { p: Pref; status: string }) {
  const [fps, set] = useState(0);
  useEffect(() => {
    let last = performance.now(),
      count = 0,
      id = 0;
    function tick(t: number) {
      count++;
      if (t - last >= 1000) {
        set(Math.round((count * 1000) / (t - last)));
        last = t;
        count = 0;
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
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
    </div>
  );
}
