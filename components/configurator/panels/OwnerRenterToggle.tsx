"use client";

import { copy } from "@/lib/copy";

type OwnerRenterToggleProps = {
  mode: "owner" | "renter";
  onChange: (mode: "owner" | "renter") => void;
  isDark?: boolean;
  compact?: boolean;
};

/**
 * Owner / Renter mode segmented toggle (DECISIONS.md D-06, COMPONENTS.md §5.3).
 * Reduced-motion behaviour: colour change only, instant ARIA state update.
 */
export function OwnerRenterToggle({
  mode,
  onChange,
  isDark = false,
  compact = false,
}: OwnerRenterToggleProps) {
  const mutedText = isDark ? "text-[var(--ivory-50)]/68" : "text-[var(--ink-muted)]";
  const trackClass = isDark
    ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-[var(--ivory-50)]/8"
    : "border-[rgb(74_14_30_/_0.2)] bg-[var(--white)]";
  const activeBtn = isDark
    ? "bg-[var(--burgundy-700)] text-[var(--ivory-50)]"
    : "bg-[var(--burgundy-800)] text-[var(--ivory-50)]";
  const idleBtn = isDark ? "text-[var(--ivory-50)]/80" : "text-[var(--ink)]";
  const btnSize = compact ? "min-h-[34px] flex-1 px-3 text-xs" : "min-h-[44px] px-5 text-sm";

  return (
    <div className="flex flex-col gap-2">
      <span className={`font-micro ${compact ? "text-[10px]" : ""} ${mutedText}`}>
        {copy.viz.ownTitle}
      </span>
      <div
        role="group"
        aria-label={copy.viz.ownTitle}
        className={`inline-flex rounded-full border p-1 ${compact ? "w-full" : ""} ${trackClass}`}
      >
        <button
          type="button"
          aria-pressed={mode === "owner"}
          onClick={() => onChange("owner")}
          className={`${btnSize} rounded-full font-medium transition-colors ${
            mode === "owner" ? activeBtn : idleBtn
          }`}
        >
          {copy.viz.ownOption}
        </button>
        <button
          type="button"
          aria-pressed={mode === "renter"}
          onClick={() => onChange("renter")}
          className={`${btnSize} rounded-full font-medium transition-colors ${
            mode === "renter" ? activeBtn : idleBtn
          }`}
        >
          {copy.viz.rentOption}
        </button>
      </div>
      {mode === "renter" ? (
        <p className={`max-w-xs text-xs ${mutedText}`}>{copy.viz.ownNote}</p>
      ) : null}
    </div>
  );
}
