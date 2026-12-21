"use client";

import { X } from "lucide-react";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";
import { getStudioGlass } from "./studioGlass";

export const STUDIO_COACH_STORAGE_KEY = "aureve:studio-coach-dismissed";

export function readCoachDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(STUDIO_COACH_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function persistCoachDismissed(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STUDIO_COACH_STORAGE_KEY, "1");
  } catch {
    // Ignore private-mode storage errors
  }
}

type CoachMarksProps = {
  visible: boolean;
  isDark: boolean;
  onDismiss: () => void;
};

/**
 * First-visit subtle studio hint pill.
 * Zero layout shift, persisted in localStorage, fades immediately on first click/drag or dismiss.
 * Reduced-motion behaviour: mounts/unmounts instantaneously with no opacity transition.
 */
export function CoachMarks({ visible, isDark, onDismiss }: CoachMarksProps) {
  const { isReduced } = useMotionLevel();
  const glass = getStudioGlass(isDark);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-surface={isDark ? "dark" : "light"}
      data-glass-tone={isDark ? "dark" : "light"}
      className={`glass-surface-stage pointer-events-auto fixed bottom-[126px] left-2.5 z-20 flex max-w-[calc(100vw-72px)] items-center gap-2 rounded-full py-0.5 pr-1 pl-3.5 text-[11.5px] md:bottom-20 md:left-1/2 md:max-w-[calc(100vw-24px)] md:-translate-x-1/2 md:pl-4 md:text-xs ${
        isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
      } ${isReduced ? "" : "transition-opacity duration-200"}`}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--gold-400)]"
        aria-hidden="true"
      />
      <p className="truncate leading-snug">
        <span className={`font-medium ${glass.heading}`}>Tap any piece to style or move</span>
        <span className={`mx-1.5 ${glass.muted}`} aria-hidden="true">
          ·
        </span>
        <span className="md:hidden">Swipe to look, or Walk / +/−</span>
        <span className="hidden md:inline">Drag anywhere to look around</span>
      </p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss studio tips"
        className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full transition-colors ${glass.inactivePill}`}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
