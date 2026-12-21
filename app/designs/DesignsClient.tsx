"use client";

import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DesignLine } from "@/components/gallery/DesignLine";
import { DesignLineSkeleton } from "@/components/gallery/DesignLineSkeleton";
import { useUserSavedDesigns } from "@/lib/user-designs-client";
import { GALLERY_PREFERENCE_THEMES } from "@/lib/gallery/theme-collections";

const DIRECTION_DISPLAY_META: Readonly<
  Record<string, { label: string; badge: string }>
> = {
  sports: { label: "Sports & Football", badge: "Match-Day Lounge" },
  anime: { label: "Anime & Manga", badge: "Collector Study" },
  "oak-heritage": { label: "Oak & Heritage", badge: "Oak-Filled Craft" },
  "lifestyle-music": { label: "Personalised Lifestyle: Music", badge: "Listening Salon" },
  "lifestyle-film": { label: "Personalised Lifestyle: Film", badge: "Screening Lounge" },
  "lifestyle-travel": { label: "Personalised Lifestyle: Travel", badge: "Collected Travel" },
  "lifestyle-art": { label: "Personalised Lifestyle: Art", badge: "Gallery Living" },
  japandi: { label: "Japandi / Wabi-Sabi", badge: "Calm Minimalism" },
  "contemporary-luxury": { label: "Contemporary Luxury", badge: "Regal Salon" },
  bespoke: { label: "Bespoke Atelier", badge: "Fully Custom" },
};

/**
 * Interactive Design Line view showing user-saved 3D designs and 10 curated studio directions.
 */
export function DesignsClient() {
  const { designs, loading, deletingId, deleteDesign } = useUserSavedDesigns();

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-page)] text-[var(--text-primary)]">
      <Header />
      <main
        id="main-content"
        className="flex-1 bg-[var(--surface-page)] px-5 py-12 text-[var(--text-primary)] sm:px-8 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] space-y-14">
          {loading ? (
            <DesignLineSkeleton />
          ) : (
            <DesignLine
              designs={designs}
              onDelete={deleteDesign}
              deletingId={deletingId}
            />
          )}

          <section aria-labelledby="curated-directions-heading">
            <div className="mb-10 h-px w-full bg-[var(--border-subtle)]" aria-hidden="true" />

            <div className="flex flex-col items-center text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--chip-bg)] px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(26,18,21,0.04)]">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[var(--text-accent)]"
                >
                  <circle
                    cx="8"
                    cy="8"
                    r="6"
                    stroke="currentColor"
                    strokeWidth="1.15"
                    strokeOpacity="0.35"
                  />
                  <circle cx="8" cy="8" r="2.25" fill="currentColor" />
                </svg>
                <span>ALL 10 CURATED DIRECTIONS</span>
              </span>
              <h2
                id="curated-directions-heading"
                className="font-display mx-auto mt-4 max-w-3xl text-center text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.1] tracking-[-0.02em] text-[var(--text-primary)]"
              >
                Choose Any Starting Direction And Step Straight Into 3D.
              </h2>
              <p className="mx-auto mt-2.5 max-w-xl text-center text-sm text-[var(--text-secondary)]">
                Each direction opens with tailored wall finishes, furniture pairings, and lighting —
                ready for you to customise piece by piece or pair with your own uploaded artwork.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {GALLERY_PREFERENCE_THEMES.map((theme) => {
                const meta = DIRECTION_DISPLAY_META[theme.id];
                const title = meta?.label ?? theme.name;
                const badge = meta?.badge ?? theme.shortName;
                const swatches = [theme.accentHex, theme.secondaryHex, theme.washHex];

                return (
                  <Link
                    key={theme.id}
                    href={`/visualise#theme=${theme.id}`}
                    className="group flex flex-col justify-between rounded-[28px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-[0_18px_40px_rgba(28,18,22,0.14)]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-[var(--surface-media)]">
                      <img
                        src={theme.imageSrc}
                        alt={`${title} interior direction`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#1C1216]/35 via-[#1C1216]/12 to-transparent"
                      />
                      <span className="absolute top-3 left-3 rounded-full border border-white/35 bg-white/80 px-3 py-1 text-[11px] font-medium text-[#1C1216] backdrop-blur-md">
                        {badge}
                      </span>
                      <div
                        aria-hidden="true"
                        className="absolute top-3.5 right-3.5 flex items-center gap-1.5"
                      >
                        {swatches.map((hex, idx) => (
                          <span
                            key={`${theme.id}-${idx}`}
                            className="h-3 w-3 rounded-full shadow-sm ring-1 ring-white/70"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between px-3 pt-4 pb-2.5">
                      <div>
                        <h3 className="font-display text-[23px] leading-snug text-[var(--text-primary)]">
                          {title}
                        </h3>
                        <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                          {theme.tagline}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-4 py-1.5 text-xs font-medium text-[var(--text-accent)] shadow-[0_2px_8px_rgba(28,18,22,0.05)] transition-colors group-hover:bg-[var(--chip-hover-bg)] group-hover:text-[var(--chip-hover-text)]">
                          <span>Enter in 3D →</span>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
