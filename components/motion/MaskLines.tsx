"use client";

/**
 * Line-masked display headline primitive (MOTION.md §5).
 * Reduced-motion behaviour: renders all headline lines statically without stagger or slide.
 */
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

export function MaskLines({
  lines,
  className = "",
  as = "h1",
}: {
  lines: string[];
  className?: string;
  as?: "h1" | "h2" | "p";
}) {
  useMotionLevel();
  const Tag = as;
  return (
    <Tag className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block">
          {line}
        </span>
      ))}
    </Tag>
  );
}
