"use client";

import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type PointerChipProps = {
  visible: boolean;
  x: number;
  y: number;
  label: string;
};

/**
 * R3 Cursor-following action pill ("CHANGE", "ENTER", "OPEN") on desktop pointer-fine devices
 * (INSPIRATION-ANALYSIS.md F08, DESIGN.md §10.7, MOTION.md §11.2).
 * Decorative duplicate of an accessible button/link name; hidden on touch and reduced motion.
 * Reduced-motion behaviour: hidden so pointer motion cues never appear.
 */
export function PointerChip({ visible, x, y, label }: PointerChipProps) {
  const { isReduced } = useMotionLevel();
  if (!visible || isReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 hidden h-7 items-center rounded-full bg-[var(--ink)] px-3.5 text-[11px] font-medium tracking-[0.18em] text-[var(--ivory-50)] uppercase shadow-[var(--shadow-sheet)] md:inline-flex"
      style={{
        transform: `translate3d(${x + 18}px, ${y - 34}px, 0)`,
        transition: "transform 90ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {label}
    </div>
  );
}
