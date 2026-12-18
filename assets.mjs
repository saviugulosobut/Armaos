import { copyFileSync, cpSync, mkdirSync, readdirSync } from "node:fs";
const dir = "node_modules/@tensorflow/tfjs-backend-wasm/dist/";
mkdirSync("public/wasm", { recursive: true });
for (const file of readdirSync(dir))
  if (file.endsWith(".wasm")) copyFileSync(dir + file, "public/wasm/" + file);

// Serve the PDF worker as a static ES module in development and production.
const pdf = "node_modules/pdfjs-dist/";
mkdirSync("public/pdf", { recursive: true });
copyFileSync(pdf + "build/pdf.worker.min.mjs", "public/pdf/worker.mjs");
copyFileSync(pdf + "LICENSE", "public/pdf/LICENSE");
for (const folder of ["wasm", "cmaps", "standard_fonts"])
  cpSync(pdf + folder, "public/pdf/" + folder, { recursive: true });
