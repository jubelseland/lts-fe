import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const source = resolve("node_modules/pdfjs-dist/build/pdf.worker.min.mjs");
const target = resolve("public/pdf.worker.min.mjs");

if (existsSync(source)) {
  copyFileSync(source, target);
}
