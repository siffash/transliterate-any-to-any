import { describe, expect, it } from "vitest";
import { transliterate } from "../src/transliterate";
import { validateLanguage } from "../src/helpers/validateLanguage";
import {
  joinRegnalNumerals,
  splitRegnalItems,
  splitRegnalNumerals,
  stripRegnalNumerals,
} from "../src/helpers/regnalNumerals";
import { supportedLanguages } from "../src/helpers/constants";
import { Language } from "../src/types";

describe("regnal numerals written as on the target Wikipedia", () => {
  it.each([
    ["Louis XIV", "fr", "bg", "Луи XIV"],
    ["Louis XIV", "fr", "ka", "ლუი XIV"],
    ["Louis XIV", "fr", "ko", "루이 14세"],
    ["Napoléon III", "fr", "ja", "ナポレオン3世"],
    ["Napoléon III", "fr", "de", "Napoleon III."],
    ["Napoléon III", "fr", "cs", "Napoleon III."],
    ["Napoléon III", "fr", "sl", "Napoleon III."],
    ["Napoléon III", "fr", "hy", "Նապոլեոն III"],
    ["Pio XII", "it", "hr", "Pio XII."],
    ["Carl XVI Gustaf", "sv", "bg", "Карл XVI Густаф"],
    ["Carl XVI Gustaf", "sv", "is", "Karl 16. Gústaf"],
    ["Karl XII", "sv", "ru", "Карл XII"],
    ["Karl XII", "sv", "uk", "Карл XII"],
    ["Karl XII", "sv", "fa", "کارل دوازدهم"],
    ["Henry VIII", "en", "mk", "Хенри VIII"],
    ["Henry VIII", "en", "sq", "Henri VIII"],
    ["Henry VIII", "en", "fa", "هنری هشتم"],
    ["Elizabeth II", "en", "ja", "エリザベス2世"],
    ["Juan Carlos I", "es", "ur", "خوان کارلوس اول"],
    ["Juan Carlos I", "es", "ko", "후안 카를로스 1세"],
    ["Benedikt XVI.", "de", "ru", "Бенедикт XVI"],
    ["Benedikt XVI.", "de", "sk", "Benedikt XVI."],
    ["Benedikt XVI.", "de", "is", "Benedikt 16."],
  ] as const)("%s (%s → %s)", async (text, from, to, expected) => {
    expect(await transliterate(text, { from, to })).toBe(expected);
  });
});

describe("regnal numeral forms of the source language", () => {
  it.each([
    ["Николай II", "ru", "bg", "Николай II"],
    ["Петро І", "uk", "pl", "Petro I"],
    ["Генріх VІІІ", "uk", "en", "Henrikh VIII"],
    ["Ελισάβετ Β΄", "el", "en", "Elisavet II"],
    ["Μακάριος Γ΄", "el", "ja", "マカリオス3世"],
    ["Ludovic al XIV-lea", "ro", "ru", "Лудовик XIV"],
    ["Elisabeta a II-a", "ro", "ko", "엘리사베타 2세"],
    ["Christian 4.", "da", "de", "Kristian IV."],
    ["Карл ХІІ", "ru", "en", "Karl XII"],
    ["Людовик ХІV", "ru", "ja", "リュドヴィク14世"],
    ["ХХ съезд", "ru", "en", "XX syezd"],
    ["루이 14세", "ko", "ja", "ルイ14世"],
    ["ルイ14世", "ja", "ko", "루이 14세"],
    ["路易十四世", "zh", "ko", "루이 14세"],
    ["کارل دوازدهم", "fa", "de", "Karl XII."],
    ["هنری هشتم", "fa", "ur", "ہنری ہشتم"],
    ["ہنری ہشتم", "ur", "fa", "هنری هشتم"],
    ["एलिज़ाबेथ द्वितीय", "hi", "en", "Elizabeth II"],
  ] as const)("%s (%s → %s)", async (text, from, to, expected) => {
    expect(await transliterate(text, { from, to })).toBe(expected);
  });

  it("detects the source language of a name with a Latin numeral", async () => {
    expect(await transliterate(["Николай II", "Пётр I"], { to: "en" })).toEqual([
      "Nikolay II",
      "Pyotr I",
    ]);
    expect(await transliterate("Микола ІІ", { to: "en" })).toBe("Mykola II");
    expect(await transliterate("ІІ Елизавета", { to: "ja" })).toBe("II エリザヴェタ");
  });
});

describe("regnal numerals kept where the source has them", () => {
  it.each([
    ["Louis XIV", "fr", "kk", "Луи XIV"],
    ["Louis XIV", "fr", "bn", "লুই চতুর্দশ"],
    ["Napoléon III", "fr", "az", "Napoleon III"],
    ["Karl XII", "sv", "tr", "Karl XII"],
    ["Elizabeth II", "en", "bn", "এলিজাবেথ দ্বিতীয়"],
    ["ІІ Елизавета", "kk", "ru", "II Елизавета"],
    ["XVI Karl Qustav", "az", "ru", "XVI Карл Густав"],
    ["Karl XVI Qustav", "az", "ja", "カルル16世 グスタフ"],
    ["I Pyotr və II Yekaterina", "az", "ru", "I Пьотр ве II Екатерина"],
    ["Lui XIV və Henri IV", "az", "ja", "ルイ14世 ヴァ ヘンリ4世"],
    ["II. Ramszesz", "hu", "ru", "II Рамсес"],
    ["II. Ramszesz", "hu", "tr", "II. Ramses"],
    ["II. Ramszesz", "hu", "de", "II. Ramses"],
    ["II. Ramszesz", "hu", "da", "2. Ramses"],
    ["II. Ramszesz", "hu", "el", "Β΄ Ραμσες"],
    ["II. Ramszesz", "hu", "bn", "দ্বিতীয় রাম্সেস"],
    ["II. Ramszesz", "hu", "ja", "II ラムセス"],
    ["II. Ramszesz", "hu", "fa", "II رامسس"],
    ["IV. Béla és V. István", "hu", "ru", "IV Бела эш V Иштван"],
    ["Budapest XIV. kerülete", "hu", "ru", "Будапешт XIV керюлете"],
    ["Budapest XIV. kerülete", "hu", "ja", "ブダペシュト XIV ケリュレテ"],
    ["II. ve III. Selim", "tr", "ru", "II ве III Селим"],
    ["Sultan II. Abdülhamid", "tr", "ja", "スルタン II アブデュルハミド"],
    ["Β΄ Γυμνάσιο Αθηνών", "el", "en", "II Gymnasio Athinon"],
    ["Β΄ Γυμνάσιο Αθηνών", "el", "bg", "II Гимнасио Атинон"],
  ] as const)("%s (%s → %s)", async (text, from, to, expected) => {
    expect(await transliterate(text, { from, to })).toBe(expected);
  });

  it("keeps the whitespace before a numeral", async () => {
    expect(await transliterate("Louis\u00A0XIV", { from: "fr", to: "ru" })).toBe("Луи\u00A0XIV");
  });
});

describe("text around regnal numerals", () => {
  it.each([
    ["Louis XIV, Henri IV", "fr", "hu", "Lui XIV, Anri IV"],
    ["Louis XIV, Henri IV", "fr", "bn", "লুই চতুর্দশ, আন্রি চতুর্থ"],
    ["Louis XIV, Henri IV", "fr", "ja", "ルイ14世, アンリ4世"],
    ["Louis XIV.", "fr", "de", "Lui XIV."],
    ["Louis XIV.", "fr", "ru", "Луи XIV."],
    ["Ludwig XIV. von Frankreich", "de", "ru", "Лудвиг XIV фон Франкрайх"],
    ["Louis XIV\nHenri IV", "fr", "kk", "Луи XIV\nАнри IV"],
    ["XIV. Lajos\nII. Ramszesz", "hu", "ru", "XIV Лайош\nII Рамсес"],
    ["Louis XIV & Henri IV", "fr", "hu", "Lui XIV & Anri IV"],
    ["(Louis XIV)", "fr", "tr", "(Lui XIV)"],
    ["Lycée Henri-IV", "fr", "hu", "Lisze Anri IV"],
    ["Lycée Henri-IV", "fr", "ru", "Лисе Анри IV"],
    ["Rue Jean-XXIII", "fr", "ja", "リュ ジャン23世"],
    ["Juan Carlos I", "es", "hu", "Huan Karlosz I"],
    ["Pio XII.", "it", "hu", "Pio XII."],
    ["Pio XII.", "it", "da", "Pio 12."],
    ["XIV Луи & IV Анри", "kk", "ru", "XIV Луи & IV Анри"],
    ["(XIV. Lajos)", "hu", "ru", "(XIV Лайош)"],
    ["Νίκος ’", "el", "en", "Nikos ’"],
    ["II Рамсес", "ru", "en", "II Ramses"],
    ["XIV ルイ", "ja", "ru", "XIV Руй"],
    ["لويس XIV، هنري IV", "ar", "en", "Lawyas XIV, Hanri IV"],
    ["ルイ XIV、アンリ IV", "ja", "en", "Rui XIV, Anri IV"],
    ["Karel IV. Lucemburský", "cs", "ru", "Карел IV Луцембурски"],
  ] as const)("%s (%s → %s)", async (text, from, to, expected) => {
    expect(await transliterate(text, { from, to })).toBe(expected);
  });

  it("converts the digits of the other array items", async () => {
    expect(await transliterate(["لویی XIV", "۱۴۰۲"], { from: "fa", to: "ar" })).toEqual([
      "لويي الـ14",
      "١٤٠٢",
    ]);
  });

  it("keeps each array item apart", async () => {
    expect(await transliterate(["Jean II", "Villette"], { from: "fr", to: "ru" })).toEqual([
      "Жан II",
      "Вильт",
    ]);
  });

  it("writes a valid numeral for every target", async () => {
    for (const to of supportedLanguages.filter(language => language !== "fr")) {
      const output = await transliterate("Louis XXXIX", { from: "fr", to });
      expect(validateLanguage(to, output), `${to}: ${output}`).toBe(true);
    }
    for (const to of supportedLanguages.filter(language => language !== "hu")) {
      const output = await transliterate("XXXIX. Lajos", { from: "hu", to });
      expect(validateLanguage(to, output), `${to}: ${output}`).toBe(true);
    }
  });
});

describe("splitRegnalNumerals", () => {
  it.each([
    ["Louis XIV", "fr", [14]],
    ["Agustín I de México", "es", [1]],
    ["Malcolm X", "en", [10]],
    ["Louis XL", "fr", []],
    ["XIV Louis", "fr", []],
    ["LOUIS XIV", "fr", []],
    ["Pil C", "sk", []],
    ["Erik L Rinman", "sv", []],
    ["Louis-XIV", "en", []],
    ["Lycée Henri-IV", "fr", [4]],
    ["Rue Jean-XXIII", "fr", [23]],
    ["Henri-IV-Straße", "fr", []],
    ["Louis XIVe", "fr", []],
    ["Louis XIV’s", "en", []],
    ["Louis XIV2", "fr", []],
    ["Louis\nIV", "fr", []],
    ["Juan I. Pérez", "es", []],
    ["Juan I.Pérez", "es", []],
    ["Сергій І. Петренко", "uk", []],
    ["Тарас І.Шевченко", "uk", []],
    ["Ілияс І. Жансүгіров", "kk", []],
    ["Петро І.", "uk", [1]],
    ["Juan Carlos I.", "es", [1]],
    ["Juan Carlos I.\nPedro II", "es", [1, 2]],
    ["Петро І\nКиїв", "uk", [1]],
    ["Μακάριος Γ’\nΑθήνα", "el", [3]],
    ["Ludwig I. von Bayern", "de", [1]],
    ["Κωνσταντίνος Κ’ Ελένη", "el", []],
    ["Μακάριος Γ’", "el", [3]],
    ["Κάρολος ΙϚ΄", "el", [16]],
    ["Сакко І Ванцетті", "uk", []],
    ["Петро І", "uk", [1]],
    ["Іван ІІ Гоголь", "uk", [2]],
    ["Пётр І", "ru", []],
    ["Κάρολος ΙΣΤ΄", "el", [16]],
    ["Ιωάννης ΚΓ΄", "el", [23]],
    ["Ludwig XIV.", "de", [14]],
    ["Christian 4.", "da", [4]],
    ["Christian 40.", "da", []],
    ["Christian 4", "da", []],
    ["XVI. Károly Gusztáv", "hu", [16]],
    ["Budapest XIV. kerülete", "hu", [14]],
    ["Lajos XIV és", "hu", [14]],
    ["I Pyotr", "az", [1]],
    ["Pyotr I. Böyük", "az", []],
    ["ІІ Елизавета", "kk", [2]],
    ["XIV Louis", "en", []],
    ["I Am Legend", "en", []],
    ["II Рамсес", "ru", [2]],
    ["І Петро", "uk", []],
    ["ІІ Єлизавета", "uk", [2]],
    ["ХІV Людовик", "ru", [14]],
    ["Пий ХІІ", "ru", [12]],
    ["Георги ІІ", "bg", [2]],
    ["Иван Х. Петров", "ru", []],
    ["Иван Х Петров", "ru", []],
    ["Хо Ши Мин", "ru", []],
    ["Петро І Марія", "uk", []],
    ["Иван I. Петров", "ru", []],
    ["Νίκος ’", "el", []],
    ["Γιάννης ’ και Μαρία", "el", []],
    ["Β΄ Γυμνάσιο", "el", [2]],
    ["Δ’ Σώμα Στρατού", "el", [4]],
    ["Θ’ αφήσω", "el", []],
    ["Κ’ Υιοί", "el", []],
    ["XIV Λουδοβίκος", "el", [14]],
    ["Carol al II-lea", "ro", [2]],
    ["路易十四世", "zh", [14]],
    ["查理三十九世", "zh", [39]],
    ["路易四十世", "zh", []],
    ["李世民", "zh", []],
    ["ルイ十四世", "ja", [14]],
    ["ルイ14世", "ja", [14]],
    ["ルイ114世", "ja", []],
    ["ルイ40世", "ja", []],
    ["ナポレオン三世", "ja", [3]],
    ["ナポレオン 三世", "ja", [3]],
    ["佐藤一世", "ja", []],
    ["岩井七世", "ja", []],
    ["范陽邁1世", "ja", [1]],
    ["チャールズ３世", "ja", [3]],
    ["ルイ１１４世", "ja", []],
    ["루이 14세", "ko", [14]],
    ["루이14세", "ko", [14]],
    ["พระเจ้าหลุยส์ที่ 14", "th", [14]],
    ["หลุยส์ที่ ๑๔", "th", [14]],
    ["บ้านเลขที่ 5", "th", []],
    ["หมู่ที่ 3", "th", []],
    ["วันที่ 12", "th", []],
    ["לואי ה-14", "he", [14]],
    ["לואי ה14", "he", [14]],
    ["لويس ال14", "ar", [14]],
    ["لويس ال١٤", "ar", [14]],
    ["الیزابت اول", "fa", [1]],
    ["الیزابت یکم", "fa", [1]],
    ["هنری بیست‌وسوم", "fa", [23]],
    ["هنری بیست وسوم", "fa", [23]],
    ["هنری بیست و دوم", "fa", [22]],
    ["هنری سی ام", "fa", [30]],
    ["هنری بيستم", "fa", [20]],
    ["هنری بیست\nدوم", "fa", []],
    ["گاشر برم پنجم", "ur", [5]],
    ["جان بیست و سوم", "ur", [23]],
    ["هنری هشتم", "ur", [8]],
    ["ہنری ھشتم", "ur", [8]],
    ["एलिज़ाबेथ द्वितीय", "hi", [2]],
    ["এলিজাবেথ দ্বিতীয়", "bn", [2]],
    ["প্রথম আলো", "bn", []],
  ] as [string, Language, number[]][])("%s (%s) → %j", (text, from, numerals) => {
    expect(splitRegnalNumerals(text, from).numerals).toEqual(numerals);
  });

  it("stays linear on long whitespace runs", { timeout: 5000 }, () => {
    expect(splitRegnalNumerals(`Louis${" ".repeat(300000)}XIV`, "fr").numerals).toEqual([14]);
    expect(splitRegnalNumerals(`Louis${" ".repeat(300000)}x`, "hu").numerals).toEqual([]);
    expect(splitRegnalNumerals(`루이${" ".repeat(300000)}14세`, "ko").numerals).toEqual([14]);
    expect(splitRegnalNumerals(`هنری${" ".repeat(300000)}x`, "fa").numerals).toEqual([]);
  });

  it("keeps a numeral written before the name in place", () => {
    expect(splitRegnalNumerals("XVI. Károly Gusztáv", "hu")).toEqual({
      pieces: ["", "Károly Gusztáv"],
      numerals: [16],
      gaps: [" "],
      spaces: [""],
      prefixed: [true],
    });
  });

  it.each([
    ["Karl XVI Qustav", "az", [false]],
    ["I Pyotr və II Yekaterina", "az", [true, true]],
    ["Lui XIV və Henri IV", "az", [false, false]],
    ["Sultan II Əbdülhəmid", "az", [false]],
    ["(XIV Луи)", "kk", [true]],
    ["Budapest XIV. kerülete", "hu", [true]],
    ["Sultan II. Abdülhamid", "tr", [true]],
    ["Vittorio Emanuele II", "hu", [false]],
    ["Ludwig XIV. von Frankreich", "de", [false]],
    ["Μακάριος Γ΄ Κύπρου", "el", [false]],
    ["του Β΄ Γυμνασίου", "el", [true]],
    ["Νικόλαος Β΄ της Ρωσίας", "el", [false]],
    ["Николай II Романов", "ru", [false]],
  ] as [string, Language, boolean[]][])("%s (%s) before the name: %j", (text, from, prefixed) => {
    expect(splitRegnalNumerals(text, from).prefixed).toEqual(prefixed);
  });

  it("removes Latin numerals before the source language is detected", () => {
    expect(stripRegnalNumerals("Николай II, Пётр I")).toBe("Николай , Пётр ");
    expect(stripRegnalNumerals("Петро І")).toBe("Петро І");
    expect(stripRegnalNumerals("LOUIS XIV")).toBe("LOUIS XIV");
    expect(stripRegnalNumerals("II Рамсес, (XIV Лайош)")).toBe(" Рамсес, ( Лайош)");
  });

  it("collects the name pieces of every item", () => {
    const { parts, names } = splitRegnalItems(["Николай II", " ", "ІІ Елизавета", "Пётр"], "ru");
    expect(parts.map(({ numerals }) => numerals)).toEqual([[2], [], [2], []]);
    expect(names).toEqual(["Николай", " ", "Елизавета", "Пётр"]);
  });
});

describe("joinRegnalNumerals", () => {
  const parts = {
    pieces: ["A", "B"],
    numerals: [16],
    gaps: [" "],
    spaces: [" "],
    prefixed: [false],
  };
  const before = { pieces: ["", "B"], numerals: [16], gaps: [" "], spaces: [""], prefixed: [true] };

  it.each([
    ["ru", "A XVI B"],
    ["de", "A XVI. B"],
    ["da", "A 16. B"],
    ["hu", "A XVI B"],
    ["az", "A XVI B"],
    ["el", "A ΙΣΤ΄ B"],
    ["zh", "A十六世 B"],
    ["ja", "A16世 B"],
    ["ko", "A 16세 B"],
    ["th", "Aที่ 16 B"],
    ["he", "A ה-16 B"],
    ["ar", "A الـ16 B"],
    ["fa", "A شانزدهم B"],
    ["ur", "A شانزدہم B"],
    ["hi", "A षोडश B"],
    ["bn", "A ষোড়শ B"],
  ] as [Language, string][])("%s → %s", (to, expected) => {
    expect(joinRegnalNumerals(parts.pieces, parts, to)).toBe(expected);
  });

  it.each([
    ["ru", "XVI B"],
    ["de", "XVI. B"],
    ["da", "16. B"],
    ["hu", "XVI. B"],
    ["tr", "XVI. B"],
    ["az", "XVI B"],
    ["el", "ΙΣΤ΄ B"],
    ["bn", "ষোড়শ B"],
    ["zh", "XVI B"],
    ["ja", "XVI B"],
    ["ko", "XVI B"],
    ["th", "XVI B"],
    ["he", "XVI B"],
    ["ar", "XVI B"],
    ["fa", "XVI B"],
    ["hi", "XVI B"],
  ] as [Language, string][])("%s before the name → %s", (to, expected) => {
    expect(joinRegnalNumerals(before.pieces, before, to)).toBe(expected);
  });

  it("writes Chinese numerals and Persian ordinals up to 39", () => {
    const join = (n: number, to: Language) =>
      joinRegnalNumerals(
        ["A", ""],
        { pieces: ["A", ""], numerals: [n], gaps: [""], spaces: [" "], prefixed: [false] },
        to,
      );
    expect([1, 10, 11, 20, 23, 30, 39].map(n => join(n, "zh"))).toEqual([
      "A一世",
      "A十世",
      "A十一世",
      "A二十世",
      "A二十三世",
      "A三十世",
      "A三十九世",
    ]);
    expect(join(23, "fa")).toBe("A بیست‌وسوم");
    expect(join(39, "el")).toBe("A ΛΘ΄");
  });

  it("does not double the ordinal dot", () => {
    expect(
      joinRegnalNumerals(
        ["A", "."],
        { pieces: ["A", "."], numerals: [4], gaps: [""], spaces: [" "], prefixed: [false] },
        "de",
      ),
    ).toBe("A IV.");
  });
});
