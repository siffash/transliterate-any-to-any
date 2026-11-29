import "../src/bundledFonts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AUTO_DETECT, LOCAL_STORAGE_KEYS, MAX_CHARS } from "../src/constants";
import { ExtensionApp } from "./ExtensionApp";
import { PENDING_TEXT_KEY, WINDOW_PARAM } from "./chrome";

const takePendingText = async () => {
  try {
    const { [PENDING_TEXT_KEY]: text } = await chrome.storage.session.get(PENDING_TEXT_KEY);
    if (typeof text !== "string" || !text) return;
    await chrome.storage.session.remove(PENDING_TEXT_KEY);
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.sourceText, text.slice(0, MAX_CHARS));
    window.localStorage.setItem(LOCAL_STORAGE_KEYS.langFrom, AUTO_DETECT);
  } catch {
    return;
  }
};

if (new URLSearchParams(window.location.search).has(WINDOW_PARAM)) {
  document.documentElement.classList.add("window");
}

takePendingText().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ExtensionApp />
    </StrictMode>,
  );
});
