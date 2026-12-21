"use client";

import { useState } from "react";
import { ArchFrame } from "@/components/brand/ArchFrame";
import { StarGlyph } from "@/components/brand/StarGlyph";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";
import type { ThemePack } from "@/lib/configurator/schema";

type CoverflowProps = {
  themes: ThemePack[];
  selectedThemeId: string;
  onSelectTheme: (themeId: string) => void;
};

/**
 * R15 CSS 3D Coverflow carousel of theme arch cards (INSPIRATION-ANALYSIS.md F24–F25, MOTION.md §11.7).
 * Used on mobile/T3 theme step and portfolio highlights.
 * Reduced-motion behaviour: flat slide with zero Y-axis rotation.
 */
export function Coverflow({ themes, selectedThemeId, onSelectTheme }: CoverflowProps) {
  const { isReduced } = useMotionLevel();
  const initialIndex = Math.max(
    0,
    themes.findIndex((t) => t.id === selectedThemeId),
  );
  const [centreIdx, setCentreIdx] = useState(initialIndex);

  const go = (delta: number) => {
    const next = (centreIdx + delta + themes.length) % themes.length;
    setCentreIdx(next);
    const chosen = themes[next];
    if (chosen) onSelectTheme(chosen.id);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Theme rooms coverflow"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      className="relative overflow-hidden py-6"
    >
      <div
        className="mx-auto flex items-center justify-center gap-3 sm:gap-5"
        style={{ perspective: "1200px" }}
      >
        {[-2, -1, 0, 1, 2].map((offset) => {
          const idx = (centreIdx + offset + themes.length) % themes.length;
          const theme = themes[idx]!;
          const isCentre = offset === 0;
          const abs = Math.abs(offset);

          return (
            <button
              key={`${theme.id}-${offset}`}
              type="button"
              aria-hidden={!isCentre && abs > 1}
              aria-current={isCentre ? "true" : undefined}
              onClick={() => {
                setCentreIdx(idx);
                onSelectTheme(theme.id);
              }}
              className={`shrink-0 rounded-xl border p-3 text-left transition-all ${
                abs === 2 ? "hidden md:block opacity-60" : ""
              } ${
                isCentre
                  ? "z-20 border-[var(--gold-700)] bg-[var(--ivory-100)] shadow-[var(--shadow-sheet)]"
                  : "z-10 border-[rgb(74_14_30_/_0.18)] bg-[var(--white)] opacity-80"
              }`}
              style={{
                width: isCentre ? "250px" : "180px",
                transform: isReduced
                  ? undefined
                  : `rotateY(${offset * -55}deg) scale(${isCentre ? 1 : 0.86})`,
                transitionDuration: isReduced ? "0ms" : "500ms",
              }}
            >
              <ArchFrame surface="light" className="mb-3 aspect-[4/5] w-full">
                <div
                  className="flex h-full w-full flex-col items-center justify-center p-4"
                  style={{ backgroundColor: theme.washHex }}
                >
                  <StarGlyph size={14} className="mb-3 text-[var(--gold-700)]" />
                  <span
                    className="h-6 w-6 rounded-full border border-white/60"
                    style={{ backgroundColor: theme.accentHex }}
                    aria-hidden="true"
                  />
                </div>
              </ArchFrame>
              <p className="font-display text-xl text-[var(--burgundy-800)]">{theme.name}</p>
              <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-muted)]">{theme.tagline}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous theme"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[rgb(74_14_30_/_0.25)] bg-[var(--white)] text-[var(--burgundy-800)] hover:bg-[var(--ivory-100)]"
        >
          ←
        </button>
        <span className="font-micro text-xs text-[var(--ink-muted)] tabular-nums">
          {String(centreIdx + 1).padStart(2, "0")} / {String(themes.length).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next theme"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[rgb(74_14_30_/_0.25)] bg-[var(--white)] text-[var(--burgundy-800)] hover:bg-[var(--ivory-100)]"
        >
          →
        </button>
      </div>
    </div>
  );
}
