import { useEffect, useMemo } from "react";
import { Capacitor } from "@capacitor/core";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { getTheme } from "../src/theme";
import { useColorMode } from "../src/hooks/useColorMode";
import { useSpeechSynthesis } from "../src/hooks/useSpeechSynthesis";
import { APP_FOOTER_LINKS, OneScreenLayout } from "../src/components/OneScreenLayout";
import { OneScreenTransliterator } from "../src/components/OneScreenTransliterator";
import { useNativeKeyboard } from "./hooks/useNativeKeyboard";
import { useNativeSpeechRecognition } from "./hooks/useNativeSpeechRecognition";
import { useNativeSpeechSynthesis } from "./hooks/useNativeSpeechSynthesis";
import { copyText, hideSplashScreen, isAndroid, openExternal, setSystemBarsStyle } from "./native";

const useTextToSpeech = Capacitor.isNativePlatform()
  ? useNativeSpeechSynthesis
  : useSpeechSynthesis;

const openLink = (href: string) => {
  openExternal(href).catch(() => {});
};

export function MobileApp() {
  const { mode, toggleMode } = useColorMode();
  const theme = useMemo(() => getTheme(mode), [mode]);
  const keyboard = useNativeKeyboard();
  const speech = useNativeSpeechRecognition();
  const tts = useTextToSpeech();

  useEffect(() => {
    setSystemBarsStyle(mode).catch(() => {});
  }, [mode]);

  useEffect(() => {
    hideSplashScreen().catch(() => {});
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <OneScreenLayout
        mode={mode}
        onToggleMode={toggleMode}
        links={APP_FOOTER_LINKS}
        onOpenLink={openLink}
        keyboardOpen={keyboard?.visible}
        keyboardHeight={keyboard?.height}
        keepBottomInset={isAndroid}
      >
        <OneScreenTransliterator
          speech={speech}
          tts={tts}
          copyText={copyText}
          syncUrl={false}
          onOpenLink={openLink}
        />
      </OneScreenLayout>
    </ThemeProvider>
  );
}
