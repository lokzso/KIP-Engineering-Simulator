import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// Отдельный вариант для запуска на компьютере через file:// без service worker.
const bundle = await build({
  configFile: false,
  base: "./",
  plugins: [react(), tailwind()],
  build: {
    write: false,
    cssCodeSplit: false,
    rollupOptions: {
      input: "src/main.tsx",
      output: { inlineDynamicImports: true, format: "iife" },
    },
  },
});
const js = bundle.output.find((f) => f.type === "chunk");
const css = bundle.output.find((f) => f.fileName.endsWith(".css"));
if (!js || !css || js.imports.length || js.dynamicImports.length)
  throw Error("Неполная автономная сборка");
const icon =
  "data:image/svg+xml;base64," +
  (await readFile("public/kip.svg")).toString("base64");
const code = js.code
  .replaceAll("./kip.svg", icon)
  .replace(/<\/script/gi, "<\\/script");
const html =
  '<!doctype html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KIP Simulator</title><link rel="icon" href="' +
  icon +
  '"><style>' +
  css.source +
  '</style></head><body><div id="root"></div><script>' +
  code +
  "</script></body></html>";
await mkdir("offline", { recursive: true });
await writeFile("offline/KIP.html", html);
