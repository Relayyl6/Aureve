"use client";

import { useMotionLevel } from "@/lib/motion/useMotionLevel";

/**
 * Editorial Polaroid Clothesline Skeleton Loader for /designs.
 * Mirrors the exact gold catenary wire, brushed-brass pins, 3 hanging archival Polaroid frames,
 * and anchored bottom action dock so slow networks feel composed and instant with zero layout shift.
 */
export function DesignLineSkeleton() {
  const { isReduced } = useMotionLevel();
  const pulse = isReduced ? "" : "animate-pulse";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading your saved room designs"
      className="space-y-7"
    >
      {/* Header Row Skeleton */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2.5">
          <div
            className={`h-3 w-24 rounded-full bg-[#E5DDD1] [[data-appearance=burgundy]_&]:bg-[#3B1422] ${pulse}`}
          />
          <div
            className={`h-9 w-64 rounded-xl bg-[#E5DDD1] sm:w-80 [[data-appearance=burgundy]_&]:bg-[#3B1422] ${pulse}`}
          />
        </div>
        <div
          className={`h-10 w-36 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] ${pulse}`}
        />
      </div>

      {/* Clothesline Stage Skeleton */}
      <div className="relative overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[linear-gradient(180deg,var(--surface-card)_0%,var(--surface-page)_100%)] shadow-[0_18px_50px_-30px_rgba(42,12,22,0.14)]">
        <div className="relative px-3 pt-10 pb-8 sm:px-8 sm:pt-12 sm:pb-10">
          {/* Sweeping gold catenary wire */}
          <svg
            viewBox="0 0 1200 68"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-7 h-14 w-full text-[#B5893D]/45 [[data-appearance=burgundy]_&]:text-[#E8C98F]/35"
          >
            <path
              d="M 0 12 Q 600 54 1200 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            />
          </svg>

          <div className="relative z-10 flex items-start justify-start gap-6 overflow-hidden px-4 pt-2 pb-4 sm:gap-8 sm:px-6 lg:justify-center">
            {[-1.4, 0, 1.4].map((angle, idx) => (
              <div
                key={idx}
                className="relative flex w-[264px] shrink-0 flex-col items-center sm:w-[280px]"
              >
                {/* Brass clothespin */}
                <span
                  aria-hidden="true"
                  className="relative z-20 -mb-2 h-6 w-2.5 rounded-[3px] border border-[#8E6728]/35 bg-gradient-to-b from-[#E5C17B]/75 via-[#C89B54]/75 to-[#986F2D]/75"
                />

                {/* Polaroid card skeleton */}
                <div
                  className={`w-full rounded-[12px] border border-[#E3D9CA] bg-[#FFFEFC] p-3 pb-3.5 shadow-[0_14px_32px_-20px_rgba(42,12,22,0.16)] [[data-appearance=burgundy]_&]:border-[#C89B54]/22 [[data-appearance=burgundy]_&]:bg-[#260B15] ${pulse}`}
                  style={{
                    transformOrigin: "top center",
                    transform: isReduced
                      ? undefined
                      : `rotate(${angle}deg) translateY(${idx === 1 ? "2px" : "6px"})`,
                  }}
                >
                  {/* 4:3 Photo area shimmer */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[7px] bg-[linear-gradient(135deg,#EAE2D6_0%,#F4EFE7_50%,#E5DAC9_100%)] [[data-appearance=burgundy]_&]:bg-[linear-gradient(135deg,#31101C_0%,#3E1625_50%,#2A0D17_100%)]">
                    <div className="absolute top-2.5 left-2.5 h-4 w-16 rounded-full bg-white/55 [[data-appearance=burgundy]_&]:bg-white/10" />
                    <div className="absolute top-2.5 right-2.5 flex items-center">
                      <span className="h-3 w-3 rounded-full bg-white/60 [[data-appearance=burgundy]_&]:bg-white/15" />
                      <span className="-ml-1 h-3 w-3 rounded-full bg-white/45 [[data-appearance=burgundy]_&]:bg-white/10" />
                    </div>
                  </div>

                  {/* Polaroid chin skeleton */}
                  <div className="mt-3 space-y-2.5 px-0.5">
                    <div className="space-y-1.5">
                      <div className="h-4 w-4/5 rounded-md bg-[#E6DDD1] [[data-appearance=burgundy]_&]:bg-[#3D1624]" />
                      <div className="h-4 w-3/5 rounded-md bg-[#EFE8DD] [[data-appearance=burgundy]_&]:bg-[#35121F]" />
                    </div>
                    <div className="flex items-center justify-between border-t border-[#EAE2D6] pt-2 [[data-appearance=burgundy]_&]:border-[#C89B54]/15">
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-12 rounded-full bg-[#EFE8DD] [[data-appearance=burgundy]_&]:bg-[#381320]" />
                        <div className="h-3 w-10 rounded-full bg-[#EFE8DD] [[data-appearance=burgundy]_&]:bg-[#381320]" />
                      </div>
                      <div className="h-3 w-11 rounded-full bg-[#EFE8DD] [[data-appearance=burgundy]_&]:bg-[#381320]" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Dock Skeleton */}
        <div className="flex flex-col justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-5 py-4 sm:flex-row sm:items-center sm:px-8">
          <div className="space-y-2">
            <div
              className={`h-3 w-56 rounded-full bg-[#E5DDD1] [[data-appearance=burgundy]_&]:bg-[#3B1422] ${pulse}`}
            />
            <div
              className={`h-[2px] w-44 rounded-full bg-[#C89B54]/35 ${pulse}`}
            />
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`h-10 w-28 rounded-full bg-[#E8E0D4] [[data-appearance=burgundy]_&]:bg-[#35121F] ${pulse}`}
            />
            <div
              className={`h-10 w-36 rounded-full bg-[#4A0E1E]/25 [[data-appearance=burgundy]_&]:bg-[#E8C98F]/25 ${pulse}`}
            />
          </div>
        </div>
      </div>

      <span className="sr-only">Loading your Design Line…</span>
    </div>
  );
}
