"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Camera, ChevronLeft, ChevronRight, Sparkles, Trash2 } from "lucide-react";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { DesignList } from "@/components/gallery/DesignList";
import { copy } from "@/lib/copy";
import { useAppearanceMode, type SavedDesignSummary } from "@/lib/design-session";
import { getPreferenceTheme } from "@/lib/gallery/theme-collections";
import { line } from "@/lib/motion/tokens";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type DesignSnapshotEntry = {
  dataUrl?: unknown;
};

function getPrimarySnapshotUrl(design: SavedDesignSummary): string | null {
  const withSnapshots = design as SavedDesignSummary & {
    snapshots?: ReadonlyArray<DesignSnapshotEntry>;
  };
  if (!Array.isArray(withSnapshots.snapshots) || withSnapshots.snapshots.length === 0) {
    return null;
  }
  const candidate = withSnapshots.snapshots[0]?.dataUrl;
  return typeof candidate === "string" && candidate.length > 0 ? candidate : null;
}

function resolveCardVisual(design: SavedDesignSummary): {
  src: string;
  isLiveCapture: boolean;
  snapshotCount: number;
} {
  const snapshotUrl = getPrimarySnapshotUrl(design);
  const snapshotCount =
    typeof design.snapshotCount === "number" && design.snapshotCount > 0
      ? design.snapshotCount
      : Array.isArray(design.snapshots)
        ? design.snapshots.length
        : 0;
  if (snapshotUrl) {
    return { src: snapshotUrl, isLiveCapture: true, snapshotCount };
  }
  const theme = getPreferenceTheme(design.themeId);
  return {
    src: theme.imageSrc || "/images/gallery/bespoke-atelier.jpg",
    isLiveCapture: false,
    snapshotCount: 0,
  };
}

type DesignLineProps = {
  designs: SavedDesignSummary[];
  onDelete?: (id: string) => void | Promise<void>;
  deletingId?: string | null;
};

/**
 * R6/R7 Design Line clothesline rail of saved/curated rooms with curved gold string,
 * brass clips, natural top-pivot hanging cards, editorial Polaroid chins, per-user delete,
 * and Gallery|List toggle (INSPIRATION-ANALYSIS.md F12–F13, DESIGN.md §10.2, MOTION.md §11.4).
 * Vertical wheel and horizontal drag pan smoothly left and right along the rail.
 * Reduced-motion behaviour: defaults to List view; Gallery cards render with zero swing tilt.
 */
export function DesignLine({ designs, onDelete, deletingId = null }: DesignLineProps) {
  const { isReduced } = useMotionLevel();
  const appearance = useAppearanceMode();
  const [view, setView] = useState<"gallery" | "list">(isReduced ? "list" : "gallery");
  const [centreIdx, setCentreIdx] = useState(0);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lastScrollX = useRef(0);

  const safeCentreIdx = Math.min(centreIdx, Math.max(0, designs.length - 1));

  useEffect(() => {
    if (view !== "gallery" || designs.length === 0) return;
    const el = railRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 2) return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta === 0) return;
      e.preventDefault();
      el.scrollLeft += delta;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [view, designs.length]);

  const selectIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(designs.length - 1, nextIdx));
    setCentreIdx(clamped);
    setConfirmDeleteId(null);
    const node = cardRefs.current[clamped];
    if (node && typeof node.scrollIntoView === "function") {
      node.scrollIntoView({
        behavior: isReduced ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  };

  if (designs.length === 0) {
    return (
      <section className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--surface-card)] px-6 py-7 sm:px-9 sm:py-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <p className="font-micro text-[var(--text-accent)]">{copy.gallery.lineTitle}</p>
            <h1 className="font-display mt-1.5 text-[clamp(1.75rem,3vw,2.4rem)] leading-tight text-[var(--text-primary)]">
              Nothing is on the line just now.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Your saved rooms will hang here as you design — or begin right away with any of our
              10 curated directions below.
            </p>
          </div>
          <Link
            href="/visualise"
            className="inline-flex min-h-[44px] w-fit shrink-0 items-center gap-2 rounded-full bg-[#4A0E1E] px-6 py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#3A0A17] [[data-appearance=burgundy]_&]:border [[data-appearance=burgundy]_&]:border-[#E8C98F]/45 [[data-appearance=burgundy]_&]:bg-[#E8C98F] [[data-appearance=burgundy]_&]:text-[#16050B] [[data-appearance=burgundy]_&]:hover:bg-[#FAF9F6]"
          >
            <span>{copy.home.cta}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    );
  }

  const active = designs[safeCentreIdx] ?? designs[0]!;
  const progressPct = ((safeCentreIdx + 1) / designs.length) * 100;
  const shouldCenterRow = designs.length <= 4;

  return (
    <div className="space-y-7">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-micro text-[var(--text-accent)]">{copy.gallery.lineTitle}</p>
          <h1 className="font-display mt-1 text-[var(--fs-h1)] leading-[1.06] text-[var(--text-primary)]">
            Saved &amp; curated rooms
          </h1>
        </div>
        <ViewToggle
          view={view}
          onChange={setView}
          surface={appearance === "burgundy" ? "dark" : "light"}
        />
      </div>

      {view === "list" ? (
        <DesignList designs={designs} onDelete={onDelete} deletingId={deletingId} />
      ) : (
        <div className="relative overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[linear-gradient(180deg,var(--surface-card)_0%,var(--surface-page)_100%)] shadow-[0_18px_50px_-30px_rgba(42,12,22,0.18)]">
          {/* Clothesline Stage Area */}
          <div className="relative px-3 pt-[14.5px] pb-9 sm:px-8 sm:pt-[14.5px] sm:pb-12">
            {/* Realistic continuous 3-ply twisted braided jute gallery cord — centerline fixed at y=34px matching every clothespin spring (14.5px + 19.5px) */}
            <svg
              width="100%"
              height="22"
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[26px] z-10 w-full overflow-visible"
            >
              <defs>
                <linearGradient id="jute-cord-base" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#D7BE96" />
                  <stop offset="48%" stopColor="#B39166" />
                  <stop offset="100%" stopColor="#775B38" />
                </linearGradient>
                <pattern
                  id="jute-ply-weave"
                  width="14"
                  height="8"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M-1 6.5 C 3 1.5, 6 1.5, 10 6.5"
                    fill="none"
                    stroke="#F1E1C6"
                    strokeWidth="1.05"
                    strokeOpacity="0.62"
                    strokeLinecap="round"
                  />
                  <path
                    d="M4 1.5 C 8 6.5, 11 6.5, 15 1.5"
                    fill="none"
                    stroke="#5B4224"
                    strokeWidth="0.95"
                    strokeOpacity="0.48"
                    strokeLinecap="round"
                  />
                </pattern>
              </defs>
              {/* Soft upper-left directional wall cast shadow beneath the cord */}
              <line
                x1="0"
                y1="14"
                x2="100%"
                y2="14"
                stroke="#180A0F"
                strokeWidth="4"
                strokeOpacity="0.14"
                style={{ filter: "blur(3px)" }}
              />
              {/* Main cylindrical braided jute core (centerline y=8 -> 26 + 8 = 34px from container top) */}
              <rect
                x="0"
                y="6"
                width="100%"
                height="4"
                rx="2"
                fill="url(#jute-cord-base)"
              />
              {/* Organic 3-ply twisted fiber weave texture */}
              <rect
                x="0"
                y="5.7"
                width="100%"
                height="4.6"
                rx="2"
                fill="url(#jute-ply-weave)"
              />
              {/* Upper warm rim gleam */}
              <line
                x1="0"
                y1="6.35"
                x2="100%"
                y2="6.35"
                stroke="#F5E8D0"
                strokeWidth="0.65"
                strokeOpacity="0.68"
              />
            </svg>

            <div
              ref={railRef}
              role="listbox"
              aria-label="Design Line saved rooms"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  selectIndex(safeCentreIdx + 1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  selectIndex(safeCentreIdx - 1);
                }
              }}
              onScroll={(e) => {
                if (isReduced) return;
                const x = e.currentTarget.scrollLeft;
                const delta = x - lastScrollX.current;
                lastScrollX.current = x;
                const clamped = Math.max(
                  -line.tiltMaxDeg,
                  Math.min(line.tiltMaxDeg, delta * line.tiltFromVelocity * 10),
                );
                setTiltDeg(clamped);
                setTimeout(() => setTiltDeg(0), 180);
              }}
              className={`no-scrollbar relative z-10 flex snap-x snap-mandatory items-start gap-7 overflow-x-auto px-4 pt-0 pb-6 sm:gap-9 sm:px-6 ${
                shouldCenterRow ? "lg:justify-center" : "justify-start"
              }`}
              style={{ scrollbarWidth: "none" }}
            >
              {designs.map((design, idx) => {
                const isCentre = idx === safeCentreIdx;
                const visual = resolveCardVisual(design);
                const restingAngle = isCentre ? 0 : idx % 2 === 0 ? -1.4 : 1.4;
                const totalDeg = isReduced ? 0 : tiltDeg + restingAngle;

                return (
                  <div
                    key={design.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    role="option"
                    aria-selected={isCentre}
                    className="relative flex w-[264px] shrink-0 snap-center flex-col items-center sm:w-[288px]"
                  >
                    {/* Photorealistic 3D Birchwood Clothespin — coiled steel fulcrum (y=19.5) clamps straight onto the jute cord at 34px */}
                    <div
                      aria-hidden="true"
                      style={{ transformOrigin: "50% 19.5px" }}
                      className={`relative z-20 -mb-[24px] flex flex-col items-center transition-transform duration-300 ${
                        isCentre ? "scale-105" : "scale-100 opacity-95"
                      }`}
                    >
                      <svg
                        width="26"
                        height="48"
                        viewBox="0 0 26 48"
                        fill="none"
                        className="drop-shadow-[2px_7px_5px_rgba(24,10,15,0.34)]"
                      >
                        <defs>
                          <linearGradient id={`birch-face-${idx}`} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#B98E5C" />
                            <stop offset="32%" stopColor="#DFBA8A" />
                            <stop offset="68%" stopColor="#CCA26E" />
                            <stop offset="100%" stopColor="#8E6539" />
                          </linearGradient>
                          <linearGradient id={`birch-side-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#9C7143" />
                            <stop offset="100%" stopColor="#6E4C28" />
                          </linearGradient>
                          <linearGradient id={`spring-steel-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#E2E0DC" />
                            <stop offset="45%" stopColor="#686669" />
                            <stop offset="100%" stopColor="#262428" />
                          </linearGradient>
                        </defs>
                        {/* Back wooden jaw slightly offset for 3D depth */}
                        <path
                          d="M8.5 3.5 C8.5 2 18.5 2 18.5 3.5 L19 42 C19 43.2 17.6 44 16 44 L10.5 44 Z"
                          fill={`url(#birch-side-${idx})`}
                        />
                        {/* Front tapered birch clothespin body with natural grain lines */}
                        <path
                          d="M7 2.5 C7 1.4 17.5 1.4 17.5 2.5 L17 17 L15.6 19.5 L17.3 22 L17.8 43.2 C17.8 44.4 16.5 45.2 15 45.2 L9.5 45.2 C8 45.2 6.8 44.4 6.8 43.2 L7.3 22 L8.9 19.5 L7.5 17 Z"
                          fill={`url(#birch-face-${idx})`}
                          stroke="#7C562C"
                          strokeWidth="0.65"
                        />
                        {/* Subtle wood-grain streaks */}
                        <path
                          d="M10.2 5 L10 42 M13.8 6 L14.1 40 M12 4 L11.8 43"
                          stroke="#7E572C"
                          strokeWidth="0.45"
                          strokeOpacity="0.34"
                        />
                        {/* Recessed grip notch */}
                        <path
                          d="M7.5 16.8 H17 M7.5 22 H17.2"
                          stroke="#5A3C1C"
                          strokeWidth="0.7"
                          strokeOpacity="0.45"
                        />
                        {/* Glinting dark steel helical tension spring wrap around waist */}
                        <rect
                          x="5.4"
                          y="17.3"
                          width="14.4"
                          height="4.4"
                          rx="1.6"
                          fill={`url(#spring-steel-${idx})`}
                          stroke="#1D1B1F"
                          strokeWidth="0.55"
                        />
                        <circle
                          cx="17.6"
                          cy="19.5"
                          r="2.2"
                          fill="#424046"
                          stroke="#D8D6D2"
                          strokeWidth="0.55"
                        />
                        <path
                          d="M6.4 18.7 H15.8"
                          stroke="#F5F3EE"
                          strokeWidth="0.55"
                          strokeOpacity="0.55"
                        />
                      </svg>
                    </div>

                    {/* Heavy Cotton Archival Print Card — realistic multi-layer thickness + upper-left cast shadow */}
                    <button
                      type="button"
                      onClick={() => selectIndex(idx)}
                      aria-label={`Design ${idx + 1} of ${designs.length}, ${design.themeName}, ${design.mode}`}
                      className={`group relative w-full cursor-pointer rounded-[6px] border p-3.5 pb-4 text-left transition-all ${
                        isCentre
                          ? "border-[#D7CEBF] bg-[linear-gradient(165deg,#FFFFFF_0%,#FAF6EE_100%)] shadow-[6px_18px_36px_-10px_rgba(24,10,15,0.28),0_2px_0_#D8CFC2,0_4px_10px_rgba(24,10,15,0.12)] [[data-appearance=burgundy]_&]:border-[#C89B54]/55 [[data-appearance=burgundy]_&]:bg-[linear-gradient(165deg,#2E0E19_0%,#220811_100%)] [[data-appearance=burgundy]_&]:shadow-[8px_22px_42px_-12px_rgba(0,0,0,0.72),0_2px_0_#15050A]"
                          : "border-[#E3DACB] bg-[linear-gradient(165deg,#FCFBF8_0%,#F6F0E6_100%)] shadow-[4px_12px_24px_-10px_rgba(24,10,15,0.2),0_2px_0_#DFD6C7] hover:border-[#C89B54]/70 hover:bg-[#FFFEFC] [[data-appearance=burgundy]_&]:border-[#C89B54]/24 [[data-appearance=burgundy]_&]:bg-[#220912] [[data-appearance=burgundy]_&]:hover:border-[#E8C98F]/45"
                      }`}
                      style={{
                        transformOrigin: "50% 6px",
                        transform: isReduced
                          ? undefined
                          : `rotate(${totalDeg}deg) translateY(${isCentre ? "2px" : "6px"})`,
                        transitionDuration: isReduced ? "0ms" : "350ms",
                      }}
                    >
                      {/* Recessed Matte-Window Photograph with Gloss Sheen */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[3px] border border-black/15 bg-[#1C1216] shadow-[inset_0_2px_5px_rgba(0,0,0,0.26)] [[data-appearance=burgundy]_&]:border-white/12">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={visual.src}
                          alt={`${design.title} preview`}
                          loading="lazy"
                          className={`h-full w-full object-cover transition-transform duration-500 ${
                            isCentre ? "scale-[1.01]" : "group-hover:scale-[1.03]"
                          }`}
                        />
                        {/* Soft angled archival print surface sheen */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.03)_34%,transparent_58%)]"
                        />

                        {/* Subtle top badges (captured view count or theme direction + colour swatches) */}
                        <div className="pointer-events-none absolute inset-x-2 top-2 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#180A0F]/65 px-2.5 py-0.5 text-[10px] font-medium text-[#FAF9F6] backdrop-blur-md">
                            {visual.isLiveCapture ? (
                              <>
                                <Camera size={10} aria-hidden="true" className="text-[#E8C98F]" />
                                <span>
                                  {visual.snapshotCount > 1
                                    ? `${visual.snapshotCount} views`
                                    : "3D capture"}
                                </span>
                              </>
                            ) : (
                              <>
                                <Sparkles size={10} aria-hidden="true" className="text-[#E8C98F]" />
                                <span>Studio look</span>
                              </>
                            )}
                          </span>

                          <span className="flex items-center" aria-hidden="true">
                            <span
                              className="h-3 w-3 rounded-full ring-1 ring-white/80"
                              style={{ backgroundColor: design.accentHex }}
                            />
                            <span
                              className="-ml-1 h-3 w-3 rounded-full ring-1 ring-white/80"
                              style={{ backgroundColor: design.washHex }}
                            />
                          </span>
                        </div>
                      </div>

                      {/* Generous Editorial Polaroid Chin */}
                      <div className="mt-3 space-y-2 px-0.5">
                        <div className="min-h-[44px]">
                          <p className="font-display line-clamp-2 text-[17px] leading-[1.22] text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                            {design.title}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[#EAE2D6] pt-2 text-[11px] text-[#6B5A60] [[data-appearance=burgundy]_&]:border-[#C89B54]/18 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/68">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="rounded-full bg-[#F3ECE2] px-2 py-0.5 text-[10px] font-medium text-[#4A0E1E] [[data-appearance=burgundy]_&]:bg-[#381220] [[data-appearance=burgundy]_&]:text-[#E8C98F]">
                              {design.mode === "renter" ? "Renter" : "Owner"}
                            </span>
                            {design.itemCount > 0 ? (
                              <span className="tabular-nums">{design.itemCount} pcs</span>
                            ) : null}
                          </span>
                          <span className="tabular-nums">{design.updatedAt}</span>
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dedicated Active-Room Action Dock & Progress Bar (cleanly anchored, zero floating collisions) */}
          <div className="flex flex-col justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-5 py-4 sm:flex-row sm:items-center sm:px-8">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-micro text-[11px] text-[var(--text-accent)] tabular-nums">
                  DESIGN {String(safeCentreIdx + 1).padStart(2, "0")} /{" "}
                  {String(designs.length).padStart(2, "0")} — {active.themeName} ·{" "}
                  {active.mode === "renter" ? "Rent" : "Own"} · {active.updatedAt}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-[2px] w-40 overflow-hidden rounded-full bg-[var(--border-subtle)] sm:w-52">
                  <div
                    className="h-full rounded-full bg-[#C89B54] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="hidden text-[11px] text-[var(--text-secondary)] md:inline">
                  {active.title}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {designs.length > 1 ? (
                <div className="mr-1 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeCentreIdx === 0}
                    onClick={() => selectIndex(safeCentreIdx - 1)}
                    aria-label="Previous saved design"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-primary)] transition-colors hover:border-[#C89B54] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={safeCentreIdx === designs.length - 1}
                    onClick={() => selectIndex(safeCentreIdx + 1)}
                    aria-label="Next saved design"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-primary)] transition-colors hover:border-[#C89B54] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              ) : null}

              <Link
                href={`/visualise#theme=${encodeURIComponent(active.themeId)}`}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-page)] px-4.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[#C89B54] hover:text-[var(--text-accent)]"
              >
                <span>Open in 3D</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>

              <Link
                href={`/contact?design=${encodeURIComponent(active.id)}&from=studio#consultation-form`}
                className="inline-flex min-h-[42px] items-center rounded-full bg-[#4A0E1E] px-5 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] [[data-appearance=burgundy]_&]:border [[data-appearance=burgundy]_&]:border-[#E8C98F]/45 [[data-appearance=burgundy]_&]:bg-[#E8C98F] [[data-appearance=burgundy]_&]:text-[#16050B] [[data-appearance=burgundy]_&]:hover:bg-[#FAF9F6]"
              >
                Book Consultation
              </Link>

              {onDelete ? (
                confirmDeleteId === active.id ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#9B1C2E]/40 bg-[#9B1C2E]/10 p-1 [[data-appearance=burgundy]_&]:border-[#F28482]/45 [[data-appearance=burgundy]_&]:bg-[#590D22]/60">
                    <button
                      type="button"
                      disabled={deletingId === active.id}
                      onClick={() => {
                        setConfirmDeleteId(null);
                        void onDelete(active.id);
                      }}
                      className="inline-flex min-h-[34px] cursor-pointer items-center rounded-full bg-[#9B1C2E] px-3 text-[11px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#7A1322] disabled:opacity-50"
                    >
                      {deletingId === active.id ? "Removing…" : "Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="inline-flex min-h-[34px] cursor-pointer items-center rounded-full px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete ${active.title}`}
                    onClick={() => setConfirmDeleteId(active.id)}
                    className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-secondary)] transition-colors hover:border-[#9B1C2E]/50 hover:text-[#9B1C2E] [[data-appearance=burgundy]_&]:hover:border-[#F28482]/55 [[data-appearance=burgundy]_&]:hover:text-[#F28482]"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                )
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
