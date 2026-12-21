"use client";

type ViewToggleProps = {
  view: "gallery" | "list";
  onChange: (view: "gallery" | "list") => void;
  surface?: "light" | "dark";
  className?: string;
};

/**
 * R7 Gallery | List hairline pill toggle (DESIGN.md §10.1–10.2, COMPONENTS.md §5.4).
 * Reduced-motion behaviour: immediate state toggle without spring animation.
 */
export function ViewToggle({
  view,
  onChange,
  surface = "light",
  className = "",
}: ViewToggleProps) {
  const isDark = surface === "dark";
  const border = isDark
    ? "border-[color-mix(in_srgb,var(--gold-400)_55%,transparent)] bg-[var(--burgundy-950)]/75"
    : "border-[rgb(74_14_30_/_0.25)] bg-[var(--ivory-50)]/90";

  return (
    <div
      role="group"
      aria-label="View mode"
      className={`inline-flex rounded-full border p-0.5 backdrop-blur-sm ${border} ${className}`}
    >
      <button
        type="button"
        aria-pressed={view === "gallery"}
        onClick={() => onChange("gallery")}
        className={`min-h-[36px] rounded-full px-4 font-micro text-[11px] transition-colors ${
          view === "gallery"
            ? isDark
              ? "bg-[var(--ivory-50)] text-[var(--burgundy-950)]"
              : "bg-[var(--burgundy-800)] text-[var(--ivory-50)]"
            : isDark
              ? "text-[var(--ivory-50)]/80 hover:text-[var(--ivory-50)]"
              : "text-[var(--ink-muted)] hover:text-[var(--burgundy-800)]"
        }`}
      >
        Gallery
      </button>
      <button
        type="button"
        aria-pressed={view === "list"}
        onClick={() => onChange("list")}
        className={`min-h-[36px] rounded-full px-4 font-micro text-[11px] transition-colors ${
          view === "list"
            ? isDark
              ? "bg-[var(--ivory-50)] text-[var(--burgundy-950)]"
              : "bg-[var(--burgundy-800)] text-[var(--ivory-50)]"
            : isDark
              ? "text-[var(--ivory-50)]/80 hover:text-[var(--ivory-50)]"
              : "text-[var(--ink-muted)] hover:text-[var(--burgundy-800)]"
        }`}
      >
        List
      </button>
    </div>
  );
}
