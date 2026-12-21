"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
};

type SpeechRecognitionResultListLike = {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike | undefined;
};

type SpeechRecognitionEventLike = {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
};

type SpeechRecognitionErrorEventLike = {
  readonly error: string;
};

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type UseVoiceTranscriptOptions = {
  onTranscriptUpdate: (nextValue: string) => void;
  getCurrentValue: () => string;
};

export type UseVoiceTranscriptResult = {
  supported: boolean;
  listening: boolean;
  activeLang: string;
  error: string | null;
  toggleListening: () => void;
  stopListening: () => void;
};

/**
 * Web Speech API dictation hook tuned for Nigerian English (`en-NG`) with automatic
 * fallback to `en-GB`. Populates the composer textarea live without auto-sending so
 * the visitor can review or edit before sending.
 */
export function useVoiceTranscript({
  onTranscriptUpdate,
  getCurrentValue,
}: UseVoiceTranscriptOptions): UseVoiceTranscriptResult {
  const [supported] = useState<boolean>(() => getSpeechRecognitionCtor() !== null);
  const [listening, setListening] = useState(false);
  const [activeLang, setActiveLang] = useState("en-NG");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef("");
  const finalBufferRef = useRef("");
  const triedFallbackRef = useRef(false);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Ignore already-stopped recognition instance
      }
    }
    setListening(false);
  }, []);

  const startWithLang = useCallback(
    (lang: string, preserveBase: boolean) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) return;

      stopListening();
      setError(null);
      if (!preserveBase) {
        baseTextRef.current = getCurrentValue().trimEnd();
        finalBufferRef.current = "";
      }

      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res?.[0]?.transcript ?? "";
          if (!text) continue;
          if (res?.isFinal) {
            finalBufferRef.current = `${finalBufferRef.current} ${text}`.trim();
          } else {
            interim = `${interim} ${text}`.trim();
          }
        }
        const combined = [baseTextRef.current, finalBufferRef.current, interim]
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ");
        onTranscriptUpdate(combined);
      };

      rec.onerror = (event) => {
        if (event.error === "language-not-supported" && !triedFallbackRef.current) {
          triedFallbackRef.current = true;
          setActiveLang("en-GB");
          startWithLang("en-GB", true);
          return;
        }
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setError("Microphone access was blocked. Allow mic permission in your browser to dictate.");
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setError("Voice capture paused. You can keep typing or tap the mic again.");
        }
        setListening(false);
      };

      rec.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };

      recognitionRef.current = rec;
      setActiveLang(lang);
      try {
        rec.start();
        setListening(true);
      } catch {
        recognitionRef.current = null;
        setListening(false);
        setError("Could not start voice dictation right now.");
      }
    },
    [getCurrentValue, onTranscriptUpdate, stopListening],
  );

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
      return;
    }
    triedFallbackRef.current = false;
    startWithLang("en-NG", false);
  }, [listening, startWithLang, stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    supported,
    listening,
    activeLang,
    error,
    toggleListening,
    stopListening,
  };
}
