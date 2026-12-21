"use client";

/**
 * Viewport-triggered section reveal using MOTION.md tokens.
 * Reduced-motion behaviour: renders immediately with zero translation or delay.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

export function Reveal({
  children,
  className = "",
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const { isReduced } = useMotionLevel();
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    if (disabled || isReduced || typeof IntersectionObserver === "undefined") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return;

    const frame = requestAnimationFrame(() => setShown(false));
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [disabled, isReduced]);

  return (
    <div
      ref={ref}
      className={className}
      style={
        isReduced || disabled
          ? undefined
          : {
              opacity: shown ? 1 : 0,
              transform: shown ? "translateY(0px)" : "translateY(20px)",
              transition: "opacity 0.6s cubic-bezier(0.16,1,0.3,1), transform 0.6s cubic-bezier(0.16,1,0.3,1)",
            }
      }
    >
      {children}
    </div>
  );
}
