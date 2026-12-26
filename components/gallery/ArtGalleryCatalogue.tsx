"use client";

import Link from "next/link";
import { saveInquiryContext } from "@/lib/inquiry-context";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setCustomArtUrl } from "@/lib/design-session";
import {
  ART_GALLERY_PIECES,
  type ArtGalleryPiece,
  type ArtPieceStatus,
} from "@/lib/gallery/art-catalogue";

type FilterValue = "All" | ArtPieceStatus;

const FILTERS: readonly FilterValue[] = [
  "All",
  "Available for Commission",
  "Studio Edition",
  "Exhibition Study",
];

/**
 * Intimate Exhibition Catalogue for /gallery (decoupled from main landing scroll & top header).
 * Each work bridges straight into the 3D Room Configurator via "Preview in 3D Room".
 */
export function ArtGalleryCatalogue() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterValue>("All");

  const visiblePieces =
    filter === "All"
      ? ART_GALLERY_PIECES
      : ART_GALLERY_PIECES.filter((piece) => piece.status === filter);

  const handlePreviewIn3D = (piece: ArtGalleryPiece) => {
    setCustomArtUrl(piece.imageUrl);
    router.push(`/visualise#theme=${encodeURIComponent(piece.roomThemeId)}`);
  };

  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] transition-colors duration-300">
      {/* Minimal Exhibition Header Bar (Decoupled from commercial top nav) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-page)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-5 py-4 sm:px-10">
          <Link
            href="/"
            className="inline-flex min-h-[38px] items-center gap-2 font-mono text-[10.5px] tracking-[0.18em] uppercase text-[var(--text-primary)] transition-colors hover:text-[var(--text-accent)]"
          >
            <span aria-hidden="true">←</span>
            <span>Return to Studio</span>
          </Link>

          <p className="hidden font-mono text-[10px] tracking-[0.26em] uppercase text-[var(--text-muted)] sm:block">
            AURÉVE STUDIO · ART WING
          </p>

          <Link
            href="/visualise"
            className="inline-flex min-h-[38px] items-center gap-1.5 border-b border-[var(--border-strong)] pb-0.5 font-mono text-[10.5px] tracking-[0.16em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-accent)] hover:text-[var(--text-accent)]"
          >
            <span>3D Studio</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-5 pt-14 pb-24 sm:px-10 sm:pt-20 sm:pb-28">
        {/* Exhibition Masthead */}
        <div className="grid grid-cols-1 gap-6 border-b border-[var(--border-subtle)] pb-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono text-[10.5px] tracking-[0.22em] uppercase text-[var(--text-accent)]">
              EXHIBITION CATALOGUE — WALL ART &amp; EDITIONS
            </p>
            <h1 className="font-display mt-4 text-[clamp(2.4rem,5.4vw,4.5rem)] leading-[0.98] font-normal tracking-[-0.025em] text-[var(--text-primary)]">
              The Gallery Wing
            </h1>
          </div>

          <p className="max-w-[44ch] text-[14.5px] leading-[1.7] text-[var(--text-secondary)] lg:col-span-5 lg:justify-self-end lg:text-right">
            Curated wall compositions conceived to live in dialogue with architectural plaster,
            millwork, and natural light. Select any plate to preview it directly on the walls of our
            3D Studio.
          </p>
        </div>

        {/* Hairline Filter Strip */}
        <div
          role="tablist"
          aria-label="Filter gallery works"
          className="no-scrollbar mt-7 flex items-center gap-5 overflow-x-auto border-b border-[var(--border-subtle)] pb-3.5"
        >
          {FILTERS.map((item) => {
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item)}
                className={`shrink-0 cursor-pointer border-b pb-1 font-mono text-[10.5px] tracking-[0.16em] uppercase transition-colors ${
                  active
                    ? "border-[var(--text-primary)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* Intimate Exhibition Plates Grid */}
        <ul className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          {visiblePieces.map((piece) => (
            <li key={piece.id} className="group flex flex-col">
              {/* Hairline Archival Plate Frame */}
              <div className="relative overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 transition-colors duration-300 group-hover:border-[var(--border-strong)] sm:p-5">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#180C10]">
                  <img
                    src={piece.imageUrl}
                    alt={piece.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.03]"
                  />
                </div>
              </div>

              {/* Minimal Plate Metadata */}
              <div className="mt-4 flex items-baseline justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-[var(--text-accent)]">
                    PLATE {piece.plate} · {piece.status}
                  </p>
                  <h2 className="font-display mt-1 truncate text-xl leading-snug font-normal text-[var(--text-primary)]">
                    {piece.title}
                  </h2>
                </div>
                <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[var(--text-muted)]">
                  {piece.year}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[var(--text-muted)]">
                <span>{piece.artist}</span>
                <span className="tabular-nums">{piece.dimensions}</span>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {piece.notes}
              </p>

              {/* 3D Bridge & Inquiry Actions */}
              <div className="mt-5 flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-3.5">
                <button
                  type="button"
                  onClick={() => handlePreviewIn3D(piece)}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10.5px] tracking-[0.15em] uppercase text-[var(--text-primary)] transition-colors hover:text-[var(--text-accent)]"
                >
                  <span>Preview in 3D Room</span>
                  <span aria-hidden="true">→</span>
                </button>
                <Link
                  href={`/contact?artwork=${encodeURIComponent(`${piece.title} (${piece.dimensions})`)}#consultation-form`}
                  onClick={() => {
                    saveInquiryContext({
                      kind: "gallery",
                      title: piece.title,
                      subtitle: `Gallery Exhibition · ${piece.artist}`,
                      badge: `WALL ART · ${piece.year}`,
                      imageSrc: piece.imageUrl,
                      description: piece.notes,
                      dimensions: piece.dimensions,
                      artist: piece.artist,
                      year: String(piece.year),
                      sourceUrl: "/gallery",
                      capturedAt: new Date().toISOString(),
                    });
                  }}
                  className="font-mono text-[10px] tracking-[0.15em] uppercase text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Inquire ↗
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
