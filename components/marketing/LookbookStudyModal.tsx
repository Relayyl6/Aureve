"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import type { LookbookPhotoItem } from "@/lib/lookbook/server-catalog";
import { getDesignerEyeNotes } from "@/lib/lookbook/study-notes";
import { saveInquiryContext } from "@/lib/inquiry-context";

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

        {/* Right Column: Minimal Editorial "Designer's Eye" Spread */}
        <div className="flex flex-col justify-between p-6 sm:p-9 md:col-span-6 md:max-h-[92dvh] md:overflow-y-auto md:p-11">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[var(--text-accent)]">
              STUDY {item.index} · {dossier.direction}
            </p>
            <h3
              id="study-modal-title"
              className="font-display mt-3 pr-10 text-[clamp(1.75rem,2.7vw,2.45rem)] leading-[1.06] font-normal tracking-[-0.015em] text-[var(--text-primary)]"
            >
              {item.label}
            </h3>

            <p className="mt-5 max-w-[44ch] text-[14.5px] leading-[1.7] text-[var(--text-secondary)]">
              {dossier.spatialRationale}
            </p>

            {/* Quiet 1px hairline + minimalist Material, Palette & Light colophon */}
            <div className="mt-7 border-t border-[var(--border-subtle)] pt-6">
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-[9.5px] tracking-[0.18em] uppercase text-[var(--text-muted)]">
                  Palette
                </span>
                <div className="flex items-center gap-2">
                  {dossier.swatches.map((swatch) => (
                    <span
                      key={swatch.name}
                      title={swatch.name}
                      aria-label={swatch.name}
                      className="h-4 w-4 rounded-full border border-white/15 ring-1 ring-black/10"
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <dl className="mt-5 space-y-3 text-[13px] leading-relaxed">
                <div className="grid grid-cols-[76px_1fr] items-baseline gap-3">
                  <dt className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                    Materials
                  </dt>
                  <dd className="text-[var(--text-secondary)]">{dossier.materialsCallout}</dd>
                </div>
                <div className="grid grid-cols-[76px_1fr] items-baseline gap-3">
                  <dt className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                    Light
                  </dt>
                  <dd className="text-[var(--text-secondary)]">{dossier.lightingStrategy}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Clean single-line Action Bridge */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-6">
            <Link
              href={dossier.studioHref}
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap border border-[var(--text-primary)] bg-[var(--text-primary)] px-5 py-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--surface-page)] transition-colors hover:bg-transparent hover:text-[var(--text-primary)]"
            >
              <span>Explore in 3D Studio</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href={dossier.inquiryHref}
              onClick={() => {
                saveInquiryContext({
                  kind: "lookbook",
                  title: item.label,
                  subtitle: dossier.direction,
                  badge: `STUDY ${item.index} · ${dossier.directionTag}`,
                  imageSrc: item.imageSrc,
                  description: dossier.spatialRationale,
                  materials: dossier.materialsCallout,
                  lighting: dossier.lightingStrategy,
                  themeId: dossier.studioHref.match(/theme=([a-z0-9-]+)/i)?.[1] ?? undefined,
                  swatches: dossier.swatches.map((s) => ({ hex: s.hex, name: s.name })),
                  sourceUrl: dossier.studioHref,
                  capturedAt: new Date().toISOString(),
                });
                onClose();
              }}
              className="inline-flex min-h-[42px] items-center justify-center whitespace-nowrap px-3 py-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-secondary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--text-accent)] hover:decoration-[var(--text-accent)]"
            >
              Inquire
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
