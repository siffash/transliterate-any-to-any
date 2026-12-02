import { Language, Text } from "types";
import { matchesAlphabet } from "helpers/matchesAlphabet";
import { normalizeInput } from "helpers/normalizeInput";

export const validateLanguage = (language: Language, text: Text): boolean =>
  matchesAlphabet(language, normalizeInput(text, language));
