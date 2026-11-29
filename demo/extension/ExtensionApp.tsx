import { useMemo } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { getTheme } from "../src/theme";
import { useColorMode } from "../src/hooks/useColorMode";
import { useSpeechSynthesis } from "../src/hooks/useSpeechSynthesis";
import { APP_FOOTER_LINKS, OneScreenLayout } from "../src/components/OneScreenLayout";
import { OneScreenTransliterator } from "../src/components/OneScreenTransliterator";
import { useExtensionSpeechRecognition } from "./hooks/useExtensionSpeechRecognition";
import { openTab } from "./chrome";

const copyText = (text: string) => navigator.clipboard.writeText(text);

export function ExtensionApp() {
  const { mode, toggleMode } = useColorMode();
  const theme = useMemo(() => getTheme(mode), [mode]);
  const speech = useExtensionSpeechRecognition();
  const tts = useSpeechSynthesis();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <OneScreenLayout
        mode={mode}
        onToggleMode={toggleMode}
        links={APP_FOOTER_LINKS}
        onOpenLink={openTab}
        keyboardOpen={false}
      >
        <OneScreenTransliterator
          speech={speech}
          tts={tts}
          copyText={copyText}
          syncUrl={false}
          onOpenLink={openTab}
        />
      </OneScreenLayout>
    </ThemeProvider>
  );
}
