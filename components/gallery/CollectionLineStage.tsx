"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { RoomVignette } from "@/components/gallery/RoomVignette";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { ClothCurveDivider } from "@/components/ui/ClothCurveDivider";
import { useClothScroll } from "@/lib/motion/useClothScroll";
import {
  setCustomArtUrl,
  useAppearanceMode,
  useCustomArtUrl,
} from "@/lib/design-session";
import { readAndResizeImageFile } from "@/lib/image-resize";
import type { LineDebugApi } from "@/lib/gallery/gallery-types";
import {
  generateRandomBespokeTemplates,
  getPreferenceTheme,
  getTemplatesForTheme,
} from "@/lib/gallery/theme-collections";
import { GALLERY_MOTION } from "@/lib/motion/gallery-motion";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

export type CollectionThemeSummary = {
  id: string;
  name: string;
  tagline: string;
  accentHex: string;
  washHex: string;
};

type SheetSim = {
  theta: number;
  omega: number;
  k: number;
  c: number;
  phase: number;
  enterProgress: number;
};

const TEMPLATE_SLOT_COUNT = 6;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * T7 + T8 Collection Clothesline Stage (R3 parity in Auréve maroon/gold identity).
 * - Preserves top site nav (<Header z-40>) and top-right ViewToggle.
 * - Dynamic theme-tailored templates (Curated | Shuffle Random) + live photo upload preview.
 * - Full-width SVG parabola wire, 10x34px gold pegs spanning line -> sheet top (10px overlap),
 *   equal-size borderless sheets following the parabolic sag, bottom-left active readout + SWAY meter,
 *   and 60fps 1-D infinite circular inertia + per-sheet damped pendulum physics.
 * Reduced-motion behaviour: defaults to List view, disables sway & entrance drop, snaps in 200ms.
 */
export function CollectionLineStage({
  theme: initialTheme,
  onBack,
  mode = "standalone",
  allThemes,
  onSelectSpace,
}: {
  theme: CollectionThemeSummary;
  onBack: () => void;
  mode?: "standalone" | "studio-switcher";
  allThemes?: readonly CollectionThemeSummary[];
  onSelectSpace?: (opts: { themeId: string; accentHex?: string }) => void;
}) {
  const { isReduced } = useMotionLevel();
  const appearance = useAppearanceMode();
  const isDark = appearance === "burgundy";
  const customArtUrl = useCustomArtUrl();
  const [selectedTheme, setSelectedTheme] = useState<CollectionThemeSummary>(initialTheme);
  const theme = selectedTheme;
  const isSwitcher = mode === "studio-switcher";
  const [view, setView] = useState<"gallery" | "list">(isReduced ? "list" : "gallery");
  const [activeIdx, setActiveIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [templateMode, setTemplateMode] = useState<"curated" | "random">("curated");
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lineDrawn, setLineDrawn] = useState(isReduced);
  const [layout, setLayout] = useState({
    vw: 1917,
    vh: 1078,
    lineCenterY: 368,
    sag: 72,
    sheetW: 360,
    sheetH: 450,
  });

  const preferenceTheme = useMemo(() => getPreferenceTheme(theme.id), [theme.id]);
  const templates = useMemo(
    () =>
      templateMode === "random"
        ? generateRandomBespokeTemplates(shuffleSeed, theme.id)
        : getTemplatesForTheme(theme.id),
    [templateMode, shuffleSeed, theme.id],
  );
  const templateCount = templates.length;

  const modalRef = useRef<HTMLDivElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);
  const swayFillRef = useRef<HTMLDivElement>(null);
  const activeIdxRef = useRef(0);
  const listCurvePathRef = useRef<SVGPathElement>(null);
  const listClothRef = useClothScroll<HTMLDivElement>({
    disabled: isReduced || view !== "list",
    curvePathRef: listCurvePathRef,
  });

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
    accelHistory: { t: number; ax: number }[];
    frozen: boolean;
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
    accelHistory: [],
    frozen: false,
    swayFill: 0.12,
    sheets: Array.from({ length: TEMPLATE_SLOT_COUNT }, (_, i) => {
      const det = (((i * 37) % 19) / 18) * 0.2 - 0.1; // deterministic +/-10%
      return {
        theta: isReduced ? 0 : i % 2 === 0 ? 10 : -10,
        omega: 0,
        k: 38 * (1 + det),
        c: 3.4 * (1 + det),
        phase: i * 1.17,
        enterProgress: isReduced ? 1 : 0,
      };
    }),
  });

  const layoutRef = useRef(layout);

  const nudgeSheets = () => {
    if (isReduced) return;
    simRef.current.sheets.forEach((s, idx) => {
      s.omega += (idx % 2 === 0 ? 1 : -1) * 42;
    });
  };

  const handleSelectCurated = () => {
    setTemplateMode("curated");
    nudgeSheets();
  };

  const handleShuffleRandom = () => {
    setTemplateMode("random");
    setShuffleSeed((s) => s + 1);
    nudgeSheets();
  };

  const handleUploadChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const resizedDataUrl = await readAndResizeImageFile(file);
      setCustomArtUrl(resizedDataUrl);
      nudgeSheets();
    } catch {
      setUploadError("Could not read that image. Try a JPG, PNG, or WebP file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleClearPhoto = () => {
    setCustomArtUrl(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    nudgeSheets();
  };

  // Measure viewport & action bar bottom so wire & pegs keep generous clearance below controls
  useEffect(() => {
    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const controlsBottom = controlsRef.current?.getBoundingClientRect().bottom;
      const descBottom = descRef.current?.getBoundingClientRect().bottom ?? 265;
      const headerBottom = controlsBottom ?? descBottom;
      const isMobile = vw < 640;
      const sag = isMobile ? Math.round(vh * 0.036) : Math.min(62, Math.round(vh * 0.056));
      const lineCenterY = Math.max(
        Math.round(headerBottom + (isMobile ? 22 : 42)),
        isMobile ? 210 : 258,
      );

      let sheetW: number;
      let sheetH: number;
      if (isMobile) {
        sheetW = clamp(Math.round(vw * 0.62), 200, 256);
        const maxMobileH = Math.max(200, Math.min(Math.round(vh * 0.4), vh - lineCenterY - 142));
        sheetH = clamp(Math.round(sheetW / 0.8), 200, maxMobileH);
      } else {
        // Match R3 portrait print proportions (~0.80 aspect) with generous clearance above bottom caption HUD
        const aspect = 0.8;
        const maxAvailableH = Math.max(240, vh - lineCenterY - 154);
        sheetH = clamp(Math.round(Math.min(vh * 0.415, maxAvailableH)), 240, 420);
        sheetW = Math.round(sheetH * aspect);
      }

      const next = { vw, vh, lineCenterY, sag, sheetW, sheetH };
      layoutRef.current = next;
      setLayout(next);
    };

    measure();
    const raf = requestAnimationFrame(() => setLineDrawn(true));
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, [expanded, customArtUrl, uploadError]);

  // Lock background page scroll cleanly while Collection stage is open
  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevDoc = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      const pitch = layoutRef.current.sheetW * 1.25;
      if (e.key === "Escape") {
        onBack();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const baseTarget =
          simRef.current.targetX !== null
            ? simRef.current.targetX
            : Math.round(simRef.current.x / pitch) * pitch;
        simRef.current.targetX = baseTarget - pitch;
        simRef.current.v = 0;
        simRef.current.lastInputTime = performance.now();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const baseTarget =
          simRef.current.targetX !== null
            ? simRef.current.targetX
            : Math.round(simRef.current.x / pitch) * pitch;
        simRef.current.targetX = baseTarget + pitch;
        simRef.current.v = 0;
        simRef.current.lastInputTime = performance.now();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevDoc;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onBack]);

  // Wheel -> 1-D horizontal strip offset (zero vertical page scroll leak)
  useEffect(() => {
    if (view !== "gallery") return;
    const modal = modalRef.current;
    if (!modal) return;

    const onWheel = (e: WheelEvent) => {
      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (rawDelta === 0) return;
      e.preventDefault();
      e.stopPropagation();
      const mult = e.deltaMode === 1 ? 16 : 1;
      const deltaPx = clamp(
        rawDelta * mult * GALLERY_MOTION.clothesline.wheelGain,
        -GALLERY_MOTION.clothesline.maxWheelStepPx,
        GALLERY_MOTION.clothesline.maxWheelStepPx,
      );
      const sim = simRef.current;
      sim.targetX = null;
      sim.x -= deltaPx;
      sim.v = clamp(
        -deltaPx * GALLERY_MOTION.clothesline.wheelVelocityFactor,
        -GALLERY_MOTION.clothesline.maxVelocity,
        GALLERY_MOTION.clothesline.maxVelocity,
      );
      sim.lastInputTime = performance.now();
    };

    modal.addEventListener("wheel", onWheel, { passive: false });
    return () => modal.removeEventListener("wheel", onWheel);
  }, [view]);

  // T8: Single 60fps requestAnimationFrame loop driving infinite circular inertia, spring snap & per-sheet pendulum ODE
  useEffect(() => {
    if (view !== "gallery") return;

    if (process.env.NODE_ENV !== "production") {
      const w = window as Window & { __line?: LineDebugApi };
      w.__line = {
        setOffset: (px) => {
          simRef.current.x = px;
          simRef.current.v = 0;
          simRef.current.targetX = null;
        },
        setVelocity: (pxPerSec) => {
          simRef.current.v = clamp(
            pxPerSec,
            -GALLERY_MOTION.clothesline.maxVelocity,
            GALLERY_MOTION.clothesline.maxVelocity,
          );
          simRef.current.targetX = null;
          simRef.current.lastInputTime = performance.now();
        },
        freeze: (frozen) => {
          simRef.current.frozen = frozen;
        },
        state: () => ({
          offset: Number(simRef.current.x.toFixed(2)),
          velocity: Number(simRef.current.v.toFixed(2)),
          perSheetAngle: simRef.current.sheets.map((s) => Number(s.theta.toFixed(2))),
          activeIndex: activeIdxRef.current,
          swayFill: Number(simRef.current.swayFill.toFixed(3)),
          frozen: simRef.current.frozen,
        }),
      };
    }

    let rafId = 0;
    let lastTime = performance.now();
    const mountTime = lastTime;

    const tick = (now: number) => {
      const dt = clamp((now - lastTime) / 1000, 0.001, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const L = layoutRef.current;
      const count = templateCount;
      const pitch = L.sheetW * 1.25;
      const totalW = count * pitch;
      const prevV = sim.v;

      if (!sim.dragging && !sim.frozen) {
        if (sim.targetX !== null) {
          // Critically damped spring to target sheet (calm, settled motion from GALLERY_MOTION.clothesline)
          const omega = isReduced
            ? GALLERY_MOTION.clothesline.springOmegaReduced
            : GALLERY_MOTION.clothesline.springOmega;
          const acc = omega * omega * (sim.targetX - sim.x) - 2 * omega * sim.v;
          sim.v += acc * dt;
          sim.x += sim.v * dt;
          if (Math.abs(sim.targetX - sim.x) < 0.4 && Math.abs(sim.v) < 4) {
            sim.x = sim.targetX;
            sim.v = 0;
            sim.targetX = null;
          }
        } else {
          // Unbounded exponential inertia glide in both left and right directions
          sim.v *= Math.exp(-dt * GALLERY_MOTION.clothesline.inertiaDecayRate);
          sim.x += sim.v * dt;

          // Auto-snap to nearest integer multiple of pitch once calm after input settles
          if (
            Math.abs(sim.v) < GALLERY_MOTION.clothesline.autoSnapVelocityThreshold &&
            now - sim.lastInputTime > GALLERY_MOTION.clothesline.autoSnapIdleMs
          ) {
            const nearestStep = Math.round(-sim.x / pitch);
            sim.targetX = -nearestStep * pitch;
          }
        }
      }

      const ax = (sim.v - prevV) / dt;
      sim.accelHistory.push({ t: now, ax });
      while (sim.accelHistory.length > 48 && now - sim.accelHistory[0]!.t > 600) {
        sim.accelHistory.shift();
      }

      const wrappedIdx = ((Math.round(-sim.x / pitch) % count) + count) % count;
      if (wrappedIdx !== activeIdxRef.current) {
        activeIdxRef.current = wrappedIdx;
        setActiveIdx(wrappedIdx);
      }

      // Per-sheet pendulum ODE + direct DOM transform update (seamless circular wrapping)
      let maxAbsTheta = 0;
      const halfW = L.vw / 2;
      const tSec = now / 1000;

      for (let i = 0; i < count; i++) {
        const sheet = sim.sheets[i]!;
        const node = sheetRefs.current[i];

        // Entrance drop stagger
        if (!isReduced && sheet.enterProgress < 1) {
          const elapsed =
            now - mountTime - i * GALLERY_MOTION.clothesline.sheetEnterStaggerMs;
          sheet.enterProgress = clamp(
            elapsed / GALLERY_MOTION.clothesline.sheetEnterDurationMs,
            0,
            1,
          );
        } else {
          sheet.enterProgress = 1;
        }

        if (!isReduced && !sim.frozen) {
          // Delayed acceleration for ripple wave using shortest circular distance
          const rawDist = Math.abs(i - activeIdxRef.current);
          const circDist = Math.min(rawDist, count - rawDist);
          const delayMs = 18 * circDist;
          const sampleTime = now - delayMs;
          let delayedAx = ax;
          for (let h = sim.accelHistory.length - 1; h >= 0; h--) {
            if (sim.accelHistory[h]!.t <= sampleTime) {
              delayedAx = sim.accelHistory[h]!.ax;
              break;
            }
          }

          const lean = -clamp(sim.v / 2500, -1, 1) * 5;
          const alpha = -sheet.k * (sheet.theta - lean) - sheet.c * sheet.omega - 0.043 * delayedAx;
          sheet.omega += alpha * dt;
          sheet.theta = clamp(sheet.theta + sheet.omega * dt, -14, 14);
        } else if (isReduced) {
          sheet.theta = 0;
          sheet.omega = 0;
        }

        const idleSway =
          isReduced || sim.frozen ? 0 : 0.35 * Math.sin(2 * Math.PI * 0.12 * tSec + sheet.phase);
        const totalTheta = sheet.theta + idleSway;
        if (Math.abs(totalTheta) > maxAbsTheta) maxAbsTheta = Math.abs(totalTheta);

        if (node) {
          let rel = (((i * pitch + sim.x) % totalW) + totalW) % totalW;
          if (rel > totalW / 2) rel -= totalW;
          const centerX = halfW + rel;
          const u = (centerX - halfW) / Math.max(1, halfW);
          const wireY = L.lineCenterY - L.sag * (u * u);
          const slopeRad = Math.atan((-2 * L.sag * u) / Math.max(1, halfW));
          const slopeDeg = (slopeRad * 180) / Math.PI;
          const restRot = 0.35 * slopeDeg;

          const pegTopY = wireY - 19;
          const dropOffset = (1 - sheet.enterProgress) * -24;
          const bobY = (2 * Math.abs(totalTheta)) / 10;

          // Position wrapper so coiled clothespin spring (y=19.5 inside SVG) clamps straight onto wireY
          node.style.transform = `translate3d(${(centerX - L.sheetW / 2).toFixed(2)}px, ${(
            pegTopY +
            dropOffset +
            bobY
          ).toFixed(2)}px, 0) rotate(${(restRot + totalTheta).toFixed(2)}deg)`;
          node.style.opacity = String(sheet.enterProgress);
        }
      }

      const targetFill = clamp(maxAbsTheta / 10, 0.12, 1);
      sim.swayFill +=
        (targetFill - sim.swayFill) *
        (1 - Math.exp(-dt * GALLERY_MOTION.clothesline.swaySmoothingRate));
      if (swayFillRef.current) {
        swayFillRef.current.style.transform = `scaleX(${sim.swayFill.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (process.env.NODE_ENV !== "production") {
        const w = window as Window & { __line?: LineDebugApi };
        delete w.__line;
      }
    };
  }, [view, isReduced, templateCount]);

  const activeLook = templates[activeIdx] ?? templates[0]!;
  const edgeY = layout.lineCenterY - layout.sag;
  const ctrlY = layout.lineCenterY + layout.sag;

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={isSwitcher ? "Switch 3D space" : `${theme.name} collection`}
      data-lenis-prevent
      className={`fixed inset-0 ${isSwitcher ? "z-[55] pt-4 sm:pt-6" : "z-30 pt-[74px] sm:pt-[88px]"} overflow-hidden transition-colors duration-300 ${
        isDark
          ? "bg-[var(--burgundy-950)] text-[var(--ivory-50)]"
          : "bg-[#F6F2EA] text-[#2A0C16]"
      }`}
    >
      {/* Single Clean Architectural Top Chrome Row */}
      <div
        className={`relative z-30 mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 pb-3 sm:px-8 ${
          isSwitcher
            ? isDark
              ? "border-b border-[var(--gold-400)]/14"
              : "border-b border-[#2A0C16]/10"
            : ""
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          className={`font-micro inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-[10.5px] tracking-[0.16em] uppercase transition-colors sm:text-[11px] sm:tracking-[0.18em] ${
            isDark
              ? "text-[var(--gold-300)] hover:text-[var(--ivory-50)]"
              : "text-[#7A5E35] hover:text-[#2A0C16]"
          }`}
        >
          <span aria-hidden="true">←</span>
          <span>{isSwitcher ? "RETURN TO ROOM" : "ALL COLLECTIONS"}</span>
        </button>

        <div className="flex items-center gap-3 sm:gap-4">
          {isSwitcher ? (
            <Link
              href="/gallery"
              onClick={onBack}
              className={`font-micro hidden items-center gap-1 border-b pb-0.5 text-[10px] tracking-[0.16em] uppercase transition-colors md:inline-flex ${
                isDark
                  ? "border-[var(--gold-400)]/35 text-[var(--gold-300)]/85 hover:border-[var(--gold-300)] hover:text-[var(--ivory-50)]"
                  : "border-[#2A0C16]/25 text-[#2A0C16]/75 hover:border-[#4A0E1E] hover:text-[#4A0E1E]"
              }`}
            >
              <span>Wall Art Gallery</span>
              <span aria-hidden="true">↗</span>
            </Link>
          ) : null}
          <ViewToggle view={view} onChange={setView} surface={isDark ? "dark" : "light"} />
          {isSwitcher ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Close room switcher"
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border text-base leading-none transition-colors ${
                isDark
                  ? "border-[var(--gold-400)]/30 text-[var(--ivory-50)]/85 hover:border-[var(--gold-400)] hover:bg-[var(--burgundy-800)] hover:text-[var(--ivory-50)]"
                  : "border-[#2A0C16]/20 text-[#2A0C16] hover:bg-[#EAE1D3]"
              }`}
            >
              ×
            </button>
          ) : null}
        </div>
      </div>

      {/* Minimalist Unclipped Collection Tab Strip with Soft Edge Fade (never clips left/right labels) */}
      {isSwitcher && allThemes && allThemes.length > 1 ? (
        <div className="relative z-30 mx-auto mt-2.5 max-w-[1160px] px-4 sm:px-8">
          <div
            role="tablist"
            aria-label="Browse room collections"
            style={{
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)",
              maskImage:
                "linear-gradient(to right, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)",
            }}
            className="no-scrollbar flex items-center justify-start gap-5 overflow-x-auto px-6 py-1"
          >
            {allThemes.map((item) => {
              const active = item.id === theme.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedTheme(item);
                    setActiveIdx(0);
                    activeIdxRef.current = 0;
                    simRef.current.x = 0;
                    simRef.current.targetX = 0;
                    simRef.current.v = 0;
                    nudgeSheets();
                  }}
                  className={`font-micro relative shrink-0 cursor-pointer whitespace-nowrap pb-1.5 text-[10px] tracking-[0.16em] uppercase transition-colors ${
                    active
                      ? isDark
                        ? "text-[var(--gold-300)]"
                        : "text-[#2A0C16]"
                      : isDark
                        ? "text-[var(--ivory-50)]/48 hover:text-[var(--ivory-50)]/85"
                        : "text-[#2A0C16]/48 hover:text-[#2A0C16]/85"
                  }`}
                >
                  {item.name.replace("Personalised Lifestyle: ", "")}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-[1.5px] ${
                        isDark ? "bg-[var(--gold-400)]" : "bg-[#2A0C16]"
                      }`}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Centered Collection Header: Clean Title, Quiet 1-Line Subtitle & Minimal Utility Strip */}
      <div className="relative z-20 mx-auto flex max-w-[920px] flex-col items-center px-4 pt-2 text-center sm:px-6 sm:pt-3">
        <h2
          className={`font-display text-[clamp(1.38rem,5.2vw,1.9rem)] uppercase leading-[1.04] tracking-[0.02em] sm:text-[clamp(1.75rem,2.6vw,2.55rem)] min-[900px]:whitespace-nowrap ${
            isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
          }`}
        >
          {theme.name}
        </h2>

        <p
          ref={descRef}
          className={`mt-1 max-w-[600px] text-[12px] leading-relaxed sm:mt-1.5 sm:text-[13px] ${
            isDark ? "text-[var(--ivory-50)]/64" : "text-[#2A0C16]/68"
          }`}
        >
          <span className={expanded ? "" : "line-clamp-1 sm:inline"}>{theme.tagline}</span>{" "}
          {expanded ? <span className="mt-1 block sm:inline">{preferenceTheme.description} </span> : null}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`text-[11px] underline underline-offset-4 sm:ml-1.5 sm:text-inherit ${
              isDark
                ? "decoration-[var(--gold-400)]/60 hover:text-[var(--gold-300)]"
                : "decoration-[#B88B44] hover:text-[#7A5E35]"
            }`}
          >
            {expanded ? "Less" : "More +"}
          </button>
        </p>

        {/* Quiet Hairline Utility Strip: Curated | Shuffle | Upload */}
        <div
          ref={controlsRef}
          className="mt-2.5 flex flex-col items-center gap-1.5 sm:mt-3"
        >
          <div
            className={`inline-flex max-w-full flex-nowrap items-center justify-center gap-1 rounded-full border px-1.5 py-0.5 sm:gap-1.5 sm:px-2 sm:py-1 ${
              isDark
                ? "border-[var(--gold-400)]/20 bg-[rgb(24_3_9_/_0.35)]"
                : "border-[#D6C9B6] bg-white/65"
            }`}
          >
            <div
              role="group"
              aria-label="Template mode"
              className="inline-flex items-center gap-0.5 sm:gap-1"
            >
              <button
                type="button"
                aria-pressed={templateMode === "curated"}
                onClick={handleSelectCurated}
                className={`font-micro whitespace-nowrap rounded-full px-2.5 py-1 text-[9.5px] tracking-[0.12em] uppercase transition-colors sm:px-3.5 sm:py-1.5 sm:text-[11px] sm:tracking-[0.14em] ${
                  templateMode === "curated"
                    ? isDark
                      ? "bg-[var(--gold-400)] text-[var(--burgundy-950)]"
                      : "bg-[#2A0C16] text-[#FAF9F6]"
                    : isDark
                      ? "text-[var(--ivory-50)]/78 hover:text-[var(--ivory-50)]"
                      : "text-[#2A0C16]/72 hover:text-[#2A0C16]"
                }`}
              >
                Curated
              </button>
              <button
                type="button"
                aria-pressed={templateMode === "random"}
                aria-label="Shuffle Random"
                onClick={handleShuffleRandom}
                className={`font-micro whitespace-nowrap rounded-full px-2.5 py-1 text-[9.5px] tracking-[0.12em] uppercase transition-colors sm:px-3.5 sm:py-1.5 sm:text-[11px] sm:tracking-[0.14em] ${
                  templateMode === "random"
                    ? isDark
                      ? "bg-[var(--gold-400)] text-[var(--burgundy-950)]"
                      : "bg-[#2A0C16] text-[#FAF9F6]"
                    : isDark
                      ? "text-[var(--ivory-50)]/78 hover:text-[var(--ivory-50)]"
                      : "text-[#2A0C16]/72 hover:text-[#2A0C16]"
                }`}
              >
                Shuffle<span className="hidden sm:inline"> Random</span>
              </button>
            </div>

            <span
              aria-hidden="true"
              className={`mx-0.5 h-3.5 w-px shrink-0 sm:mx-1 sm:h-4 ${
                isDark
                  ? "bg-[color-mix(in_srgb,var(--gold-400)_30%,transparent)]"
                  : "bg-[#D9CEBE]"
              }`}
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                void handleUploadChange(e);
              }}
              aria-label="Upload picture for room frame"
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploading}
              aria-label="Upload picture"
              onClick={() => fileInputRef.current?.click()}
              className={`font-micro inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[9.5px] tracking-[0.12em] uppercase transition-colors disabled:opacity-60 sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-[11px] sm:tracking-[0.14em] ${
                isDark
                  ? "border-[color-mix(in_srgb,var(--gold-400)_48%,transparent)] text-[var(--gold-300)] hover:bg-[var(--burgundy-800)]"
                  : "border-[#B88B44]/55 text-[#6E4F22] hover:bg-[#EFE7D8]"
              }`}
            >
              {customArtUrl ? (
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${isDark ? "bg-[var(--gold-300)]" : "bg-[#8B6A3E]"}`}
                />
              ) : null}
              <span>
                {uploading ? "Uploading…" : (
                  <>
                    Upload<span className="hidden sm:inline"> picture</span>
                  </>
                )}
              </span>
            </button>

            {customArtUrl ? (
              <button
                type="button"
                aria-label="Clear uploaded photo"
                onClick={handleClearPhoto}
                className={`font-micro inline-flex items-center whitespace-nowrap rounded-full px-2 py-1 text-[9.5px] tracking-[0.1em] uppercase transition-colors sm:px-3 sm:py-1.5 sm:text-[10px] ${
                  isDark
                    ? "bg-[var(--burgundy-800)]/90 text-[var(--ivory-50)]/85 hover:bg-[var(--burgundy-700)] hover:text-[var(--ivory-50)]"
                    : "bg-[#EFE7D8] text-[#2A0C16] hover:bg-[#E2D6C2]"
                }`}
              >
                ×<span className="hidden sm:inline"> Clear photo</span>
              </button>
            ) : null}
          </div>

          {uploadError ? (
            <p role="alert" className={`text-[11px] ${isDark ? "text-[var(--gold-300)]" : "text-[#8B1A2B]"}`}>
              {uploadError}
            </p>
          ) : null}
        </div>
      </div>

      {view === "list" ? (
        <div
          ref={listClothRef}
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar mx-auto mt-6 h-[calc(100svh-290px)] max-w-3xl overflow-y-auto overscroll-contain px-4 pb-24 sm:mt-8 sm:h-[calc(100vh-330px)] sm:px-5 sm:pb-16"
        >
          <ClothCurveDivider
            pathRef={listCurvePathRef}
            className={isDark ? "text-[var(--gold-400)]" : "text-[#9A7844]"}
          />
          <ul
            className={`divide-y border-b ${
              isDark
                ? "divide-[color-mix(in_srgb,var(--gold-400)_25%,transparent)] border-[color-mix(in_srgb,var(--gold-400)_25%,transparent)]"
                : "divide-[#E3DACB] border-[#E3DACB]"
            }`}
          >
            {templates.map((look, idx) => (
              <li
                key={look.id}
                style={
                  isReduced
                    ? undefined
                    : {
                        transform: `translate3d(0, calc(var(--cloth-bend, 0) * -10px), 0) perspective(900px) rotateX(calc(var(--cloth-bend, 0) * 2.2deg))`,
                        willChange: "transform",
                      }
                }
                className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center ${
                  idx === activeIdx
                    ? isDark
                      ? "bg-[var(--burgundy-800)]/35 -mx-3 rounded-xl px-3"
                      : "-mx-3 rounded-xl border border-[#DFD6C7] bg-white/85 px-3 shadow-[0_6px_16px_rgba(42,12,22,0.06)]"
                    : ""
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className={`font-micro tabular-nums ${isDark ? "text-[var(--gold-300)]" : "text-[#7A5E35]"}`}>
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-[4px] border border-black/15 p-0.5 shadow-sm">
                    <div className="h-full w-full overflow-hidden rounded-[2px]">
                      <RoomVignette
                        themeId={theme.id}
                        motif={look.motif}
                        accentHex={look.accentHex}
                        secondaryHex={look.secondaryHex}
                        washHex={look.washHex}
                        darkCanvas={look.darkCanvas}
                        imageSrc={look.imageSrc}
                        imagePosition={look.imagePosition}
                        customArtUrl={customArtUrl}
                        variant={idx}
                      />
                    </div>
                  </div>
                  <span
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border ${
                      isDark ? "border-[var(--ivory-50)]/30" : "border-black/15"
                    }`}
                    style={{ backgroundColor: look.accentHex }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className={`font-display text-xl ${isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"}`}>
                      {look.label}
                    </p>
                    <p className={`text-xs ${isDark ? "text-[var(--ivory-50)]/75" : "text-[#2A0C16]/72"}`}>
                      {look.subtitle} · {look.mode === "renter" ? "RENT" : "OWN"}
                    </p>
                  </div>
                </div>
                {onSelectSpace ? (
                  <button
                    type="button"
                    onClick={() => onSelectSpace({ themeId: theme.id, accentHex: look.accentHex })}
                    className={`inline-flex min-h-[40px] cursor-pointer items-center rounded-full border px-4 text-xs transition-colors ${
                      isDark
                        ? "border-[color-mix(in_srgb,var(--gold-400)_60%,transparent)] text-[var(--gold-300)] hover:bg-[var(--burgundy-800)]"
                        : "border-[#B88B44]/55 text-[#5E411A] hover:bg-[#EFE7D8]"
                    }`}
                  >
                    Load in 3D →
                  </button>
                ) : (
                  <Link
                    href={`/visualise#theme=${encodeURIComponent(theme.id)}&accent=${encodeURIComponent(look.accentHex)}`}
                    className={`inline-flex min-h-[40px] items-center rounded-full border px-4 text-xs transition-colors ${
                      isDark
                        ? "border-[color-mix(in_srgb,var(--gold-400)_60%,transparent)] text-[var(--gold-300)] hover:bg-[var(--burgundy-800)]"
                        : "border-[#B88B44]/55 text-[#5E411A] hover:bg-[#EFE7D8]"
                    }`}
                  >
                    Open in 3D →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        /* T7 + T8 Full-Width Parabolic Wire & Physics-Driven Hanging Sheets */
        <div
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
            sim.lastInputTime = now;
            sim.pointerSamples.push({ t: now, x: e.clientX });
            while (sim.pointerSamples.length > 2 && now - sim.pointerSamples[0]!.t > 80) {
              sim.pointerSamples.shift();
            }
          }}
          onPointerUp={(e) => {
            const sim = simRef.current;
            if (!sim.dragging) return;
            sim.dragging = false;
            const totalDragDx = e.clientX - sim.dragStartX;
            let flickV = 0;
            const samples = sim.pointerSamples;
            if (samples.length >= 2) {
              const first = samples[0]!;
              const last = samples[samples.length - 1]!;
              const dtSec = Math.max(0.01, (last.t - first.t) / 1000);
              flickV = clamp(
                (last.x - first.x) / dtSec,
                -GALLERY_MOTION.clothesline.maxDragFlickVelocity,
                GALLERY_MOTION.clothesline.maxDragFlickVelocity,
              );
            }

            const pitch = layoutRef.current.sheetW * 1.25;
            const isSingleCardSwipe =
              e.pointerType === "touch" || Math.abs(totalDragDx) < pitch * 1.1;

            if (sim.dragMoved && isSingleCardSwipe) {
              const startStep = Math.round(-sim.dragStartOffset / pitch);
              const swipeDir =
                Math.abs(totalDragDx) >= GALLERY_MOTION.clothesline.swipeSnapThresholdPx
                  ? totalDragDx < 0
                    ? 1
                    : -1
                  : Math.abs(flickV) >= GALLERY_MOTION.clothesline.swipeSnapVelocityThreshold
                    ? flickV < 0
                      ? 1
                      : -1
                    : 0;
              sim.targetX = -(startStep + swipeDir) * pitch;
              sim.v = clamp(
                flickV * 0.25,
                -GALLERY_MOTION.clothesline.singleCardStepMaxVelocity,
                GALLERY_MOTION.clothesline.singleCardStepMaxVelocity,
              );
            } else {
              sim.v = flickV;
            }
            sim.lastInputTime = performance.now();
          }}
          onPointerCancel={() => {
            simRef.current.dragging = false;
          }}
          className="fixed inset-0 z-10 cursor-grab select-none touch-pan-y active:cursor-grabbing"
        >
          {/* Photorealistic 3-Ply Twisted Jute Gallery Cord with Cast Wall Shadow */}
          <svg
            viewBox={`0 0 ${layout.vw} ${layout.vh}`}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 h-full w-full"
          >
            <defs>
              <linearGradient id="stage-jute-cord" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isDark ? "#9E7E53" : "#A68B66"} />
                <stop offset="25%" stopColor={isDark ? "#C7A678" : "#C8AE87"} />
                <stop offset="50%" stopColor={isDark ? "#8F7048" : "#9B7E58"} />
                <stop offset="75%" stopColor={isDark ? "#D2B283" : "#CEB590"} />
                <stop offset="100%" stopColor={isDark ? "#9A7A50" : "#A38762"} />
              </linearGradient>
              <pattern id="stage-jute-weave" width="12" height="12" patternUnits="userSpaceOnUse">
                <path
                  d="M0 9 C 3 3, 6 3, 9 9"
                  fill="none"
                  stroke="#F5E7CE"
                  strokeWidth="0.95"
                  strokeOpacity={isDark ? "0.42" : "0.55"}
                />
                <path
                  d="M3 3 C 6 9, 9 9, 12 3"
                  fill="none"
                  stroke="#4C361A"
                  strokeWidth="0.85"
                  strokeOpacity={isDark ? "0.55" : "0.38"}
                />
              </pattern>
            </defs>
            {/* Upper-left light source cast shadow onto wall */}
            <path
              d={`M -40 ${edgeY + 11} Q ${layout.vw / 2} ${ctrlY + 11} ${layout.vw + 40} ${edgeY + 11}`}
              fill="none"
              stroke={isDark ? "#000000" : "#180A0F"}
              strokeOpacity={isDark ? "0.42" : "0.14"}
              strokeWidth="4"
              style={{ filter: "blur(3.5px)" }}
            />
            {/* Main braided jute cord (retains data-testid="collection-wire-path" & draw animation) */}
            <path
              data-testid="collection-wire-path"
              d={`M -40 ${edgeY} Q ${layout.vw / 2} ${ctrlY} ${layout.vw + 40} ${edgeY}`}
              fill="none"
              stroke="url(#stage-jute-cord)"
              strokeWidth="3.4"
              strokeLinecap="round"
              pathLength={1000}
              strokeDasharray="1000"
              strokeDashoffset={lineDrawn ? 0 : 1000}
              style={{
                transition: isReduced
                  ? "none"
                  : `stroke-dashoffset ${GALLERY_MOTION.clothesline.wireDrawDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            />
            {/* Helical natural fiber texture pass along the cord */}
            <path
              d={`M -40 ${edgeY} Q ${layout.vw / 2} ${ctrlY} ${layout.vw + 40} ${edgeY}`}
              fill="none"
              stroke="url(#stage-jute-weave)"
              strokeWidth="3.6"
              pathLength={1000}
              strokeDasharray="1000"
              strokeDashoffset={lineDrawn ? 0 : 1000}
              style={{
                transition: isReduced
                  ? "none"
                  : `stroke-dashoffset ${GALLERY_MOTION.clothesline.wireDrawDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            />
          </svg>

          {/* Hanging Sheets + 3D Birchwood Clothespins (direct rAF transform writes) */}
          <div
            role="listbox"
            aria-label={`${theme.name} looks, scroll left or right`}
            className="pointer-events-none fixed inset-0 z-20"
          >
            {templates.map((look, idx) => {
              const isActive = idx === activeIdx;
              return (
                <div
                  key={`sheet-slot-${idx}`}
                  ref={(el) => {
                    sheetRefs.current[idx] = el;
                  }}
                  role="option"
                  aria-selected={isActive}
                  data-testid={`collection-sheet-${idx}`}
                  style={{
                    width: `${layout.sheetW}px`,
                    transformOrigin: "50% 19px",
                    willChange: "transform",
                  }}
                  className="pointer-events-auto absolute top-0 left-0 flex flex-col items-center"
                >
                  {/* 3D Birchwood Spring Clothespin — metal coil (y=19.5) clamps straight onto the parabolic jute cord */}
                  <span
                    data-testid={`collection-peg-${idx}`}
                    aria-hidden="true"
                    className="relative z-20 inline-flex items-center justify-center"
                  >
                    <svg
                      width="26"
                      height="48"
                      viewBox="0 0 26 48"
                      fill="none"
                      className={
                        isDark
                          ? "drop-shadow-[2px_7px_6px_rgba(0,0,0,0.62)]"
                          : "drop-shadow-[2px_7px_5px_rgba(24,10,15,0.34)]"
                      }
                    >
                      <defs>
                        <linearGradient id={`stage-birch-face-${idx}`} x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#B98E5C" />
                          <stop offset="32%" stopColor="#DFBA8A" />
                          <stop offset="68%" stopColor="#CCA26E" />
                          <stop offset="100%" stopColor="#8E6539" />
                        </linearGradient>
                        <linearGradient id={`stage-birch-side-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#9C7143" />
                          <stop offset="100%" stopColor="#6E4C28" />
                        </linearGradient>
                        <linearGradient id={`stage-spring-steel-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#E2E0DC" />
                          <stop offset="45%" stopColor="#686669" />
                          <stop offset="100%" stopColor="#262428" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M8.5 3.5 C8.5 2 18.5 2 18.5 3.5 L19 42 C19 43.2 17.6 44 16 44 L10.5 44 Z"
                        fill={`url(#stage-birch-side-${idx})`}
                      />
                      <path
                        d="M7 2.5 C7 1.4 17.5 1.4 17.5 2.5 L17 17 L15.6 19.5 L17.3 22 L17.8 43.2 C17.8 44.4 16.5 45.2 15 45.2 L9.5 45.2 C8 45.2 6.8 44.4 6.8 43.2 L7.3 22 L8.9 19.5 L7.5 17 Z"
                        fill={`url(#stage-birch-face-${idx})`}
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
                        fill={`url(#stage-spring-steel-${idx})`}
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
                  </span>

                  {/* Heavy Cotton Archival Print Sheet — pin overlaps top frame by 22px with beveled window & subtle sheen */}
                  <Link
                    href={`/visualise#theme=${encodeURIComponent(theme.id)}&accent=${encodeURIComponent(look.accentHex)}`}
                    aria-label={`${look.label} — ${look.subtitle} — ${look.mode === "renter" ? "Rent" : "Own"}`}
                    onClick={(e) => {
                      if (simRef.current.dragMoved) {
                        e.preventDefault();
                        simRef.current.dragMoved = false;
                        return;
                      }
                      if (idx !== activeIdxRef.current) {
                        e.preventDefault();
                        const pitch = layoutRef.current.sheetW * 1.25;
                        const totalW = templateCount * pitch;
                        let rel = (((idx * pitch + simRef.current.x) % totalW) + totalW) % totalW;
                        if (rel > totalW / 2) rel -= totalW;
                        simRef.current.targetX =
                          Math.round((simRef.current.x - rel) / pitch) * pitch;
                        simRef.current.v = 0;
                        simRef.current.lastInputTime = performance.now();
                        return;
                      }
                      if (onSelectSpace) {
                        e.preventDefault();
                        onSelectSpace({ themeId: theme.id, accentHex: look.accentHex });
                      }
                    }}
                    style={{
                      width: `${layout.sheetW}px`,
                      height: `${layout.sheetH}px`,
                    }}
                    className={`relative z-10 -mt-[22px] block overflow-hidden rounded-[6px] border p-2.5 transition-shadow sm:p-3 ${
                      isDark
                        ? isActive
                          ? "border-[#C89B54]/55 bg-[linear-gradient(165deg,#2E0E19_0%,#220811_100%)] shadow-[8px_22px_42px_-10px_rgba(0,0,0,0.72),0_2px_0_#15050A] focus-visible:outline-2 focus-visible:outline-[var(--gold-400)]"
                          : "border-[#C89B54]/24 bg-[#220912] shadow-[6px_14px_30px_rgba(0,0,0,0.52)] focus-visible:outline-2 focus-visible:outline-[var(--gold-400)]"
                        : isActive
                          ? "border-[#D7CEBF] bg-[linear-gradient(165deg,#FFFFFF_0%,#FAF6EE_100%)] shadow-[6px_18px_36px_-10px_rgba(24,10,15,0.28),0_2px_0_#D8CFC2,0_4px_10px_rgba(24,10,15,0.12)] focus-visible:outline-2 focus-visible:outline-[#8B6A3E]"
                          : "border-[#E3DACB] bg-[linear-gradient(165deg,#FCFBF8_0%,#F6F0E6_100%)] shadow-[4px_12px_24px_-10px_rgba(24,10,15,0.2),0_2px_0_#DFD6C7] focus-visible:outline-2 focus-visible:outline-[#8B6A3E]"
                    }`}
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[3px] border border-black/15 shadow-[inset_0_2px_6px_rgba(0,0,0,0.26)]">
                      <RoomVignette
                        themeId={theme.id}
                        motif={look.motif}
                        accentHex={look.accentHex}
                        secondaryHex={look.secondaryHex}
                        washHex={look.washHex}
                        darkCanvas={look.darkCanvas}
                        imageSrc={look.imageSrc}
                        imagePosition={look.imagePosition}
                        customArtUrl={customArtUrl}
                        variant={idx}
                      />
                      {/* Soft angled archival satin print sheen */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.15)_0%,rgba(255,255,255,0.03)_34%,transparent_58%)]"
                      />
                      {/* 4% subtle archival paper grain */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-[0.04]"
                        style={{
                          backgroundImage:
                            "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.9) 1px, transparent 0)",
                          backgroundSize: "6px 6px",
                          backgroundPosition: "0 0, 3px 3px",
                        }}
                      />
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtle bottom vignette corridor so bottom caption & counter never clash with hanging frames */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 h-32 ${
          isDark
            ? "bg-gradient-to-t from-[var(--burgundy-950)] via-[var(--burgundy-950)]/72 to-transparent"
            : "bg-gradient-to-t from-[#F6F2EA] via-[#F6F2EA]/72 to-transparent"
        }`}
      />

      {/* T7 + T8 Bottom-Left Active Sheet Title, Subtitle, Mode & SWAY Meter */}
      <div className="pointer-events-none fixed bottom-4 left-4 z-30 max-w-[calc(100vw-116px)] sm:bottom-6 sm:left-10 sm:max-w-md">
        <div key={activeLook.id} className="transition-all duration-250">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <p
              className={`font-display truncate text-[clamp(1.25rem,4.6vw,1.6rem)] leading-[1.06] sm:text-[clamp(1.5rem,2.1vw,2rem)] ${
                isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
              }`}
            >
              {activeLook.label}
            </p>
            <span
              className={`font-micro text-[10px] tracking-[0.18em] uppercase ${
                isDark ? "text-[var(--gold-300)]" : "text-[#7A5E35]"
              }`}
            >
              · {activeLook.mode === "renter" ? "RENT" : "OWN"}
            </span>
          </div>
          <p
            className={`mt-0.5 line-clamp-1 text-[12px] leading-snug sm:text-[13px] ${
              isDark ? "text-[var(--ivory-50)]/68" : "text-[#2A0C16]/68"
            }`}
          >
            {activeLook.subtitle}
          </p>
        </div>

        {/* SWAY Meter (compact 72px track) */}
        <div className="mt-2 flex items-center gap-2.5">
          <span
            className={`font-mono text-[10px] tracking-[0.18em] uppercase ${
              isDark ? "text-[var(--ivory-50)]/52" : "text-[#2A0C16]/55"
            }`}
          >
            SWAY
          </span>
          <div
            className={`h-[1.5px] w-[72px] overflow-hidden ${
              isDark ? "bg-[rgb(250_247_242_/_0.2)]" : "bg-[#D8CEBE]"
            }`}
          >
            <div
              ref={swayFillRef}
              data-testid="collection-sway-fill"
              className={`h-full w-full origin-left transition-transform duration-120 ${
                isDark ? "bg-[var(--gold-400)]" : "bg-[#8B6A3E]"
              }`}
              style={{ transform: "scaleX(0.12)" }}
            />
          </div>
        </div>
      </div>

      {/* T7 Bottom-Right Counter + Hint */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-30 flex flex-col items-end gap-1 sm:right-10 sm:bottom-6">
        <div
          className={`flex items-center gap-2 font-mono text-[11px] tabular-nums sm:gap-2.5 sm:text-[12px] ${
            isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
          }`}
        >
          <span>{String(activeIdx + 1).padStart(2, "0")}</span>
          <span
            className={`inline-block h-px w-6 sm:w-10 ${
              isDark ? "bg-[rgb(250_247_242_/_0.45)]" : "bg-[#C7B8A3]"
            }`}
            aria-hidden="true"
          />
          <span className={isDark ? "text-[var(--ivory-50)]/70" : "text-[#2A0C16]/65"}>
            {String(templateCount).padStart(2, "0")}
          </span>
        </div>
        <p
          className={`hidden max-w-[260px] text-right font-mono text-[11px] tracking-[0.14em] uppercase sm:block sm:max-w-none ${
            isDark ? "text-[var(--ivory-50)]/65" : "text-[#2A0C16]/62"
          }`}
        >
          SCROLL LEFT OR RIGHT · TAP THE MIDDLE SHEET TO OPEN IN 3D
        </p>
      </div>
    </div>
  );
}
