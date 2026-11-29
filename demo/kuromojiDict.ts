import type { Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";
import {
  getKuromojiDictDir,
  getKuromojiDictFiles,
  getKuromojiDictUrl,
} from "../src/helpers/getKuromojiDictUrl.mts";

const KUROMOJI_DICT_URL = getKuromojiDictUrl();
const LOCAL_DICT_PATH = "/kuromoji-dict/";
const DICT_FILES = getKuromojiDictFiles();
const localDictFile = (file: string) => file.replace(/\.gz$/, ".gzip");
const DICT_FILE_NAMES = new RegExp(
  `(["'\`])(${DICT_FILES.map(file => file.replaceAll(".", "\\.")).join("|")})\\1`,
  "g",
);

export const localKuromojiDict = (): Plugin => {
  let urlFound = false;
  const filesFound = new Set<string>();
  return {
    name: "local-kuromoji-dict",
    apply: "build",
    transform(code) {
      let result = code;
      if (result.includes(KUROMOJI_DICT_URL)) {
        urlFound = true;
        result = result.replaceAll(KUROMOJI_DICT_URL, LOCAL_DICT_PATH);
      }
      result = result.replace(DICT_FILE_NAMES, (_, quote: string, file: string) => {
        filesFound.add(file);
        return quote + localDictFile(file) + quote;
      });
      return result === code ? null : { code: result, map: null };
    },
    generateBundle() {
      if (!urlFound) {
        this.error(
          `${KUROMOJI_DICT_URL} isn't in the library anymore, so the app can't point kuromoji at its own copy of the dictionary.`,
        );
      }
      const missing = DICT_FILES.filter(file => !filesFound.has(file)).join(", ");
      if (missing) {
        this.error(
          `kuromoji doesn't load ${missing} by name anymore, so the app can't rename its copy of the dictionary.`,
        );
      }
    },
  };
};

export const emitKuromojiDict = (): Plugin => ({
  name: "emit-kuromoji-dict",
  apply: "build",
  generateBundle() {
    for (const file of DICT_FILES) {
      this.emitFile({
        type: "asset",
        fileName: LOCAL_DICT_PATH.slice(1) + localDictFile(file),
        source: fs.readFileSync(path.join(getKuromojiDictDir(), file)),
      });
    }
  },
});
