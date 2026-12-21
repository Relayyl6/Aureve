"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ClothCurveDivider } from "@/components/ui/ClothCurveDivider";
import { getPreferenceTheme } from "@/lib/gallery/theme-collections";
import { clothCardStyle, useClothScroll } from "@/lib/motion/useClothScroll";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

export type GalleryListThemeItem = {
  id: string;
  name: string;
  tagline: string;
  accentHex: string;
  washHex: string;
};

type GalleryListViewProps = {
  themes: GalleryListThemeItem[];
  activeSeriesId: string;
  nightMode: boolean;
  onOpenCollection: (seriesId: string) => void;
};

export function GalleryListView({
  themes,
  activeSeriesId,
  nightMode,
  onOpenCollection,
}: GalleryListViewProps) {
  const { isReduced } = useMotionLevel();
  const [entered, setEntered] = useState(isReduced);
  const curvePathRef = useRef<SVGPathElement>(null);
  const scrollRef = useClothScroll<HTMLDivElement>({
    disabled: isReduced,
    curvePathRef,
  });

  useEffect(() => {
    if (isReduced) {
      setEntered(true);
      return;
    }
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, [isReduced]);

  const accentText = nightMode ? "text-[var(--gold-300)]" : "text-[#7A5E35]";
  const mutedText = nightMode ? "text-[var(--ivory-50)]/72" : "text-[#2A0C16]/72";

  return (
    <div
      ref={scrollRef}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      className={`no-scrollbar relative z-20 h-full overflow-y-auto overscroll-contain px-4 pt-36 pb-20 sm:px-10 sm:pt-40 ${
        nightMode
          ? "bg-[#16050B] text-[var(--ivory-50)]"
          : "bg-[#F6F2EA] text-[#2A0C16]"
      }`}
    >
      <div className="mx-auto max-w-[1200px]">
        <div
          style={
            isReduced
              ? undefined
              : {
                  opacity: entered ? 1 : 0,
                  transform: entered ? "translateY(0)" : "translateY(10px)",
                  transition: "opacity 400ms cubic-bezier(0.22,1,0.36,1), transform 400ms cubic-bezier(0.22,1,0.36,1)",
                }
          }
          className="flex flex-col justify-between gap-3 pb-3 sm:flex-row sm:items-end"
        >
          <div>
            <p className={`font-micro text-[10.5px] tracking-[0.22em] ${accentText}`}>
              CURATED DIRECTIONS · ABUJA ({themes.length})
            </p>
            <h2 className="font-display mt-2 text-[clamp(1.75rem,3.6vw,2.8rem)] leading-[1.06]">
              Explore every room direction.
            </h2>
          </div>
          <p className={`max-w-md text-xs leading-relaxed sm:text-right sm:text-sm ${mutedText}`}>
            Choose any aesthetic to browse its horizontal collection rail or step straight
            inside the full-scale 3D room.
          </p>
        </div>

        <ClothCurveDivider pathRef={curvePathRef} className="-my-1 text-current" />

        <ul className="mt-5 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
          {themes.map((t, idx) => {
            const fullTheme = getPreferenceTheme(t.id);
            const isActiveRoom = t.id === activeSeriesId;
            return (
              <li
                key={t.id}
                style={clothCardStyle(idx, 2, isReduced)}
                className={`group flex flex-col overflow-hidden rounded-[24px] border p-3 transition-colors duration-300 sm:flex-row sm:items-stretch sm:gap-4 ${
                  isActiveRoom
                    ? nightMode
                      ? "border-[#E8C98F]/65 bg-[#260B15] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.65)]"
                      : "border-[#B5893D] bg-[#FFFEFC] shadow-[0_18px_38px_-22px_rgba(42,12,22,0.2)]"
                    : nightMode
                      ? "border-[#C89B54]/20 bg-[#200811]/90 hover:border-[#E8C98F]/45 hover:bg-[#270B16]"
                      : "border-[#E4DCD0] bg-white/85 hover:border-[#B5893D]/60 hover:bg-[#FFFEFC]"
                }`}
              >
                {/* Crisp 16:10 Architectural Room Thumbnail */}
                <button
                  type="button"
                  onClick={() => onOpenCollection(t.id)}
                  aria-label={`View ${t.name} collection`}
                  className="relative aspect-[16/10] w-full shrink-0 cursor-pointer overflow-hidden rounded-[17px] bg-[#1C1216] sm:aspect-auto sm:w-[196px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fullTheme.imageSrc}
                    alt={`${t.name} room direction`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#16050B]/68 px-2.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#FAF9F6] backdrop-blur-md">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 bottom-2.5 flex items-center"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full ring-1 ring-white/80"
                      style={{ backgroundColor: fullTheme.accentHex }}
                    />
                    <span
                      className="-ml-1 h-3.5 w-3.5 rounded-full ring-1 ring-white/80"
                      style={{ backgroundColor: fullTheme.secondaryHex }}
                    />
                    <span
                      className="-ml-1 h-3.5 w-3.5 rounded-full ring-1 ring-white/80"
                      style={{ backgroundColor: fullTheme.washHex }}
                    />
                  </span>
                </button>

                {/* Editorial Content & Actions */}
                <div className="flex min-w-0 flex-1 flex-col justify-between px-1.5 pt-3.5 pb-1 sm:py-1.5 sm:pr-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-medium tracking-[0.16em] uppercase ${
                          nightMode ? "text-[#E8C98F]" : "text-[#7A5E35]"
                        }`}
                      >
                        {fullTheme.shortName}
                      </span>
                      {isActiveRoom ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.1em] ${
                            nightMode
                              ? "bg-[#E8C98F]/18 text-[#F4D99E]"
                              : "bg-[#4A0E1E]/10 text-[#4A0E1E]"
                          }`}
                        >
                          In view
                        </span>
                      ) : null}
                    </div>

                    <p className="font-display mt-1 text-xl leading-snug sm:text-[22px]">
                      {t.name}
                    </p>
                    <p className={`mt-1.5 line-clamp-2 text-xs leading-relaxed ${mutedText}`}>
                      {t.tagline}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenCollection(t.id)}
                      className={`inline-flex min-h-[38px] cursor-pointer items-center rounded-full border px-3.5 text-[11.5px] font-medium transition-colors ${
                        nightMode
                          ? "border-[#E8C98F]/30 text-[#FAF9F6] hover:border-[#E8C98F] hover:bg-[#3A1120]"
                          : "border-[#2A0C16]/20 text-[#2A0C16] hover:border-[#4A0E1E] hover:bg-[#F3ECE2]"
                      }`}
                    >
                      View collection
                    </button>
                    <Link
                      href={`/visualise#theme=${t.id}`}
                      className={`inline-flex min-h-[38px] items-center rounded-full px-4 text-[11.5px] font-medium transition-colors ${
                        nightMode
                          ? "bg-[#E8C98F] text-[#16050B] hover:bg-[#FAF9F6]"
                          : "bg-[#4A0E1E] text-[#FAF9F6] hover:bg-[#5E1428]"
                      }`}
                    >
                      Enter 3D room →
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Bottom-Right STUDIO OVERVIEW ↓ Pill matching Gallery view */}
        <div className="pointer-events-none sticky bottom-5 z-30 mt-6 flex justify-end md:bottom-7">
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("how-it-works")
                ?.scrollIntoView({ behavior: isReduced ? "auto" : "smooth" })
            }
            className={`glass-surface font-micro pointer-events-auto inline-flex min-h-[38px] cursor-pointer items-center rounded-full px-3.5 py-1.5 text-[10px] tracking-[0.12em] uppercase backdrop-blur-md transition-colors sm:text-[10.5px] ${
              nightMode
                ? "border border-[color-mix(in_srgb,var(--gold-400)_32%,transparent)] bg-[rgb(24_3_9_/_0.76)] text-[var(--gold-300)] shadow-[0_8px_24px_rgba(0,0,0,0.3)] hover:text-[var(--ivory-50)]"
                : "border border-[rgb(90_15_36_/_0.14)] bg-[rgb(255_252_247_/_0.82)] text-[#2A0C16] shadow-[0_8px_24px_rgba(42,12,22,0.08)] hover:bg-[rgb(255_252_247_/_0.96)]"
            }`}
          >
            Studio overview ↓
          </button>
        </div>
      </div>
    </div>
  );
}
