import "../src/bundledFonts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MobileApp } from "./MobileApp";
import { getSystemLocale } from "./native";
import { setSystemLocales } from "../src/hooks/useTransliterator";

getSystemLocale().then(locale => {
  if (locale) setSystemLocales([locale]);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <MobileApp />
    </StrictMode>,
  );
});
