import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Keyboard } from "@capacitor/keyboard";

const HIDDEN = { visible: false, height: 0 };

export function useNativeKeyboard() {
  const [state, setState] = useState(HIDDEN);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const show = (height: number) =>
      setState(prev => (prev.visible && prev.height === height ? prev : { visible: true, height }));
    const listeners = [
      Keyboard.addListener("keyboardWillShow", ({ keyboardHeight }) => show(keyboardHeight)),
      Keyboard.addListener("keyboardDidShow", ({ keyboardHeight }) => show(keyboardHeight)),
      Keyboard.addListener("keyboardWillHide", () => setState(HIDDEN)),
    ];
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") setState(HIDDEN);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      listeners.forEach(listener => listener.then(handle => handle.remove()));
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return Capacitor.isNativePlatform() ? state : undefined;
}
