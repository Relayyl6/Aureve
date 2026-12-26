"use client";

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ElongatedO } from "@/components/brand/ElongatedO";
import type { LookbookPhotoItem } from "@/lib/lookbook/server-catalog";
import { getLookbookDirectionTag } from "@/lib/lookbook/study-notes";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

const LazyLookbookStudyModal = lazy(() =>
  import("@/components/marketing/LookbookStudyModal").then((m) => ({
    default: m.LookbookStudyModal,
  })),
);

type DecodedItem = LookbookPhotoItem & { uid: string };

type BentoColumnLayout =
  | { kind: "hero-tall"; uid: string; mobileW: number; desktopW: number; items: [DecodedItem] }
  | {
      kind: "split-tall-short";
      uid: string;
      mobileW: number;
      desktopW: number;
      topFlex: number;
      bottomFlex: number;
      items: [DecodedItem, DecodedItem];
    }
  | {
      kind: "split-even";
      uid: string;
      mobileW: number;
      desktopW: number;
      topFlex: number;
      bottomFlex: number;
      items: [DecodedItem, DecodedItem];
    }
  | { kind: "hero-wide"; uid: string; mobileW: number; desktopW: number; items: [DecodedItem] };

const PAGE_BATCH_SIZE = 24;
const TARGET_COLUMN_WINDOW = 10;
const LOW_BUFFER_ITEMS = 16;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

async function preloadAndDecodeImage(src: string): Promise<void> {
  if (typeof window === "undefined" || typeof Image === "undefined") return;
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = window.setTimeout(done, 2200);
    img.onload = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .catch(() => undefined)
          .finally(() => {
            window.clearTimeout(timer);
            done();
          });
      } else {
        window.clearTimeout(timer);
        done();
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done();
    };
    img.src = src;
  });
}

function buildNextBentoColumn(
  buffer: DecodedItem[],
  patternStep: number,
  colUid: string,
): BentoColumnLayout | null {
  const pattern = patternStep % 4;
  if (pattern === 0 && buffer.length >= 1) {
    const item = buffer.shift()!;
    return {
      kind: "hero-tall",
      uid: colUid,
      mobileW: 268,
      desktopW: 360,
      items: [item],
    };
  }
  if (pattern === 1 && buffer.length >= 2) {
    const a = buffer.shift()!;
    const b = buffer.shift()!;
    return {
      kind: "split-tall-short",
      uid: colUid,
      mobileW: 244,
      desktopW: 320,
      topFlex: 62,
      bottomFlex: 38,
      items: [a, b],
    };
  }
  if (pattern === 2 && buffer.length >= 1) {
    const item = buffer.shift()!;
    return {
      kind: "hero-wide",
      uid: colUid,
      mobileW: 300,
      desktopW: 470,
      items: [item],
    };
  }
  if (buffer.length >= 2) {
    const a = buffer.shift()!;
    const b = buffer.shift()!;
    return {
      kind: "split-even",
      uid: colUid,
      mobileW: 248,
      desktopW: 330,
      topFlex: 38,
      bottomFlex: 62,
      items: [a, b],
    };
  }
  if (buffer.length >= 1) {
    const item = buffer.shift()!;
    return {
      kind: "hero-tall",
      uid: colUid,
      mobileW: 268,
      desktopW: 360,
      items: [item],
    };
  }
  return null;
}

/**
 * Full-viewport-height Bento infinite horizontal scrollview backed by server-paged `/api/lookbook`.
 * Full-height columns span edge-to-edge on the right and dynamically compress in both height & width
 * with crisp bottom-anchored motion as they enter the top-left `The Lookbook` headline zone.
 */
export function LookbookSection() {
  const { isReduced } = useMotionLevel();
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  const [columns, setColumns] = useState<BentoColumnLayout[]>([]);
  const [inspectedItem, setInspectedItem] = useState<LookbookPhotoItem | null>(null);

  const columnsRef = useRef<BentoColumnLayout[]>([]);
  const decodedBufferRef = useRef<DecodedItem[]>([]);
  const patternCounterRef = useRef(0);
  const uidCounterRef = useRef(0);
  const colCounterRef = useRef(0);
  const nextServerOffsetRef = useRef(0);
  const fetchingRef = useRef(false);
  const startedPrefetchRef = useRef(false);

  const offsetPxRef = useRef(0);
  const headerRightRef = useRef<number | null>(null);
  const headerBottomOffsetRef = useRef<number | null>(null);
  const trackHeightRef = useRef<number>(760);
  const vwRef = useRef(1440);
  const isInViewRef = useRef(false);
  const pendingRecycleSpanRef = useRef(0);
  const isRecyclingRef = useRef(false);
  const isPausedRef = useRef(false);
  const dragRef = useRef<{ active: boolean; startX: number; startOffset: number }>({
    active: false,
    startX: 0,
    startOffset: 0,
  });

  useEffect(() => {
    const measureHeader = () => {
      vwRef.current = window.innerWidth || 1440;
      const rect = headerRef.current?.getBoundingClientRect();
      const secRect = sectionRef.current?.getBoundingClientRect();
      headerRightRef.current = rect ? rect.right : null;
      headerBottomOffsetRef.current = rect && secRect ? rect.bottom - secRect.top : null;
      trackHeightRef.current = trackRef.current?.clientHeight || window.innerHeight || 760;
    };
    measureHeader();
    const ro =
      typeof ResizeObserver !== "undefined" && headerRef.current
        ? new ResizeObserver(measureHeader)
        : null;
    if (ro && headerRef.current) ro.observe(headerRef.current);
    window.addEventListener("resize", measureHeader);
    void document.fonts?.ready?.then(measureHeader);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measureHeader);
    };
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      isInViewRef.current = true;
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) isInViewRef.current = entry.isIntersecting;
      },
      { rootMargin: "260px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const promoteColumnsFromBuffer = useCallback(() => {
    let added = false;
    while (columnsRef.current.length < TARGET_COLUMN_WINDOW && decodedBufferRef.current.length > 0) {
      const col = buildNextBentoColumn(
        decodedBufferRef.current,
        patternCounterRef.current++,
        `lb-col-${++colCounterRef.current}`,
      );
      if (!col) break;
      columnsRef.current = [...columnsRef.current, col];
      added = true;
    }
    if (added) {
      setColumns(columnsRef.current);
    }
  }, []);

  const pumpQueueFromServer = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const offset = nextServerOffsetRef.current;
      const res = await fetch(`/api/lookbook?offset=${offset}&limit=${PAGE_BATCH_SIZE}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        items: LookbookPhotoItem[];
        nextOffset: number;
      };
      nextServerOffsetRef.current = data.nextOffset;

      // On first load, populate visible Bento columns immediately from server response while decoding in parallel
      const isInitialEmpty = columnsRef.current.length === 0;
      if (isInitialEmpty) {
        const immediateSlice = data.items.slice(0, 12).map((item) => ({
          ...item,
          uid: `${item.id}-${++uidCounterRef.current}`,
        }));
        decodedBufferRef.current.push(...immediateSlice);
        promoteColumnsFromBuffer();

        void Promise.all(
          immediateSlice.map((item) => preloadAndDecodeImage(resolveImgSrc(item.imageSrc))),
        );
        for (let i = 12; i < data.items.length; i += 4) {
          const wave = data.items.slice(i, i + 4);
          await Promise.all(wave.map((item) => preloadAndDecodeImage(resolveImgSrc(item.imageSrc))));
          const stamped: DecodedItem[] = wave.map((item) => ({
            ...item,
            uid: `${item.id}-${++uidCounterRef.current}`,
          }));
          decodedBufferRef.current.push(...stamped);
          promoteColumnsFromBuffer();
        }
        return;
      }

      for (let i = 0; i < data.items.length; i += 4) {
        const wave = data.items.slice(i, i + 4);
        await Promise.all(wave.map((item) => preloadAndDecodeImage(resolveImgSrc(item.imageSrc))));
        const stamped: DecodedItem[] = wave.map((item) => ({
          ...item,
          uid: `${item.id}-${++uidCounterRef.current}`,
        }));
        decodedBufferRef.current.push(...stamped);
        promoteColumnsFromBuffer();
      }
    } catch {
      // Allow retry on subsequent scroll ticks
    } finally {
      fetchingRef.current = false;
    }
  }, [promoteColumnsFromBuffer]);

  // Eagerly fetch Lookbook stream on mount so Bento images pre-decode while visitor explores top sections
  useEffect(() => {
    if (startedPrefetchRef.current) return;
    startedPrefetchRef.current = true;
    void pumpQueueFromServer().then(() => {
      if (decodedBufferRef.current.length < LOW_BUFFER_ITEMS) {
        void pumpQueueFromServer();
      }
    });
  }, [pumpQueueFromServer]);

  const computeShrinkRatio = useCallback((isMobile: boolean) => {
    const trackH = Math.max(420, trackHeightRef.current || 760);
    const headerBottom = headerBottomOffsetRef.current ?? (isMobile ? 168 : 186);
    // Keep shortened tiles resting cleanly ~12px below the Lookbook subtitle (never colliding, never pushed too far down)
    const desiredTop = headerBottom + (isMobile ? 10 : 12);
    const trackPad = isMobile ? 24 : 32;
    const raw = (desiredTop - trackPad) / trackH;
    return Math.max(0.14, Math.min(isMobile ? 0.25 : 0.22, raw));
  }, []);

  const applyVisualTransforms = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const vw = vwRef.current || window.innerWidth || 1440;
    const isMobile = vw < 640;
    const gap = isMobile ? 10 : 14;
    const padLeft = isMobile ? 12 : 20;

    if (offsetPxRef.current < 0) offsetPxRef.current = 0;

    track.style.transform = `translate3d(${-offsetPxRef.current.toFixed(2)}px, 0, 0)`;

    const headerRight =
      headerRightRef.current ?? vw * (isMobile ? 0.56 : 0.44);
    const fadeStart = headerRight + (isMobile ? 44 : 110);
    const fadeEnd = headerRight - (isMobile ? 24 : 36);
    const shrinkRatio = computeShrinkRatio(isMobile);

    const children = track.children;
    let logicalX = padLeft;
    let shiftAccum = 0;

    for (let i = 0; i < children.length; i += 1) {
      const colEl = children[i] as HTMLElement;
      const innerEl = colEl.firstElementChild as HTMLElement | null;
      const baseW = Number(isMobile ? colEl.dataset.mobileW : colEl.dataset.desktopW) || 340;
      const colScreenX = logicalX - offsetPxRef.current - shiftAccum;
      const colTriggerX = colScreenX + baseW * 0.12;

      if (innerEl) {
        if (isReduced) {
          innerEl.style.transform = "translate3d(0px, 0, 0) scale(1)";
        } else {
          const compress = smoothstep(fadeStart, fadeEnd, colTriggerX);
          const scale = 1 - compress * shrinkRatio;
          const shrinkHalf = baseW * (1 - scale) * 0.5;
          const tx = -shiftAccum - shrinkHalf;
          shiftAccum += shrinkHalf * 2;
          innerEl.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;
        }
      }

      logicalX += baseW + gap;
    }
  }, [computeShrinkRatio, isReduced]);

  const syncTrack = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const vw = vwRef.current || window.innerWidth || 1440;
    const isMobile = vw < 640;
    const gap = isMobile ? 10 : 14;

    applyVisualTransforms();

    // Queue DOM recycle without shifting offsetPxRef prematurely (adjusted atomically in useLayoutEffect)
    if (!isRecyclingRef.current && decodedBufferRef.current.length >= 2) {
      const firstChild = track.firstElementChild as HTMLElement | null;
      if (firstChild) {
        const baseFirstW =
          Number(isMobile ? firstChild.dataset.mobileW : firstChild.dataset.desktopW) || 320;
        const itemSpan = baseFirstW + gap;
        if (offsetPxRef.current >= itemSpan + 48) {
          const nextCol = buildNextBentoColumn(
            decodedBufferRef.current,
            patternCounterRef.current++,
            `lb-col-${++colCounterRef.current}`,
          );
          if (nextCol) {
            isRecyclingRef.current = true;
            const shrinkRatio = computeShrinkRatio(isMobile);
            // Subtract exact visually occupied span (outer slot span minus shrunk column shift)
            // using the identical dynamic shrinkRatio so removing cols[0] causes 0.00px jump/stutter.
            pendingRecycleSpanRef.current += itemSpan - baseFirstW * shrinkRatio;
            columnsRef.current = [...columnsRef.current.slice(1), nextCol];
            setColumns(columnsRef.current);
            if (decodedBufferRef.current.length < LOW_BUFFER_ITEMS && !fetchingRef.current) {
              void pumpQueueFromServer();
            }
          }
        }
      }
    }
  }, [applyVisualTransforms, computeShrinkRatio, pumpQueueFromServer]);

  useLayoutEffect(() => {
    if (pendingRecycleSpanRef.current > 0) {
      offsetPxRef.current = Math.max(0, offsetPxRef.current - pendingRecycleSpanRef.current);
      pendingRecycleSpanRef.current = 0;
    }
    isRecyclingRef.current = false;
    applyVisualTransforms();
  }, [columns, applyVisualTransforms]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    let active = true;
    const tick = (now: number) => {
      if (!active) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (!isInViewRef.current) return;

      if (
        !isReduced &&
        !isPausedRef.current &&
        !dragRef.current.active &&
        columnsRef.current.length > 0
      ) {
        offsetPxRef.current += dt * (vwRef.current < 640 ? 44 : 52);
        syncTrack();
      } else if (columnsRef.current.length > 0) {
        syncTrack();
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, [isReduced, syncTrack]);

  const holdMetaRef = useRef<{
    startTime: number;
    moved: boolean;
    suppressNextClick: boolean;
  }>({ startTime: 0, moved: false, suppressNextClick: false });

  useEffect(() => {
    const releaseHold = () => {
      if (!isPausedRef.current && !dragRef.current.active) return;
      const heldLong = performance.now() - holdMetaRef.current.startTime > 260;
      if (holdMetaRef.current.moved || heldLong) {
        holdMetaRef.current.suppressNextClick = true;
        window.setTimeout(() => {
          holdMetaRef.current.suppressNextClick = false;
        }, 80);
      }
      isPausedRef.current = false;
      dragRef.current.active = false;
    };
    window.addEventListener("pointerup", releaseHold);
    window.addEventListener("pointercancel", releaseHold);
    return () => {
      window.removeEventListener("pointerup", releaseHold);
      window.removeEventListener("pointercancel", releaseHold);
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isPausedRef.current = true;
    holdMetaRef.current = {
      startTime: performance.now(),
      moved: false,
      suppressNextClick: false,
    };
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startOffset: offsetPxRef.current,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) {
      holdMetaRef.current.moved = true;
    }
    if (holdMetaRef.current.moved) {
      offsetPxRef.current = dragRef.current.startOffset - dx;
      syncTrack();
    }
  };

  const onPointerUp = () => {
    const heldLong = performance.now() - holdMetaRef.current.startTime > 260;
    if (holdMetaRef.current.moved || heldLong) {
      holdMetaRef.current.suppressNextClick = true;
      window.setTimeout(() => {
        holdMetaRef.current.suppressNextClick = false;
      }, 80);
    }
    isPausedRef.current = false;
    dragRef.current.active = false;
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      e.preventDefault();
      offsetPxRef.current += e.deltaX || e.deltaY;
      syncTrack();
    }
  };

  const resolveImgSrc = (src: string) =>
    vwRef.current < 640 ? src.replace("w=960&q=78", "w=520&q=72") : src;

  const renderTile = (item: DecodedItem, flexBasisStyle?: React.CSSProperties) => {
    const dirTag = getLookbookDirectionTag(item);
    return (
      <button
        key={item.uid}
        type="button"
        draggable={false}
        onClick={(e) => {
          if (holdMetaRef.current.suppressNextClick) {
            e.preventDefault();
            return;
          }
          setInspectedItem(item);
        }}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={`Inspect Study ${item.index}: ${item.label}`}
        style={flexBasisStyle}
        className="group relative flex min-h-0 flex-1 cursor-pointer overflow-hidden rounded-[6px] border border-[var(--border-subtle)]/40 bg-[var(--surface-media)] text-left"
      >
        <img
          src={resolveImgSrc(item.imageSrc)}
          alt={item.label}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.03]"
        />
        {/* Subtle Corner Index Tag */}
        <span className="pointer-events-none absolute top-3 left-3 border border-white/25 bg-black/45 px-2.5 py-1 font-mono text-[9.5px] tracking-[0.18em] uppercase text-[#FAF9F6]/90 backdrop-blur-sm">
          {item.index} / {dirTag}
        </span>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/72 via-black/22 to-transparent opacity-85 transition-opacity duration-300 group-hover:opacity-100"
        />
        <div className="pointer-events-none absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2 text-[#FAF9F6]">
          <p className="font-display min-w-0 truncate text-base leading-tight sm:text-lg">
            {item.label}
          </p>
          <span className="shrink-0 font-mono text-[10px] tracking-[0.14em] uppercase text-[#E3C27A] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            Inspect Study +
          </span>
        </div>
      </button>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="lookbook"
      aria-labelledby="lookbook-heading"
      className="relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-[var(--surface-page)] sm:min-h-[640px]"
    >
      {/* Floating Top-Left Editorial Header Hierarchy (Zero Clutter, preserves "The Lookbook" identity) */}
      <div
        ref={headerRef}
        className="pointer-events-none absolute top-14 left-4 z-20 w-fit max-w-[92vw] sm:top-16 sm:left-10"
      >
        <p className="font-mono text-[9.5px] tracking-[0.22em] uppercase text-[#7A5E35] sm:text-[10.5px] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
          CONCEPT STUDIES — VOL. 01
        </p>
        <h2
          id="lookbook-heading"
          className="group mt-1 font-display text-[clamp(2.4rem,11vw,5.2rem)] leading-[0.9] font-semibold tracking-[-0.025em] text-[var(--text-primary)] drop-shadow-[0_2px_18px_rgba(250,249,246,0.92)] sm:mt-1.5 sm:whitespace-nowrap sm:text-[clamp(2.55rem,6.1vw,5.2rem)] sm:leading-[0.94] [[data-appearance=burgundy]_&]:drop-shadow-[0_4px_24px_rgba(20,5,10,0.88)]"
        >
          <span className="block sm:inline">The </span>
          <span className="block sm:inline">
            L<ElongatedO label="o" strokeWidth={5.2} />okbook
          </span>
        </h2>
        <p className="mt-1 max-w-[34ch] text-[11px] leading-snug text-[var(--text-secondary)] sm:max-w-none sm:whitespace-nowrap sm:text-[12.5px]">
          Curated spatial directions exploring how personality, light, and material converge.
        </p>
      </div>

      {/* Full-Viewport-Height Edge-to-Edge Bento Infinite Marquee (hover keeps gliding; press & hold pauses) */}
      <div
        className="relative h-full w-full overflow-hidden pt-[68px] pb-1.5 sm:pt-[86px] sm:pb-5 cursor-grab active:cursor-grabbing touch-pan-y select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        <div
          ref={trackRef}
          className="flex h-full w-max items-end gap-2.5 px-3 sm:gap-3.5 sm:px-5 will-change-transform"
        >
          {columns.map((col) => {
            const isNarrow = typeof window !== "undefined" && window.innerWidth < 640;
            const baseW = isNarrow ? col.mobileW : col.desktopW;
            if (col.kind === "hero-tall" || col.kind === "hero-wide") {
              return (
                <div
                  key={col.uid}
                  data-mobile-w={col.mobileW}
                  data-desktop-w={col.desktopW}
                  style={{ width: `${baseW}px`, height: "100%" }}
                  className="shrink-0"
                >
                  <div
                    style={{ transformOrigin: "50% 100%", backfaceVisibility: "hidden" }}
                    className="flex h-full w-full flex-col will-change-transform"
                  >
                    {renderTile(col.items[0])}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={col.uid}
                data-mobile-w={col.mobileW}
                data-desktop-w={col.desktopW}
                style={{ width: `${baseW}px`, height: "100%" }}
                className="shrink-0"
              >
                <div
                  style={{ transformOrigin: "50% 100%", backfaceVisibility: "hidden" }}
                  className="flex h-full w-full flex-col gap-2.5 will-change-transform sm:gap-3.5"
                >
                  {renderTile(col.items[0], { flexGrow: col.topFlex, flexBasis: 0 })}
                  {renderTile(col.items[1], { flexGrow: col.bottomFlex, flexBasis: 0 })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {inspectedItem ? (
        <Suspense fallback={null}>
          <LazyLookbookStudyModal
            item={inspectedItem}
            onClose={() => setInspectedItem(null)}
          />
        </Suspense>
      ) : null}
    </section>
  );
}
