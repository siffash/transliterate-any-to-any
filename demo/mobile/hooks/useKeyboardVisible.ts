import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Keyboard } from "@capacitor/keyboard";

export function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listeners = [
      Keyboard.addListener("keyboardWillShow", () => setVisible(true)),
      Keyboard.addListener("keyboardWillHide", () => setVisible(false)),
    ];
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") setVisible(false);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      listeners.forEach(listener => listener.then(handle => handle.remove()));
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return Capacitor.isNativePlatform() ? visible : undefined;
}
