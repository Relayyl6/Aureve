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
      className={`inline-flex shrink-0 flex-nowrap items-center rounded-full border p-0.5 backdrop-blur-sm ${border} ${className}`}
    >
      <button
        type="button"
        aria-label="Gallery"
        aria-pressed={view === "gallery"}
        onClick={() => onChange("gallery")}
        className={`inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 font-micro text-[11px] transition-colors sm:min-h-[36px] sm:px-4 ${
          view === "gallery"
            ? isDark
              ? "bg-[var(--ivory-50)] text-[var(--burgundy-950)]"
              : "bg-[var(--burgundy-800)] text-[var(--ivory-50)]"
            : isDark
              ? "text-[var(--ivory-50)]/80 hover:text-[var(--ivory-50)]"
              : "text-[var(--ink-muted)] hover:text-[var(--burgundy-800)]"
        }`}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <path d="M2.5 13.5V7.5a5.5 5.5 0 0 1 11 0v6" />
          <path d="M5.5 13.5V8.5a2.5 2.5 0 0 1 5 0v5" />
        </svg>
        <span className="hidden sm:inline">Gallery</span>
      </button>
      <button
        type="button"
        aria-label="List"
        aria-pressed={view === "list"}
        onClick={() => onChange("list")}
        className={`inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 font-micro text-[11px] transition-colors sm:min-h-[36px] sm:px-4 ${
          view === "list"
            ? isDark
              ? "bg-[var(--ivory-50)] text-[var(--burgundy-950)]"
              : "bg-[var(--burgundy-800)] text-[var(--ivory-50)]"
            : isDark
              ? "text-[var(--ivory-50)]/80 hover:text-[var(--ivory-50)]"
              : "text-[var(--ink-muted)] hover:text-[var(--burgundy-800)]"
        }`}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <rect x="2.2" y="2.5" width="4.8" height="4.8" rx="1" />
          <rect x="9" y="2.5" width="4.8" height="4.8" rx="1" />
          <rect x="2.2" y="9" width="4.8" height="4.8" rx="1" />
          <rect x="9" y="9" width="4.8" height="4.8" rx="1" />
        </svg>
        <span className="hidden sm:inline">List</span>
      </button>
    </div>
  );
}
