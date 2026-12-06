import { languages } from "helpers/constants";
import { matchesAlphabet } from "helpers/matchesAlphabet";
import { toHalfwidth } from "helpers/toHalfwidth";
import { Language, Text } from "types";

export const normalizeInput = <T extends Text>(text: T, from: Language): T => {
  const { script } = languages[from];
  const normalize = (s: string) => {
    const normalized = s
      .replace(/['‘`´ʼʻ′＇]/g, "’")
      .replace(/(?=\p{Script=Latin})[\p{Lm}\p{Lo}]/gu, letter =>
        script === "Latn" ? letter.normalize("NFKC") : letter,
      )
      .normalize("NFD")
      .replace(/[аеиоуыэюяъієәөұү]\p{M}*[\u0300\u0301]\p{M}*/giu, vowel => {
        const composed = vowel.normalize("NFC").replace(/[\u0300\u0301]/g, "");
        return script !== "Cyrl"
          ? vowel
          : matchesAlphabet(from, composed)
            ? composed
            : vowel.replace(/[\u0300\u0301]/g, "");
      })
      .replace(/(?<=[ij]\p{M}*|\u0307)\u0307/gu, "")
      .normalize("NFC")
      .replace(/\u0640|\p{Variation_Selector}|[\u200B\u2060\uFEFF\u00AD]/gu, "")
      .replace(/(?<![\p{L}\p{M}])[\u200C\u200D]+|[\u200C\u200D]+(?![\p{L}\p{M}])/gu, "")
      .replace(/(?<=\p{Script=Arabic}\p{M}*)\u200D(?=\p{Script=Arabic})/gu, "")
      .replace(/[\u200C\u200D]/g, joiner =>
        script !== "Arab" || from === "ar"
          ? ""
          : joiner === "\u200C" && from === "ur"
            ? " "
            : joiner,
      )
      .replace(
        /[\u05BE\u30A0\u2010\u2011]|(?<=\p{scx=Katakana})[=＝](?=\p{scx=Katakana})|(?<![\p{scx=Kana}\p{scx=Hira}])－/gu,
        "-",
      );
    return script === "Latn" ? toHalfwidth(normalized, false, false) : normalized;
  };

  return (Array.isArray(text) ? text.map(normalize) : normalize(text)) as T;
};
