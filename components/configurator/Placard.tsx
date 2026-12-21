"use client";

import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type PlacardProps = {
  title: string;
  finish: string;
  visible: boolean;
};

/**
 * R4 Gallery placard under a focused object (INSPIRATION-ANALYSIS.md F10, MOTION.md §11.2).
 * Reduced-motion behaviour: appears immediately without fade delay.
 */
export function Placard({ title, finish, visible }: PlacardProps) {
  const { isReduced } = useMotionLevel();
  if (!visible) return null;

  return (
    <div
      className={`pointer-events-none rounded-lg border border-[color-mix(in_srgb,var(--gold-400)_55%,transparent)] bg-[var(--ivory-50)]/95 px-4 py-2.5 text-[var(--ink)] shadow-[var(--shadow-sheet)] backdrop-blur-sm ${
        isReduced ? "" : "transition-opacity duration-300"
      }`}
    >
      <p className="font-display text-lg leading-tight text-[var(--burgundy-800)]">{title}</p>
      <p className="font-micro mt-0.5 text-[10px] text-[var(--ink-muted)]">{finish}</p>
    </div>
  );
}
