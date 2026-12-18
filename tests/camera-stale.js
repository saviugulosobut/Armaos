(async () => {
  const { camera } = await import("/src/services/camera.ts");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = async (check, message) => {
    for (let i = 0; i < 80; i++) {
      if (check()) return;
      await wait(50);
    }
    throw Error(message);
  };
  const points = Array.from({ length: 21 }, () => ({ x: 0.4, y: 0.4 }));
  points[4] = { x: 0.8, y: 0.4 };
  points[8] = { x: 0.6, y: 0.4 };
  points[5] = { x: 0.35, y: 0.5 };
  points[17] = { x: 0.65, y: 0.5 };
  let worker,
    frames = 0,
    status = "",
    failure = "",
    sample = null;
  const OriginalWorker = window.Worker;
  const originalGetUserMedia = navigator.mediaDevices.getUserMedia;
  class FakeWorker {
    constructor() {
      worker = this;
    }
    postMessage(data) {
      if (typeof data === "string")
        setTimeout(() => this.onmessage({ data: { ready: true } }), 0);
      else if (++frames === 1)
        setTimeout(() => this.onmessage({ data: { points } }), 0);
    }
    terminate() {}
  }
  window.Worker = FakeWorker;
  const source = document.createElement("canvas");
  source.width = 320;
  source.height = 240;
  const stream = source.captureStream(20);
  const timer = setInterval(
    () => source.getContext("2d").fillRect(0, 0, 320, 240),
    50,
  );
  navigator.mediaDevices.getUserMedia = async () => stream;
  const video = document.createElement("video");
  video.muted = true;
  const cursor = document.createElement("div");
  cursor.hidden = true;
  document.body.append(video, cursor);
  let stop;
  try {
    stop = camera(
      video,
      cursor,
      () => ({
        quality: "Econômico",
        speed: 1,
        pinch: 0.32,
        click: true,
        drag: true,
        scroll: true,
      }),
      (value) => (status = value),
      (value) => (failure = value),
      () => {},
      (value) => (sample = value),
    );
    await until(() => !cursor.hidden && frames >= 2, "no initial result");
    await until(
      () => cursor.hidden && status === "Processando…",
      "stale cursor remained visible",
    );
    await wait(250); // The in-flight frame was submitted after the previous result.
    worker.onmessage({ data: { points } }); // reply to the old frame
    await until(() => frames >= 3, "next frame not submitted");
    if (!cursor.hidden) throw Error("old result was accepted");
    if (!sample || sample.rate <= 0 || sample.latency <= 0)
      throw Error("missing inference metrics");
    worker.onmessage({ data: { points } });
    await until(
      () => !cursor.hidden && status === "Mão detectada",
      "fresh result not accepted",
    );
    if (failure) throw Error(failure);
    return "stale result ignored, fresh result accepted, metrics available";
  } finally {
    stop?.();
    clearInterval(timer);
    stream.getTracks().forEach((track) => track.stop());
    navigator.mediaDevices.getUserMedia = originalGetUserMedia;
    window.Worker = OriginalWorker;
    video.remove();
    cursor.remove();
  }
})();
