export const PENDING_TEXT_KEY = "pendingText";

export const MICROPHONE_PAGE = "microphone.html";

export const WINDOW_PARAM = "window";

export const openTab = (url: string) => {
  chrome.tabs.create({ url }).catch(() => {});
};

const MICROPHONE_PERMISSION = { name: "microphone" } as Parameters<Permissions["query"]>[0];

export const getMicrophonePermission = async () => {
  try {
    return (await navigator.permissions.query(MICROPHONE_PERMISSION)).state;
  } catch {
    return undefined;
  }
};
