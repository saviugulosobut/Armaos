import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  optimizeDeps: {
    include: [
      "@tensorflow/tfjs-core",
      "@tensorflow/tfjs-backend-wasm",
      "@tensorflow-models/hand-pose-detection/dist/tfjs/detector",
    ],
  },
  build: { target: "es2020" },
});
