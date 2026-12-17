import type { KuromojiToken } from "kuroshiro-analyzer-kuromoji";
import {
  jaGivenNamesMap,
  jaMunicipalitiesMap,
  jaPlacesMap,
  jaSurnamesMap,
} from "data/ja/ja-names.map";
import { jaCounterReadingsMap, jaReadingsMap } from "data/ja/ja-readings.map";

type Analyzer = { parse(text: string): Promise<KuromojiToken[]> };

let kuroshiroPromise: Promise<{ kuroshiro: any; analyzer: Analyzer }> | undefined;

const joinSokuon = (tokens: KuromojiToken[]) => {
  const joined: KuromojiToken[] = [];
  for (const token of tokens) {
    const last = joined.at(-1);
    if (last?.reading && token.reading && /[っッ]$/.test(last.surface_form)) {
      joined[joined.length - 1] = {
        ...last,
        surface_form: last.surface_form + token.surface_form,
        reading: last.reading + token.reading,
        pronunciation:
          (last.pronunciation ?? last.reading) + (token.pronunciation ?? token.reading),
      };
    } else {
      joined.push(token);
    }
  }
  return joined;
};

const KANA = /^[\p{scx=Hiragana}\p{scx=Katakana}]+$/u;
const LONG_AFTER_PALATAL = /(?<=[ャュョユヨ])ウ/gu;
const LONG_AT_END = /(?<=[オコソトノホモヨロゴゾドボポヲウクスツヌフムユルグズヅブプ])ウ$/u;
const ENDS_IN_O_OR_U = /[オコソトノホモヨロゴゾドボポヲウクスツヌフムユルグズヅブプョュ]$/u;

const toKatakana = (kana: string) =>
  kana.replace(/[ぁ-ゖ]/gu, char => String.fromCharCode(char.charCodeAt(0) + 0x60));

const lengthenKana = (tokens: KuromojiToken[]) => {
  const result: KuromojiToken[] = [];
  for (const [i, token] of tokens.entries()) {
    if (!KANA.test(token.surface_form)) {
      result.push(token);
      continue;
    }
    const reading = token.reading ?? toKatakana(token.surface_form);
    let pronunciation = (token.pronunciation ?? reading).replace(LONG_AFTER_PALATAL, "ー");
    const last = result.at(-1);
    if (i === tokens.length - 1) {
      if (
        pronunciation === "ウ" &&
        last?.pronunciation &&
        ENDS_IN_O_OR_U.test(last.pronunciation)
      ) {
        result[result.length - 1] = {
          ...last,
          surface_form: last.surface_form + token.surface_form,
          reading: (last.reading ?? last.pronunciation) + reading,
          pronunciation: last.pronunciation + "ー",
        };
        continue;
      }
      pronunciation = pronunciation.replace(LONG_AT_END, "ー");
    }
    result.push(
      pronunciation === (token.pronunciation ?? reading)
        ? token
        : { ...token, reading, pronunciation },
    );
  }
  return result;
};

const NAME_ENDINGS = new Set("也哉輔嗣汰");

const toPronunciation = (reading: string) =>
  reading.replace(
    /([オコソトノホモヨロゴゾドボポョ]|[ウクスツヌフムユルグズヅブプュ])ウ/gu,
    "$1ー",
  );

const restoreLongI = (token: KuromojiToken): KuromojiToken => {
  const { reading, pronunciation } = token;
  if (!reading || !pronunciation || reading.length !== pronunciation.length) return token;
  const restored = [...pronunciation]
    .map((kana, i) => (kana === "ー" && reading[i] === "イ" ? "イ" : kana))
    .join("");
  return restored === pronunciation ? token : { ...token, pronunciation: restored };
};

const isNameStart = (token?: KuromojiToken) =>
  !!token?.reading && token.reading.replace(/[ャュョァィゥェォ]/gu, "").length <= 2;

const DIGITS = /^\p{Nd}+$/u;

const readCounters = (tokens: KuromojiToken[]) =>
  tokens.map((token, i) => {
    if (
      !Object.hasOwn(jaCounterReadingsMap, token.surface_form) ||
      !DIGITS.test(tokens[i - 1]?.surface_form ?? "")
    )
      return token;
    const reading = jaCounterReadingsMap[token.surface_form]!;
    return { ...token, reading, pronunciation: toPronunciation(reading) };
  });

const addReadings = async (
  tokens: KuromojiToken[],
  parse: (text: string) => Promise<KuromojiToken[]>,
) => {
  const result: KuromojiToken[] = [];
  for (const [i, token] of tokens.entries()) {
    const chars = [...token.surface_form];
    if (token.reading || !chars.every(char => Object.hasOwn(jaReadingsMap, char))) {
      result.push(token);
      continue;
    }
    const reading = chars.map(char => jaReadingsMap[char]).join("");
    const pronunciation = toPronunciation(reading);
    let last = result.at(-1);
    const next = tokens[i + 1]?.surface_form ?? "";
    if (
      last?.reading &&
      NAME_ENDINGS.has(token.surface_form) &&
      /^\p{scx=Han}+$/u.test(last.surface_form) &&
      !/^\p{scx=Han}/u.test(next)
    ) {
      if (!isNameStart(last)) {
        const alone = await parse(last.surface_form);
        if (alone.length === 1 && isNameStart(alone[0])) {
          last = { ...last, reading: alone[0].reading, pronunciation: alone[0].pronunciation };
        }
      }
      if (isNameStart(last)) {
        result[result.length - 1] = {
          ...last,
          surface_form: last.surface_form + token.surface_form,
          reading: last.reading + reading,
          pronunciation: (last.pronunciation ?? last.reading) + pronunciation,
        };
        continue;
      }
    }
    result.push({ ...token, reading, pronunciation });
  }
  return result;
};

const HAN = /^\p{sc=Han}+$/u;

const isPersonName = (token: KuromojiToken | undefined, kind: "姓" | "名") =>
  token?.pos_detail_2 === "人名" && token.pos_detail_3 === kind;

const readSurnames = (tokens: KuromojiToken[]) => {
  const result: KuromojiToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    result.push(tokens[i]);
    if (HAN.test(tokens[i - 1]?.surface_form ?? "")) continue;
    let surface = "";
    for (let end = i; end < tokens.length && HAN.test(tokens[end].surface_form); end++) {
      surface += tokens[end].surface_form;
      const reading = jaSurnamesMap[surface];
      if (
        !Object.hasOwn(jaSurnamesMap, surface) ||
        !isPersonName(tokens[end + 1], "名") ||
        (end === i && tokens[i].reading === reading)
      ) {
        continue;
      }
      result[result.length - 1] = {
        ...tokens[i],
        surface_form: surface,
        basic_form: surface,
        pos: "名詞",
        pos_detail_1: "固有名詞",
        pos_detail_2: "人名",
        pos_detail_3: "姓",
        reading,
        pronunciation: toPronunciation(reading),
      };
      i = end;
      break;
    }
  }
  return result;
};

const readPlaces = (tokens: KuromojiToken[]) => {
  const result: KuromojiToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    let surface = "";
    let end = i;
    while (end < tokens.length && HAN.test(tokens[end].surface_form)) {
      surface += tokens[end].surface_form;
      if (Object.hasOwn(jaPlacesMap, surface)) break;
      end++;
    }
    if (end === tokens.length || !Object.hasOwn(jaPlacesMap, surface)) {
      result.push(tokens[i]);
      continue;
    }
    const reading = jaPlacesMap[surface]!;
    const place =
      end === i
        ? tokens[i]
        : {
            ...tokens[i],
            pos: "名詞",
            pos_detail_1: "固有名詞",
            pos_detail_2: "地域",
            pos_detail_3: "一般",
          };
    result.push({
      ...place,
      surface_form: surface,
      basic_form: surface,
      reading,
      pronunciation: toPronunciation(reading),
    });
    i = end;
  }
  return result;
};

const UNIT_READINGS: Record<string, string[]> = {
  市: ["シ"],
  区: ["ク"],
  郡: ["グン"],
  県: ["ケン"],
  府: ["フ"],
  都: ["ト"],
  道: ["ドウ"],
  町: ["マチ", "チョウ"],
  村: ["ムラ", "ソン"],
};

const endsWithUnit = (surface: string) => Object.hasOwn(UNIT_READINGS, surface.at(-1) ?? "");

const MUNICIPALITY_LENGTH = Math.max(...Object.keys(jaMunicipalitiesMap).map(key => key.length));

const findMunicipality = (tokens: KuromojiToken[], start: number) => {
  let found: { end: number; surface: string } | undefined;
  let surface = "";
  for (let end = start; end < tokens.length && HAN.test(tokens[end].surface_form); end++) {
    surface += tokens[end].surface_form;
    if (surface.length > MUNICIPALITY_LENGTH) break;
    const next = tokens[end + 1]?.surface_form ?? "";
    if (
      Object.hasOwn(jaMunicipalitiesMap, surface) &&
      (!HAN.test(next) || tokens[end].surface_form === surface.at(-1))
    ) {
      found = { end, surface };
    }
  }
  return found;
};

const readMunicipalities = (tokens: KuromojiToken[]) => {
  const result: KuromojiToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const previous = tokens[i - 1]?.surface_form ?? "";
    const found =
      HAN.test(previous) && !endsWithUnit(previous) ? undefined : findMunicipality(tokens, i);
    if (!found) {
      result.push(tokens[i]);
      continue;
    }
    const { end, surface } = found;
    const reading = jaMunicipalitiesMap[surface]!;
    const unit = surface.at(-1)!;
    const unitReading = UNIT_READINGS[unit]!.find(
      kana => reading.endsWith(kana) && reading.length > kana.length,
    )!;
    const name = surface.slice(0, -1);
    const nameReading = reading.slice(0, -unitReading.length);
    result.push(
      {
        ...tokens[i],
        surface_form: name,
        basic_form: name,
        pos: "名詞",
        pos_detail_1: "固有名詞",
        pos_detail_2: "地域",
        pos_detail_3: "一般",
        reading: nameReading,
        pronunciation: toPronunciation(nameReading),
      },
      {
        ...tokens[end],
        surface_form: unit,
        basic_form: unit,
        pos: "名詞",
        pos_detail_1: "接尾",
        pos_detail_2: "地域",
        pos_detail_3: "*",
        reading: unitReading,
        pronunciation: toPronunciation(unitReading),
      },
    );
    i = end;
  }
  return result;
};

const readGivenNames = (tokens: KuromojiToken[]) => {
  const result: KuromojiToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    result.push(tokens[i]);
    if (!isPersonName(tokens[i], "姓") || !HAN.test(tokens[i + 1]?.surface_form ?? "")) continue;
    let end = i + 1;
    while (end < tokens.length && HAN.test(tokens[end].surface_form)) end++;
    const given = tokens.slice(i + 1, end);
    const surface = given.map(token => token.surface_form).join("");
    const reading = jaGivenNamesMap[surface];
    if (
      !Object.hasOwn(jaGivenNamesMap, surface) ||
      (given.length === 1 && given[0].reading === reading)
    ) {
      continue;
    }
    result.push({
      ...given[0],
      surface_form: surface,
      basic_form: surface,
      reading,
      pronunciation: toPronunciation(reading),
    });
    i = end - 1;
  }
  return result;
};

const getNodeDictPath = async () => {
  try {
    const { createRequire } = await import(
      /* @vite-ignore */ /* webpackIgnore: true */ "node:module"
    );
    const analyzerPath = createRequire(import.meta.url).resolve("kuroshiro-analyzer-kuromoji");
    return createRequire(analyzerPath)
      .resolve("kuromoji/package.json")
      .replace(/package\.json$/, "dict/");
  } catch {
    return undefined;
  }
};

const load = () => {
  kuroshiroPromise ??= (async () => {
    const { resolveCjsDefault } = await import("helpers/resolveCjsDefault");
    const Kuroshiro = resolveCjsDefault(await import("kuroshiro"));
    const KuromojiAnalyzer = resolveCjsDefault(await import("kuroshiro-analyzer-kuromoji"));
    const { isNode, isDeno, isBun } = await import("browser-or-node");
    const kuroshiro = new Kuroshiro();
    const analyzer = new KuromojiAnalyzer({
      dictPath: isNode || isDeno || isBun ? await getNodeDictPath() : __KUROMOJI_DICT_URL__,
    });
    const parse = analyzer.parse.bind(analyzer);
    analyzer.parse = async (text: string) =>
      joinSokuon(
        lengthenKana(
          readGivenNames(
            readSurnames(
              readPlaces(
                readMunicipalities(readCounters(await addReadings(await parse(text), parse))),
              ),
            ),
          ).map(restoreLongI),
        ),
      );
    await kuroshiro.init(analyzer);
    return { kuroshiro, analyzer };
  })().catch(e => {
    kuroshiroPromise = undefined;
    throw e;
  });
  return kuroshiroPromise;
};

const dropUnmatchedSokuon = (romaji: string) => romaji.replace(/(?<![Nn])'/g, "");

export const getKuroshiro = async () => {
  const { kuroshiro } = await load();
  return {
    convert: async (
      text: string,
      options: { to: "romaji" | "hiragana" },
      tokens?: KuromojiToken[],
    ): Promise<string> => {
      const result: string = tokens
        ? await kuroshiro.convert.call(
            Object.create(kuroshiro, {
              _analyzer: { value: { parse: async () => tokens.map(token => ({ ...token })) } },
            }),
            text,
            options,
          )
        : await kuroshiro.convert(text, options);
      return options.to === "romaji" ? dropUnmatchedSokuon(result) : result;
    },
  };
};

export const getKuromojiAnalyzer = async () => (await load()).analyzer;
