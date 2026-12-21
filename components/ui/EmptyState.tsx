import { PillButton } from "@/components/ui/PillButton";

/**
 * R18 In-character Empty State with 4-frame hairline gallery wall wireframe
 * (INSPIRATION-ANALYSIS.md §3 F30, DESIGN.md §10.8).
 */
export function EmptyState({
  eyebrow = "CHECK BACK",
  title,
  body,
  actionLabel,
  actionHref,
}: {
  eyebrow?: string;
  title: string;
  body: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-16 text-center">
      {/* 4-frame hairline gallery arch wall wireframe */}
      <div className="mb-8 flex items-end justify-center gap-3" aria-hidden="true">
        <div className="h-20 w-12 arch-window border border-[rgb(74_14_30_/_0.24)]" />
        <div className="h-28 w-16 arch-window border border-[color-mix(in_srgb,var(--gold-700)_45%,transparent)]" />
        <div className="h-28 w-16 arch-window border border-[color-mix(in_srgb,var(--gold-700)_45%,transparent)]" />
        <div className="h-20 w-12 arch-window border border-[rgb(74_14_30_/_0.24)]" />
      </div>

      <p className="font-micro text-[var(--gold-700)]">{eyebrow}</p>
      <h2 className="font-display mt-2 text-3xl text-[var(--burgundy-800)]">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">{body}</p>
      {actionLabel && actionHref ? (
        <PillButton href={actionHref} variant="secondary-light" className="mt-6">
          {actionLabel}
        </PillButton>
      ) : null}
    </div>
  );
}
