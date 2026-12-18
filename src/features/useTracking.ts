import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { Pref } from "../services/state";
import { camera } from "../services/camera";
export function useTracking(
  p: Pref,
  change: Dispatch<SetStateAction<Pref>>,
  notify: (s: string) => void,
) {
  const video = useRef<HTMLVideoElement>(null),
    cursor = useRef<HTMLDivElement>(null);
  const [on, power] = useState(false),
    [status, state] = useState("Desligada");
  const ratio = useRef<{ value: number; time: number } | undefined>(undefined),
    prefs = useRef(p);
  useEffect(() => {
    prefs.current = p;
  }, [p]);
  useEffect(() => {
    if (!on) {
      state("Desligada");
      return;
    }
    state("Iniciando…");
    ratio.current = undefined;
    const stop = camera(
      video.current!,
      cursor.current!,
      () => prefs.current,
      state,
      (msg) => {
        notify("Câmera: " + msg);
        power(false);
      },
      (v) =>
        (ratio.current =
          v === undefined ? undefined : { value: v, time: performance.now() }),
    );
    function hide() {
      if (document.hidden) {
        stop();
        power(false);
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [on, notify]);
  const controls = {
    p,
    status,
    notify,
    set: (patch: Partial<Pref>) => change((old) => ({ ...old, ...patch })),
    toggle: () => power(!on),
    calibrate: () => {
      const sample = ratio.current;
      if (
        !on ||
        !sample ||
        performance.now() - sample.time > 2000 ||
        sample.value > 0.48
      ) {
        notify("Mostre a mão com os dedos unidos");
        return;
      }
      change((old) => ({ ...old, pinch: Math.max(0.12, sample.value + 0.12) }));
      notify("Pinça calibrada");
    },
  };
  return { video, cursor, controls, status, on };
}
