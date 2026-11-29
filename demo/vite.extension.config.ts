import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emitKuromojiDict, localKuromojiDict } from "./kuromojiDict.ts";
import { APP_INFO } from "./appInfo.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const root = path.resolve(__dirname, "extension");

const ICON_SIZES = [16, 32, 48, 128];

const icons = Object.fromEntries(ICON_SIZES.map(size => [size, `icons/icon-${size}.png`]));

const emitManifest = (): Plugin => ({
  name: "emit-extension-manifest",
  apply: "build",
  generateBundle() {
    const { version } = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, "../package.json"), "utf8"),
    );
    this.emitFile({
      type: "asset",
      fileName: "manifest.json",
      source: JSON.stringify(
        {
          manifest_version: 3,
          name: APP_INFO.name,
          short_name: APP_INFO.shortName,
          description: APP_INFO.extensionDescription,
          version,
          minimum_chrome_version: "127",
          icons,
          action: {
            default_popup: "index.html",
            default_icon: icons,
            default_title: APP_INFO.shortName,
          },
          background: { service_worker: "background.js", type: "module" },
          permissions: ["contextMenus", "storage"],
          content_security_policy: {
            extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'",
          },
        },
        null,
        2,
      ),
    });
  },
});

export default defineConfig({
  root,
  base: "/",
  publicDir: path.resolve(root, "public"),
  cacheDir: path.resolve(__dirname, "node_modules/.vite-extension"),
  plugins: [react({ compiler: true }), emitKuromojiDict(), emitManifest()],
  resolve: {
    alias: {
      "transliterate-any-to-any": path.resolve(__dirname, "../dist/index.mjs"),
    },
    tsconfigPaths: true,
  },
  worker: {
    format: "es",
    plugins: () => [localKuromojiDict()],
  },
  build: {
    outDir: path.resolve(__dirname, "dist-extension"),
    emptyOutDir: true,
    modulePreload: false,
    rolldownOptions: {
      input: {
        index: path.resolve(root, "index.html"),
        microphone: path.resolve(root, "microphone.html"),
        background: path.resolve(root, "background.ts"),
      },
      output: {
        entryFileNames: chunk =>
          chunk.name === "background" ? "background.js" : "assets/[name]-[hash].js",
      },
    },
  },
});
