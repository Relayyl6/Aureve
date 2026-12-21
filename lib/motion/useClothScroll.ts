"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, RefObject } from "react";

type UseClothScrollOptions = {
  disabled?: boolean;
  /** Listen to window scroll instead of the element's own overflow-y container. */
  useWindow?: boolean;
  /** Optional SVG <path> ref whose quadratic Bezier d-attribute bows while left/right edges stay pinned. */
  curvePathRef?: RefObject<SVGPathElement | null>;
};

/**
 * Tracks smoothed scroll velocity in a zero-re-render rAF loop and writes:
 *  - CSS custom property `--cloth-bend` (clamped [-1, 1]) onto `containerRef`
 *  - Optional quadratic Bezier `d` path on `curvePathRef` with pinned outer edges (`y = 16`)
 *    and an arching center control point (`16 +/- 14`), inspired by Shutabug's cloth scroll.
 */
export function useClothScroll<T extends HTMLElement = HTMLDivElement>({
  disabled = false,
  useWindow = false,
  curvePathRef,
}: UseClothScrollOptions = {}) {
  const containerRef = useRef<T>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (disabled) {
      el.style.setProperty("--cloth-bend", "0");
      if (curvePathRef?.current) {
        curvePathRef.current.setAttribute("d", "M 0 16 Q 600 16 1200 16");
      }
      return;
    }

    let lastScroll = useWindow ? window.scrollY : el.scrollTop;
    let targetBend = 0;
    let currentBend = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const getScrollY = () => (useWindow ? window.scrollY : el.scrollTop);

    const onScroll = () => {
      const next = getScrollY();
      const delta = next - lastScroll;
      lastScroll = next;
      // Scrolling down raises targetBend positive -> center arches slightly opposite scroll direction like taut cloth
      targetBend = Math.max(-1, Math.min(1, targetBend + delta * 0.016));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Exponential damping back toward flat rest state
      targetBend *= Math.exp(-dt * 9.5);
      if (Math.abs(targetBend) < 0.001) targetBend = 0;

      currentBend += (targetBend - currentBend) * (1 - Math.exp(-dt * 14));
      if (Math.abs(currentBend) < 0.0008 && targetBend === 0) currentBend = 0;

      el.style.setProperty("--cloth-bend", currentBend.toFixed(4));

      const pathEl = curvePathRef?.current;
      if (pathEl) {
        const ctrlY = (16 - currentBend * 14).toFixed(2);
        pathEl.setAttribute("d", `M 0 16 Q 600 ${ctrlY} 1200 16`);
      }

      rafId = requestAnimationFrame(tick);
    };

    const scrollTarget: Window | HTMLElement = useWindow ? window : el;
    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      scrollTarget.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafId);
      el.style.setProperty("--cloth-bend", "0");
    };
  }, [disabled, useWindow, curvePathRef]);

  return containerRef;
}

/**
 * Computes per-card transform anchored to `--cloth-bend` so outer viewport edges remain grounded
 * while the inner/center columns arch and bow smoothly as a continuous fabric sheet.
 */
export function clothCardStyle(
  index: number,
  columns: 2 | 3,
  disabled: boolean,
  baseStyle?: CSSProperties,
): CSSProperties | undefined {
  if (disabled) return baseStyle;

  if (columns === 2) {
    const isLeft = index % 2 === 0;
    const skewDeg = isLeft ? "-1.35deg" : "1.35deg";
    return {
      ...baseStyle,
      transformOrigin: isLeft ? "0% 50%" : "100% 50%",
      transform: `translate3d(0, calc(var(--cloth-bend, 0) * -12px), 0) skewY(calc(var(--cloth-bend, 0) * ${skewDeg}))`,
      willChange: "transform",
    };
  }

  const col = index % 3;
  const liftPx = col === 1 ? -22 : -8;
  const skewDeg = col === 0 ? "-1.5deg" : col === 2 ? "1.5deg" : "0deg";
  const origin = col === 0 ? "0% 50%" : col === 2 ? "100% 50%" : "50% 50%";

  return {
    ...baseStyle,
    transformOrigin: origin,
    transform: `translate3d(0, calc(var(--cloth-bend, 0) * ${liftPx}px), 0) skewY(calc(var(--cloth-bend, 0) * ${skewDeg}))`,
    willChange: "transform",
  };
}
