import { Language, Text } from "types";
import { languages } from "helpers/constants";

export const matchesAlphabet = (language: Language, text: Text): boolean => {
  const { locale, regex } = languages[language];
  const alphabet = new RegExp(`^[${regex}\\p{scx=Common}]+$`, "u");
  return (typeof text === "string" ? [text] : text).every(text =>
    alphabet.test(text.toLocaleLowerCase(locale)),
  );
};
