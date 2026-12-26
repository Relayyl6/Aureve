"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Camera, ChevronLeft, ChevronRight, Sparkles, Trash2 } from "lucide-react";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { DesignList } from "@/components/gallery/DesignList";
import { copy } from "@/lib/copy";
import { useAppearanceMode, type SavedDesignSummary } from "@/lib/design-session";
import { getPreferenceTheme } from "@/lib/gallery/theme-collections";
import { GALLERY_MOTION } from "@/lib/motion/gallery-motion";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type DesignSnapshotEntry = {
  dataUrl?: unknown;
};

type HangingSlot =
  | { kind: "design"; design: SavedDesignSummary; designIdx: number; slotKey: string }
  | { kind: "placeholder"; slotKey: string; plateLabel: string; roomHint: string };

type SheetSim = {
  theta: number;
  omega: number;
  k: number;
  c: number;
  phase: number;
};

const MIN_HANGING_SLOTS = 6;

const PLACEHOLDER_META: ReadonlyArray<{ plateLabel: string; roomHint: string }> = [
  { plateLabel: "OPEN STUDIO SLOT", roomHint: "Future room study" },
  { plateLabel: "ARCHIVAL PLACEHOLDER", roomHint: "Save a 3D view to hang here" },
  { plateLabel: "RESERVED LINE SLOT", roomHint: "Ready for your next concept" },
  { plateLabel: "STUDIO ARCHIVE", roomHint: "Custom room placeholder" },
  { plateLabel: "ATELIER RESERVE", roomHint: "Save another look in 3D" },
];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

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

/**
 * Builds the circular hanging-slot array of at least 6 slots.
 * Real saved designs sit contiguously starting at index 0; any remaining slots are filled
 * with realistic, non-clickable archival placeholder cards so the parabolic clothesline can
 * scroll smoothly & infinitely while always settling back onto a real saved card.
 */
function buildHangingSlots(designs: SavedDesignSummary[]): HangingSlot[] {
  const slots: HangingSlot[] = designs.map((design, designIdx) => ({
    kind: "design",
    design,
    designIdx,
    slotKey: `design-${design.id}`,
  }));

  const needed = Math.max(0, MIN_HANGING_SLOTS - slots.length);
  for (let i = 0; i < needed; i += 1) {
    const meta = PLACEHOLDER_META[i % PLACEHOLDER_META.length]!;
    slots.push({
      kind: "placeholder",
      slotKey: `placeholder-${i}`,
      plateLabel: meta.plateLabel,
      roomHint: meta.roomHint,
    });
  }

  return slots;
}

type DesignLineProps = {
  designs: SavedDesignSummary[];
  onDelete?: (id: string) => void | Promise<void>;
  deletingId?: string | null;
};

/**
 * R6/R7 Design Line — Exact 3-ply twisted jute cord + 3D birchwood spring clothespins +
 * damped pendulum physics & infinite parabolic circular scroll.
 * When fewer than 6 saved rooms exist, non-clickable archival placeholder cards fill out
 * the rail for seamless scrolling while every scroll settles cleanly onto a real saved design.
 */
export function DesignLine({ designs, onDelete, deletingId = null }: DesignLineProps) {
  const { isReduced } = useMotionLevel();
  const appearance = useAppearanceMode();
  const isDark = appearance === "burgundy";
  const [view, setView] = useState<"gallery" | "list">(isReduced ? "list" : "gallery");
  const [centreIdx, setCentreIdx] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRefs = useRef<Array<HTMLDivElement | null>>([]);
  const swayFillRef = useRef<HTMLDivElement>(null);
  const activeDesignIdxRef = useRef(0);

  const slots = useMemo(() => buildHangingSlots(designs), [designs]);
  const slotCount = slots.length;
  const realCount = designs.length;
  const safeCentreIdx = Math.min(centreIdx, Math.max(0, realCount - 1));

  const [layout, setLayout] = useState({
    w: 1120,
    h: 492,
    lineCenterY: 48,
    sag: 22,
    cardW: 282,
  });
  const layoutRef = useRef(layout);

  const simRef = useRef<{
    x: number;
    v: number;
    targetX: number | null;
    lastInputTime: number;
    dragging: boolean;
    dragMoved: boolean;
    dragStartX: number;
    dragStartOffset: number;
    pointerSamples: { t: number; x: number }[];
    swayFill: number;
    sheets: SheetSim[];
  }>({
    x: 0,
    v: 0,
    targetX: null,
    lastInputTime: 0,
    dragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartOffset: 0,
    pointerSamples: [],
    swayFill: 0.12,
    sheets: [],
  });

  // Resize observer to keep the parabolic jute cord & hanging card pitch crisp on mobile and desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(320, rect.width || window.innerWidth || 1120);
      const isNarrow = w < 640;
      const cardW = isNarrow ? Math.min(256, Math.round(w * 0.72)) : 284;
      const sag = isNarrow ? 14 : 22;
      const lineCenterY = isNarrow ? 44 : 50;
      const next = { w, h: isNarrow ? 452 : 492, lineCenterY, sag, cardW };
      layoutRef.current = next;
      setLayout(next);
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [view]);

  // Sync sheet physics array length when slotCount changes
  useEffect(() => {
    const sim = simRef.current;
    sim.sheets = Array.from({ length: slotCount }, (_, i) => {
      const prev = sim.sheets[i];
      if (prev) return prev;
      const det = (((i * 37) % 19) / 18) * 0.2 - 0.1;
      return {
        theta: 0,
        omega: 0,
        k: 36 * (1 + det),
        c: 3.4 * (1 + det),
        phase: i * 1.17,
      };
    });
  }, [slotCount]);

  // Compute nearest scroll target `x` that centers a REAL design slot `targetRealIdx`
  const glideToRealIndex = useCallback(
    (targetRealIdx: number) => {
      if (realCount === 0 || slotCount === 0) return;
      const wrappedReal = ((targetRealIdx % realCount) + realCount) % realCount;
      setCentreIdx(wrappedReal);
      activeDesignIdxRef.current = wrappedReal;
      setConfirmDeleteId(null);

      const pitch = layoutRef.current.cardW * 1.14;
      const totalW = slotCount * pitch;
      const sim = simRef.current;
      // Current relative offset of slot `wrappedReal` from center (0)
      let rel = (((wrappedReal * pitch + sim.x) % totalW) + totalW) % totalW;
      if (rel > totalW / 2) rel -= totalW;
      sim.targetX = sim.x - rel;
      sim.v = 0;
      sim.lastInputTime = performance.now();
    },
    [realCount, slotCount],
  );

  // Wheel horizontal/vertical scrolling over the clothesline stage
  useEffect(() => {
    if (view !== "gallery" || realCount === 0) return;
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) return;
      e.preventDefault();
      const sim = simRef.current;
      sim.targetX = null;
      sim.v += -delta * 2.2;
      sim.v = clamp(sim.v, -2200, 2200);
      sim.lastInputTime = performance.now();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [view, realCount]);

  // 60fps damped pendulum + infinite circular clothesline physics with smart snap-to-real-card
  useEffect(() => {
    if (view !== "gallery" || realCount === 0 || slotCount === 0) return;

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const sim = simRef.current;
      const curLayout = layoutRef.current;
      const pitch = curLayout.cardW * 1.14;
      const totalW = slotCount * pitch;
      const prevV = sim.v;

      if (!sim.dragging) {
        if (sim.targetX !== null) {
          const diff = sim.targetX - sim.x;
          if (isReduced || Math.abs(diff) < 0.45) {
            sim.x = sim.targetX;
            sim.v = 0;
            sim.targetX = null;
          } else {
            const step = diff * (1 - Math.exp(-dt * 9.5));
            sim.v = step / dt;
            sim.x += step;
          }
        } else {
          sim.x += sim.v * dt;
          sim.v *= Math.exp(-dt * 4.4);
          if (Math.abs(sim.v) < 28 && now - sim.lastInputTime > 120) {
            // Find the nearest REAL saved design card (never stop centered on a placeholder!)
            let bestRel = Infinity;
            let bestRealIdx = activeDesignIdxRef.current;
            for (let r = 0; r < realCount; r += 1) {
              let rel = (((r * pitch + sim.x) % totalW) + totalW) % totalW;
              if (rel > totalW / 2) rel -= totalW;
              if (Math.abs(rel) < Math.abs(bestRel)) {
                bestRel = rel;
                bestRealIdx = r;
              }
            }
            sim.targetX = sim.x - bestRel;
            sim.v = 0;
            if (bestRealIdx !== activeDesignIdxRef.current) {
              activeDesignIdxRef.current = bestRealIdx;
              setCentreIdx(bestRealIdx);
            }
          }
        }
      }

      const rawAccel = clamp((sim.v - prevV) / dt, -4200, 4200);
      const swayInput = clamp(-rawAccel * 0.0042 - sim.v * 0.0022, -14, 14);
      let maxAbsTheta = 0;

      // Update active real card readout when scrolling directly over a real card
      if (sim.dragging || sim.targetX === null) {
        let closestSlot = 0;
        let closestDist = Infinity;
        for (let i = 0; i < slotCount; i += 1) {
          let rel = (((i * pitch + sim.x) % totalW) + totalW) % totalW;
          if (rel > totalW / 2) rel -= totalW;
          if (Math.abs(rel) < closestDist) {
            closestDist = Math.abs(rel);
            closestSlot = i;
          }
        }
        if (closestSlot < realCount && closestSlot !== activeDesignIdxRef.current) {
          activeDesignIdxRef.current = closestSlot;
          setCentreIdx(closestSlot);
        }
      }

      const halfW = curLayout.w / 2;
      const edgeY = curLayout.lineCenterY - curLayout.sag;
      const ctrlY = curLayout.lineCenterY + curLayout.sag;

      for (let i = 0; i < slotCount; i += 1) {
        const node = sheetRefs.current[i];
        const sheet = sim.sheets[i];
        if (!node || !sheet) continue;

        let rel = (((i * pitch + sim.x) % totalW) + totalW) % totalW;
        if (rel > totalW / 2) rel -= totalW;
        const screenX = halfW + rel;

        // Exact parabolic y(t) along quadratic Bézier M -20 edgeY Q halfW ctrlY w+20 edgeY
        const t = clamp((screenX + 20) / (curLayout.w + 40), 0, 1);
        const wireY = (1 - t) * (1 - t) * edgeY + 2 * (1 - t) * t * ctrlY + t * t * edgeY;

        if (!isReduced) {
          const alpha = -sheet.k * sheet.theta - sheet.c * sheet.omega + swayInput * 14;
          sheet.omega += alpha * dt;
          sheet.theta = clamp(sheet.theta + sheet.omega * dt, -14, 14);
        } else {
          sheet.theta = 0;
          sheet.omega = 0;
        }

        const idleBreath = isReduced
          ? 0
          : Math.sin(now * 0.0014 + sheet.phase) * 0.65;
        const restTilt = isReduced ? 0 : i === activeDesignIdxRef.current ? 0 : i % 2 === 0 ? -1.1 : 1.1;
        const totalDeg = isReduced ? 0 : sheet.theta + idleBreath + restTilt;
        maxAbsTheta = Math.max(maxAbsTheta, Math.abs(sheet.theta));

        // Clothespin spring fulcrum sits at y=19.5px inside each hanging wrapper
        const posX = screenX - curLayout.cardW / 2;
        const posY = wireY - 19.5;
        node.style.transform = `translate3d(${posX.toFixed(1)}px, ${posY.toFixed(1)}px, 0) rotate(${totalDeg.toFixed(2)}deg)`;
      }

      const targetFill = clamp(maxAbsTheta / 9, 0.12, 1);
      sim.swayFill +=
        (targetFill - sim.swayFill) *
        (1 - Math.exp(-dt * GALLERY_MOTION.clothesline.swaySmoothingRate));
      if (swayFillRef.current) {
        swayFillRef.current.style.transform = `scaleX(${sim.swayFill.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isReduced, realCount, slotCount, view]);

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
              Your saved rooms will hang here as you design — or begin right away inside the 3D
              studio below.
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
  const edgeY = layout.lineCenterY - layout.sag;
  const ctrlY = layout.lineCenterY + layout.sag;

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
          surface={isDark ? "dark" : "light"}
        />
      </div>

      {view === "list" ? (
        <DesignList designs={designs} onDelete={onDelete} deletingId={deletingId} />
      ) : (
        <div className="relative overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[linear-gradient(180deg,var(--surface-card)_0%,var(--surface-page)_100%)] shadow-[0_18px_50px_-30px_rgba(42,12,22,0.18)]">
          {/* Interactive Infinite Parabolic Clothesline Stage (exact 3-ply jute cord + birchwood pins) */}
          <div
            ref={stageRef}
            role="listbox"
            aria-label="Design Line saved rooms — drag or scroll left and right"
            tabIndex={0}
            style={{ height: `${layout.h}px` }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                glideToRealIndex(safeCentreIdx + 1);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                glideToRealIndex(safeCentreIdx - 1);
              }
            }}
            onPointerDown={(e) => {
              const sim = simRef.current;
              sim.dragging = true;
              sim.dragMoved = false;
              sim.dragStartX = e.clientX;
              sim.dragStartOffset = sim.x;
              sim.targetX = null;
              sim.v = 0;
              sim.pointerSamples = [{ t: performance.now(), x: e.clientX }];
            }}
            onPointerMove={(e) => {
              const sim = simRef.current;
              if (!sim.dragging) return;
              const dx = e.clientX - sim.dragStartX;
              if (Math.abs(dx) >= GALLERY_MOTION.clothesline.dragMoveThresholdPx) {
                sim.dragMoved = true;
              }
              sim.x = sim.dragStartOffset + dx;
              const now = performance.now();
              sim.pointerSamples.push({ t: now, x: e.clientX });
              if (sim.pointerSamples.length > 6) sim.pointerSamples.shift();
              sim.lastInputTime = now;
            }}
            onPointerUp={() => {
              const sim = simRef.current;
              if (!sim.dragging) return;
              sim.dragging = false;
              const samples = sim.pointerSamples;
              if (samples.length >= 2) {
                const first = samples[0]!;
                const lastSample = samples[samples.length - 1]!;
                const dtS = Math.max(0.016, (lastSample.t - first.t) / 1000);
                sim.v = clamp((lastSample.x - first.x) / dtS, -2000, 2000);
              }
              sim.lastInputTime = performance.now();
            }}
            onPointerCancel={() => {
              simRef.current.dragging = false;
            }}
            className="relative w-full cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
          >
            {/* Parabolic 3-ply twisted braided jute gallery cord */}
            <svg
              width="100%"
              height="140"
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 w-full overflow-visible"
            >
              <defs>
                <linearGradient id="dl-jute-base" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#D7BE96" />
                  <stop offset="48%" stopColor="#B39166" />
                  <stop offset="100%" stopColor="#775B38" />
                </linearGradient>
                <pattern
                  id="dl-jute-weave"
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
              {/* Directional soft shadow beneath cord */}
              <path
                d={`M -20 ${edgeY + 8} Q ${layout.w / 2} ${ctrlY + 8} ${layout.w + 20} ${edgeY + 8}`}
                fill="none"
                stroke="#180A0F"
                strokeWidth="4.5"
                strokeOpacity="0.16"
                style={{ filter: "blur(3px)" }}
              />
              {/* Main cylindrical braided jute core */}
              <path
                d={`M -20 ${edgeY} Q ${layout.w / 2} ${ctrlY} ${layout.w + 20} ${edgeY}`}
                fill="none"
                stroke="url(#dl-jute-base)"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              {/* 3-ply twisted fiber weave */}
              <path
                d={`M -20 ${edgeY} Q ${layout.w / 2} ${ctrlY} ${layout.w + 20} ${edgeY}`}
                fill="none"
                stroke="url(#dl-jute-weave)"
                strokeWidth="4"
              />
            </svg>

            {/* Hanging Cards + Realistic Placeholder Cards (direct 60fps transform writes) */}
            {slots.map((slot, idx) => {
              const isDesign = slot.kind === "design";
              const isCentre = isDesign && slot.designIdx === safeCentreIdx;

              return (
                <div
                  key={slot.slotKey}
                  ref={(el) => {
                    sheetRefs.current[idx] = el;
                  }}
                  role={isDesign ? "option" : undefined}
                  aria-selected={isDesign ? isCentre : undefined}
                  aria-hidden={isDesign ? undefined : true}
                  style={{
                    width: `${layout.cardW}px`,
                    transformOrigin: "50% 19.5px",
                    willChange: "transform",
                  }}
                  className="absolute top-0 left-0 z-20 flex flex-col items-center"
                >
                  {/* Exact Photorealistic 3D Birchwood Spring Clothespin */}
                  <div
                    aria-hidden="true"
                    className={`relative z-20 -mb-[24px] flex flex-col items-center transition-transform duration-300 ${
                      isDesign ? (isCentre ? "scale-105" : "scale-100 opacity-95") : "scale-95 opacity-75"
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
                        <linearGradient id={`dl-birch-face-${idx}`} x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#B98E5C" />
                          <stop offset="32%" stopColor="#DFBA8A" />
                          <stop offset="68%" stopColor="#CCA26E" />
                          <stop offset="100%" stopColor="#8E6539" />
                        </linearGradient>
                        <linearGradient id={`dl-birch-side-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#9C7143" />
                          <stop offset="100%" stopColor="#6E4C28" />
                        </linearGradient>
                        <linearGradient id={`dl-spring-steel-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#E2E0DC" />
                          <stop offset="45%" stopColor="#686669" />
                          <stop offset="100%" stopColor="#262428" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M8.5 3.5 C8.5 2 18.5 2 18.5 3.5 L19 42 C19 43.2 17.6 44 16 44 L10.5 44 Z"
                        fill={`url(#dl-birch-side-${idx})`}
                      />
                      <path
                        d="M7 2.5 C7 1.4 17.5 1.4 17.5 2.5 L17 17 L15.6 19.5 L17.3 22 L17.8 43.2 C17.8 44.4 16.5 45.2 15 45.2 L9.5 45.2 C8 45.2 6.8 44.4 6.8 43.2 L7.3 22 L8.9 19.5 L7.5 17 Z"
                        fill={`url(#dl-birch-face-${idx})`}
                        stroke="#7C562C"
                        strokeWidth="0.65"
                      />
                      <path
                        d="M10.2 5 L10 42 M13.8 6 L14.1 40 M12 4 L11.8 43"
                        stroke="#7E572C"
                        strokeWidth="0.45"
                        strokeOpacity="0.34"
                      />
                      <path
                        d="M7.5 16.8 H17 M7.5 22 H17.2"
                        stroke="#5A3C1C"
                        strokeWidth="0.7"
                        strokeOpacity="0.45"
                      />
                      <rect
                        x="5.4"
                        y="17.3"
                        width="14.4"
                        height="4.4"
                        rx="1.6"
                        fill={`url(#dl-spring-steel-${idx})`}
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

                  {isDesign ? (
                    (() => {
                      const { design, designIdx } = slot;
                      const visual = resolveCardVisual(design);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            if (simRef.current.dragMoved) {
                              simRef.current.dragMoved = false;
                              return;
                            }
                            glideToRealIndex(designIdx);
                          }}
                          aria-label={`Design ${designIdx + 1} of ${designs.length}, ${design.themeName}, ${design.mode}`}
                          className={`group relative w-full cursor-pointer rounded-[6px] border p-3.5 pb-4 text-left transition-shadow ${
                            isCentre
                              ? isDark
                                ? "border-[#E8C98F]/65 bg-[linear-gradient(165deg,#33111E_0%,#220811_100%)] text-[#FAF9F6] shadow-[8px_22px_42px_-12px_rgba(0,0,0,0.75),0_2px_0_#15050A]"
                                : "border-[#D7CEBF] bg-[linear-gradient(165deg,#FFFFFF_0%,#FAF6EE_100%)] text-[#2A0C16] shadow-[6px_18px_36px_-10px_rgba(24,10,15,0.28),0_2px_0_#D8CFC2,0_4px_10px_rgba(24,10,15,0.12)]"
                              : isDark
                                ? "border-[#C89B54]/24 bg-[#220912] text-[#FAF9F6] shadow-[4px_12px_24px_-10px_rgba(0,0,0,0.52)] hover:border-[#E8C98F]/45"
                                : "border-[#E3DACB] bg-[linear-gradient(165deg,#FCFBF8_0%,#F6F0E6_100%)] text-[#2A0C16] shadow-[4px_12px_24px_-10px_rgba(24,10,15,0.2),0_2px_0_#DFD6C7] hover:border-[#C89B54]/70"
                          }`}
                        >
                          {/* Recessed Matte-Window Photograph with Gloss Sheen */}
                          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[3px] border border-black/15 bg-[#1C1216] shadow-[inset_0_2px_5px_rgba(0,0,0,0.26)]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={visual.src}
                              alt={`${design.title} preview`}
                              loading="lazy"
                              draggable={false}
                              className={`h-full w-full object-cover transition-transform duration-500 ${
                                isCentre ? "scale-[1.01]" : "group-hover:scale-[1.03]"
                              }`}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.03)_34%,transparent_58%)]"
                            />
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

                          {/* Crisp Editorial Polaroid Chin (always high-contrast in both Light & Dark themes) */}
                          <div className="mt-3 space-y-2 px-0.5">
                            <div className="min-h-[44px]">
                              <p
                                className={`font-display line-clamp-2 text-[17px] leading-[1.22] ${
                                  isDark ? "text-[#FAF9F6]" : "text-[#2A0C16]"
                                }`}
                              >
                                {design.title}
                              </p>
                            </div>
                            <div
                              className={`flex items-center justify-between gap-2 border-t pt-2 text-[11px] ${
                                isDark
                                  ? "border-[#C89B54]/20 text-[#FAF9F6]/72"
                                  : "border-[#EAE2D6] text-[#6B5A60]"
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    isDark
                                      ? "bg-[#3E1324] text-[#E8C98F]"
                                      : "bg-[#F3ECE2] text-[#4A0E1E]"
                                  }`}
                                >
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
                      );
                    })()
                  ) : (
                    /* Realistic Non-Clickable Archival Placeholder Card — enables full infinite scrolling while settling strictly onto real cards */
                    <div
                      className={`pointer-events-none relative w-full rounded-[6px] border p-3.5 pb-4 opacity-72 select-none ${
                        isDark
                          ? "border-[#C89B54]/16 bg-[#1C070F]/85 text-[#FAF9F6]/45 shadow-[4px_12px_22px_-12px_rgba(0,0,0,0.48)]"
                          : "border-[#E3DACB]/85 bg-[linear-gradient(165deg,#FAF8F4_0%,#F2ECE1_100%)] text-[#2A0C16]/45 shadow-[4px_12px_22px_-12px_rgba(24,10,15,0.16)]"
                      }`}
                    >
                      <div
                        className={`relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-[3px] border border-dashed ${
                          isDark
                            ? "border-[#C89B54]/22 bg-[#14050A]/75"
                            : "border-[#B89F7B]/35 bg-[#EDE6DA]/70"
                        }`}
                      >
                        {/* Minimal architectural interior elevation wireframe */}
                        <svg
                          viewBox="0 0 120 80"
                          fill="none"
                          aria-hidden="true"
                          className="h-14 w-24 opacity-45"
                        >
                          <path
                            d="M14 66H106M22 66V18H98V66M36 46H84V66M48 30H72V42H48V30Z"
                            stroke="currentColor"
                            strokeWidth="1.2"
                          />
                          <circle cx="60" cy="24" r="2.2" stroke="currentColor" strokeWidth="1.1" />
                        </svg>
                        <span className="mt-1.5 font-mono text-[9px] tracking-[0.18em] uppercase opacity-75">
                          {slot.plateLabel}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2 px-0.5">
                        <div className="min-h-[44px]">
                          <p className="font-display text-[15.5px] leading-[1.26] italic opacity-75">
                            {slot.roomHint}
                          </p>
                        </div>
                        <div
                          className={`flex items-center justify-between border-t pt-2 font-mono text-[10px] tracking-[0.14em] uppercase opacity-65 ${
                            isDark ? "border-[#C89B54]/14" : "border-[#E3DACB]"
                          }`}
                        >
                          <span>Standby</span>
                          <span>Auréve</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Subtle bottom-left SWAY meter */}
            <div className="pointer-events-none absolute bottom-3 left-5 z-20 flex items-center gap-2.5 sm:left-8">
              <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                SWAY
              </span>
              <div className="h-[2px] w-16 overflow-hidden bg-[var(--border-subtle)]">
                <div
                  ref={swayFillRef}
                  className="h-full w-full origin-left bg-[#C89B54]"
                  style={{ transform: "scaleX(0.12)" }}
                />
              </div>
            </div>
          </div>

          {/* Dedicated Active-Room Action Dock & Progress Bar */}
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
                    onClick={() => glideToRealIndex(safeCentreIdx - 1)}
                    aria-label="Previous saved design"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-primary)] transition-colors hover:border-[#C89B54]"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => glideToRealIndex(safeCentreIdx + 1)}
                    aria-label="Next saved design"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-primary)] transition-colors hover:border-[#C89B54]"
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
