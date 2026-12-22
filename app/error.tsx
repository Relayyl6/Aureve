"use client";

import { useEffect } from "react";
import { PillButton } from "@/components/ui/PillButton";

/**
 * Global error boundary (PAGES.md §15).
 * Recovers automatically once if a client hits a stale deployment chunk error.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (error?.name !== "ChunkLoadError" && !/loading chunk|failed to fetch dynamically/i.test(error?.message ?? "")) {
      return;
    }
    try {
      if (!sessionStorage.getItem("aureve:chunk-reload")) {
        sessionStorage.setItem("aureve:chunk-reload", "1");
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }, [error]);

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
