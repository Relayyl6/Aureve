"use client";

/**
 * Polite live region announcing configurator state, save, error, and tier shifts
 * (ACCESSIBILITY-PERFORMANCE.md §4.2, COMPONENTS.md §5.3).
 * Reduced-motion behaviour: screen-reader-only region with zero visual motion.
 */
export function LiveAnnouncer({ message }: { message: string }) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </div>
  );
}
