import type { RefObject } from "react";

/**
 * Pinned-edge SVG horizontal divider whose center arches cleanly up or down
 * during scroll via `useClothScroll`, visually reinforcing the taut-cloth curve.
 */
export function ClothCurveDivider({
  pathRef,
  className = "",
}: {
  pathRef: RefObject<SVGPathElement | null>;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1200 32"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none h-7 w-full overflow-visible ${className}`}
    >
      <path
        ref={pathRef}
        d="M 0 16 Q 600 16 1200 16"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1.25"
      />
    </svg>
  );
}
