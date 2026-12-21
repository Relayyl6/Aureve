"use client";

/**
 * Arch-shaped reveal wrapper (MOTION.md §5).
 * Reduced-motion behaviour: disables clip-path/opacity transition and renders immediately.
 */
import type { ReactNode } from "react";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";
import { dur, ease } from "@/lib/motion/tokens";

const outExpoCss = `cubic-bezier(${ease.outExpo.join(",")})`;
const inOutQuartCss = `cubic-bezier(${ease.inOutQuart.join(",")})`;

export function ArchReveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { isReduced } = useMotionLevel();
  return (
    <div
      className={className}
      style={
        isReduced
          ? undefined
          : {
              transition: `clip-path ${dur.lg}s ${inOutQuartCss}, opacity ${dur.md}s ${outExpoCss}`,
            }
      }
    >
      {children}
    </div>
  );
}
