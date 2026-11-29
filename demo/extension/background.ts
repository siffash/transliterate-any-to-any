import { PENDING_TEXT_KEY, WINDOW_PARAM } from "./chrome";

const MENU_ID = "transliterate";
const POPUP_SIZE = { width: 400, height: 600 };

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Transliterate “%s”",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async info => {
  if (info.menuItemId !== MENU_ID || !info.selectionText) return;
  await chrome.storage.session.set({ [PENDING_TEXT_KEY]: info.selectionText });
  try {
    await chrome.action.openPopup();
  } catch {
    await chrome.windows.create({
      url: chrome.runtime.getURL(`index.html?${WINDOW_PARAM}`),
      type: "popup",
      ...POPUP_SIZE,
    });
  }
});
