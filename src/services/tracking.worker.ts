import { setBackend, ready } from "@tensorflow/tfjs-core";
import { setWasmPaths, setThreadsCount } from "@tensorflow/tfjs-backend-wasm";
import { load } from "@tensorflow-models/hand-pose-detection/dist/tfjs/detector";
let model: Awaited<ReturnType<typeof load>>;
self.onmessage = async ({ data }: { data: string | ImageData }) => {
  try {
    if (typeof data === "string") {
      setWasmPaths(data + "wasm/");
      setThreadsCount(1);
      if (!(await setBackend("wasm"))) throw Error("WebAssembly indisponível");
      await ready();
      model = await load({
        runtime: "tfjs",
        maxHands: 1,
        modelType: "lite",
        detectorModelUrl: data + "detector/model.json",
        landmarkModelUrl: data + "landmark/model.json",
      });
      postMessage({ ready: true });
    } else {
      const [hand] = await model.estimateHands(data);
      postMessage({
        points:
          hand?.keypoints.map(({ x, y }) => ({
            x: x / data.width,
            y: y / data.height,
          })) ?? [],
      });
    }
  } catch (e) {
    postMessage({ error: String(e) });
  }
};
