"use client";

import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type BackdropProps = {
  open: boolean;
  onClose?: () => void;
  lite?: boolean;
};

/**
 * R10 Blur-and-dim backdrop for drawers and modals (DESIGN.md §10.4, MOTION.md §11.6).
 * Uses solid/dim without backdrop-filter on lite/T2 devices for mobile frame safety.
 * Reduced-motion behaviour: fades instantaneously without blur interpolation.
 */
export function Backdrop({ open, onClose, lite = false }: BackdropProps) {
  const { isReduced } = useMotionLevel();
  if (!open) return null;

  return (
    <div
      aria-hidden="true"
      onClick={onClose}
      className={`fixed inset-0 z-40 ${
        lite ? "bg-[rgb(18_14_16_/_0.58)]" : "bg-[rgb(18_14_16_/_0.38)] backdrop-blur-[8px]"
      } ${isReduced ? "" : "transition-opacity duration-300"}`}
    />
  );
}
