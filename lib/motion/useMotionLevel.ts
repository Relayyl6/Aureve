"use client";

import { createContext, useContext, useSyncExternalStore } from "react";

export type MotionLevel = "full" | "reduced" | "none";

export type CalmModeContextValue = {
  calmMode: boolean;
  setCalmMode: (value: boolean) => void;
};

export const CalmModeContext = createContext<CalmModeContextValue>({
  calmMode: false,
  setCalmMode: () => {},
});

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(REDUCED_QUERY).matches;
}

/**
 * Resolves the effective motion level from OS prefers-reduced-motion and the user's Calm mode toggle.
 */
export function useMotionLevel(): { level: MotionLevel; isReduced: boolean; calmMode: boolean } {
  const osReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
  const { calmMode } = useContext(CalmModeContext);
  const isReduced = osReduced || calmMode;
  return {
    level: isReduced ? "reduced" : "full",
    isReduced,
    calmMode,
  };
}

export function useCalmMode(): CalmModeContextValue {
  return useContext(CalmModeContext);
}
