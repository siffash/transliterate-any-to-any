import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, vi } from "vitest";
import { getKuroshiro } from "../src/helpers/getKuroshiro";
import { getKuromojiDictDir } from "../src/helpers/getKuromojiDictUrl.mts";

const configs = vi.hoisted((): { dictPath?: string }[] => []);

vi.mock("kuroshiro-analyzer-kuromoji", () => ({
  default: class {
    constructor(config: { dictPath?: string }) {
      configs.push(config);
    }
    init() {
      return Promise.resolve();
    }
    parse() {
      return Promise.resolve([]);
    }
  },
}));

describe("getKuroshiro", () => {
  it("gives the analyzer the absolute path of the kuromoji dictionary it depends on", async () => {
    await getKuroshiro();
    const dictPath = configs[0]?.dictPath ?? "";
    expect(path.isAbsolute(dictPath)).toBe(true);
    expect(path.resolve(dictPath)).toBe(path.resolve(getKuromojiDictDir()));
    expect(fs.existsSync(path.join(dictPath, "base.dat.gz"))).toBe(true);
  });

  it("leaves the dictionary path to the analyzer when the packages cannot be resolved", async () => {
    vi.resetModules();
    vi.doMock("node:module", () => ({
      createRequire: () => ({
        resolve: () => {
          throw new Error("Cannot find module");
        },
      }),
    }));
    const { getKuroshiro: getFreshKuroshiro } = await import("../src/helpers/getKuroshiro");
    configs.length = 0;
    await getFreshKuroshiro();
    vi.doUnmock("node:module");
    expect(configs).toHaveLength(1);
    expect(configs[0]?.dictPath).toBeUndefined();
  });
});
