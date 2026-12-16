import { describe, it, expect } from "vitest";
import { validateLanguage } from "../src/helpers/validateLanguage";

describe("validateLanguage", () => {
  describe("Latin-script languages", () => {
    it("accepts the language's letters together with spaces, punctuation and digits", () => {
      expect(validateLanguage("en", "Hello, world! 123")).toBe(true);
    });

    it("is case-insensitive", () => {
      expect(validateLanguage("en", "HELLO")).toBe(true);
    });

    it("accepts language-specific letters", () => {
      expect(validateLanguage("de", "Straße Über")).toBe(true);
      expect(validateLanguage("fr", "œuvre")).toBe(true);
    });

    it("accepts superscript ordinal letters", () => {
      expect(validateLanguage("fr", "Allée du 5\u1d49")).toBe(true);
      expect(validateLanguage("es", "Calle 1\u00aa")).toBe(true);
      expect(validateLanguage("pt", "Rua 1\u00ba de Maio")).toBe(true);
    });

    it("rejects letters with diacritics the language doesn't use", () => {
      expect(validateLanguage("en", "café")).toBe(false);
    });

    it("rejects a combining mark the language doesn't use", () => {
      expect(validateLanguage("en", "é")).toBe(false);
    });

    it.each([
      ["pl", "Montr\u00e9al", false],
      ["pl", "Montre\u0301al", false],
      ["fr", "Montre\u0301al", true],
      ["pl", "Łódz\u0301", true],
      ["de", "\u00cbmil", false],
      ["de", "E\u0308mil", false],
    ] as const)(
      "validates %s %s the same in composed and decomposed form",
      (language, text, valid) => {
        expect(validateLanguage(language, text)).toBe(valid);
      },
    );

    it.each([
      ["pl", "Lub\u0308lin"],
      ["de", "Ber\u0308lin"],
      ["vi", "Ha\u031b Nội"],
    ] as const)("rejects %s %s with a combining mark that forms no letter", (language, text) => {
      expect(validateLanguage(language, text)).toBe(false);
    });

    it("doesn't accept letters that only case-fold to the language's letters", () => {
      expect(validateLanguage("en", "\u017f")).toBe(false);
      expect(validateLanguage("en", "\u00b5")).toBe(true);
      expect(validateLanguage("en", "\u03bc")).toBe(false);
      expect(validateLanguage("pl", "İstanbul")).toBe(false);
      expect(validateLanguage("tr", "İSTANBUL")).toBe(true);
    });

    it("accepts apostrophes inside words", () => {
      expect(validateLanguage("en", "don't")).toBe(true);
    });

    it("accepts zero-width format characters", () => {
      expect(validateLanguage("en", "hello​world")).toBe(true);
    });

    it("rejects another script", () => {
      expect(validateLanguage("en", "Привет")).toBe(false);
    });
  });

  describe("Cyrillic-script languages", () => {
    it("accepts the language's letters, case-insensitively", () => {
      expect(validateLanguage("ru", "Привет, мир!")).toBe(true);
      expect(validateLanguage("ru", "ПРИВЕТ")).toBe(true);
      expect(validateLanguage("ru", "Ёлка")).toBe(true);
    });

    it("accepts a letter written as base letter + combining mark", () => {
      expect(validateLanguage("ru", "й")).toBe(true);
    });

    it.each([
      ["ru", "Ив\u0306ан"],
      ["tg", "А\u0304ли"],
    ] as const)("rejects %s %s with a combining mark that forms no letter", (language, text) => {
      expect(validateLanguage(language, text)).toBe(false);
    });

    it("rejects a decomposed letter the language doesn't use", () => {
      expect(validateLanguage("ru", "у\u0306")).toBe(false);
      expect(validateLanguage("uk", "е\u0308")).toBe(false);
    });

    it.each([
      ["ru", "Се\u0301ргей"],
      ["ru", "Се\u0300ргей"],
      ["ru", "С\u0450ргей"],
      ["ru", "К\u045dев"],
      ["uk", "\u040dва"],
      ["kk", "Се\u0300рік"],
      ["bg", "П\u0450тър"],
      ["bg", "Се\u0301\u0300ргей"],
    ] as const)("accepts %s text with a stress mark", (language, text) => {
      expect(validateLanguage(language, text)).toBe(true);
    });

    it("tells apart languages sharing a script by their alphabets", () => {
      expect(validateLanguage("uk", "їжак")).toBe(true);
      expect(validateLanguage("ru", "їжак")).toBe(false);
      expect(validateLanguage("uk", "ёлка")).toBe(false);
    });

    it("rejects text mixing in another script", () => {
      expect(validateLanguage("ru", "привет hello")).toBe(false);
    });
  });

  describe("other scripts", () => {
    it("accepts Japanese kanji, hiragana and katakana", () => {
      expect(validateLanguage("ja", "日本語のテキスト")).toBe(true);
      expect(validateLanguage("ja", "カタカナ")).toBe(true);
    });

    it("accepts Chinese characters but not Japanese kana", () => {
      expect(validateLanguage("zh", "你好世界")).toBe(true);
      expect(validateLanguage("zh", "こんにちは")).toBe(false);
    });

    it("rejects Korean as Japanese", () => {
      expect(validateLanguage("ja", "한국어")).toBe(false);
    });

    it.each([
      ["ko", "안녕하세요"],
      ["ar", "مرحبا"],
      ["fa", "سلام"],
      ["he", "שלום"],
      ["el", "Γειά σου"],
      ["hi", "नमस्ते"],
    ] as const)("accepts %s text", (language, text) => {
      expect(validateLanguage(language, text)).toBe(true);
    });

    it.each([
      ["ar", "مرحبا، كيف حالك؟ جيد؛"],
      ["fa", "سلام، دنیا؟ خوب؛"],
      ["ur", "سلام، دنیا؟ ٹھیک؛"],
    ] as const)("accepts %s text with Arabic punctuation", (language, text) => {
      expect(validateLanguage(language, text)).toBe(true);
    });

    it.each([
      ["fa", "حسين كمال علي موسى"],
      ["fa", "فاطمة"],
      ["ur", "حسين كمال حمزه موسى"],
      ["ur", "فاطمة إسحاق ۀ"],
    ] as const)("accepts %s text typed on an Arabic keyboard", (language, text) => {
      expect(validateLanguage(language, text)).toBe(true);
    });

    it.each([
      ["ar", "مرحبا ١٢٣"],
      ["fa", "سلام ۱۲۳"],
      ["ur", "سلام ۱۲۳"],
      ["hi", "नमस्ते १२३"],
    ] as const)("accepts %s text with native digits", (language, text) => {
      expect(validateLanguage(language, text)).toBe(true);
    });

    it("rejects Greek iota and mu in non-Greek scripts", () => {
      expect(validateLanguage("zh", "中\u03b9")).toBe(false);
      expect(validateLanguage("ko", "\u0399")).toBe(false);
      expect(validateLanguage("ar", "\u03bc")).toBe(false);
    });

    it("rejects digits of another script", () => {
      expect(validateLanguage("ar", "مرحبا ۱۲۳")).toBe(false);
    });
  });

  describe("text without letters", () => {
    it("rejects an empty string", () => {
      expect(validateLanguage("en", "")).toBe(false);
    });

    it("accepts text made only of characters common to all scripts", () => {
      expect(validateLanguage("en", "   ")).toBe(true);
      expect(validateLanguage("en", "1+1=2")).toBe(true);
      expect(validateLanguage("en", "😀")).toBe(true);
    });
  });

  describe("arrays", () => {
    it("accepts an array whose strings all match", () => {
      expect(validateLanguage("en", ["hello", "world"])).toBe(true);
    });

    it("rejects an array with one string that doesn't match", () => {
      expect(validateLanguage("en", ["hello", "мир"])).toBe(false);
    });
  });
});

describe("regnal numerals", () => {
  it.each([
    ["ru", "Николай II", true],
    ["uk", "Петро І", true],
    ["ka", "ლუი XIV", true],
    ["ru", "II Рамсес", true],
    ["ja", "XIV ルイ", true],
    ["ru", "(XIV Лайош)", true],
    ["ru", "(XIV. Лайош)", false],
    ["ru", "Иван I. Петров", false],
    ["uk", "І Петро", true],
    ["ru", "Пий ХІІ", true],
    ["ru", "ІІ Елизавета", true],
    ["ru", "Николай І", false],
    ["ru", "Николай XL", false],
    ["ru", "НИКОЛАЙ II", false],
    ["ru", "", false],
  ] as const)("%s %j → %s", (language, text, expected) => {
    expect(validateLanguage(language, text)).toBe(expected);
  });
});
