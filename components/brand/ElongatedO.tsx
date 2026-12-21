import type { CSSProperties } from "react";

type ElongatedOProps = {
  className?: string;
  label?: string;
  strokeWidth?: number;
  style?: CSSProperties;
};

/**
 * Editorial stretched-capsule "O" typographic mark inspired by architectural signage.
 * Intended strictly for focal editorial words (e.g. "Lookbook", "Discover", "Story")
 * and never alters the spelling of "AURÉVE" / "Auréve".
 */
export function ElongatedO({
  className = "",
  label = "o",
  strokeWidth = 5.4,
  style,
}: ElongatedOProps) {
  return (
    <span
      role="img"
      aria-label={label}
      style={style}
      className={`inline-flex items-center justify-center align-baseline mx-[0.04em] translate-y-[0.04em] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-x-110 ${className}`}
    >
      <svg
        viewBox="0 0 88 42"
        className="h-[0.7em] w-[1.32em] overflow-visible"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="4"
          y="4"
          width="80"
          height="34"
          rx="17"
          stroke="currentColor"
          strokeWidth={strokeWidth}
        />
      </svg>
    </span>
  );
}
