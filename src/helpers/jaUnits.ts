import type { KuromojiToken } from "kuroshiro-analyzer-kuromoji";

const UNITS = new Set(["区", "郡", "県", "都", "府", "丁目"]);
const DROPPED_UNITS = new Set(["市", "町", "村"]);
const UNIT_AFTER: Record<string, string> = { 都: "東京" };
const UNIT = "";
const DROPPED_UNIT = "";
const NUMBER_PREFIX = "\uE007";
const ORDINAL_PREFIXES = new Set("第");

const PREFIXED = new RegExp(`${NUMBER_PREFIX} (?=\\p{N})`, "gu");
const JOINED = new RegExp(`(?:(?<=\\p{L}) |(?<=\\p{N}))${UNIT}(\\p{L})`, "gu");
const DROPPED = new RegExp(`(?<=[\\p{L}\\p{M}]) ${DROPPED_UNIT}[\\p{L}\\p{M}]*`, "gu");

export const isJaUnit = (segment: string) => UNITS.has(segment) || DROPPED_UNITS.has(segment);

export const isUnitAfter = (segment: string, previous: string) =>
  !Object.hasOwn(UNIT_AFTER, segment) || previous.endsWith(UNIT_AFTER[segment]!);

export const isJaCounter = (segment: string, tokens?: KuromojiToken[]) =>
  tokens?.[0]?.pos_detail_1 === "接尾" || /^\p{sc=Han}$/u.test(segment);

const UNIT_BREAKERS = new Set(["助詞", "助動詞", "連体詞"]);
const PREDICATES = new Set(["動詞", "形容詞"]);

type JaWord = { segment: string; tokens?: KuromojiToken[] };

const namesUnit = (previous?: JaWord, earlier?: JaWord) => {
  const last = previous?.tokens?.at(-1);
  if (
    !last ||
    (previous!.tokens!.length > 1 &&
      /^[\p{scx=Hiragana}\p{scx=Katakana}]+$/u.test(previous!.segment))
  )
    return true;
  if (UNIT_BREAKERS.has(last.pos) || last.pos_detail_1 === "非自立") return false;
  if (!PREDICATES.has(last.pos)) return true;
  return (
    /^\p{scx=Hiragana}+$/u.test(previous!.segment) &&
    (earlier?.tokens?.at(-1)?.pos ?? "名詞") === "名詞"
  );
};

export const jaUnitMarker = ({ units, counters }: { units: boolean; counters: boolean }) => {
  let earlier: JaWord | undefined;
  let previous: JaWord | undefined;
  return (segment: string, converted: string, tokens?: KuromojiToken[], counter = false) => {
    const unit =
      units && UNITS.has(segment) && isUnitAfter(segment, previous?.segment ?? "") ? UNIT : "";
    const counted = counters && counter && !unit ? UNIT : "";
    const prefix =
      counters && ORDINAL_PREFIXES.has(tokens?.at(-1)?.surface_form ?? "") ? NUMBER_PREFIX : "";
    const dropped = DROPPED_UNITS.has(segment) && namesUnit(previous, earlier) ? DROPPED_UNIT : "";
    earlier = previous;
    previous = { segment, tokens };
    return dropped + unit + counted + converted + prefix;
  };
};

export const dropJaUnits = (text: string) => text.replace(DROPPED, "").replaceAll(DROPPED_UNIT, "");

export const joinJaUnits = (text: string) =>
  text
    .replace(PREFIXED, "-")
    .replaceAll(NUMBER_PREFIX, "")
    .replace(JOINED, (_, letter: string) => `-${letter.toLowerCase()}`)
    .replaceAll(UNIT, "");
