"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type FilmChapter = {
  id: string;
  indexLabel: string;
  eyebrow: string;
  title: string;
  caption: string;
  src: string;
  poster: string;
};

const WALKTHROUGH_CHAPTERS: ReadonlyArray<FilmChapter> = [
  {
    id: "palette",
    indexLabel: "01",
    eyebrow: "PALETTE & PROPORTION",
    title: "Every space begins with tone, texture, and real scale.",
    caption: "Architectural plans, tactile finishes, and considered colour harmony.",
    src: "/videos/studio-palette.mp4",
    poster: "/images/gallery/bespoke-atelier.jpg",
  },
  {
    id: "architecture",
    indexLabel: "02",
    eyebrow: "SUNLIT ARCHITECTURE",
    title: "Warm timber, quiet plaster, and light shaped around daily life.",
    caption: "Spaces composed for real Nigerian daylight and calm spatial flow.",
    src: "/videos/studio-architecture.mp4",
    poster: "/images/gallery/oak-heritage.jpg",
  },
  {
    id: "living",
    indexLabel: "03",
    eyebrow: "LIVED-IN CALM",
    title: "People should experience their spaces, not just admire them.",
    caption: "Tailored upholstery, curated art, and human-scale living rooms.",
    src: "/videos/studio-living.mp4",
    poster: "/images/gallery/japandi-washi.jpg",
  },
  {
    id: "sanctuary",
    indexLabel: "04",
    eyebrow: "EVENING SANCTUARY",
    title: "We design the feeling of home.",
    caption: "Soft ambient dusk lighting and tactile warmth at the end of the day.",
    src: "/videos/studio-evening.mp4",
    poster: "/images/gallery/luxury-velvet.jpg",
  },
];

const CHAPTER_DURATION_MS = 7500;

/**
 * 16:9 Architectural Studio Walkthrough Film Reel for /aureve.
 * Cross-fades seamlessly across 4 royalty-free HD studio chapters depicting
 * Auréve's design philosophy: palette curation → architecture → lived-in calm → evening sanctuary.
 * Honours prefers-reduced-motion cleanly (disables auto-advance & zoom drift).
 */
export function StudioWalkthroughReel() {
  const { isReduced } = useMotionLevel();
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(!isReduced);
  const [progress, setProgress] = useState(0);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const chapterStartRef = useRef<number>(Date.now());

  const goToChapter = useCallback((idx: number) => {
    const next = ((idx % WALKTHROUGH_CHAPTERS.length) + WALKTHROUGH_CHAPTERS.length) % WALKTHROUGH_CHAPTERS.length;
    setActiveIdx(next);
    setProgress(0);
    chapterStartRef.current = Date.now();
    const vid = videoRefs.current[next];
    if (vid) {
      try {
        vid.currentTime = 0;
      } catch {
        // Ignore seek before metadata ready
      }
    }
  }, []);

  // Sync play/pause across layered video elements so active clip plays smoothly and inactive pauses cleanly
  useEffect(() => {
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === activeIdx && playing) {
        const promise = vid.play();
        if (promise && typeof promise.catch === "function") {
          promise.catch(() => {
            // Autoplay blocked on restricted browser; poster + controls remain interactive
          });
        }
      } else {
        vid.pause();
      }
    });
  }, [activeIdx, playing]);

  // Smooth chapter timer & subtle progress bar
  useEffect(() => {
    if (!playing || isReduced) return;
    chapterStartRef.current = Date.now() - (progress / 100) * CHAPTER_DURATION_MS;
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - chapterStartRef.current;
      const pct = Math.min(100, (elapsed / CHAPTER_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed >= CHAPTER_DURATION_MS) {
        setActiveIdx((prev) => (prev + 1) % WALKTHROUGH_CHAPTERS.length);
        setProgress(0);
        chapterStartRef.current = Date.now();
      }
    }, 80);
    return () => window.clearInterval(tick);
  }, [activeIdx, isReduced, playing, progress]);

  const activeChapter = WALKTHROUGH_CHAPTERS[activeIdx] ?? WALKTHROUGH_CHAPTERS[0]!;

  return (
    <div
      data-slot="studio-walkthrough-video"
      className="glass-surface relative overflow-hidden rounded-[28px] border border-white/85 bg-[linear-gradient(155deg,rgba(255,255,255,0.82)_0%,rgba(248,243,234,0.72)_100%)] p-3 shadow-[0_22px_60px_-26px_rgba(42,12,22,0.18),inset_0_1.5px_0_rgba(255,255,255,0.95)] backdrop-blur-xl sm:rounded-[36px] sm:p-4 [[data-appearance=burgundy]_&]:border-[#C89B54]/24 [[data-appearance=burgundy]_&]:bg-[#220912]/80 [[data-appearance=burgundy]_&]:bg-none [[data-appearance=burgundy]_&]:shadow-[0_26px_64px_-24px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(232,201,143,0.2)]"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-[20px] bg-[#16050B] sm:rounded-[26px]">
        {/* Layered 4-Chapter Cross-Dissolve Video Cinema */}
        {WALKTHROUGH_CHAPTERS.map((chapter, idx) => {
          const isActive = idx === activeIdx;
          const isNext = idx === (activeIdx + 1) % WALKTHROUGH_CHAPTERS.length;
          return (
            <video
              key={chapter.id}
              ref={(el) => {
                videoRefs.current[idx] = el;
              }}
              src={chapter.src}
              poster={chapter.poster}
              muted
              loop
              playsInline
              preload={isActive || isNext ? "auto" : "metadata"}
              aria-hidden={!isActive}
              className={`absolute inset-0 h-full w-full object-cover ${
                isReduced
                  ? ""
                  : "transition-[opacity,transform] duration-[1100ms] ease-out"
              } ${
                isActive
                  ? isReduced
                    ? "z-10 opacity-100"
                    : "z-10 scale-100 opacity-100"
                  : isReduced
                    ? "pointer-events-none z-0 opacity-0"
                    : "pointer-events-none z-0 scale-[1.045] opacity-0"
              }`}
            />
          );
        })}

        {/* Architectural warm vignette for editorial legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(180deg,rgba(22,5,11,0.34)_0%,rgba(22,5,11,0.08)_38%,rgba(22,5,11,0.78)_100%)]"
        />

        {/* Delicate gold architectural inner hairline frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3.5 z-20 rounded-[14px] border border-[#E8C98F]/26 sm:inset-5 sm:rounded-[18px]"
        />

        {/* Top-left Studio Film Badge + Top-right Play/Pause control */}
        <div className="absolute inset-x-6 top-5 z-30 flex items-center justify-between gap-3 sm:inset-x-8 sm:top-7">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E8C98F]/40 bg-[#16050B]/55 px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-[#F4D99E] uppercase backdrop-blur-md">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full bg-[#E8C98F] ${
                playing && !isReduced ? "animate-pulse" : ""
              }`}
            />
            <span>STUDIO FILM · {activeChapter.indexLabel} / 04</span>
          </span>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause studio film" : "Play studio film"}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#E8C98F]/45 bg-[#16050B]/55 text-[#FAF9F6] backdrop-blur-md transition-colors hover:bg-[#4A0E1E]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C98F]"
          >
            {playing ? (
              <Pause size={15} aria-hidden="true" />
            ) : (
              <Play size={15} className="ml-0.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Bottom Editorial Caption + Interactive 4-Scene Scenery Switcher */}
        <div className="absolute inset-x-6 bottom-5 z-30 space-y-4 sm:inset-x-8 sm:bottom-7">
          <div className="max-w-2xl space-y-1.5 text-left">
            <p className="font-micro text-[10px] tracking-[0.24em] text-[#E8C98F]">
              {activeChapter.eyebrow}
            </p>
            <h2 className="font-display text-[clamp(1.25rem,2.8vw,2.25rem)] leading-[1.12] text-[#FAF9F6] drop-shadow-sm">
              {activeChapter.title}
            </h2>
            <p className="hidden text-xs leading-relaxed text-[#FAF9F6]/78 sm:block sm:text-sm">
              {activeChapter.caption}
            </p>
          </div>

          {/* 4-Chapter Scenery Transition Progress Rail */}
          <div
            role="tablist"
            aria-label="Studio film chapters"
            className="grid grid-cols-4 gap-2 sm:gap-3"
          >
            {WALKTHROUGH_CHAPTERS.map((chapter, idx) => {
              const isActive = idx === activeIdx;
              const isPast = idx < activeIdx;
              const fillPct = isActive ? (playing && !isReduced ? progress : 100) : isPast ? 100 : 0;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => goToChapter(idx)}
                  className="group cursor-pointer space-y-1.5 py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C98F]"
                >
                  <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-[#E8C98F] transition-[width] duration-100 ease-linear"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] tracking-[0.14em] uppercase">
                    <span
                      className={`tabular-nums ${
                        isActive ? "font-semibold text-[#F4D99E]" : "text-[#FAF9F6]/55 group-hover:text-[#FAF9F6]/85"
                      }`}
                    >
                      {chapter.indexLabel}
                    </span>
                    <span
                      className={`hidden truncate sm:inline ${
                        isActive ? "font-medium text-[#FAF9F6]" : "text-[#FAF9F6]/60 group-hover:text-[#FAF9F6]/85"
                      }`}
                    >
                      {chapter.eyebrow.split(" ")[0]}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quiet Frame Caption Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-3.5 pb-1 text-xs text-[#5E4D52] sm:px-4 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/68">
        <span className="font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
          {siteConfig.brandDisplay} · Studio Vision Reel
        </span>
        <span>
          {siteConfig.city}, {siteConfig.country} · {siteConfig.tagline}
        </span>
      </div>
    </div>
  );
}
