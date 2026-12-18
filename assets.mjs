import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
const dir = "node_modules/@tensorflow/tfjs-backend-wasm/dist/";
mkdirSync("public/wasm", { recursive: true });
for (const file of readdirSync(dir))
  if (file.endsWith(".wasm")) copyFileSync(dir + file, "public/wasm/" + file);
