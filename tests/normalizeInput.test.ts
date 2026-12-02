import { describe, expect, it } from "vitest";
import { normalizeInput } from "../src/helpers/normalizeInput";

describe("normalizeInput", () => {
  it.each([
    ["ru", "Москва\u0301", "Москва"],
    ["ru", "Се\u0300ргей", "Сергей"],
    ["ru", "С\u0450ргей", "Сергей"],
    ["ru", "\u040dва", "Ива"],
    ["ru", "Се\u0301\u0300ргей", "Сергей"],
    ["ru", "Пе\u0308\u0301тр", "П\u0451тр"],
    ["uk", "Ки\u0301їв", "Київ"],
    ["bg", "П\u0450тър", "Петър"],
  ] as const)("removes stress marks from %s %s", (from, text, expected) => {
    expect(normalizeInput(text, from)).toBe(expected);
  });

  it.each([
    ["bg", "\u045d", "\u045d"],
    ["bg", "и\u0300", "\u045d"],
    ["mk", "\u0450 \u045d", "\u0450 \u045d"],
    ["mk", "\u0413\u0301опчели", "\u0403опчели"],
  ] as const)("keeps accented letters of the %s alphabet in %s", (from, text, expected) => {
    expect(normalizeInput(text, from)).toBe(expected);
  });

  it.each([
    ["ru", "\u0403опчели", "\u0403опчели"],
    ["bg", "\u040cафа", "\u040cафа"],
    ["mk", "\u0403\u0300опчели", "\u0403\u0300опчели"],
    ["mk", "\u0413\u0301\u0300опчели", "\u0403\u0300опчели"],
  ] as const)("keeps acute and grave on consonants in %s %s", (from, text, expected) => {
    expect(normalizeInput(text, from)).toBe(expected);
  });

  it.each([
    ["tr", "Yi\u0307\u011fi\u0307t", "Yi\u011fit"],
    ["tr", "Y\u0130\u0307\u011e\u0130\u0307T", "Y\u0130\u011e\u0130T"],
    ["it", "Forli\u0307\u0300", "Forl\u00ec"],
  ] as const)("removes a redundant dot above in %s %s", (from, text, expected) => {
    expect(normalizeInput(text, from)).toBe(expected);
  });

  it.each([
    ["pl", "Łódz\u0301", "Łód\u017a"],
    ["fr", "Montre\u0301al", "Montr\u00e9al"],
  ] as const)("composes decomposed letters in %s %s", (from, text, expected) => {
    expect(normalizeInput(text, from)).toBe(expected);
  });
});
