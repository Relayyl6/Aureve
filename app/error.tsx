"use client";

import { PillButton } from "@/components/ui/PillButton";

/**
 * Global error boundary (PAGES.md §15).
 * Reduced-motion behaviour: static render with no animations.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh flex-col items-center justify-center bg-[var(--ivory-50)] px-6 text-center"
    >
      <h1 className="font-display text-4xl text-[var(--burgundy-800)]">
        Something interrupted the room.
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">
        Please try again, or reach our studio directly on the consultation page.
      </p>
      <div className="mt-6 flex gap-4">
        <PillButton onClick={() => reset()} variant="primary">
          Try again
        </PillButton>
        <PillButton href="/contact" variant="secondary-light">
          Contact studio
        </PillButton>
      </div>
    </main>
  );
}
