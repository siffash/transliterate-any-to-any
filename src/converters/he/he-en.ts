import { Text } from "types";

const markHet = (text: string, ipa: string) => {
  const letters = [
    ...text
      .replace(/(?<=[\u05D0-\u05EA]['’׳]?[\s-]+ח)['’׳](?![\p{L}\p{M}]|\s+[\u05D0-\u05EA])/gu, "")
      .matchAll(/ח׳?|[כךק]/g),
  ].map(([letter]) => letter);
  const sounds = [...ipa.matchAll(/[χxk]/g)];
  if (letters.length !== sounds.length) return ipa;
  let marked = ipa;
  sounds.forEach((sound, i) => {
    if (letters[i] === "ח" && sound[0] !== "k") {
      marked = marked.slice(0, sound.index) + "ħ" + marked.slice(sound.index + 1);
    }
  });
  return marked;
};

const capitalizeArticles = (text: string, latin: string, hasArticle: (word: string) => boolean) => {
  const words = text.split(/([^\p{L}\p{M}'’׳״"]+)/u);
  const latinWords = latin.split(/([^\p{L}\p{M}'’׳״"]+)/u);
  if (words.length !== latinWords.length) return latin;
  return latinWords
    .map((word, i) =>
      hasArticle(words[i])
        ? word.replace(/^Ha(\p{Ll})/u, (_, letter: string) => `Ha${letter.toUpperCase()}`)
        : word,
    )
    .join("");
};

export const heEn = async (text: Text) => {
  const { RBT } = await import("helpers/rbt");
  const { heIpa, markGeresh } = await import("converters/he/he-ipa");
  const { heIpaMap, heIpaNamesMap } = await import("data/he/he-ipa.map");
  const { heIpaEnRules } = await import("data/he/he-ipa_en.rules");
  const { ipaEnRules } = await import("data/ipa/ipa-en.rules");

  const transliterator = RBT.fromRules(heIpaEnRules + ipaEnRules + "::Title;");
  const reading = (map: Record<string, string>, word: string) =>
    Object.prototype.hasOwnProperty.call(map, word)
      ? map[word].replace(/[ˈˌ]/g, "").replaceAll("ɡ", "g")
      : undefined;
  const hasArticle = (word: string) => {
    if (!/^ה[\u05D0-\u05EA]{3,}$/.test(word)) return false;
    const stem = reading(heIpaMap, word.slice(1));
    const whole = reading(heIpaMap, word);
    if (whole !== undefined) return whole === `ha${stem}`;
    if (stem !== undefined) return true;
    if (/^הו(?!ו)/.test(word)) return false;
    const namesStem = reading(heIpaNamesMap, word.slice(1));
    const namesWhole = reading(heIpaNamesMap, word);
    if (namesStem === undefined) return false;
    return namesWhole === undefined || (namesWhole === `ha${namesStem}` && !word.endsWith("י"));
  };
  const convert = (text: string, ipa: string) =>
    capitalizeArticles(
      text,
      transliterator.transliterate(markHet(markGeresh(text), ipa)),
      hasArticle,
    );

  if (typeof text === "string") {
    return convert(text, await heIpa<string>(text));
  } else {
    const ipaArray = await heIpa<string[]>(text);
    return ipaArray.map((ipa, i) => convert(text[i], ipa));
  }
};
