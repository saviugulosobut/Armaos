import type { Pref } from "./state";
import { pointer } from "./input";
export type TrackingMetrics = {
  rate: number;
  latency: number;
  updated: number;
};
export function camera(
  video: HTMLVideoElement,
  cursor: HTMLElement,
  prefs: () => Pref,
  status: (s: string) => void,
  fail: (msg: string) => void,
  ratio: (n: number | undefined) => void,
  metrics: (value: TrackingMetrics) => void = () => {},
) {
  let stream: MediaStream | undefined, worker: Worker | undefined;
  let stopped = false,
    id = 0,
    last = -Infinity,
    stamp = -1,
    pausedUntil = 0,
    lastResult = 0,
    stale = false;
  const input = pointer(cursor);
  const manualPointers = new Set<number>();
  function manual(e: PointerEvent) {
    if (!e.isTrusted) return;
    if (e.type === "pointerdown") manualPointers.add(e.pointerId);
    else manualPointers.delete(e.pointerId);
    pausedUntil = performance.now() + 1100;
    metricStart = metricFrames = metricTime = 0;
    input.reset();
  }
  function blur() {
    manualPointers.clear();
    pausedUntil = performance.now() + 1100;
    metricStart = metricFrames = metricTime = 0;
    input.reset();
    ratio(undefined);
  }
  function stop() {
    stopped = true;
    cancelAnimationFrame(id);
    input.reset();
    window.removeEventListener("pointerdown", manual, true);
    window.removeEventListener("pointerup", manual, true);
    window.removeEventListener("pointercancel", manual, true);
    window.removeEventListener("blur", blur);
    stream?.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
    worker?.terminate();
    worker = undefined;
  }
  function error(e: unknown) {
    if (!stopped) {
      stop();
      fail(e instanceof Error ? e.message : String(e));
    }
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let busy = true;
  let metricStart = 0,
    metricFrames = 0,
    metricTime = 0;
  function tick(now: number) {
    if (stopped || !worker || !ctx) return;
    const p = prefs();
    if (busy && now - last > 8000 && Number.isFinite(last)) {
      error(Error("O rastreador não respondeu. Ligue a câmera novamente."));
      return;
    }
    if (lastResult && !stale && now - lastResult > 1500) {
      input.reset();
      ratio(undefined);
      status("Processando…");
      stale = true;
    }
    const interval = { Econômico: 100, Equilibrado: 55, Alto: 33 }[p.quality];
    if (
      !manualPointers.size &&
      !busy &&
      now >= pausedUntil &&
      now - last >= interval &&
      video.readyState >= 2 &&
      video.currentTime !== stamp
    ) {
      last = now;
      stamp = video.currentTime;
      try {
        busy = true;
        const size = { Econômico: 320, Equilibrado: 480, Alto: 640 }[p.quality];
        const scale = Math.min(
          1,
          size / Math.max(video.videoWidth, video.videoHeight),
        );
        const width = Math.round(video.videoWidth * scale),
          height = Math.round(video.videoHeight * scale);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        worker.postMessage(image, [image.data.buffer]);
      } catch (e) {
        error(e);
        return;
      }
    }
    id = requestAnimationFrame(tick);
  }
  async function begin() {
    if (!navigator.mediaDevices)
      throw Error("Câmera requer HTTPS ou localhost");
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: prefs().facing },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
    if (stopped) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    stream.getVideoTracks()[0].onended = () =>
      error(Error("Câmera desconectada"));
    video.srcObject = stream;
    await video.play();
    if (stopped) return;
    if (!prefs().hands) {
      status("Somente câmera");
      return;
    }
    if (!ctx) throw Error("Canvas indisponível");
    worker = new Worker(new URL("./tracking.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onerror = (e) =>
      error(Error(e.message || "Erro ao carregar rastreador"));
    worker.onmessage = ({ data }) => {
      if (stopped) return;
      if (data.error) {
        error(Error(data.error));
        return;
      }
      busy = false;
      const now = performance.now();
      if (manualPointers.size || data.ready || now < pausedUntil) return;
      if (!metricStart) metricStart = last;
      metricFrames++;
      metricTime += now - last;
      if (now - metricStart >= 1000) {
        metrics({
          rate: (metricFrames * 1000) / (now - metricStart),
          latency: metricTime / metricFrames,
          updated: now,
        });
        metricStart = 0;
        metricFrames = 0;
        metricTime = 0;
      }
      if (now - last > 1500) {
        input.reset();
        ratio(undefined);
        status("Processando…");
        return;
      }
      lastResult = now;
      stale = false;
      ratio(
        input.frame(
          data.points,
          canvas.width / canvas.height,
          prefs(),
          now,
          stream?.getVideoTracks()[0]?.getSettings().facingMode !==
            "environment" && prefs().facing !== "environment",
        ),
      );
      status(data.points.length ? "Mão detectada" : "Procurando mão");
    };
    worker.postMessage(
      new URL(import.meta.env.BASE_URL, document.baseURI).href,
    );
    window.addEventListener("pointerdown", manual, true);
    window.addEventListener("pointerup", manual, true);
    window.addEventListener("pointercancel", manual, true);
    window.addEventListener("blur", blur);
    id = requestAnimationFrame(tick);
  }
  void begin().catch(error);
  return stop;
}
