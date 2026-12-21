"use client";

import dynamic from "next/dynamic";

const HomeAnimatedSections = dynamic(
  () =>
    import("@/components/marketing/HomeAnimatedSections").then(
      (m) => m.HomeAnimatedSections,
    ),
  {
    ssr: false,
    loading: () => (
      <section
        id="how-it-works"
        aria-label="Loading studio overview"
        className="bg-[var(--surface-page)] px-5 py-16 sm:px-8"
      >
        <div className="mx-auto max-w-[1280px] space-y-6">
          <div className="mx-auto h-7 w-40 rounded-full bg-[var(--surface-card)]" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[268px] rounded-[28px] border border-[var(--border-subtle)] bg-[var(--surface-card)]"
              />
            ))}
          </div>
        </div>
      </section>
    ),
  },
);

/**
 * Code-splits Motion (`motion/react`) below the fold on Home so the first-load JS budget
 * stays strictly <= 150 KB gzip while delivering full Framer Motion choreography.
 */
export function HomeSectionsLoader() {
  return <HomeAnimatedSections />;
}
