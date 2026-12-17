import { Language } from "types";
import { languages } from "helpers/constants";
import { FA_ORDINALS } from "data/fa/fa-ordinals";
import { UR_ORDINALS } from "data/ur/ur-ordinals";
import { HI_ORDINALS } from "data/hi/hi-ordinals";
import { BN_ORDINALS } from "data/bn/bn-ordinals";

export type RegnalParts = {
  pieces: string[];
  numerals: number[];
  gaps: string[];
  spaces: string[];
  prefixed: boolean[];
};

type Format = (n: number) => string;
type Style = { after: Format; before: Format; attach?: boolean };

const MAX = 39;
const BEFORE = "(?=\\S)(?<=[\\p{L}\\p{M}][^\\S\\n]+)";
const ATTACHED_BEFORE = "(?=\\S)(?<=[\\p{L}\\p{M}][^\\S\\n]*)";
const KATAKANA_BEFORE = "(?<=\\p{scx=Katakana}[^\\S\\n]*)";
const HYPHENATED_BEFORE = "(?=\\S)(?<=[\\p{L}\\p{M}](?:[^\\S\\n]+|-))";
const AFTER = "(?![\\p{L}\\p{M}\\p{N}’'\\-‐])";
const BOUNDARY = "(?<![\\p{L}\\p{M}\\p{N}’'\\-‐])";
const WORD_AHEAD = "(?=[^\\S\\n]+\\p{L})";
const CAPITAL_AHEAD = "(?=[^\\S\\n]+\\p{Lu})";
const KERAIA = "[\\u0374\\u0384\\u02B9’']";
const GREEK_NUMERAL = "(?=[ΙΚΛΑΒΓΔΕϚΖΗΘΣ])[ΙΚΛ]?(?:ΣΤ|[ΑΒΓΔΕϚΖΗΘ])?";
const CONJUNCTION_KAI = "(?!Κ[’'][^\\S\\n]*\\p{L})";
const WORD_NEXT = /[^\S\n]+\p{L}/uy;
const CAPITAL_NEXT = /[^\S\n]+\p{Lu}/uy;
const SPACE = /\s/u;
const CAPITAL = /[\p{Lu}\p{Lt}]/u;

const LATIN_ROMAN = "(?=[IVX])X{0,3}(?:IX|IV|V?I{0,3})";
const CYRILLIC_ROMAN = "[XХ]{0,3}(?:[IІ][XХ]|[IІ]V|V?[IІ]{0,3})";
const LOOKALIKE_ROMAN = `(?=[IVX]|[ІХ][IVXІХ])${CYRILLIC_ROMAN}`;
const LONE_I_ROMAN = `(?=[IVXІ]|Х[IVXІХ])${CYRILLIC_ROMAN}`;

const romanSource = (from: Language, lone = from === "uk" || from === "kk") => {
  if (languages[from].script !== "Cyrl") return LATIN_ROMAN;
  return lone ? LONE_I_ROMAN : LOOKALIKE_ROMAN;
};

const DOTTED_ROMAN = new Set<Language>(["de", "cs", "sk", "sl", "hr", "lb"]);
const DOTTED_DIGITS = new Set<Language>(["da", "is"]);
const DOTTED_PREFIX = new Set<Language>(["hu", "tr"]);
const PREFIX_SOURCES = new Set<Language>(["hu", "tr", "az", "kk"]);

const ROMAN_VALUES: Record<string, number> = { I: 1, V: 5, X: 10 };

const DIGIT_SETS = [
  "\uFF10\uFF11\uFF12\uFF13\uFF14\uFF15\uFF16\uFF17\uFF18\uFF19",
  "\u0E50\u0E51\u0E52\u0E53\u0E54\u0E55\u0E56\u0E57\u0E58\u0E59",
  "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669",
];
const DIGIT_FOLDS: Record<string, string> = Object.fromEntries(
  DIGIT_SETS.flatMap(set => [...set].map((digit, value) => [digit, `${value}`])),
);
const PERSIAN_FOLDS = { ...DIGIT_FOLDS, ي: "\u06CC", ى: "\u06CC", ك: "\u06A9" };
const FOLDS: Partial<Record<Language, Record<string, string>>> = {
  fa: PERSIAN_FOLDS,
  ur: { ...PERSIAN_FOLDS, ه: "\u06C1", ة: "\u06C1", ھ: "\u06C1" },
};

const foldForMatching = (text: string, from: Language) => {
  const folds = FOLDS[from] ?? DIGIT_FOLDS;
  return Array.from(text, char => folds[char] ?? char).join("");
};

const ORDINAL_SEPARATORS = /[\u200C\s]+/gu;
const ORDINAL_JOINS = /[\u200C\s]+(و(?=\S))?/gu;
const ORDINAL_JOIN = "(?:\\u200C|[^\\S\\n])*";

const fromRoman = (roman: string) => {
  const digits = [...roman.replace(/І/g, "I").replace(/Х/g, "X")].map(c => ROMAN_VALUES[c]!);
  return digits.reduce((sum, d, i) => sum + (d < (digits[i + 1] ?? 0) ? -d : d), 0);
};

const GREEK_UNITS = ["", "Α", "Β", "Γ", "Δ", "Ε", "ΣΤ", "Ζ", "Η", "Θ"];
const STIGMA = /Ϛ/g;
const GREEK_TENS = ["", "Ι", "Κ", "Λ"];

const fromGreek = (greek: string) => {
  const tens = GREEK_TENS.indexOf(greek[0]!);
  const rest = (tens > 0 ? greek.slice(1) : greek).replace(STIGMA, "ΣΤ");
  return Math.max(tens, 0) * 10 + Math.max(GREEK_UNITS.indexOf(rest), 0);
};

const toRoman = (n: number) =>
  "X".repeat(Math.floor(n / 10)) +
  ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][n % 10]!;

const toGreek = (n: number) => `${GREEK_TENS[Math.floor(n / 10)]}${GREEK_UNITS[n % 10]}΄`;

const CHINESE_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

const CHINESE_NUMERAL =
  "(?<![一二三四五六七八九十])(?=[一二三四五六七八九十])(?:[二三]?十)?[一二三四五六七八九]?";

const fromChinese = (numeral: string) => {
  const ten = numeral.indexOf("十");
  const units = CHINESE_DIGITS.indexOf(numeral.slice(ten + 1));
  if (ten < 0) return units;
  return (CHINESE_DIGITS.indexOf(numeral.slice(0, ten)) || 1) * 10 + units;
};

const toChinese = (n: number) => {
  const tens = Math.floor(n / 10);
  const units = CHINESE_DIGITS[n % 10]!;
  if (!tens) return units;
  return `${tens > 1 ? CHINESE_DIGITS[tens] : ""}十${units}`;
};

const fixed = (format: Format): Style => ({ after: format, before: format });
const placed = (after: Format, attach?: boolean): Style => ({ after, before: toRoman, attach });

const plain = fixed(toRoman);
const romanDot = fixed(n => `${toRoman(n)}.`);
const digitsDot = fixed(n => `${n}.`);
const prefixDot: Style = { after: toRoman, before: n => `${toRoman(n)}.` };

const STYLES: Partial<Record<Language, Style>> = {
  de: romanDot,
  cs: romanDot,
  sk: romanDot,
  sl: romanDot,
  hr: romanDot,
  lb: romanDot,
  da: digitsDot,
  is: digitsDot,
  hu: prefixDot,
  tr: prefixDot,
  el: fixed(toGreek),
  zh: placed(n => `${toChinese(n)}世`, true),
  ja: placed(n => `${n}世`, true),
  ko: placed(n => `${n}세`),
  th: placed(n => `ที่ ${n}`, true),
  he: placed(n => `ה-${n}`),
  ar: placed(n => `الـ${n}`),
  fa: placed(n => FA_ORDINALS[n - 1]!),
  ur: placed(n => UR_ORDINALS[n - 1]!),
  hi: placed(n => HI_ORDINALS[n - 1]!),
  bn: fixed(n => BN_ORDINALS[n - 1]!),
};

type Reading = { pattern: string; value: (numeral: string) => number; attached?: boolean };

const DIGITS = "(?<native>[1-9]|[1-3][0-9])";

const ordinals = (words: string[], aliases: Record<string, number> = {}): Reading => {
  const compact = (word: string) => word.replace(ORDINAL_SEPARATORS, "");
  const values = new Map(words.map((word, i) => [compact(word), i + 1]));
  Object.entries(aliases).forEach(([word, value]) => values.set(word, value));
  const flexible = (word: string) =>
    word.replace(ORDINAL_JOINS, (_, and) =>
      and ? `${ORDINAL_JOIN}و${ORDINAL_JOIN}` : ORDINAL_JOIN,
    );
  return {
    pattern: `(?<native>${[...words, ...Object.keys(aliases)].map(flexible).join("|")})`,
    value: numeral => values.get(compact(numeral)) ?? 0,
  };
};

const TH_COUNTED_NOUNS = ["เลข", "หมู่", "วัน", "ครั้ง", "ปี", "ชั้น", "ห้อง"];

const READINGS: Partial<Record<Language, Reading>> = {
  zh: { pattern: `(?<native>${CHINESE_NUMERAL})世`, value: fromChinese, attached: true },
  ja: {
    pattern: `(?<native>[1-9]|[1-3][0-9]|${KATAKANA_BEFORE}${CHINESE_NUMERAL})世`,
    value: numeral => Number(numeral) || fromChinese(numeral),
    attached: true,
  },
  ko: { pattern: `${DIGITS}세`, value: Number, attached: true },
  th: {
    pattern: `(?<!${TH_COUNTED_NOUNS.join("|")})ที่[^\\S\\n]*${DIGITS}`,
    value: Number,
    attached: true,
  },
  he: { pattern: `ה-?${DIGITS}`, value: Number },
  ar: { pattern: `ال[^\\S\\n]?${DIGITS}`, value: Number },
  fa: ordinals(FA_ORDINALS, { اول: 1 }),
  ur: ordinals(UR_ORDINALS),
  hi: ordinals(HI_ORDINALS),
  bn: ordinals(BN_ORDINALS),
};

const numeralPattern = (from: Language) => {
  const roman = romanSource(from);
  const dotted = DOTTED_ROMAN.has(from) || DOTTED_PREFIX.has(from);
  const initial = dotted ? "" : "(?![IVXІ]\\.[^\\S\\n]*\\p{L})";
  const conjunction = from === "uk" ? "(?!І[^\\S\\n]+\\p{L})" : "";
  const alternatives = [`${conjunction}${initial}(?<roman>${roman})${dotted ? "\\.?" : ""}`];
  if (from === "ro") alternatives.unshift(`(?:al|a)[^\\S\\n]+(?<ro>${roman})-(?:lea|a)`);
  if (from === "el") alternatives.push(`${CONJUNCTION_KAI}(?<greek>${GREEK_NUMERAL})${KERAIA}`);
  if (DOTTED_DIGITS.has(from)) alternatives.push("(?<digits>[1-9]|[1-3][0-9])\\.");
  const before = from === "fr" ? HYPHENATED_BEFORE : BEFORE;
  const reading = READINGS[from];
  const native = reading
    ? `|${reading.attached ? ATTACHED_BEFORE : BEFORE}(?:${reading.pattern})${AFTER}`
    : "";
  const after = `${before}(?:${alternatives.join("|")})${AFTER}${native}`;
  const prefixes: string[] = [];
  if (PREFIX_SOURCES.has(from))
    prefixes.push(`(?<prefix>${roman})${DOTTED_PREFIX.has(from) ? "\\.?" : ""}${WORD_AHEAD}`);
  else if (languages[from].script !== "Latn")
    prefixes.push(`(?<prefix>${romanSource(from, false)})${WORD_AHEAD}`);
  if (from === "el")
    prefixes.push(`${CONJUNCTION_KAI}(?<greekPrefix>${GREEK_NUMERAL})${KERAIA}${CAPITAL_AHEAD}`);
  if (!prefixes.length) return new RegExp(after, "gu");
  return new RegExp(`${after}|${BOUNDARY}(?:${prefixes.join("|")})`, "gu");
};

const patterns = new Map<Language, RegExp>();

const getNumeralPattern = (from: Language) => {
  let pattern = patterns.get(from);
  if (!pattern) patterns.set(from, (pattern = numeralPattern(from)));
  return pattern;
};

const hasLowercase = (text: string) => /[\p{Ll}\p{Lo}]/u.test(text);

const previousWord = (text: string, index: number) => {
  let end = index;
  while (end > 0 && SPACE.test(text[end - 1]!)) end--;
  let start = end;
  while (start > 0 && !SPACE.test(text[start - 1]!)) start--;
  return text.slice(start, end);
};

const isPrefixed = (text: string, match: RegExpExecArray, from: Language) => {
  const { prefix, greekPrefix, greek } = match.groups!;
  if (prefix || greekPrefix) return true;
  if (!PREFIX_SOURCES.has(from) && !greek) return false;
  const next = greek ? CAPITAL_NEXT : WORD_NEXT;
  next.lastIndex = match.index + match[0].length;
  if (!next.test(text)) return false;
  if (DOTTED_PREFIX.has(from) && match[0].endsWith(".")) return true;
  return !CAPITAL.test(previousWord(text, match.index));
};

export const splitRegnalNumerals = (item: string, from: Language): RegnalParts => {
  const none = { pieces: [item], numerals: [], gaps: [], spaces: [], prefixed: [] };
  if (!hasLowercase(item)) return none;
  const pieces: string[] = [];
  const numerals: number[] = [];
  const gaps: string[] = [];
  const spaces: string[] = [];
  const prefixed: boolean[] = [];
  let cursor = 0;
  for (const m of foldForMatching(item, from).matchAll(getNumeralPattern(from))) {
    const { roman, ro, greek, greekPrefix, digits, prefix, native } = m.groups!;
    const letters = greek ?? greekPrefix;
    const value = native
      ? READINGS[from]!.value(native)
      : letters
        ? fromGreek(letters)
        : digits
          ? Number(digits)
          : fromRoman((roman ?? ro ?? prefix)!);
    if (value < 1 || value > MAX) continue;
    const hyphen = item[m.index - 1] === "-";
    const head = item.slice(cursor, hyphen ? m.index - 1 : m.index);
    const piece = head.trimEnd();
    pieces.push(piece);
    const space = head.slice(piece.length);
    spaces.push(hyphen || (native && !space) ? " " : space);
    numerals.push(value);
    prefixed.push(isPrefixed(item, m, from));
    cursor = m.index + m[0].length;
  }
  if (!numerals.length) return none;
  pieces.push(item.slice(cursor));
  for (let i = 1; i < pieces.length; i++) {
    const trimmed = pieces[i]!.trimStart();
    gaps.push(pieces[i]!.slice(0, pieces[i]!.length - trimmed.length));
    pieces[i] = trimmed;
  }
  return { pieces, numerals, gaps, spaces, prefixed };
};

export const splitRegnalItems = (items: string[], from: Language) => {
  const parts = items.map(item => splitRegnalNumerals(item, from));
  const names = parts.flatMap(({ pieces, numerals }) =>
    numerals.length ? pieces.filter(piece => piece.trim()) : pieces,
  );
  return { parts, names };
};

const LATIN_NUMERAL = new RegExp(
  `${BEFORE}${LATIN_ROMAN}${AFTER}|${BOUNDARY}${LATIN_ROMAN}${WORD_AHEAD}`,
  "gu",
);

export const stripRegnalNumerals = (text: string) =>
  hasLowercase(text) ? text.replace(LATIN_NUMERAL, "") : text;

export const joinRegnalNumerals = (converted: string[], parts: RegnalParts, to: Language) => {
  const style = STYLES[to] ?? plain;
  const { numerals, gaps, spaces, prefixed } = parts;
  let out = "";
  let previous = "";
  converted.forEach((piece, i) => {
    let text = piece;
    if (i) {
      if (previous.endsWith(".") && !gaps[i - 1] && text.startsWith(".")) text = text.slice(1);
      out += gaps[i - 1];
    }
    out += text;
    if (i === numerals.length) return;
    const before = prefixed[i]!;
    previous = before ? style.before(numerals[i]!) : style.after(numerals[i]!);
    out += `${before || !style.attach ? spaces[i] : ""}${previous}`;
  });
  return out;
};
