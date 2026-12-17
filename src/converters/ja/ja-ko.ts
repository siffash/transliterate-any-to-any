import { Text } from "types";
import type { KuromojiToken } from "kuroshiro-analyzer-kuromoji";

export const jaKo = async (text: Text) => {
  const { mapText } = await import("helpers/convertText");
  const { default: Hangul } = await import("hangul-js");
  const { normalizeJa } = await import("helpers/normalizeJa");
  const { jaKoMap } = await import("data/ja/ja-ko.map");
  const { wordSplitter } = await import("helpers/wordSplitter");
  const { isUnitAfter } = await import("helpers/jaUnits");

  const sortedKeys = Object.keys(jaKoMap).sort((a, b) => b.length - a.length);
  const jaKoPattern = new RegExp(sortedKeys.join("|"), "g");
  const { getKuroshiro } = await import("helpers/getKuroshiro");

  const kuroshiro = await getKuroshiro();

  const UNITS: Record<string, string> = { 町: "정", 村: "촌", 県: "현", 府: "부", 国: "국" };
  const unitMarks = Object.keys(UNITS);
  const UNIT_MARK = 0xe000;
  const GENERICS: Record<string, [RegExp, string]> = {
    湖: [/(?:こ|みずうみ)$/, "호"],
    湾: [/わん$/, "만"],
    山脈: [/さんみゃく$/, "산맥"],
    山地: [/さんち$/, "산지"],
  };
  const GENERIC = new RegExp(`(?<=\\p{sc=Han})(?:${Object.keys(GENERICS).join("|")})$`, "u");
  const NAME_UNITS = [..."市区町村郡県都府"];
  const JOINED_UNITS: Record<string, string> = {
    市: "し",
    区: "く",
    郡: "ぐん",
    道: "どう",
    都: "と",
  };

  const UNIT_WORDS = new Set([...NAME_UNITS, ...Object.keys(JOINED_UNITS), ...unitMarks]);

  const HIRAGANA = /^\p{sc=Hiragana}+$/u;
  const KANA = /^[\p{scx=Hiragana}\p{scx=Katakana}]+$/u;
  const ENDS_IN_INFIX = /[ーノのが]$/u;
  const PLACE_UNIT = /^[市区町村郡]/u;
  const HAN = /\p{sc=Han}/u;
  const PREDICATES = new Set(["動詞", "形容詞"]);
  const isNoun = (tokens?: KuromojiToken[]) => tokens?.at(-1)?.pos === "名詞";
  const isPronoun = (tokens?: KuromojiToken[]) => tokens?.at(-1)?.pos_detail_1 === "代名詞";
  const isContentWord = (
    word: string,
    tokens: KuromojiToken[] | undefined,
    startsName: boolean,
  ) => {
    const last = tokens?.at(-1);
    if (!last) return !(ENDS_IN_INFIX.test(word) && HAN.test(word));
    return (
      (last.pos === "名詞" && last.pos_detail_1 !== "非自立") ||
      (tokens!.length > 1 && KANA.test(word)) ||
      (startsName &&
        PREDICATES.has(last.pos) &&
        last.pos_detail_1 === "自立" &&
        HIRAGANA.test(word)) ||
      (last.pos === "接頭詞" && HAN.test(word))
    );
  };

  const convert = async (text: string) => {
    const generics: string[] = [];
    const normalized = normalizeJa(text);
    let cursor = 0;
    const spans: { start: number; end: number; tokens?: KuromojiToken[] }[] = [];
    const startsName = () => {
      const [earlier, last] = spans.slice(-2);
      return !earlier || !last || earlier.end !== last.start || isNoun(earlier.tokens);
    };
    const rest = (segment: string) => {
      const at = normalized.indexOf(segment, cursor);
      return at < 0 ? undefined : normalized.slice(at);
    };
    const before = (segment: string) => {
      const at = normalized.indexOf(segment, cursor);
      return at < 0 ? normalized : normalized.slice(0, at);
    };
    const inName = (segment: string) => {
      const after = rest(segment)?.slice(segment.length);
      return NAME_UNITS.some(unit =>
        after === undefined ? normalized.includes(segment + unit) : after.startsWith(unit),
      );
    };
    const beforeUnit = (segment: string) =>
      PLACE_UNIT.test(rest(segment)?.slice(segment.length) ?? "");
    const isJoinedUnit = async (text: string, tokens?: KuromojiToken[]) =>
      !inName(text) &&
      isUnitAfter(text, before(text)) &&
      (Object.hasOwn(UNITS, text) ||
        (Object.hasOwn(JOINED_UNITS, text) &&
          (await kuroshiro.convert(text, { to: "hiragana" }, tokens)) === JOINED_UNITS[text]));
    const joinWords = async (
      previous: string,
      next: string,
      tokens?: KuromojiToken[],
      previousTokens?: KuromojiToken[],
    ) =>
      ((HIRAGANA.test(previous) ||
        (HIRAGANA.test(next) &&
          [...previous].length === 1 &&
          !UNIT_WORDS.has(previous) &&
          !isPronoun(previousTokens))) &&
        beforeUnit(next) &&
        isContentWord(previous, previousTokens, startsName()) &&
        isContentWord(next, tokens, true)) ||
      (isContentWord(previous, previousTokens, startsName()) && isJoinedUnit(next, tokens));
    const read = async (text: string, tokens?: KuromojiToken[]) => {
      if (Object.hasOwn(UNITS, text) && !inName(text))
        return String.fromCharCode(UNIT_MARK + unitMarks.indexOf(text));
      if (Object.hasOwn(JOINED_UNITS, text) && (await isJoinedUnit(text, tokens)))
        return "\uE011" + JOINED_UNITS[text];
      if (Object.hasOwn(GENERICS, text) && !inName(text)) {
        generics.push(GENERICS[text]![1]);
        return "\uE010";
      }
      const reading = await kuroshiro.convert(text, { to: "hiragana" }, tokens);
      const [ending, korean] = GENERICS[text.match(GENERIC)?.[0] ?? ""] ?? [];
      if (!ending || !ending.test(reading) || inName(text)) return reading;
      generics.push(korean!);
      return reading.replace(ending, "\uE010");
    };
    const hiragana = await wordSplitter(
      normalized,
      "ja",
      async (text, _, tokens) => {
        const reading = await read(text, tokens);
        const at = normalized.indexOf(text, cursor);
        if (at >= 0) {
          spans.push({ start: at, end: at + text.length, tokens });
          cursor = at + text.length;
        }
        return reading;
      },
      undefined,
      undefined,
      joinWords,
    );
    const short = hiragana
      .replace(/\p{sc=Han}/gu, "")
      .replace(
        /([おこごそぞとどのほぼぽもよろをょオコゴソゾトドノホボポモヨロヲョ])[うおウオ](?!(?<=[のノ][うウ])[えエ])/g,
        "$1",
      )
      .replace(/([うくぐすずつづぬふぶぷむゆるゅウクグスズツヅヌフブプムユルュ])[うウ]/g, "$1");
    let jamo = short.replace(jaKoPattern, match => jaKoMap[match]);
    jamo = jamo
      .replace(/(^|[^ㄱ-ㅣ])ㅋ/g, "$1ㄱ")
      .replace(/(^|[^ㄱ-ㅣ])ㅌ/g, "$1ㄷ")
      .replace(/(^|[^ㄱ-ㅣ])ㅊ/g, "$1ㅈ")
      .replace(/([ㅈㅊ])ㅑ/g, "$1ㅏ")
      .replace(/([ㅈㅊ])ㅠ/g, "$1ㅜ")
      .replace(/([ㅈㅊ])ㅛ/g, "$1ㅗ")
      .replace(/([ㄴㅅ])\1(?![ㅏ-ㅣ])/g, "$1");
    return Hangul.assemble(jamo.split(""))
      .replace(/[\uE000-\uE004]/g, mark => UNITS[unitMarks[mark.charCodeAt(0) - UNIT_MARK]!]!)
      .replace(/ ?\uE010/g, () => generics.shift()!)
      .replace(/\uE011/g, "");
  };

  return mapText(text, convert);
};
