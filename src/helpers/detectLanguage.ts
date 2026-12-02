import { Language, Text } from "types";
import { supportedLanguages } from "helpers/constants";
import { matchesAlphabet } from "helpers/matchesAlphabet";
import { validateLanguage } from "helpers/validateLanguage";

export const detectLanguage = (text: Text): Language | undefined => {
  const normalized = (typeof text === "string" ? text : text.join(" ")).normalize("NFC");
  const letters = [...new Set(normalized.match(/\p{L}/gu))].join("");
  if (!letters) {
    return undefined;
  }
  const isValid = (language: Language) => validateLanguage(language, text);
  const detected =
    supportedLanguages.find(language => matchesAlphabet(language, letters) && isValid(language)) ??
    supportedLanguages.find(isValid);
  if (detected) {
    return detected;
  }
  if (
    [...new Set(normalized.match(/\p{L}\p{M}*/gu))].every(cluster =>
      supportedLanguages.some(language => validateLanguage(language, cluster)),
    )
  ) {
    throw new Error("Source text should be written only in one language.");
  }
  return undefined;
};
