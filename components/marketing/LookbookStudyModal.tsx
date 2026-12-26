"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import type { LookbookPhotoItem } from "@/lib/lookbook/server-catalog";
import { getDesignerEyeNotes } from "@/lib/lookbook/study-notes";

type LookbookStudyModalProps = {
  item: LookbookPhotoItem | null;
  onClose: () => void;
};

/**
 * Magazine-style split-view "Designer's Eye" inspection drawer/modal.
 * Lazy-loaded strictly on Lookbook card click so initial Home JS stays lean.
 */
export function LookbookStudyModal({ item, onClose }: LookbookStudyModalProps) {
  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [item, onClose]);

  if (!item) return null;

  const dossier = getDesignerEyeNotes(item);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-modal-title"
      data-lenis-prevent
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[rgb(16_6_10_/_0.68)] p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative grid max-h-[92dvh] w-full max-w-[1040px] grid-cols-1 overflow-y-auto border border-[var(--border-strong)] bg-[var(--surface-page)] text-[var(--text-primary)] md:grid-cols-12 md:overflow-hidden"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close study inspection"
          className="absolute top-3 right-3 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-page)]/90 text-[var(--text-primary)] backdrop-blur-md transition-colors hover:bg-[var(--text-primary)] hover:text-[var(--surface-page)] sm:top-4 sm:right-4"
        >
          <X size={16} aria-hidden="true" />
        </button>

        {/* Left Column: Large Framed Editorial Visual */}
        <div className="relative aspect-[4/3] w-full bg-[#160A0E] md:col-span-6 md:aspect-auto md:min-h-[540px]">
          <img
            src={item.imageSrc}
            alt={item.label}
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
          />
          <div className="pointer-events-none absolute inset-x-5 bottom-4 flex items-center justify-between font-mono text-[10px] tracking-[0.18em] uppercase text-[#FAF9F6]/85">
            <span>STUDY {item.index}</span>
            <span>{dossier.directionTag}</span>
          </div>
        </div>

        {/* Right Column: Structured "Designer's Eye" Dossier */}
        <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6 md:max-h-[92dvh] md:overflow-y-auto md:p-10">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[var(--text-accent)]">
              DESIGNER&apos;S EYE · STUDY {item.index}
            </p>
            <h3
              id="study-modal-title"
              className="font-display mt-2.5 pr-8 text-[clamp(1.65rem,2.6vw,2.35rem)] leading-[1.08] font-normal tracking-[-0.015em] text-[var(--text-primary)]"
            >
              {item.label}
            </h3>

            <dl className="mt-6 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {/* Direction */}
              <div className="py-4">
                <dt className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
                  Direction
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                  {dossier.direction}
                </dd>
              </div>

              {/* Material & Color Palette */}
              <div className="py-4">
                <dt className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
                  Material &amp; Color Palette
                </dt>
                <dd className="mt-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    {dossier.swatches.map((swatch) => (
                      <div key={swatch.name} className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <span className="font-mono text-[10px] tracking-[0.06em] text-[var(--text-secondary)]">
                          {swatch.name}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {dossier.materialsCallout}
                  </p>
                </dd>
              </div>

              {/* Lighting Strategy */}
              <div className="py-4">
                <dt className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
                  Lighting Strategy
                </dt>
                <dd className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  {dossier.lightingStrategy}
                </dd>
              </div>

              {/* Spatial Rationale */}
              <div className="py-4">
                <dt className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
                  Spatial Rationale
                </dt>
                <dd className="mt-1.5 text-[13.5px] leading-[1.65] text-[var(--text-secondary)]">
                  {dossier.spatialRationale}
                </dd>
              </div>
            </dl>
          </div>

          {/* Action Bridge */}
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Link
              href={dossier.studioHref}
              onClick={onClose}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-5 py-2.5 font-mono text-[10.5px] tracking-[0.16em] uppercase text-[var(--surface-page)] transition-colors hover:bg-transparent hover:text-[var(--text-primary)]"
            >
              <span>Explore in 3D Studio</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href={dossier.inquiryHref}
              onClick={onClose}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-[var(--border-strong)] px-5 py-2.5 font-mono text-[10.5px] tracking-[0.14em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-accent)] hover:text-[var(--text-accent)]"
            >
              <span>Inquire About This Direction</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
