type WordmarkProps = {
  surface?: "light" | "dark";
  showDescriptor?: boolean;
  brandDisplay?: string;
  descriptor?: string;
  className?: string;
};

/**
 * Placeholder live-font SVG/typographic lockup for AURÉVE INTERIORS (BRAND-ASSETS.md §4).
 * Swaps cleanly to the vector master when received; never renders ™/® unless confirmed.
 */
export function Wordmark({
  surface = "light",
  showDescriptor = true,
  brandDisplay = "AURÉVE",
  descriptor = "Studio",
  className = "",
}: WordmarkProps) {
  const wordColor =
    surface === "dark"
      ? "text-[var(--gold-300)]"
      : "text-[var(--burgundy-800)] [[data-appearance=burgundy]_&]:text-[var(--gold-300)]";
  const ruleColor =
    surface === "dark"
      ? "bg-[var(--gold-400)]/60"
      : "bg-[var(--burgundy-800)]/25 [[data-appearance=burgundy]_&]:bg-[var(--gold-400)]/60";
  const descColor =
    surface === "dark"
      ? "text-[var(--ivory-50)]/85"
      : "text-[var(--ink-muted)] [[data-appearance=burgundy]_&]:text-[var(--ivory-50)]/85";

  return (
    <span className={`inline-flex flex-col items-center leading-none select-none ${className}`}>
      <span
        className={`font-display text-2xl sm:text-[1.7rem] font-semibold tracking-[0.06em] ${wordColor}`}
      >
        {brandDisplay}
      </span>
      {showDescriptor ? (
        <span className="mt-1 flex w-full items-center gap-2">
          <span className={`h-px flex-1 ${ruleColor}`} aria-hidden="true" />
          <span
            className={`font-label text-[0.58rem] tracking-[0.28em] ${descColor}`}
          >
            {descriptor}
          </span>
          <span className={`h-px flex-1 ${ruleColor}`} aria-hidden="true" />
        </span>
      ) : null}
    </span>
  );
}
