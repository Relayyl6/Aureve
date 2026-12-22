"use client";

import Link from "next/link";
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import type { CurvedGalleryController } from "@/lib/gallery/curved-gallery-gl";
import type {
  GalleryArtworkItem,
  GalleryTelemetry,
  HallDebugApi,
} from "@/lib/gallery/gallery-types";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { useAppearanceMode } from "@/lib/design-session";
import { GALLERY_MOTION } from "@/lib/motion/gallery-motion";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

export type GalleryThemeCard = {
  id: string;
  name: string;
  tagline: string;
  accentHex: string;
  washHex: string;
};

const LazyCollectionLineStage = lazy(() =>
  import("@/components/gallery/CollectionLineStage").then((m) => ({
    default: m.CollectionLineStage,
  })),
);

const LazyGalleryListView = lazy(() =>
  import("@/components/gallery/GalleryListView").then((m) => ({
    default: m.GalleryListView,
  })),
);

class ListViewErrorBoundary extends Component<
  { children: ReactNode; nightMode: boolean },
  { hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(err: Error) {
    // Recover gracefully if an older client tab tries to fetch a replaced lazy chunk
    if (
      typeof window !== "undefined" &&
      (err.name === "ChunkLoadError" || /loading chunk/i.test(err.message))
    ) {
      const key = "aureve:chunk-reloaded";
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        window.location.reload();
      }
    }
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          className={`relative z-20 flex h-full flex-col items-center justify-center gap-3 px-6 text-center ${
            this.props.nightMode ? "bg-[#16050B] text-[var(--ivory-50)]" : "bg-[#F6F2EA] text-[#2A0C16]"
          }`}
        >
          <p className="font-display text-2xl">The lookbook refreshed in the background.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-[#4A0E1E] px-5 py-2 text-xs font-medium text-[#FAF9F6]"
          >
            Refresh view
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const FALLBACK_THEMES: GalleryThemeCard[] = [
  {
    id: "japandi",
    name: "Japandi / Wabi-Sabi",
    tagline: "Quiet warmth, natural texture, imperfect beauty.",
    accentHex: "#6B7455",
    washHex: "#EFEBE0",
  },
  {
    id: "contemporary-luxury",
    name: "Contemporary Luxury",
    tagline: "Deep colour, rich fabric, polished detail.",
    accentHex: "#7A1F36",
    washHex: "#F1E6E8",
  },
];

function buildFallbackArtworks(themes: GalleryThemeCard[]): GalleryArtworkItem[] {
  return themes.map((t, idx) => ({
    id: `${t.id}-01`,
    slug: `${t.id}-01`,
    kind: "painting",
    artist: "Auréve Studio",
    title: `${t.name} Study`,
    seriesId: t.id,
    seriesName: t.name,
    seriesTagline: t.tagline,
    accentHex: t.accentHex,
    washHex: t.washHex,
    aspect: 0.85,
    variant: idx === 0 ? "arch" : "lantern",
  }));
}

/**
 * R1/R2/R3/R7/R21 WebGL2 Curved Walking Gallery (100svh hero) + DOM List toggle.
 * - T0: ?debug=1 overlay + window.__hall API (stripped in production builds).
 * - T1-T3: Area-normalised paintings, 0.26x gap rule, maroon wall, warm rose-white arch niches, paper series cards.
 * - T4: Exact 100svh hero with white HUD anchored in vh offsets (never inverted on dark maroon wall).
 * - T5-T6: Runtime focus pose with skewed neighbours, floor sliver, keystone tilt, and trailing single cursor chip.
 * Reduced-motion behaviour: disables tilt, head-bob, and chip trail; cuts cleanly.
 */
export function GalleryOfRoomsHero({
  themes = FALLBACK_THEMES,
  artworks,
}: {
  themes?: GalleryThemeCard[];
  artworks?: GalleryArtworkItem[];
}) {
  const items = artworks && artworks.length > 0 ? artworks : buildFallbackArtworks(themes);
  const { isReduced } = useMotionLevel();
  const appearance = useAppearanceMode();
  const [view, setView] = useState<"gallery" | "list">("gallery");
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [hudRevealed, setHudRevealed] = useState<boolean>(isReduced);
  const [fallbackIndex, setFallbackIndex] = useState(0);
  const [fallbackZoomed, setFallbackZoomed] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [collectionTheme, setCollectionTheme] = useState<GalleryThemeCard | null>(null);

  const [telemetry, setTelemetry] = useState<GalleryTelemetry>({
    state: "WALKING",
    progress: 0,
    yawDeg: 128,
    pitchDeg: 0,
    pointerNx: 0,
    pointerNy: 0,
    fps: 60,
    activeSlug: items[0]?.slug ?? "japandi-1",
    activeSeriesId: themes[0]?.id ?? "japandi",
    activeSeriesName: themes[0]?.name ?? "Japandi / Wabi-Sabi",
    focusedArtworkId: null,
    hoveredArtworkId: null,
    hoveredScreenX: 0,
    hoveredScreenY: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<CurvedGalleryController | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const chipPosRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, initialized: false });
  const initialSlugRef = useRef<string | null>(null);
  const lastPageScrollTsRef = useRef(0);
  const [heroInView, setHeroInView] = useState(true);
  const nightMode = appearance === "burgundy";

  const openCollectionBySeriesId = (seriesId: string) => {
    const found = themes.find((t) => t.id === seriesId) ?? themes[0]!;
    setCollectionTheme(found);
  };

  // Mount WebGL2 curved gallery controller once (never torn down when toggling LIST view per T9)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let ctrl: CurvedGalleryController | null = null;
    const onResize = () => ctrl?.resize();

    const hashMatch = window.location.hash.match(/^#focus=(.+)$/);
    const initialSlug =
      initialSlugRef.current ?? (hashMatch ? decodeURIComponent(hashMatch[1]!) : null);

    void import("@/lib/gallery/curved-gallery-gl")
      .then(({ CurvedGalleryController: Controller }) => {
        if (disposed) return;
        ctrl = new Controller({
          canvas,
          items,
          initialFocusSlug: initialSlug,
          nightMode,
          isReduced,
          onTelemetry: (next) => setTelemetry(next),
          onOpenItem: (item) => {
            const found = themes.find((t) => t.id === item.seriesId) ?? themes[0]!;
            setCollectionTheme(found);
          },
          onOpenRoom: (seriesId) => {
            const url = new URL(`/visualise#theme=${encodeURIComponent(seriesId)}`, window.location.origin);
            window.location.href = url.toString();
          },
          onFocusRouteChange: (slug) => {
            const targetHash = slug ? `#focus=${encodeURIComponent(slug)}` : "";
            if (window.location.hash !== targetHash) {
              window.history.pushState(null, "", targetHash || window.location.pathname);
            }
          },
        });
        controllerRef.current = ctrl;
        if (process.env.NODE_ENV !== "production") {
          const isDebug =
            typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).get("debug") === "1";
          if (isDebug) {
            setShowDebug(true);
            const w = window as Window & { __hall?: HallDebugApi };
            w.__hall = {
              setProgress: (n) => ctrl?.setProgress(n),
              setPointer: (nx, ny) => ctrl?.setPointerOverride(nx, ny),
              freeze: (frozen) => ctrl?.setFrozen(frozen),
              focus: (slug) => ctrl?.focusBySlug(slug),
              unfocus: () => ctrl?.unfocus(),
              project: (slug) => ctrl?.projectSlug(slug) ?? null,
              state: () =>
                ctrl?.getDebugState() ?? {
                  state: "LOADING",
                  progress: 0,
                  yawDeg: 0,
                  pitchDeg: 0,
                  pointerNx: 0,
                  pointerNy: 0,
                  fps: 0,
                  activeSlug: "",
                  activeSeriesId: "",
                  activeSeriesName: "",
                  focusedArtworkId: null,
                  hoveredArtworkId: null,
                  hoveredScreenX: 0,
                  hoveredScreenY: 0,
                  frozen: false,
                  totalLen: 0,
                  slugs: [],
                },
            };
          }
        }
        setWebglReady(true);
        window.addEventListener("resize", onResize);
      })
      .catch(() => {
        if (!disposed) setWebglReady(false);
      });

    const syncHashFocus = () => {
      if (window.location.hash === "#gallery") {
        window.scrollTo({ top: 0, behavior: isReduced ? "auto" : "smooth" });
        return;
      }
      const match = window.location.hash.match(/^#focus=(.+)$/);
      if (match && match[1]) {
        const slug = decodeURIComponent(match[1]);
        initialSlugRef.current = slug;
        ctrl?.focusBySlug(slug);
      } else {
        initialSlugRef.current = null;
        ctrl?.unfocus();
      }
    };
    if (window.location.hash === "#gallery") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    window.addEventListener("popstate", syncHashFocus);
    window.addEventListener("hashchange", syncHashFocus);

    return () => {
      disposed = true;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("popstate", syncHashFocus);
      window.removeEventListener("hashchange", syncHashFocus);
      if (process.env.NODE_ENV !== "production") {
        const w = window as Window & { __hall?: HallDebugApi };
        delete w.__hall;
      }
      ctrl?.dispose();
      controllerRef.current = null;
    };
    // Mount once for the lifetime of the gallery hero; appearance & reduced-motion update via setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setAppearance(nightMode);
  }, [nightMode]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(isReduced);
  }, [isReduced]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setHeroInView(entry.isIntersecting);
      },
      { threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    controllerRef.current?.setPaused(!heroInView || view === "list" || collectionTheme !== null);
  }, [heroInView, view, collectionTheme]);

  // T6: Smooth 1 - exp(-dt * 14) pointer-following chip loop writing transform straight to DOM
  useEffect(() => {
    if (isReduced) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const p = chipPosRef.current;
      const alpha = 1 - Math.exp(-dt * GALLERY_MOTION.pointer.chipFollowRate);
      p.x += (p.targetX - p.x) * alpha;
      p.y += (p.targetY - p.y) * alpha;
      if (chipRef.current) {
        chipRef.current.style.transform = `translate3d(${p.x + 18}px, ${p.y}px, 0) translateY(-50%)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isReduced]);

  // Track vertical window scroll directly via ref/DOM so returning up from Overview never gets trapped by gallery wheel
  useEffect(() => {
    const syncScrollState = () => {
      const y = window.scrollY;
      if (y > 4) lastPageScrollTsRef.current = performance.now();
      if (canvasRef.current) {
        canvasRef.current.style.touchAction = y > 6 ? "pan-y" : "none";
      }
    };
    syncScrollState();
    window.addEventListener("scroll", syncScrollState, { passive: true });
    return () => window.removeEventListener("scroll", syncScrollState);
  }, []);

  // Intercept wheel over gallery hero only when seated cleanly at page top
  useEffect(() => {
    if (view !== "gallery" || collectionTheme) return;
    const section = sectionRef.current;
    if (!section) return;

    const onWheel = (e: WheelEvent) => {
      const useVertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
      // When scrolled into Overview/Lookbook (or still settling back to y=0), let vertical scroll finish naturally
      if (window.scrollY > 6) {
        if (useVertical) return;
      } else if (
        useVertical &&
        performance.now() - lastPageScrollTsRef.current < 480
      ) {
        return;
      }

      const rawDelta = useVertical ? e.deltaY : e.deltaX;
      if (rawDelta === 0) return;
      e.preventDefault();
      e.stopPropagation();

      // Distinguish physical mouse wheel (discrete line/notch detents where rolling forward emits deltaY < 0)
      // from laptop touchpads (smooth pixel deltas where natural scrolling forward emits deltaY > 0).
      const absY = Math.abs(e.deltaY);
      const isDiscreteMouseWheel =
        useVertical &&
        e.deltaX === 0 &&
        (e.deltaMode !== 0 ||
          (Number.isInteger(absY) &&
            absY >= 48 &&
            (absY % 100 === 0 ||
              absY % 120 === 0 ||
              absY % 125 === 0 ||
              absY % 53 === 0 ||
              absY === 50)));

      // Normalize so rolling a mouse wheel forward AND natural touchpad scroll forward both walk forward
      const normalizedDelta = isDiscreteMouseWheel ? -rawDelta : rawDelta;

      if (controllerRef.current) {
        controllerRef.current.onWheel(normalizedDelta);
      } else {
        setFallbackZoomed(false);
        setFallbackIndex(
          (i) => (i + (normalizedDelta > 0 ? 1 : -1) + themes.length) % themes.length,
        );
      }
    };

    section.addEventListener("wheel", onWheel, { passive: false });
    return () => section.removeEventListener("wheel", onWheel);
  }, [view, collectionTheme, themes.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (collectionTheme) return;
      if (e.key.toLowerCase() === "d" && (e.shiftKey || e.altKey)) {
        if (process.env.NODE_ENV !== "production") {
          e.preventDefault();
          setShowDebug((v) => !v);
        }
        return;
      }
      if (e.key === "Escape") {
        if (controllerRef.current) controllerRef.current.unfocus();
        else setFallbackZoomed(false);
      } else if (e.key === "ArrowRight") {
        if (controllerRef.current) controllerRef.current.step(1);
        else {
          setFallbackZoomed(false);
          setFallbackIndex((i) => (i + 1) % themes.length);
        }
      } else if (e.key === "ArrowLeft") {
        if (controllerRef.current) controllerRef.current.step(-1);
        else {
          setFallbackZoomed(false);
          setFallbackIndex((i) => (i - 1 + themes.length) % themes.length);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [collectionTheme, themes.length]);

  const fallbackTheme = themes[fallbackIndex % themes.length] ?? themes[0]!;
  const isFocusedMode =
    webglReady === false
      ? fallbackZoomed
      : telemetry.state === "FOCUSED" || telemetry.state === "FOCUSING";
  const activeSeriesName = webglReady === false ? fallbackTheme.name : telemetry.activeSeriesName;
  const activeSeriesId = webglReady === false ? fallbackTheme.id : telemetry.activeSeriesId;

  const hoveredItem = telemetry.hoveredArtworkId
    ? items.find((it) => it.id === telemetry.hoveredArtworkId) ?? null
    : null;
  const isHoveredSeriesCard = hoveredItem?.kind === "series-card";

  const chipLabel =
    !collectionTheme && telemetry.hoveredArtworkId
      ? isHoveredSeriesCard
        ? "ENTER 3D ROOM"
        : telemetry.focusedArtworkId && telemetry.hoveredArtworkId === telemetry.focusedArtworkId
          ? "OPEN THE COLLECTION"
          : "LOOK CLOSER"
      : null;

  const mutedText = nightMode ? "text-[var(--ivory-50)]/75" : "text-[#2A0C16]/72";
  const accentText = nightMode ? "text-[var(--gold-300)]" : "text-[#5A0F24]";
  const glassPill = nightMode
    ? "glass-surface border border-[color-mix(in_srgb,var(--gold-400)_32%,transparent)] bg-[rgb(24_3_9_/_0.68)] text-[var(--ivory-50)] backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
    : "glass-surface border border-[rgb(90_15_36_/_0.14)] bg-[rgb(255_252_247_/_0.68)] text-[#2A0C16] backdrop-blur-md shadow-[0_8px_24px_rgba(42,12,22,0.08)]";

  const navBtnClass = `glass-surface-stage pointer-events-auto inline-flex min-h-[44px] min-w-[44px] h-11 w-11 items-center justify-center rounded-full text-lg backdrop-blur-md transition-colors sm:h-[54px] sm:w-[54px] ${
    nightMode
      ? "border border-[color-mix(in_srgb,var(--gold-400)_32%,transparent)] bg-[rgb(36_10_18_/_0.72)] text-[var(--ivory-50)] hover:bg-[rgb(56_14_26_/_0.88)]"
      : "border border-[rgb(90_15_36_/_0.14)] bg-[rgb(255_252_247_/_0.72)] text-[#2A0C16] shadow-[0_8px_24px_rgba(42,12,22,0.08)] hover:bg-[rgb(255_252_247_/_0.92)]"
  }`;

  const handleUnfocus = () => {
    if (controllerRef.current) controllerRef.current.unfocus();
    else setFallbackZoomed(false);
  };

  useEffect(() => {
    if (isReduced || webglReady === false || view === "list") {
      setHudRevealed(true);
      return;
    }
    if (webglReady !== true || hudRevealed) return;
    const id = window.setTimeout(() => setHudRevealed(true), 2300);
    return () => window.clearTimeout(id);
  }, [isReduced, webglReady, view, hudRevealed]);

  const hudMotion = isReduced
    ? "opacity-100 translate-y-0"
    : `transition-[opacity,transform] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        hudRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
      }`;

  return (
    <section
      id="gallery"
      ref={sectionRef}
      aria-label="Gallery of theme rooms"
      className={`relative h-[100svh] min-h-[600px] w-full overflow-hidden transition-colors duration-300 ${
        nightMode ? "bg-[var(--burgundy-950)] text-[var(--ivory-50)]" : "bg-[#EAE3D8] text-[#2A0C16]"
      }`}
    >
      {/* Top HUD Bar: Desktop H1 badge (left) + Studio Overview / Back pill (top-right); Mobile H1 stays sr-only unless focused */}
      <div className={`pointer-events-none absolute inset-x-0 top-[68px] z-30 flex flex-nowrap items-center justify-between gap-2 px-4 md:top-[84px] md:px-7 ${hudMotion}`}>
        <div className="flex min-w-0 items-center gap-2">
          {isFocusedMode && view === "gallery" ? (
            <button
              type="button"
              onClick={handleUnfocus}
              className={`pointer-events-auto inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 font-micro text-[10.5px] tracking-[0.14em] uppercase transition-colors sm:min-h-[36px] sm:px-3.5 ${glassPill}`}
            >
              <span aria-hidden="true">←</span>
              <span className="sm:hidden">Hallway</span>
              <span className="hidden sm:inline">Back to hallway</span>
            </button>
          ) : null}

          <div
            className={`pointer-events-auto items-center rounded-full px-3.5 py-1.5 ${glassPill} ${
              view === "list"
                ? "inline-flex"
                : "sr-only md:not-sr-only md:inline-flex"
            }`}
          >
            <h1
              className={`truncate font-display text-[13px] sm:text-[15px] ${
                nightMode ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
              }`}
            >
              We design the feeling of home.
            </h1>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <ViewToggle view={view} onChange={setView} surface={nightMode ? "dark" : "light"} />
        </div>
      </div>

      {/* T0 Debug Overlay (stripped in production builds; hidden while Collection overlay is active) */}
      {process.env.NODE_ENV !== "production" && showDebug && view === "gallery" && !collectionTheme ? (
        <div
          data-testid="hall-debug-overlay"
          className={`pointer-events-none fixed left-5 top-[152px] z-40 rounded-lg border px-3.5 py-2.5 font-micro text-[10px] leading-[1.6] backdrop-blur-md ${
            nightMode
              ? "border-[var(--gold-400)]/40 bg-[rgb(24_3_9_/_0.88)] text-[var(--ivory-50)]"
              : "border-[rgb(90_15_36_/_0.18)] bg-[rgb(255_252_247_/_0.88)] text-[#2A0C16]"
          }`}
        >
          <div>STATE: {telemetry.state}</div>
          <div>PROGRESS: {telemetry.progress.toFixed(2)} m</div>
          <div>
            YAW: {telemetry.yawDeg.toFixed(1)}° · PITCH: {telemetry.pitchDeg.toFixed(1)}°
          </div>
          <div>
            POINTER: {telemetry.pointerNx.toFixed(2)}, {telemetry.pointerNy.toFixed(2)}
          </div>
          <div>FPS: {telemetry.fps}</div>
          <div>SLUG: {telemetry.activeSlug}</div>
        </div>
      ) : null}

      {/* Refined Editorial Lookbook LIST mode (lazy-loaded & chunk-safe, preserves WebGL canvas mounted behind it per T9) */}
      {view === "list" ? (
        <ListViewErrorBoundary nightMode={nightMode}>
          <Suspense
            fallback={
              <div
                className={`relative z-20 flex h-full items-center justify-center ${
                  nightMode ? "bg-[#16050B] text-[var(--ivory-50)]" : "bg-[#F6F2EA] text-[#2A0C16]"
                }`}
              >
                <span className="font-micro text-[11px] tracking-[0.2em] uppercase opacity-70">
                  Loading lookbook…
                </span>
              </div>
            }
          >
            <LazyGalleryListView
              themes={themes}
              activeSeriesId={activeSeriesId}
              nightMode={nightMode}
              onOpenCollection={openCollectionBySeriesId}
            />
          </Suspense>
        </ListViewErrorBoundary>
      ) : null}

      {/* Primary 100svh WebGL2 Curved Gallery Stage */}
      <div
        hidden={view === "list"}
        aria-hidden={view === "list"}
        className={`relative h-full w-full select-none overflow-hidden ${
          view === "list" ? "hidden" : "block"
        }`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) =>
            controllerRef.current?.onPointerDown(e.clientX, e.clientY, e.pointerType === "touch")
          }
          onPointerMove={(e) => {
            if (e.pointerType !== "touch") {
              const p = chipPosRef.current;
              p.targetX = e.clientX;
              p.targetY = e.clientY;
              if (!p.initialized) {
                p.x = e.clientX;
                p.y = e.clientY;
                p.initialized = true;
              }
            }
            controllerRef.current?.onPointerMove(e.clientX, e.clientY, e.pointerType === "touch");
          }}
          onPointerUp={(e) => controllerRef.current?.onPointerUp(e.clientX, e.clientY)}
          style={{
            cursor: telemetry.hoveredArtworkId ? "pointer" : "grab",
            opacity: webglReady === true ? 1 : 0,
            transition: isReduced ? "none" : "opacity 350ms ease-out",
          }}
          className="block h-full w-full touch-none"
        />

        {/* Non-WebGL accessible fallback for headless/jsdom environments */}
        {webglReady === false ? (
          <div
            onClick={() => {
              if (fallbackZoomed) setFallbackZoomed(false);
            }}
            className={`absolute inset-0 z-10 flex items-center justify-center px-6 ${
              nightMode ? "bg-[#350C18]" : "bg-[#EAE3D8]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-center gap-6">
              {themes.slice(0, 3).map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFallbackIndex(idx);
                    if (fallbackZoomed && fallbackIndex === idx) {
                      openCollectionBySeriesId(t.id);
                    } else {
                      setFallbackZoomed(true);
                    }
                  }}
                  aria-label={`${t.name} — Look closer`}
                  className="flex w-52 flex-col border border-[var(--gold-700)]/40 bg-white p-4 text-left text-[var(--burgundy-800)] shadow-md"
                >
                  <div
                    className="flex aspect-[4/5] w-full items-center justify-center"
                    style={{ backgroundColor: t.washHex }}
                  >
                    <span
                      className="h-8 w-8 rounded-full"
                      style={{ backgroundColor: t.accentHex }}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="mt-2 font-display text-base">{t.name}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* T6: Single cursor-following chip (desktop pointer-fine only; native cursor stays visible) */}
        <div
          ref={chipRef}
          data-testid="hall-cursor-chip"
          aria-hidden="true"
          className={`pointer-events-none fixed top-0 left-0 z-40 hidden h-[38px] items-center justify-center whitespace-nowrap rounded-full px-[18px] py-[10px] font-micro text-[12px] tracking-[0.14em] uppercase md:inline-flex ${
            nightMode
              ? "bg-[#0d0d0d] text-white shadow-[0_6px_20px_rgba(0,0,0,0.35)]"
              : "bg-[#2A0C16] text-[#FAF7F2] shadow-[0_8px_24px_rgba(42,12,22,0.28)]"
          } ${isReduced ? "" : "transition-[opacity,scale] duration-150"} ${
            chipLabel ? "scale-100 opacity-100" : "scale-90 opacity-0"
          }`}
        >
          <span className={isReduced ? "" : "transition-opacity duration-120"}>
            {chipLabel ?? ""}
          </span>
        </div>

        {/* Opening veil over WebGL canvas fading briskly so bottom-left wheel sweep enters cleanly */}
        <div
          aria-hidden="true"
          style={{
            opacity: webglReady === null ? 1 : 0,
            transition: isReduced ? "none" : "opacity 420ms ease-out",
          }}
          className={`pointer-events-none absolute inset-0 z-10 ${
            nightMode ? "bg-[var(--burgundy-950)]" : "bg-[#EAE3D8]"
          }`}
        />

        {/* Responsive 2-line Monospace Hint: Below top toggle row on mobile (< md), Bottom-right above Studio overview on desktop (>= md) */}
        <p
          className={`pointer-events-none absolute top-[116px] left-4 z-30 whitespace-pre-line font-mono text-[9.5px] leading-[1.55] tracking-[0.11em] uppercase sm:top-[118px] sm:text-[10.5px] md:top-auto md:right-7 md:bottom-[82px] md:left-auto md:text-right md:text-[11px] md:leading-[1.85] md:tracking-[0.12em] ${
            nightMode ? "text-white/65" : "text-[#2A0C16]/68"
          } ${hudMotion}`}
        >
          {isFocusedMode
            ? "CLICK THE PAINTING TO OPEN IT\nESC OR CLICK AWAY TO STEP BACK"
            : "SCROLL OR DRAG TO WALK ROUND\nCLICK A PAINTING TO LOOK CLOSER"}
        </p>

        {/* Desktop Mid-Left Circular Arrow Controls (>= md vertical column); Mobile arrows sit bottom-left */}
        <div className={`pointer-events-none absolute bottom-5 left-4 z-30 flex flex-row items-center gap-2.5 md:top-[32%] md:bottom-auto md:left-7 md:flex-col ${hudMotion}`}>
          <button
            type="button"
            onClick={() => {
              if (controllerRef.current) controllerRef.current.step(-1);
              else {
                setFallbackZoomed(false);
                setFallbackIndex((i) => (i - 1 + themes.length) % themes.length);
              }
            }}
            aria-label="Previous theme room"
            className={`pointer-events-auto ${navBtnClass}`}
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => {
              if (controllerRef.current) controllerRef.current.step(1);
              else {
                setFallbackZoomed(false);
                setFallbackIndex((i) => (i + 1) % themes.length);
              }
            }}
            aria-label="Next theme room"
            className={`pointer-events-auto ${navBtnClass}`}
          >
            →
          </button>
        </div>

        {/* Subtle edge legibility scrim over bottom-left wall overlap (does not dim gallery hall center) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 h-44 ${
            nightMode
              ? "bg-gradient-to-t from-[#16050B]/75 via-[#16050B]/30 to-transparent"
              : "bg-gradient-to-t from-[#EAE3D8]/82 via-[#EAE3D8]/35 to-transparent"
          }`}
        />

        {/* Bottom-Left Editorial Caption Block (Always 2 balanced lines + compact CTA) */}
        <div
          key={activeSeriesId}
          data-testid="hall-bottom-hud"
          className={`pointer-events-none absolute bottom-[86px] left-4 right-4 z-30 text-left md:bottom-10 md:left-7 md:right-auto ${
            nightMode ? "text-[var(--ivory-50)]" : "text-[#1E1418]"
          } ${hudMotion}`}
        >
          <div className="overflow-hidden">
            <p
              className={`font-micro text-[10.5px] tracking-[0.18em] uppercase sm:text-[11.5px] ${
                nightMode ? "text-[var(--ivory-50)]/78" : "text-[#1E1418]/72"
              }`}
            >
              YOU ARE WALKING PAST
            </p>
          </div>
          <div className="mt-1 flex flex-col items-start gap-2 md:flex-row md:items-end md:gap-5">
            {(() => {
              const words = activeSeriesName.trim().split(/\s+/);
              let line1 = activeSeriesName;
              let line2 = "COLLECTION";
              if (words.length >= 2) {
                const target = activeSeriesName.length / 2;
                let bestIdx = 1;
                let bestDiff = Infinity;
                let acc = 0;
                for (let i = 1; i < words.length; i += 1) {
                  acc += words[i - 1]!.length + (i > 1 ? 1 : 0);
                  const diff = Math.abs(acc - target);
                  if (diff < bestDiff) {
                    bestDiff = diff;
                    bestIdx = i;
                  }
                }
                line1 = words.slice(0, bestIdx).join(" ");
                line2 = words.slice(bestIdx).join(" ");
              }
              return (
                <p
                  className={`font-display max-w-full text-[clamp(1.55rem,5.4vw,2.2rem)] uppercase leading-[0.95] tracking-[-0.02em] md:text-[clamp(2.2rem,3.6vw,3.1rem)] ${
                    nightMode
                      ? "text-[var(--ivory-50)] drop-shadow-[0_2px_16px_rgba(0,0,0,0.45)]"
                      : "text-[#1E1418] drop-shadow-[0_2px_14px_rgba(234,227,216,0.9)]"
                  }`}
                >
                  <span className="block whitespace-nowrap">{line1}</span>
                  <span className="block whitespace-nowrap">{line2}</span>
                </p>
              );
            })()}
            <div className="flex shrink-0 flex-wrap items-center gap-2.5 md:pb-1">
              <button
                type="button"
                onClick={() => openCollectionBySeriesId(activeSeriesId)}
                className={`pointer-events-auto inline-flex whitespace-nowrap items-center gap-1.5 border-b pb-0.5 font-micro text-[9.5px] tracking-[0.14em] uppercase transition-colors sm:text-[10.5px] ${
                  nightMode
                    ? "border-[var(--gold-400)]/85 text-[var(--gold-300)] hover:text-[var(--ivory-50)]"
                    : "border-[#1E1418]/80 text-[#1E1418] hover:border-[#5A0F24] hover:text-[#5A0F24]"
                }`}
              >
                ENTER THE COLLECTION →
              </button>

              {isFocusedMode ? (
                <button
                  type="button"
                  onClick={() => openCollectionBySeriesId(activeSeriesId)}
                  className={`glass-surface-stage pointer-events-auto whitespace-nowrap rounded-full px-4 py-1.5 font-micro text-[10.5px] tracking-[0.14em] uppercase shadow-lg md:hidden ${
                    nightMode
                      ? "border border-[color-mix(in_srgb,var(--gold-400)_42%,transparent)] bg-[rgb(24_3_9_/_0.86)] text-[var(--ivory-50)]"
                      : "bg-[#2A0C16] text-[#FAF7F2]"
                  }`}
                >
                  OPEN THE COLLECTION
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Bottom-Right STUDIO OVERVIEW ↓ Pill across mobile, tablet & desktop (matches bottom-right corner anchor) */}
        <div className={`pointer-events-auto absolute right-4 bottom-5 z-30 md:right-7 md:bottom-7 ${hudMotion}`}>
          {!isFocusedMode ? (
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("how-it-works")
                  ?.scrollIntoView({ behavior: isReduced ? "auto" : "smooth" })
              }
              className={`font-micro inline-flex min-h-[38px] items-center rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors sm:text-[10.5px] ${glassPill} ${
                nightMode
                  ? "text-[var(--gold-300)] hover:text-[var(--ivory-50)]"
                  : "hover:bg-[rgb(255_252_247_/_0.92)]"
              }`}
            >
              Studio overview ↓
            </button>
          ) : (
            <button
              type="button"
              onClick={handleUnfocus}
              className={`font-micro inline-flex min-h-[38px] items-center rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors sm:text-[10.5px] ${glassPill} ${
                nightMode
                  ? "text-[var(--gold-300)] hover:text-[var(--ivory-50)]"
                  : "hover:bg-[rgb(255_252_247_/_0.92)]"
              }`}
            >
              ← Back to hall
            </button>
          )}
        </div>
      </div>

      {collectionTheme ? (
        <Suspense fallback={null}>
          <LazyCollectionLineStage
            theme={collectionTheme}
            onBack={() => setCollectionTheme(null)}
          />
        </Suspense>
      ) : null}
    </section>
  );
}
