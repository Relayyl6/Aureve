"use client";

import { useState } from "react";
import { useFullRoomSnapshots } from "@/lib/design-session";

type ContactHeroShowcaseProps = {
  fromStudio?: boolean;
};

type ChairView = {
  id: string;
  label: string;
  src: string;
  alt: string;
};

type ChairIndex = 0 | 1 | 2 | 3;
type ChairSlotOrder = readonly [ChairIndex, ChairIndex, ChairIndex, ChairIndex];
type ThumbnailSlotPos = 1 | 2 | 3;

const CHAIR_VIEWS = [
  {
    id: "hero",
    label: "Cognac leather & walnut lounge chair",
    src: "/images/contact/chair-hero.png",
    alt: "Sculpted cognac leather and espresso walnut Auréve lounge armchair",
  },
  {
    id: "angle-1",
    label: "Obsidian shell & oak chair",
    src: "/images/contact/chair-angle-1.png",
    alt: "Matte obsidian shell and natural oak Auréve sculptural armchair",
  },
  {
    id: "angle-2",
    label: "Woven bouclé & oak armchair",
    src: "/images/contact/chair-angle-2.png",
    alt: "Sculpted woven bouclé and solid white oak Auréve dining armchair",
  },
  {
    id: "angle-3",
    label: "Warm taupe & oak swivel chair",
    src: "/images/contact/chair-angle-3.png",
    alt: "Warm taupe linen and natural oak swivel Auréve lounge chair",
  },
] as const satisfies readonly ChairView[];

const INITIAL_CHAIR_ORDER: ChairSlotOrder = [0, 1, 2, 3];
const THUMBNAIL_SLOTS: readonly ThumbnailSlotPos[] = [1, 2, 3];

/**
 * Editorial sculptural hero showcase for the Auréve Studio contact page.
 * Occupies a full 100dvh viewport on every screen, with swap-in-place chair
 * inspection, matched reflective glass action pills, and Burgundy Night dark mode.
 */
export function ContactHeroShowcase({ fromStudio = false }: ContactHeroShowcaseProps) {
  const [chairOrder, setChairOrder] = useState<ChairSlotOrder>(INITIAL_CHAIR_ORDER);
  const [lastSwappedSlot, setLastSwappedSlot] = useState<ThumbnailSlotPos | null>(null);
  const snapshots = useFullRoomSnapshots();

  const featuredChairIndex = chairOrder[0];
  const isDefaultOrder =
    chairOrder[0] === INITIAL_CHAIR_ORDER[0] &&
    chairOrder[1] === INITIAL_CHAIR_ORDER[1] &&
    chairOrder[2] === INITIAL_CHAIR_ORDER[2] &&
    chairOrder[3] === INITIAL_CHAIR_ORDER[3];

  function scrollToConsultationForm() {
    const target = document.getElementById("consultation-form");
    if (!target) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  }

  function swapChairWithSlot(slotPos: ThumbnailSlotPos) {
    setChairOrder((prev) => {
      const next: [ChairIndex, ChairIndex, ChairIndex, ChairIndex] = [
        prev[0],
        prev[1],
        prev[2],
        prev[3],
      ];
      const outgoingFeatured = next[0];
      next[0] = next[slotPos];
      next[slotPos] = outgoingFeatured;
      return next;
    });
    setLastSwappedSlot(slotPos);
  }

  function cycleAngle() {
    setChairOrder(([a, b, c, d]) => [b, c, d, a]);
    setLastSwappedSlot(null);
  }

  function resetOrder() {
    setChairOrder(INITIAL_CHAIR_ORDER);
    setLastSwappedSlot(null);
  }

  return (
    <section
      aria-label="Auréve Studio consultation showcase"
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#FAF9F6] pt-20 pb-6 text-[#180A0F] transition-colors duration-300 sm:pt-24 sm:pb-8 [[data-appearance=burgundy]_&]:bg-[#16050B] [[data-appearance=burgundy]_&]:text-[#FAF9F6]"
    >
      <h1 className="sr-only">Contact Auréve Studio — Book a Design Consultation</h1>

      {/* Edge-to-Edge Monumental Background Wordmark — clears fixed header cleanly on every viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[78px] z-0 flex justify-center overflow-hidden px-2 select-none sm:top-[72px]"
      >
        <span className="font-sans whitespace-nowrap text-center text-[clamp(4.5rem,22vw,20.5rem)] leading-[0.82] font-semibold tracking-[-0.045em] text-[#170A0F] transition-colors duration-300 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/92">
          auréve
        </span>
      </div>

      {/* Centerpiece Stage: Sculptural Chair + Left Action Stack + Right/Bottom Swap Thumbnails */}
      <div className="relative mx-auto mt-16 flex w-full max-w-[1320px] flex-1 flex-col items-center justify-center px-5 sm:mt-24 sm:px-10 lg:mt-32 lg:justify-end">
        {/* Interactive Sculptural Centerpiece Chair */}
        <div className="relative z-10 flex aspect-[5/4] w-full max-w-[320px] items-end justify-center sm:max-w-[440px] lg:max-w-[520px]">
          {/* Subtle warm radial ground shadow beneath chair legs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1/2 h-11 w-[74%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(24,10,15,0.14)_0%,transparent_70%)] blur-[2px] [[data-appearance=burgundy]_&]:bg-[radial-gradient(ellipse_at_center,rgba(232,201,143,0.18)_0%,rgba(0,0,0,0.45)_45%,transparent_75%)]"
          />

          {CHAIR_VIEWS.map((view, idx) => {
            const isActive = idx === featuredChairIndex;
            return (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={view.id}
                src={view.src}
                alt={view.alt}
                aria-hidden={!isActive}
                className={`absolute inset-0 m-auto h-[92%] w-[92%] object-contain object-bottom drop-shadow-[0_22px_32px_rgba(24,10,15,0.12)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none [[data-appearance=burgundy]_&]:drop-shadow-[0_26px_38px_rgba(0,0,0,0.55)] ${
                  isActive
                    ? "translate-y-0 scale-100 opacity-100"
                    : "pointer-events-none translate-y-2 scale-[0.94] opacity-0"
                }`}
              />
            );
          })}
        </div>

        {/* Left Floating Matched Action Pill Stack */}
        <div className="z-20 mt-6 flex w-[252px] flex-col gap-2.5 sm:w-[272px] lg:absolute lg:top-[56%] lg:left-10 lg:mt-0 lg:-translate-y-1/2">
          <button
            type="button"
            onClick={scrollToConsultationForm}
            className="glass-surface group inline-flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-full border border-[#170A0F]/90 bg-[#170A0F]/92 px-5 py-2.5 text-sm font-medium text-[#FAF9F6] shadow-[0_14px_34px_-10px_rgba(23,10,15,0.52),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:bg-[#4A0E1E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A0E1E] motion-reduce:hover:translate-y-0 [[data-appearance=burgundy]_&]:border-[#E3C27A]/45 [[data-appearance=burgundy]_&]:bg-[#FAF9F6]/94 [[data-appearance=burgundy]_&]:text-[#16050B] [[data-appearance=burgundy]_&]:shadow-[0_14px_34px_-10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.92)] [[data-appearance=burgundy]_&]:hover:bg-[#E8C98F]"
          >
            <span className="flex items-center gap-3">
              <span className="-ml-2 h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#C89B54]/60 bg-[#2C1018]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/gallery/luxury-velvet.jpg"
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                />
              </span>
              <span>Talk With Us</span>
            </span>
            <span
              aria-hidden="true"
              className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
            >
              →
            </span>
          </button>

          {snapshots.length > 0 ? (
            <button
              type="button"
              onClick={scrollToConsultationForm}
              className="glass-surface group inline-flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-full border border-white/85 bg-[#FAF6EE]/78 px-5 py-2.5 text-left text-sm font-medium text-[#2A0C16] shadow-[0_12px_28px_-12px_rgba(42,12,22,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-[#D8CBB8]/70 backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-[#4A0E1E]/35 hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A0E1E] motion-reduce:hover:translate-y-0 [[data-appearance=burgundy]_&]:border-[#C89B54]/30 [[data-appearance=burgundy]_&]:bg-[#2A0B16]/76 [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:ring-0 [[data-appearance=burgundy]_&]:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(232,201,143,0.22)] [[data-appearance=burgundy]_&]:hover:border-[#E3C27A]/55 [[data-appearance=burgundy]_&]:hover:bg-[#3A1120]/84"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-[#4A0E1E] [[data-appearance=burgundy]_&]:bg-[#E3C27A]"
                  aria-hidden="true"
                />
                <span className="leading-snug">
                  {snapshots.length} {snapshots.length === 1 ? "room view" : "room views"} ready in
                  your brief
                </span>
              </span>
              <span
                aria-hidden="true"
                className="shrink-0 transition-transform duration-200 group-hover:translate-y-0.5 motion-reduce:transition-none"
              >
                ↓
              </span>
            </button>
          ) : fromStudio ? (
            <button
              type="button"
              onClick={scrollToConsultationForm}
              className="glass-surface group inline-flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-full border border-white/85 bg-[#FAF6EE]/78 px-5 py-2.5 text-left text-sm font-medium text-[#2A0C16] shadow-[0_12px_28px_-12px_rgba(42,12,22,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-[#D8CBB8]/70 backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-[#4A0E1E]/35 hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A0E1E] motion-reduce:hover:translate-y-0 [[data-appearance=burgundy]_&]:border-[#C89B54]/30 [[data-appearance=burgundy]_&]:bg-[#2A0B16]/76 [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:ring-0 [[data-appearance=burgundy]_&]:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(232,201,143,0.22)] [[data-appearance=burgundy]_&]:hover:border-[#E3C27A]/55 [[data-appearance=burgundy]_&]:hover:bg-[#3A1120]/84"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-[#4A0E1E] [[data-appearance=burgundy]_&]:bg-[#E3C27A]"
                  aria-hidden="true"
                />
                <span className="leading-snug">Your 3D studio brief is ready below</span>
              </span>
              <span
                aria-hidden="true"
                className="shrink-0 transition-transform duration-200 group-hover:translate-y-0.5 motion-reduce:transition-none"
              >
                ↓
              </span>
            </button>
          ) : null}
        </div>

        {/* Right Vertical Swap-in-Place Thumbnail Selector (Desktop) */}
        <div
          role="group"
          aria-label="Swap sculptural studio chairs"
          className="z-20 hidden lg:absolute lg:top-[52%] lg:right-10 lg:flex lg:-translate-y-1/2 lg:flex-col lg:gap-3.5"
        >
          {THUMBNAIL_SLOTS.map((slotPos) => {
            const slotChairIndex = chairOrder[slotPos];
            const slotView = CHAIR_VIEWS[slotChairIndex];
            const isMiddle = slotPos === 2;
            const wasJustSwapped = lastSwappedSlot === slotPos;

            return (
              <div key={`desktop-slot-${slotPos}`} className="relative">
                {isMiddle ? (
                  <button
                    type="button"
                    onClick={cycleAngle}
                    aria-label="Cycle through chair views"
                    title="Cycle chair views"
                    className="absolute top-1/2 -left-4 z-30 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#170A0F] text-sm text-[#FAF9F6] shadow-md transition-colors hover:bg-[#4A0E1E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1E] [[data-appearance=burgundy]_&]:bg-[#E8C98F] [[data-appearance=burgundy]_&]:text-[#16050B] [[data-appearance=burgundy]_&]:hover:bg-[#FAF9F6]"
                  >
                    <span aria-hidden="true">←</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => swapChairWithSlot(slotPos)}
                  aria-label={`Swap in ${slotView.label}`}
                  className={`glass-surface relative flex h-[92px] w-[92px] cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-[#F2ECE3]/88 p-2.5 backdrop-blur-md transition-all duration-300 hover:scale-[1.03] hover:bg-[#EAE1D4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1E] motion-reduce:hover:scale-100 [[data-appearance=burgundy]_&]:bg-[#280B15]/78 [[data-appearance=burgundy]_&]:hover:bg-[#38101E]/88 ${
                    wasJustSwapped
                      ? "shadow-md ring-2 ring-[#4A0E1E]/65 [[data-appearance=burgundy]_&]:ring-[#E3C27A]/70"
                      : "ring-1 ring-[#E2D8CA] [[data-appearance=burgundy]_&]:ring-[#C89B54]/28"
                  }`}
                >
                  {CHAIR_VIEWS.map((candidate, candidateIdx) => {
                    const isHere = candidateIdx === slotChairIndex;
                    return (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={candidate.id}
                        src={candidate.src}
                        alt=""
                        aria-hidden="true"
                        className={`absolute inset-2.5 m-auto h-[calc(100%-1.25rem)] w-[calc(100%-1.25rem)] object-contain transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isHere
                            ? "translate-y-0 scale-100 opacity-100"
                            : "pointer-events-none translate-y-1.5 scale-90 opacity-0"
                        }`}
                      />
                    );
                  })}
                </button>
              </div>
            );
          })}
        </div>

        {/* Horizontal Swap-in-Place Thumbnail Strip (Mobile & Tablet) */}
        <div
          role="group"
          aria-label="Swap sculptural studio chairs"
          className="z-20 mt-5 flex items-center justify-center gap-3 lg:hidden"
        >
          <button
            type="button"
            onClick={cycleAngle}
            aria-label="Cycle through chair views"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#170A0F] text-sm text-[#FAF9F6] shadow-md transition-colors hover:bg-[#4A0E1E] [[data-appearance=burgundy]_&]:bg-[#E8C98F] [[data-appearance=burgundy]_&]:text-[#16050B] [[data-appearance=burgundy]_&]:hover:bg-[#FAF9F6]"
          >
            <span aria-hidden="true">←</span>
          </button>

          {THUMBNAIL_SLOTS.map((slotPos) => {
            const slotChairIndex = chairOrder[slotPos];
            const slotView = CHAIR_VIEWS[slotChairIndex];
            const wasJustSwapped = lastSwappedSlot === slotPos;

            return (
              <button
                key={`mobile-slot-${slotPos}`}
                type="button"
                onClick={() => swapChairWithSlot(slotPos)}
                aria-label={`Swap in ${slotView.label}`}
                className={`glass-surface relative flex h-[72px] w-[72px] cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-[#F2ECE3]/88 p-2 backdrop-blur-md transition-all duration-300 hover:bg-[#EAE1D4] [[data-appearance=burgundy]_&]:bg-[#280B15]/78 [[data-appearance=burgundy]_&]:hover:bg-[#38101E]/88 ${
                  wasJustSwapped
                    ? "shadow-md ring-2 ring-[#4A0E1E]/65 [[data-appearance=burgundy]_&]:ring-[#E3C27A]/70"
                    : "ring-1 ring-[#E2D8CA] [[data-appearance=burgundy]_&]:ring-[#C89B54]/28"
                }`}
              >
                {CHAIR_VIEWS.map((candidate, candidateIdx) => {
                  const isHere = candidateIdx === slotChairIndex;
                  return (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      key={candidate.id}
                      src={candidate.src}
                      alt=""
                      aria-hidden="true"
                      className={`absolute inset-2 m-auto h-[calc(100%-1rem)] w-[calc(100%-1rem)] object-contain transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isHere
                          ? "translate-y-0 scale-100 opacity-100"
                          : "pointer-events-none translate-y-1.5 scale-90 opacity-0"
                      }`}
                    />
                  );
                })}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Editorial Studio Philosophy Copy + Reset Control */}
      <div className="relative z-20 mx-auto mt-5 flex w-full max-w-[1320px] items-end justify-between gap-4 px-5 sm:px-10 lg:mt-4">
        <p className="max-w-[300px] text-xs leading-relaxed text-[#3B2A30] sm:text-[13.5px] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/76">
          We believe that interiors are more than functional pieces; they are a quiet reflection of
          your style, taste, and personality.
        </p>

        {!isDefaultOrder ? (
          <button
            type="button"
            onClick={resetOrder}
            className="shrink-0 cursor-pointer text-[11px] font-medium tracking-[0.16em] text-[#5C4950] uppercase transition-colors hover:text-[#4A0E1E] [[data-appearance=burgundy]_&]:text-[#E3C27A]/85 [[data-appearance=burgundy]_&]:hover:text-[#FAF9F6]"
          >
            Reset view
          </button>
        ) : null}
      </div>
    </section>
  );
}
