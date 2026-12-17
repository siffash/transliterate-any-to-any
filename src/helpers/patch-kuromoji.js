const fs = require("fs");
const path = require("path");

const PATH_HELPER = `
function joinDicPath(dic_path, filename) {
    if (new RegExp("^https?://", "i").test(dic_path)) {
        return dic_path.replace(new RegExp("/+$"), "") + "/" + filename.replace(new RegExp("^/+"), "");
    }
    return path.join(dic_path, filename);
}
`;

const READ_HELPER = `
function readFileLazy(file, callback) {
    var spec = "node:fs";
    import(/* @vite-ignore */ spec).then(
        function (m) { (m.default || m).readFile(file, callback); },
        callback
    );
}
`;

const GUNZIP_GUARDED = `
        var typed_array;
        try {
            typed_array = new zlib.Zlib.Gunzip(new Uint8Array(buffer)).decompress();
        } catch (e) {
            return callback(e, null);
        }
        callback(null, typed_array.buffer);`;

const PATCHES = {
  "DictionaryLoader.js": {
    anchor: 'var path = require("path");',
    marker: "function joinDicPath(",
    edits: [["path.join(dic_path,", "joinDicPath(dic_path,"]],
    helper: PATH_HELPER,
  },
  "NodeDictionaryLoader.js": {
    anchor: 'var fs = require("fs");',
    marker: 'var zlib = require("zlibjs/bin/gunzip.min.js");',
    edits: [
      ['var node_zlib = require("zlib");', 'var zlib = require("zlibjs/bin/gunzip.min.js");'],
      [
        /NodeDictionaryLoader\.prototype\.loadArrayBuffer = function \(file, callback\) \{\n[\s\S]*?\n\};/,
        `NodeDictionaryLoader.prototype.loadArrayBuffer = function (file, callback) {
    readFileLazy(file, function (err, buffer) {
        if (err) return callback(err, null);${GUNZIP_GUARDED}
    });
};`,
      ],
    ],
    helper: READ_HELPER,
  },
  "BrowserDictionaryLoader.js": {
    anchor: 'var zlib = require("zlibjs/bin/gunzip.min.js");',
    marker: 'new Error("Could not load " + url',
    edits: [
      [
        /BrowserDictionaryLoader\.prototype\.loadArrayBuffer = function \(url, callback\) \{\n[\s\S]*?\n\};/,
        `BrowserDictionaryLoader.prototype.loadArrayBuffer = function (url, callback) {
    var gunzip = function (err, buffer) {
        if (err) return callback(err, null);${GUNZIP_GUARDED}
    };
    var loadXhr = function () {
        var xhr = new XMLHttpRequest();
        xhr.open("GET", url, true);
        xhr.responseType = "arraybuffer";
        xhr.onload = function () {
            if (this.status > 0 && this.status !== 200) {
                callback(new Error("Could not load " + url + ": HTTP " + this.status), null);
                return;
            }
            gunzip(null, this.response);
        };
        xhr.onerror = function () {
            callback(new Error("Could not load " + url), null);
        };
        xhr.send();
    };
    if (typeof XMLHttpRequest === "undefined") {
        return readFileLazy(url, gunzip);
    }
    var runtime = globalThis.process;
    if (runtime && runtime.versions && runtime.versions.node && !/^(?:https?|blob|data):/i.test(url)) {
        return readFileLazy(url, function (err, buffer) {
            if (err) return loadXhr();
            gunzip(null, buffer);
        });
    }
    loadXhr();
};`,
      ],
    ],
    helper: READ_HELPER,
  },
};

function findDictionaryLoaders(nodeModulesDir, found, depth) {
  if (depth > 8 || !fs.existsSync(nodeModulesDir)) return;

  let entries;
  try {
    entries = fs.readdirSync(nodeModulesDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const entryPath = path.join(nodeModulesDir, entry.name);

    let isDir;
    try {
      isDir = fs.statSync(entryPath).isDirectory();
    } catch {
      continue;
    }
    if (!isDir) continue;

    if (entry.name.startsWith("@")) {
      findDictionaryLoaders(entryPath, found, depth);
      continue;
    }

    if (entry.name === "kuromoji") {
      for (const name of Object.keys(PATCHES)) {
        const target = path.join(entryPath, "src", "loader", name);
        if (fs.existsSync(target)) found.push(target);
      }
    }

    const nested = path.join(entryPath, "node_modules");
    if (fs.existsSync(nested)) {
      findDictionaryLoaders(nested, found, depth + 1);
    }
  }
}

function patch(filePath) {
  const { anchor, marker, edits, helper } = PATCHES[path.basename(filePath)];
  const original = fs.readFileSync(filePath, "utf8");

  if (original.includes(marker)) {
    console.log("✅ Patched kuromoji:", filePath);
    return "already-patched";
  }

  const counts = edits.map(([needle]) =>
    typeof needle === "string"
      ? original.split(needle).length - 1
      : (original.match(new RegExp(needle.source, "g")) ?? []).length,
  );

  if (
    !original.includes(anchor) ||
    edits.some(([needle], i) => counts[i] === 0 || (typeof needle !== "string" && counts[i] > 1))
  ) {
    console.error("❌ Not patched kuromoji:", filePath);
    console.error(`Could not find expected code in ${filePath}.`);
    return "no-match";
  }

  const withCallsFixed = edits.reduce(
    (text, [needle, replacement]) =>
      typeof needle === "string"
        ? text.replaceAll(needle, () => replacement)
        : text.replace(needle, () => replacement),
    original,
  );
  const patched = withCallsFixed.includes(helper.trim())
    ? withCallsFixed
    : withCallsFixed.replace(anchor, anchor + "\n" + helper);

  fs.writeFileSync(filePath, patched, "utf8");
  console.log("✅ Patched kuromoji:", filePath);
  return "patched";
}

function main() {
  const nodeModulesDir = path.join(process.cwd(), "node_modules");
  const found = [];
  findDictionaryLoaders(nodeModulesDir, found, 0);

  if (found.length === 0) {
    console.error(
      "❌ Not patched kuromoji: no loader files found under node_modules. Is kuromoji installed?",
    );
    process.exit(1);
  }

  const results = found.map(patch);

  if (results.includes("no-match")) {
    process.exit(1);
  }

  const patchedCount = results.filter(r => r === "patched").length;
  const skippedCount = results.filter(r => r === "already-patched").length;
  console.log(
    `✅ Patched kuromoji: ${patchedCount} patched, ${skippedCount} already patched, ${found.length} total.`,
  );
}

main();
