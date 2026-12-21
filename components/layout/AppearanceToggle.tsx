"use client";

import { setAppearanceMode, useAppearanceMode } from "@/lib/design-session";

/**
 * Appearance toggle (Ivory ↔ Burgundy night) controlling site-wide dark mode
 * (DESIGN.md §10.3, §10.9; INSPIRATION-ANALYSIS.md F32). Never alters room materials.
 * Reduced-motion behaviour: instant colour swap without animation.
 */
export function AppearanceToggle({ surface }: { surface?: "light" | "dark" }) {
  const mode = useAppearanceMode();
  const isNight = mode === "burgundy";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isNight}
      aria-label={`Ivory / Burgundy night (${isNight ? "Burgundy night" : "Ivory"})`}
      title="Ivory / Burgundy night"
      data-glass-tone={surface}
      onClick={() => setAppearanceMode(isNight ? "ivory" : "burgundy")}
      className="glass-surface glass-surface-interactive pointer-events-auto inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full sm:min-h-[42px] sm:min-w-[42px]"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill={isNight ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    </button>
  );
}
