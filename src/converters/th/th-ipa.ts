import { Text } from "types";

export const thaiReader = async () => {
  const { romanizeDetailed } = await import("@pcampus/thai-romanization");
  const { RBT } = await import("helpers/rbt");
  const { thIpaRules } = await import("data/th/th-ipa.rules");
  const {
    ipaToRtgs,
    rtgsSkeleton,
    rtgsToIpa,
    isThaiSyllabic,
    rtgsConsonantCount,
    ipaConsonantCount,
    insertImplicitVowels,
  } = await import("helpers/thaiIpa");
  const { segmentThai } = await import("helpers/segmentThai");
  const { thLinkingMap, thLinkingOnlyBefore, thLinkingNotBefore } =
    await import("data/th/th-linking.map");

  const transliterator = RBT.fromRules(thIpaRules);
  const linkingForms = Object.keys(thLinkingMap).sort((a, b) => b.length - a.length);
  const LINKING = new RegExp(
    `(?<=^|[ะ-ู็-๎])(?:${linkingForms.join("|")})(?=[เแโใไา]|[ก-ฮ](?![ิุ]?์|$))`,
    "gu",
  );
  const SAME_SOUND = ["ชฉฌ", "พภผ", "ฐฑฒถทธ", "ตฏ", "ษศสซ", "นณ", "ลฬ", "ขคฆ", "ยญ", "ปฎ"];
  const CLUSTERS: [RegExp, RegExp][] = [[/ษ$/u, /^[ตฏฐ]/u]];
  const OWN_VOWEL = /^[ก-ฮ][ะ-ู็-๎]/u;
  const LONG_LINKING = /[^ก-ฮ][ก-ฮ]{2}$|[ก-ฮ]{3}$/u;
  const CODA_ONLY = /^[ก-ฮ](?:[ก-ฮ][ิุ]?์)?$/u;
  const sameSound = (a: string, b: string) =>
    a === b || SAME_SOUND.some(group => group.includes(a) && group.includes(b));
  const links = (form: string, index: number, next: string) =>
    (index === 0 || OWN_VOWEL.test(form)) &&
    (!next.startsWith("า") || (LONG_LINKING.test(form) && !CODA_ONLY.test(next.slice(1)))) &&
    !sameSound(form.at(-1)!, next[0] ?? "") &&
    !CLUSTERS.some(([final, onset]) => final.test(form) && onset.test(next)) &&
    (!Object.hasOwn(thLinkingOnlyBefore, form) || next.startsWith(thLinkingOnlyBefore[form]!)) &&
    !(Object.hasOwn(thLinkingNotBefore, form) && next.startsWith(thLinkingNotBefore[form]!));
  const DICTIONARY_SPELLING = /[vqxz]|[bdg]h/;
  const PALI_SHORT_A = /(?<![เ-ไ]|ฺ)([ก-ฮ])(?=(?!ห)[ก-ฮ]ฺ)/gu;
  const PALI_INHERENT_A = /(?<![เ-ไะ-ู็-๎ฺ])([ก-ฮ])(?![ะ-ู็-๎ฺ]|$)/gu;
  const PALI_CODA = /(?<=[ก-ฮ]ฺ)(?<!หฺ)(?![รลว])/u;
  const findLinking = (word: string) =>
    [...word.matchAll(LINKING)].find(match =>
      links(match[0], match.index, word.slice(match.index + match[0].length)),
    );

  const readPiece = (word: string): { ipa: string; rtgs: string } => {
    const ipa = transliterator.transliterate(word);
    const { text, confidence, segments } = romanizeDetailed(word, { separator: "-" });
    const rtgs = text.replace(/-/g, "");
    if (!isThaiSyllabic(ipa) && segments.some(segment => /^[ะ-ู]+$/u.test(segment.thai))) {
      const reading = insertImplicitVowels(ipa);
      return { ipa: reading, rtgs: ipaToRtgs(reading) };
    }
    const agrees = (reading: string) => rtgsSkeleton(ipaToRtgs(reading)) === rtgsSkeleton(rtgs);
    if (/[๐-๙]/.test(word) || (agrees(ipa) && isThaiSyllabic(ipa))) {
      return { ipa, rtgs };
    }
    if (agrees(ipa)) {
      const reading = insertImplicitVowels(ipa, true);
      return { ipa: reading, rtgs: ipaToRtgs(reading) };
    }
    if (!isThaiSyllabic(ipa)) {
      const repaired = [insertImplicitVowels(ipa), insertImplicitVowels(ipa, true)].find(agrees);
      if (repaired) {
        return { ipa: repaired, rtgs };
      }
    }
    if (DICTIONARY_SPELLING.test(rtgs)) {
      return { ipa, rtgs };
    }
    if (rtgsConsonantCount(rtgs) < ipaConsonantCount(ipa)) {
      const reading = isThaiSyllabic(ipa) ? ipa : insertImplicitVowels(ipa, true);
      return { ipa: reading, rtgs: ipaToRtgs(reading) };
    }
    if (confidence === "high" || !isThaiSyllabic(ipa)) {
      return { ipa: rtgsToIpa(text), rtgs };
    }
    return { ipa, rtgs: ipaToRtgs(ipa) };
  };

  const link = (piece: string, { ipa, rtgs }: { ipa: string; rtgs: string }) => {
    if (/[ิีุู]ร$/u.test(piece) && /n$/.test(rtgs)) {
      return { ipa: ipa.replace(/n$/, "ra"), rtgs: rtgs.replace(/n$/, "ra") };
    }
    if (/ทธ$/u.test(piece) && /t$/.test(rtgs)) {
      return { ipa: ipa.replace(/t̚$/, "t̚tʰa"), rtgs: rtgs.replace(/t$/, "ttha") };
    }
    return { ipa, rtgs };
  };

  const readAt = (pieces: string[], i: number) => {
    const reading = readPiece(pieces[i]);
    if (i === 0 && /^[ก-ฮ]$/u.test(pieces[i]) && !/[aeiouɛɤɯɔ]/.test(reading.ipa)) {
      return { ipa: reading.ipa + "a", rtgs: ipaToRtgs(reading.ipa + "a") };
    }
    if (i > 0 && pieces[i] === "ทร" && pieces[i - 1].endsWith("า")) {
      return { ipa: "tʰɔːn", rtgs: "thon" };
    }
    return reading;
  };

  const read = (word: string): { ipa: string; rtgs: string } => {
    if (word.includes("ฺ")) {
      const readings = word
        .replace(PALI_SHORT_A, "$1ั")
        .replace(PALI_INHERENT_A, "$1ะ")
        .split(PALI_CODA)
        .filter(Boolean)
        .map(syllable => read(syllable.replaceAll("ฺ", "")));
      return {
        ipa: readings.map(reading => reading.ipa).join(""),
        rtgs: readings.map(reading => reading.rtgs).join(""),
      };
    }
    const match = findLinking(word);
    const whole = readSyllables(word);
    if (match && !DICTIONARY_SPELLING.test(whole.rtgs)) {
      const rest = word.slice(match.index + match[0].length);
      const long = rest.startsWith("า");
      const linking = thLinkingMap[match[0]]!;
      const ipa = long ? linking.replace(/(?<=tʰ)a(?=r)/u, "") + "ː" : linking;
      const readings = [
        ...(match.index ? [readSyllables(word.slice(0, match.index))] : []),
        { ipa, rtgs: ipaToRtgs(ipa) },
        ...(rest.length > Number(long) ? [read(rest.slice(Number(long)))] : []),
      ];
      return {
        ipa: readings.map(reading => reading.ipa).join(""),
        rtgs: readings.map(reading => reading.rtgs).join(""),
      };
    }
    return whole;
  };

  const readSyllables = (word: string): { ipa: string; rtgs: string } => {
    const pieces = segmentThai(word);
    const readings = pieces.map((piece, i) =>
      i < pieces.length - 1 ? link(piece, readAt(pieces, i)) : readAt(pieces, i),
    );
    return {
      ipa: readings.map(reading => reading.ipa).join(""),
      rtgs: readings.map(reading => reading.rtgs).join(""),
    };
  };

  return (word: string): { ipa: string; rtgs: string } => {
    const readings = word.split("-").map(part => (part ? read(part) : { ipa: "", rtgs: "" }));
    return {
      ipa: readings.map(reading => reading.ipa).join("-"),
      rtgs: readings.map(reading => reading.rtgs).join("-"),
    };
  };
};

export const thIpa = async () => {
  const read = await thaiReader();
  return (word: string): string => read(word).ipa;
};

export const thRtgs = async () => {
  const read = await thaiReader();
  return (word: string): string => read(word).rtgs;
};

export const thIpaText = async <T = Text>(text: Text, rules?: string): Promise<T> => {
  const { RBT } = await import("helpers/rbt");
  const { wordSplitter } = await import("helpers/wordSplitter");
  const { normalizeTh } = await import("helpers/normalizeTh");
  const { mapText } = await import("helpers/convertText");

  const toIpa = await thIpa();
  const transliterator = rules === undefined ? undefined : RBT.fromRules(rules);

  return (await mapText(text, text =>
    wordSplitter(normalizeTh(text), "th", word =>
      transliterator ? transliterator.transliterate(toIpa(word)) : toIpa(word),
    ),
  )) as T;
};
