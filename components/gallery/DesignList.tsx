"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { ClothCurveDivider } from "@/components/ui/ClothCurveDivider";
import type { SavedDesignSummary } from "@/lib/design-session";
import { getPreferenceTheme } from "@/lib/gallery/theme-collections";
import { useClothScroll } from "@/lib/motion/useClothScroll";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

function getListPreviewImage(design: SavedDesignSummary): string {
  const snap = design.snapshots?.[0]?.dataUrl;
  if (typeof snap === "string" && snap.length > 0) return snap;
  return getPreferenceTheme(design.themeId).imageSrc || "/images/gallery/bespoke-atelier.jpg";
}

type DesignListProps = {
  designs: SavedDesignSummary[];
  onDelete?: (id: string) => void | Promise<void>;
  deletingId?: string | null;
};

/**
 * R7 Editorial list view twin for DesignLine (DESIGN.md §10.2, ACCESSIBILITY-PERFORMANCE.md §4.2b).
 * Default under reduced motion. Supports per-user delete with inline confirmation.
 */
export function DesignList({ designs, onDelete, deletingId = null }: DesignListProps) {
  const { isReduced } = useMotionLevel();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const curvePathRef = useRef<SVGPathElement>(null);
  const clothRef = useClothScroll<HTMLDivElement>({
    disabled: isReduced,
    useWindow: true,
    curvePathRef,
  });

  return (
    <div ref={clothRef}>
      <ClothCurveDivider pathRef={curvePathRef} className="-mb-2 text-[var(--text-accent)]" />
      <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-5 sm:px-6">
        {designs.map((design, idx) => {
          const previewSrc = getListPreviewImage(design);
          return (
            <li
              key={design.id}
              style={
                isReduced
                  ? undefined
                  : {
                      transform: `translate3d(0, calc(var(--cloth-bend, 0) * -9px), 0) perspective(900px) rotateX(calc(var(--cloth-bend, 0) * 2deg))`,
                      willChange: "transform",
                    }
              }
              className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
            >
            <div className="flex min-w-0 items-center gap-4">
              <span className="font-micro w-6 shrink-0 text-xs text-[var(--text-accent)] tabular-nums">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#1C1216]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSrc}
                  alt={`${design.title} preview`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display truncate text-xl text-[var(--text-primary)] sm:text-2xl">
                  {design.title}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {design.themeName} · {design.mode === "renter" ? "Rent" : "Own"} ·{" "}
                  {design.itemCount} choices · {design.updatedAt}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link
                href={`/visualise#theme=${encodeURIComponent(design.themeId)}`}
                className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-page)] px-5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#C89B54] hover:text-[var(--text-accent)]"
              >
                Open
              </Link>
              <Link
                href={`/contact?design=${encodeURIComponent(design.id)}&from=studio#consultation-form`}
                className="inline-flex min-h-[42px] items-center rounded-full bg-[#4A0E1E] px-5 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] [[data-appearance=burgundy]_&]:border [[data-appearance=burgundy]_&]:border-[#E8C98F]/45 [[data-appearance=burgundy]_&]:bg-[#E8C98F] [[data-appearance=burgundy]_&]:text-[#16050B] [[data-appearance=burgundy]_&]:hover:bg-[#FAF9F6]"
              >
                Consult
              </Link>

              {onDelete ? (
                confirmId === design.id ? (
                  <div className="inline-flex items-center gap-1 rounded-full border border-[#9B1C2E]/40 bg-[#9B1C2E]/10 p-1 [[data-appearance=burgundy]_&]:border-[#F28482]/45 [[data-appearance=burgundy]_&]:bg-[#590D22]/60">
                    <button
                      type="button"
                      disabled={deletingId === design.id}
                      onClick={() => {
                        setConfirmId(null);
                        void onDelete(design.id);
                      }}
                      className="inline-flex min-h-[34px] cursor-pointer items-center rounded-full bg-[#9B1C2E] px-3 text-[11px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#7A1322] disabled:opacity-50"
                    >
                      {deletingId === design.id ? "Removing…" : "Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="inline-flex min-h-[34px] cursor-pointer items-center rounded-full px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete ${design.title}`}
                    onClick={() => setConfirmId(design.id)}
                    className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-secondary)] transition-colors hover:border-[#9B1C2E]/50 hover:text-[#9B1C2E] [[data-appearance=burgundy]_&]:hover:border-[#F28482]/55 [[data-appearance=burgundy]_&]:hover:text-[#F28482]"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                )
              ) : null}
            </div>
          </li>
        );
        })}
      </ul>
    </div>
  );
}
