import "../src/bundledFonts";
import { StrictMode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Box, Button, CssBaseline, Stack, ThemeProvider, Typography } from "@mui/material";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import { getTheme } from "../src/theme";
import { useColorMode } from "../src/hooks/useColorMode";
import { getMicrophonePermission, openTab } from "./chrome";

type Status = "asking" | "granted" | "dismissed" | "blocked" | "unavailable";

const CLOSE_DELAY_MS = 3000;

const SETTINGS_URL = `chrome://settings/content/siteDetails?site=${encodeURIComponent(
  window.location.origin,
)}`;

const requestMicrophone = async (): Promise<Status> => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
    return "granted";
  } catch (err) {
    if (!(err instanceof DOMException) || err.name !== "NotAllowedError") return "unavailable";
    const permission = await getMicrophonePermission();
    if (permission === "denied") return "blocked";
    return permission === "granted" ? "unavailable" : "dismissed";
  }
};

const failed = (status: Status) => status !== "asking" && status !== "granted";

function MicrophonePage() {
  const { mode } = useColorMode();
  const theme = useMemo(() => getTheme(mode), [mode]);
  const [status, setStatus] = useState<Status>("asking");

  const ask = useCallback(() => {
    setStatus("asking");
    requestMicrophone().then(setStatus);
  }, []);

  useEffect(ask, [ask]);

  useEffect(() => {
    if (status !== "granted") return;
    const timer = window.setTimeout(() => window.close(), CLOSE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  const Icon = failed(status) ? MicOffIcon : MicIcon;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: 2,
          bgcolor: "background.paper",
        }}
      >
        <Stack spacing={2} sx={{ maxWidth: 480, alignItems: "center", textAlign: "center" }}>
          <Icon sx={{ fontSize: 56, color: failed(status) ? "error.main" : "primary.main" }} />
          {status === "asking" && (
            <>
              <Typography variant="h5" component="h1">
                Allow the microphone
              </Typography>
              <Typography color="text.secondary">
                Chrome can't ask for the microphone inside the extension's popup, so it asks here.
                Click Allow in Chrome's prompt to use voice input.
              </Typography>
            </>
          )}
          {status === "granted" && (
            <>
              <Typography variant="h5" component="h1">
                Voice input is on
              </Typography>
              <Typography color="text.secondary">
                Click the extension's icon in the toolbar to use it. This tab closes by itself.
              </Typography>
            </>
          )}
          {status === "dismissed" && (
            <>
              <Typography variant="h5" component="h1">
                The microphone wasn't allowed
              </Typography>
              <Typography color="text.secondary">
                Voice input needs the microphone. Try again and click Allow in Chrome's prompt.
              </Typography>
              <Button variant="contained" onClick={ask}>
                Try again
              </Button>
            </>
          )}
          {status === "blocked" && (
            <>
              <Typography variant="h5" component="h1">
                The microphone is blocked
              </Typography>
              <Typography color="text.secondary">
                To use voice input, allow the microphone for this extension in Chrome's settings,
                then try again.
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button variant="contained" onClick={() => openTab(SETTINGS_URL)}>
                  Open settings
                </Button>
                <Button variant="outlined" onClick={ask}>
                  Try again
                </Button>
              </Stack>
            </>
          )}
          {status === "unavailable" && (
            <>
              <Typography variant="h5" component="h1">
                Chrome can't use the microphone
              </Typography>
              <Typography color="text.secondary">
                Check that a microphone is connected, that no other app is using it, and that your
                system's privacy settings let Chrome use it, then try again.
              </Typography>
              <Button variant="contained" onClick={ask}>
                Try again
              </Button>
            </>
          )}
        </Stack>
      </Box>
    </ThemeProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MicrophonePage />
  </StrictMode>,
);
