"use client";

import { useMemo } from "react";
import { Backdrop } from "@/components/ui/Backdrop";
import { PillButton } from "@/components/ui/PillButton";
import { copy } from "@/lib/copy";

type QrHandoffProps = {
  open: boolean;
  url: string;
  onClose: () => void;
};

/**
 * Generates a deterministic 21×21 visual QR-style matrix with standard finder patterns
 * seeded from the target URL (visual hand-off placeholder; Phase 3 pairs with real-size AR).
 */
function buildDeterministicMatrix(seedText: string): boolean[][] {
  const size = 21;
  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => false));

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        const row = grid[oy + y];
        if (row) row[ox + x] = border || inner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder =
        (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
      if (inFinder) continue;
      hash ^= (x + 1) * (y + 3);
      hash = Math.imul(hash, 16777619);
      const row = grid[y];
      if (row) row[x] = (hash & 1) === 1;
    }
  }
  return grid;
}

/**
 * R16 Continue on your phone QR hand-off modal (INSPIRATION-ANALYSIS.md F29, PAGES.md §4b).
 * Reduced-motion behaviour: opens immediately without scale/fade motion.
 */
export function QrHandoff({ open, url, onClose }: QrHandoffProps) {
  const matrix = useMemo(() => buildDeterministicMatrix(url), [url]);
  if (!open) return null;

  return (
    <>
      <Backdrop open={open} onClose={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.gallery.handoffTitle}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="w-full max-w-sm rounded-2xl border border-[color-mix(in_srgb,var(--gold-400)_55%,transparent)] bg-[var(--ivory-50)] p-7 text-center text-[var(--ink)] shadow-[var(--shadow-sheet)]">
          <p className="font-micro text-[var(--gold-700)]">Mobile Hand-off</p>
          <h2 className="font-display mt-2 text-3xl text-[var(--burgundy-800)]">
            {copy.gallery.handoffTitle}
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">{copy.gallery.handoffBody}</p>

          <div className="mx-auto my-6 inline-block rounded-xl border border-[rgb(74_14_30_/_0.2)] bg-[var(--white)] p-4">
            <svg
              width="168"
              height="168"
              viewBox="0 0 21 21"
              role="img"
              aria-label={`QR code for ${url}`}
              className="text-[var(--burgundy-950)]"
            >
              {matrix.map((row, y) =>
                row.map((filled, x) =>
                  filled ? (
                    <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
                  ) : null,
                ),
              )}
            </svg>
          </div>

          <p className="mb-5 truncate rounded-lg bg-[var(--ivory-100)] px-3 py-2 text-xs text-[var(--ink-muted)]">
            {url}
          </p>

          <PillButton variant="primary" onClick={onClose} className="w-full">
            {copy.gallery.handoffClose}
          </PillButton>
        </div>
      </div>
    </>
  );
}
