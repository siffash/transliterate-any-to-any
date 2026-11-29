import { useCallback } from "react";
import { useSpeechRecognition, type SpeechInput } from "../../src/hooks/useSpeechRecognition";
import { getMicrophonePermission, MICROPHONE_PAGE, openTab } from "../chrome";

export function useExtensionSpeechRecognition(): SpeechInput {
  const recognition = useSpeechRecognition();
  const { start: startRecognition } = recognition;

  const start = useCallback<SpeechInput["start"]>(
    (lang, onResult, onError) => {
      getMicrophonePermission().then(state => {
        if (state === "granted") startRecognition(lang, onResult, onError);
        else openTab(chrome.runtime.getURL(MICROPHONE_PAGE));
      });
    },
    [startRecognition],
  );

  return { ...recognition, start };
}
