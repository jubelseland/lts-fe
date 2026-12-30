import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = resolve("node_modules/pdfjs-dist/build/pdf.worker.min.mjs");
const target = resolve("public/pdf.worker.min.mjs");

// Copy only when the worker changed: rewriting an identical file on every dev/build
// makes git list it as modified on Windows (core.autocrlf).
if (existsSync(source)) {
  const unchanged = existsSync(target) && readFileSync(source).equals(readFileSync(target));
  if (!unchanged) copyFileSync(source, target);
}
