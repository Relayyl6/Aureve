"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LazyMotion, domAnimation, m } from "motion/react";
import { ElongatedO } from "@/components/brand/ElongatedO";
import { LookbookSection } from "@/components/marketing/LookbookSection";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type FurnitureShowcaseItem = {
  index: string;
  label: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
};

type CommissionDeliverable = {
  index: string;
  title: string;
  description: string;
};

const FURNITURE_SHOWCASE: readonly FurnitureShowcaseItem[] = [
  {
    index: "01",
    label: "KITCHENS",
    imageSrc: "/images/editorial/kitchens.png",
    imageAlt: "Architectural white lacquer and marble kitchen cabinetry with brushed chrome faucet",
    href: "/visualise#room=kitchen-01",
  },
  {
    index: "02",
    label: "SEATING",
    imageSrc: "/images/editorial/seating.png",
    imageAlt: "Sculptural upholstered armchairs paired with a round marble pedestal table",
    href: "/visualise#room=living-01",
  },
  {
    index: "03",
    label: "TABLES",
    imageSrc: "/images/editorial/tables.png",
    imageAlt: "Honed Carrara marble top dining table on a tapered architectural pedestal",
    href: "/visualise#room=dining-01",
  },
  {
    index: "04",
    label: "BENCHES",
    imageSrc: "/images/editorial/benches.png",
    imageAlt: "Tailored ivory leather gallery bench on a polished architectural steel frame",
    href: "/visualise#room=bedroom-01",
  },
  {
    index: "05",
    label: "SHELVING",
    imageSrc: "/images/editorial/shelving.png",
    imageAlt: "Open architectural chrome and satin white shelving styled with greenery and objects",
    href: "/visualise#room=living-01&theme=anime",
  },
];

const INLINE_FURNITURE_CYCLE_A = [
  { src: "/images/editorial/seating.png", alt: "Sculptural lounge seating" },
  { src: "/images/editorial/tables.png", alt: "Marble pedestal table" },
  { src: "/images/editorial/shelving.png", alt: "Architectural shelving" },
  { src: "/images/editorial/benches.png", alt: "Tailored leather bench" },
  { src: "/images/editorial/kitchens.png", alt: "Bespoke marble kitchen" },
] as const;

const INLINE_REEL_CYCLE = [
  { src: "/images/gallery/oak-heritage.jpg", alt: "Oak heritage interior study" },
  { src: "/images/gallery/luxury-velvet.jpg", alt: "Contemporary luxury salon study" },
  { src: "/images/gallery/japandi-washi.jpg", alt: "Japandi quiet plaster study" },
  { src: "/images/gallery/anime-shibuya.jpg", alt: "Collector study interior" },
  { src: "/images/gallery/sports-red.jpg", alt: "Match-day velvet lounge study" },
] as const;

const INLINE_FURNITURE_CYCLE_B = [
  { src: "/images/editorial/benches.png", alt: "Gallery bench" },
  { src: "/images/editorial/kitchens.png", alt: "Marble kitchen island" },
  { src: "/images/editorial/tables.png", alt: "Round marble table" },
  { src: "/images/editorial/shelving.png", alt: "Open display shelving" },
] as const;

const COMMISSION_DELIVERABLES: readonly CommissionDeliverable[] = [
  {
    index: "01",
    title: "Interactive 3D Pre-Visualization",
    description:
      "Walk through, adjust, and test your redesigned room from every angle before committing to a single purchase.",
  },
  {
    index: "02",
    title: "Material & Lighting Dossier",
    description:
      "Curated paint codes, tactile finishes, wood grains, and lighting temperatures—engineered for zero guesswork before procurement.",
  },
  {
    index: "03",
    title: "Bespoke Sourcing Ledger",
    description:
      "An actionable furniture, art, and decor procurement guide calibrated to your personal taste and budget.",
  },
  {
    index: "04",
    title: "Spatial & Execution Blueprint",
    description:
      "Exact layout proportions and placement choreography for effortless, stress-free realization.",
  },
];

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;
const VIEWPORT_ONCE = { once: true, amount: 0.18 } as const;

/**
 * Inline cycling furniture cutout / living-room micro-reel placed seamlessly between display words.
 */
function InlineEditorialSlot({
  frames,
  intervalMs,
  variant,
  isReduced,
}: {
  frames: ReadonlyArray<{ src: string; alt: string }>;
  intervalMs: number;
  variant: "cutout" | "reel";
  isReduced: boolean;
}) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (isReduced || frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % frames.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [frames.length, intervalMs, isReduced]);

  const widthClass =
    variant === "reel"
      ? "h-[1.08em] w-[1.82em] rounded-[4px] border border-[var(--border-subtle)] bg-[#1A0D12]"
      : "h-[1.08em] w-[1.68em] rounded-[4px] border border-[var(--border-subtle)]/70 bg-[#FFFFFF] px-1 py-0.5";

  return (
    <span
      aria-hidden="true"
      className={`relative mx-[0.22em] inline-flex translate-y-[0.14em] items-center justify-center overflow-hidden align-baseline ${widthClass}`}
    >
      {frames.map((frame, i) => {
        const active = i === idx;
        return (
          <img
            key={frame.src}
            src={frame.src}
            alt=""
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 h-full w-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              variant === "reel" ? "object-cover" : "object-contain p-[2px]"
            } ${
              active
                ? variant === "reel"
                  ? "scale-[1.06] opacity-100"
                  : "scale-100 opacity-100"
                : "scale-95 opacity-0"
            }`}
          />
        );
      })}
    </span>
  );
}

/**
 * Editorial below-the-fold home sections:
 * 1. Editorial Statement Spread with inline cycling furniture/room reels & elongated O's
 *    followed directly by the 5-piece hairline Furniture Category Showcase Strip.
 * 2. The Lookbook (full-height Bento infinite horizontal marquee + Designer's Eye modal).
 * 3. Unified Editorial Spread — "The Atelier & What You Walk Away With".
 */
export function HomeAnimatedSections() {
  const { isReduced } = useMotionLevel();

  return (
    <LazyMotion features={domAnimation}>
      {/* Part 1: Studio Overview — Editorial Statement + Hairline Architectural Furniture Strip */}
      <section
        id="how-it-works"
        aria-labelledby="studio-statement-heading"
        className="overflow-x-clip bg-[var(--surface-page)] px-5 pt-20 pb-20 text-[var(--text-primary)] sm:px-8 sm:pt-28 sm:pb-24"
      >
        <div className="mx-auto max-w-[1380px]">
          {/* Centered High-Fashion Print Statement (max-w-4xl) with cycling furniture, animated room reel & stretched O's */}
          <m.div
            initial={isReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.72, ease: EDITORIAL_EASE }}
            className="mx-auto max-w-4xl text-center"
          >
            <p className="font-display text-sm tracking-[0.06em] italic text-[var(--text-muted)] sm:text-[15px]">
              What We Do &amp; About Us
            </p>

            <h2
              id="studio-statement-heading"
              className="mt-6 text-[clamp(1.65rem,3.95vw,3.15rem)] leading-[1.24] font-normal tracking-[-0.015em] uppercase text-[var(--text-primary)]"
            >
              A NEW SPATIAL C
              <ElongatedO label="o" strokeWidth={4.2} />
              LLECTION
              <InlineEditorialSlot
                frames={INLINE_FURNITURE_CYCLE_A}
                intervalMs={2300}
                variant="cutout"
                isReduced={isReduced}
              />
              IS TAKING SHAPE! DESIGNED TO
              <InlineEditorialSlot
                frames={INLINE_REEL_CYCLE}
                intervalMs={1900}
                variant="reel"
                isReduced={isReduced}
              />
              PAIR ARCHITECTURAL MILLWORK, TAILORED SEATING AND BESPOKE LIGHTING — SEAMLESSLY
              UNITING F
              <ElongatedO label="o" strokeWidth={4.2} />
              RM
              <InlineEditorialSlot
                frames={INLINE_FURNITURE_CYCLE_B}
                intervalMs={2700}
                variant="cutout"
                isReduced={isReduced}
              />
              AND THE FEELING OF H
              <ElongatedO label="o" strokeWidth={4.2} />
              ME.
            </h2>
          </m.div>

          {/* Architectural Hairline Furniture Showcase Strip (5 isolated pieces) */}
          <div className="mt-14 sm:mt-20">
            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0">
              {FURNITURE_SHOWCASE.map((item, idx) => (
                <m.div
                  key={item.index}
                  initial={isReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{
                    duration: isReduced ? 0 : 0.62,
                    delay: isReduced ? 0 : idx * 0.06,
                    ease: EDITORIAL_EASE,
                  }}
                  className="w-[62vw] max-w-[235px] shrink-0 snap-start lg:w-auto lg:max-w-none"
                >
                  <Link
                    href={item.href}
                    className="group relative flex h-full flex-col justify-between border border-[var(--border-subtle)] bg-[#FFFFFF] p-4 transition-colors duration-300 hover:border-[var(--border-strong)] sm:p-5 [[data-appearance=burgundy]_&]:border-[#E8C98F]/20 [[data-appearance=burgundy]_&]:bg-[#FAF8F4]"
                  >
                    {/* Subtle ghost index top-right */}
                    <div className="flex items-center justify-end">
                      <span className="font-mono text-[11px] tracking-[0.14em] tabular-nums text-[#2A0C16]/25 transition-colors duration-300 group-hover:text-[#7A5E35]">
                        {item.index}
                      </span>
                    </div>

                    {/* Centered isolated architectural piece */}
                    <div className="relative my-5 flex aspect-[4/3] w-full items-center justify-center overflow-hidden sm:my-7">
                      <img
                        src={item.imageSrc}
                        alt={item.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.05]"
                      />
                    </div>

                    {/* Crisp bottom label + diagonal hover arrow */}
                    <div className="flex items-center justify-between border-t border-[#1E1418]/10 pt-3">
                      <span className="font-mono text-[11px] font-medium tracking-[0.16em] uppercase text-[#1E1418]">
                        {item.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-mono text-xs text-[#1E1418]/45 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4A0E1E]"
                      >
                        ↗
                      </span>
                    </div>
                  </Link>
                </m.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Part 2: The Lookbook — Concept Studies Infinite Bento + Designer's Eye Inspection */}
      <LookbookSection />

      {/* Part 3: Unified Editorial Spread — The Atelier & What You Walk Away With */}
      <section
        id="atelier"
        aria-labelledby="atelier-philosophy-heading"
        className="overflow-x-clip bg-[var(--surface-page)] px-5 pt-16 pb-24 text-[var(--text-primary)] sm:px-8 sm:pt-24 sm:pb-32"
      >
        <div className="mx-auto max-w-[1280px]">
          <m.div
            initial={isReduced ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.85, ease: EDITORIAL_EASE }}
            style={{ transformOrigin: "left center" }}
            className="mb-14 h-px w-full bg-[var(--border-subtle)] sm:mb-20"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
            {/* Left Column — The House Philosophy (Sticky on Desktop) */}
            <m.div
              initial={isReduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: isReduced ? 0 : 0.72, ease: EDITORIAL_EASE }}
              className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start"
            >
              <p className="font-mono text-[10.5px] tracking-[0.22em] uppercase text-[var(--text-accent)]">
                THE ATELIER — PHILOSOPHY
              </p>

              <h2
                id="atelier-philosophy-heading"
                className="font-display mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.04] font-normal tracking-[-0.02em] text-[var(--text-primary)]"
              >
                Spaces Shaped by Identity, Not Templates.
              </h2>

              <div className="mt-7 max-w-[44ch] space-y-4 text-[15px] leading-[1.72] text-[var(--text-secondary)]">
                <p>
                  Rooted in formal interior design academy training, Auréve Studio approaches every
                  residence as an authored composition—never a cookie-cutter beige formula.
                </p>
                <p>
                  Whether drawn from cinema, music, sport, anime, or quiet architectural heritage,
                  we translate personal worlds into full-scale rooms where proportion, light, and
                  material feel unmistakable before a single piece is commissioned.
                </p>
              </div>

              <div className="mt-10 border-t border-[var(--border-subtle)] pt-6">
                <p className="font-display text-base italic tracking-[0.01em] text-[var(--text-primary)]">
                  Auréve Studio — Bespoke Spatial Direction
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <Link
                    href="/aureve"
                    className="inline-flex items-center gap-2 border-b border-[var(--border-strong)] pb-1 font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-accent)] hover:text-[var(--text-accent)]"
                  >
                    <span>Read the House Story</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    href="/visualise"
                    className="inline-flex items-center gap-2 border-b border-transparent pb-1 font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)] transition-colors hover:border-[var(--text-accent)] hover:text-[var(--text-accent)]"
                  >
                    <span>Enter 3D Studio</span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </div>
            </m.div>

            {/* Right Column — "What You Walk Away With" (Numbered Editorial Index) */}
            <div className="lg:col-span-7 lg:border-l lg:border-[var(--border-subtle)] lg:pl-14">
              <p className="font-mono text-[10.5px] tracking-[0.22em] uppercase text-[var(--text-accent)]">
                THE COMMISSION — WHAT YOU WALK AWAY WITH
              </p>

              <ol className="mt-8 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {COMMISSION_DELIVERABLES.map((item, idx) => (
                  <m.li
                    key={item.index}
                    initial={isReduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: isReduced ? 0 : 0.62,
                      delay: isReduced ? 0 : idx * 0.08,
                      ease: EDITORIAL_EASE,
                    }}
                    className="group grid grid-cols-1 gap-3 py-8 sm:grid-cols-12 sm:gap-6 sm:py-9"
                  >
                    <div className="sm:col-span-2">
                      <span className="font-mono text-xs tracking-[0.18em] tabular-nums text-[var(--text-accent)]">
                        {item.index}
                      </span>
                    </div>
                    <div className="sm:col-span-10">
                      <h3 className="font-display text-[clamp(1.35rem,2.1vw,1.75rem)] leading-snug font-normal tracking-[-0.01em] text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 max-w-[52ch] text-[14.5px] leading-[1.68] text-[var(--text-secondary)]">
                        {item.description}
                      </p>
                    </div>
                  </m.li>
                ))}
              </ol>

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
                <p className="font-mono text-[10.5px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                  Abuja, Nigeria · Private &amp; Diaspora Commissions
                </p>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[44px] items-center gap-2.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-6 py-2.5 font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--surface-page)] transition-colors hover:bg-transparent hover:text-[var(--text-primary)]"
                >
                  <span>Book a Private Consultation</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </LazyMotion>
  );
}
