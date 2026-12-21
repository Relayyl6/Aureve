"use client";

/**
 * Material/colour swatch radio option (DESIGN.md §5, ACCESSIBILITY-PERFORMANCE.md §4.1–4.2).
 * Always pairs colour with a visible text name and non-colour selected mark.
 * Reduced-motion behaviour: colour transition only, instant state feedback.
 */
export function Swatch({
  name,
  hex,
  selected = false,
  onSelect,
}: {
  name: string;
  hex: string;
  selected?: boolean;
  onSelect?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      role="radio"
      aria-checked={selected}
      className={`group flex min-h-[44px] items-center gap-3 rounded-full border px-3 py-1.5 text-left transition-colors ${
        selected
          ? "border-[var(--gold-700)] bg-[var(--ivory-100)]"
          : "border-[rgb(74_14_30_/_0.18)] bg-[var(--white)] hover:border-[var(--burgundy-800)]"
      }`}
    >
      <span
        className="relative h-7 w-7 shrink-0 rounded-full border border-[rgb(43_26_31_/_0.2)] ring-2 ring-[var(--ivory-50)]"
        style={{ backgroundColor: hex }}
        aria-hidden="true"
      />
      <span className="text-sm text-[var(--ink)]">{name}</span>
      {selected ? (
        <span className="ml-auto text-xs font-medium text-[var(--burgundy-800)]" aria-hidden="true">
          ✓
        </span>
      ) : null}
    </button>
  );
}
