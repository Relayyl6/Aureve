"use client";

import { useCalmMode } from "@/lib/motion/useMotionLevel";

/**
 * Accessible Calm mode switch persisted to localStorage (ACCESSIBILITY-PERFORMANCE.md §5).
 * Reduced-motion behaviour: toggles global reduced-motion state without self-animation.
 */
export function CalmModeSwitch() {
  const { calmMode, setCalmMode } = useCalmMode();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={calmMode}
      onClick={() => setCalmMode(!calmMode)}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--gold-400)_50%,transparent)] px-4 py-2 text-xs text-[var(--gold-300)] hover:bg-[var(--burgundy-800)]"
    >
      <span>Calm mode:</span>
      <span className="font-medium">{calmMode ? "On" : "Off"}</span>
    </button>
  );
}
