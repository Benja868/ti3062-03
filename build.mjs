import { copyFile, mkdir } from "node:fs/promises";

const files = [
  "index.html", "style.css", "app.js", "model.js", "report.js",
  "data/proyecto-03.json", "vendor/jspdf.umd.min.js", "vendor/jsPDF-LICENSE.txt",
];
const out = new URL("./dist/", import.meta.url);
await mkdir(new URL("data/", out), { recursive: true });
await mkdir(new URL("vendor/", out), { recursive: true });

for (const file of files) {
  await copyFile(new URL(file, import.meta.url), new URL(file, out));
}
