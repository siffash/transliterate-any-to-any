import { Language, Text } from "types";
import { matchesAlphabet } from "helpers/matchesAlphabet";
import { normalizeInput } from "helpers/normalizeInput";
import { splitRegnalItems } from "helpers/regnalNumerals";

export const validateLanguage = (language: Language, text: Text): boolean => {
  const normalized = normalizeInput(text, language);
  const items = typeof normalized === "string" ? [normalized] : normalized;
  return matchesAlphabet(language, splitRegnalItems(items, language).names);
};
