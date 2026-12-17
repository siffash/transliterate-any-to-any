import type { KuromojiToken } from "kuroshiro-analyzer-kuromoji";
import { Segmenter } from "intl-segmenter";
import { Language } from "types";
import { languages } from "helpers/constants";
import { toHalfwidth } from "helpers/toHalfwidth";
import { isJaCounter } from "helpers/jaUnits";

type Kind = "word" | "open" | "close" | "separator" | "inline";

const PUNCTUATION: Record<string, [replacement: string, kind: Kind]> = {
  "。": [".", "close"],
  "｡": [".", "close"],
  "、": [",", "close"],
  "､": [",", "close"],
  "،": [",", "close"],
  "؛": [";", "close"],
  "؟": ["?", "close"],
  "۔": [".", "close"],
  "「": ['"', "open"],
  "」": ['"', "close"],
  "『": ['"', "open"],
  "』": ['"', "close"],
  "《": ['"', "open"],
  "》": ['"', "close"],
  "〈": ['"', "open"],
  "〉": ['"', "close"],
  "【": ["[", "open"],
  "】": ["]", "close"],
  "〔": ["[", "open"],
  "〕": ["]", "close"],
  "〜": ["~", "inline"],
  "・": ["", "separator"],
  "·": ["", "separator"],
  "​": ["", "separator"],
};

type Segment = {
  segment: string;
  isWordLike?: boolean;
  surname?: boolean;
  tokens?: KuromojiToken[];
};

const joinThaiWords = (segments: Segment[]): Segment[] => {
  const result: Segment[] = [];
  for (const { segment, isWordLike } of segments) {
    const previous = result[result.length - 1];
    if (isWordLike && previous?.isWordLike) previous.segment += segment;
    else result.push({ segment, isWordLike });
  }
  return result;
};

type WordSegmenter = (text: string) => Promise<Segment[]> | Segment[];

const getIntlSegmenter = (language: Language): WordSegmenter => {
  const segmenter = new Segmenter(language, { granularity: "word" });
  return text => Array.from(segmenter.segment(text));
};

let warnedChineseFallback = false;

const getChineseSegmenter = async (): Promise<WordSegmenter> => {
  const fallback = getIntlSegmenter("zh");
  const warn = (e: unknown) => {
    if (warnedChineseFallback) return;
    warnedChineseFallback = true;
    console.warn(
      "transliterate-any-to-any: Chinese word segmentation (jieba-wasm) failed, so Intl.Segmenter splits Chinese into words instead",
      e,
    );
  };
  if (typeof WebAssembly === "undefined") {
    warn(new Error("WebAssembly is not available"));
    return fallback;
  }
  try {
    const segment = await (await import("helpers/segmentChinese")).loadChineseSegmenter();
    return text => {
      try {
        return segment(text);
      } catch (e) {
        warn(e);
        return fallback(text);
      }
    };
  } catch (e) {
    warn(e);
    return fallback;
  }
};

const getWordSegmenter = async (language: Language): Promise<WordSegmenter> => {
  if (language === "zh") return getChineseSegmenter();
  if (language === "ja") return (await import("helpers/segmentJapanese")).segmentJapanese;
  return getIntlSegmenter(language);
};

const needsSpace = (prev: Kind | undefined, next: Kind) =>
  (next === "word" || next === "open") &&
  (prev === "word" || prev === "close" || prev === "separator");

const SPACED_NUMBER_LANGUAGES = new Set<Language>(["ja", "ko", "zh"]);
const STARTS_WITH_DIGIT = /^\p{Nd}/u;
const ENDS_WITH_DIGIT = /\p{Nd}$/u;
const ENDS_WITH_LETTER = /[\p{L}\p{M}\p{Sk}]$/u;

const spaceNumber = (language: Language, text: string, before: string, wordAfter: boolean) => {
  if (!SPACED_NUMBER_LANGUAGES.has(language)) return text;
  const spaced = STARTS_WITH_DIGIT.test(text) && ENDS_WITH_LETTER.test(before) ? ` ${text}` : text;
  return language === "zh" && wordAfter && ENDS_WITH_DIGIT.test(text) ? `${spaced} ` : spaced;
};

const isCounter = (language: Language, word: string, tokens?: KuromojiToken[]) =>
  language === "ko" || (language === "ja" && isJaCounter(word, tokens));

export const wordSplitter = async (
  input: string,
  language: Language,
  fn?: (
    word: string,
    givenName: boolean,
    tokens?: KuromojiToken[],
    counter?: boolean,
  ) => string | Promise<string>,
  skipSegmenter?: boolean,
  joinNames?: boolean,
  joinWords?: (
    previous: string,
    next: string,
    tokens?: KuromojiToken[],
    previousTokens?: KuromojiToken[],
  ) => boolean | Promise<boolean>,
): Promise<string> => {
  if (language === "ko") input = (await import("helpers/normalizeKo")).joinSpacedNames(input);
  const { regex } = languages[language];
  const re = new RegExp(`[${regex}\\p{L}${language === "ja" ? "\\p{Nd}" : ""}]+`, "gu");
  const segment = skipSegmenter ? undefined : await getWordSegmenter(language);
  const parts: string[] = [];
  let cursor = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(input)) !== null) {
    let numberBefore = false;
    if (m.index > cursor) {
      const wordAfter = PUNCTUATION[input[m.index]]?.[1] !== "close";
      const between = toHalfwidth(input.slice(cursor, m.index), cursor > 0, wordAfter);
      parts.push(spaceNumber(language, between, parts.at(-1) ?? "", true));
      numberBefore = ENDS_WITH_DIGIT.test(between);
    }

    let segments = segment ? await segment(m[0]) : [{ segment: m[0], isWordLike: true }];
    if (language === "th") segments = joinThaiWords(segments);

    let prev: Kind | undefined;
    let prevWord = "";
    let prevTokens: KuromojiToken[] | undefined;
    let afterSurname = false;
    const push = async (kind: Kind, text: string, tokens?: KuromojiToken[]) => {
      if (kind === "close" && /^[,.;?]$/.test(text) && parts.length) {
        parts[parts.length - 1] = parts[parts.length - 1]!.replace(/\s+$/, "");
      }
      const joined =
        joinWords &&
        !afterSurname &&
        kind === "word" &&
        prev === "word" &&
        (await joinWords(prevWord, text, tokens, prevTokens));
      if (needsSpace(prev, kind) && !(joinNames && afterSurname && kind === "word") && !joined) {
        parts.push(" ");
      }
      const afterNumber =
        prev === undefined ? numberBefore : prev === "inline" && ENDS_WITH_DIGIT.test(prevWord);
      const counter = kind === "word" && afterNumber && isCounter(language, text, tokens);
      if (language === "ja" && kind === "word" && afterNumber && !counter) parts.push(" ");
      if (
        language === "ja" &&
        kind === "inline" &&
        STARTS_WITH_DIGIT.test(text) &&
        (prev === "word" || prev === "close")
      ) {
        parts.push(" ");
      }
      parts.push(kind === "word" && fn ? await fn(text, afterSurname, tokens, counter) : text);
      prev = kind;
      prevWord = text;
      prevTokens = tokens;
    };

    for (const { segment, isWordLike, surname, tokens } of segments) {
      if (isWordLike) {
        await push("word", segment, tokens);
        afterSurname = Boolean(surname);
      } else {
        for (const char of segment) {
          const [replacement, kind] = PUNCTUATION[char] ?? [
            toHalfwidth(char, false, false),
            "inline",
          ];
          await push(kind, replacement);
        }
      }
    }

    cursor = re.lastIndex;
  }

  if (cursor < input.length) {
    const rest = toHalfwidth(input.slice(cursor), cursor > 0, false);
    parts.push(spaceNumber(language, rest, parts.at(-1) ?? "", false));
  }

  return parts.join("").replace(/ {2,}/g, " ");
};
