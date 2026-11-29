import { defineConfig, searchForWorkspaceRoot } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emitKuromojiDict, localKuromojiDict } from "./kuromojiDict.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(__dirname, "mobile"),
  base: "/",
  publicDir: false,
  cacheDir: path.resolve(__dirname, "node_modules/.vite-mobile"),
  plugins: [react({ compiler: true }), emitKuromojiDict()],
  resolve: {
    alias: {
      "transliterate-any-to-any": path.resolve(__dirname, "../dist/index.mjs"),
    },
    tsconfigPaths: true,
  },
  optimizeDeps: {
    entries: ["index.html"],
  },
  server: {
    fs: {
      allow: [
        searchForWorkspaceRoot(__dirname),
        path.resolve(__dirname, "../node_modules/jieba-wasm"),
      ],
    },
  },
  worker: {
    format: "es",
    plugins: () => [localKuromojiDict()],
  },
  build: {
    outDir: path.resolve(__dirname, "dist-mobile"),
    emptyOutDir: true,
  },
});
