"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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

type AtelierDeliverable = {
  index: string;
  heading: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
  ctaLabel: string;
};

type StatementToken =
  | { kind: "word"; text: string; elongatedO?: boolean }
  | { kind: "glyph"; group: "seating" | "console" | "bench" };

const STATEMENT_TOKENS: readonly StatementToken[] = [
  { kind: "word", text: "A" },
  { kind: "word", text: "NEW" },
  { kind: "word", text: "COLLECTION", elongatedO: true },
  { kind: "glyph", group: "seating" },
  { kind: "word", text: "IS" },
  { kind: "word", text: "TAKING" },
  { kind: "word", text: "SHAPE!" },
  { kind: "word", text: "DESIGNED" },
  { kind: "word", text: "TO" },
  { kind: "glyph", group: "console" },
  { kind: "word", text: "PAIR" },
  { kind: "word", text: "ARCHITECTURAL" },
  { kind: "word", text: "MILLWORK," },
  { kind: "word", text: "SEATING" },
  { kind: "word", text: "AND" },
  { kind: "word", text: "LIGHTING" },
  { kind: "word", text: "THAT" },
  { kind: "word", text: "SEAMLESSLY" },
  { kind: "glyph", group: "bench" },
  { kind: "word", text: "COMBINE" },
  { kind: "word", text: "FORM", elongatedO: true },
  { kind: "word", text: "AND" },
  { kind: "word", text: "THE" },
  { kind: "word", text: "FEELING" },
  { kind: "word", text: "OF" },
  { kind: "word", text: "HOME.", elongatedO: true },
];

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

const ATELIER_DELIVERABLES: readonly AtelierDeliverable[] = [
  {
    index: "01",
    heading: "INTERACTIVE 3D PRE-VISUALIZATION",
    description:
      "Walk through, adjust, and test your redesigned room from every angle before committing to a single purchase.",
    imageSrc: "/images/gallery/film-cinema.jpg",
    imageAlt: "Golden Age Cinema full-scale 3D interior study with warm walnut and acoustic drapery",
    href: "/visualise#theme=lifestyle-film",
    ctaLabel: "Step inside 3D →",
  },
  {
    index: "02",
    heading: "MATERIAL & LIGHTING DOSSIER",
    description:
      "Curated paint codes, tactile finishes, wood grains, and lighting temperatures—engineered for zero guesswork before procurement.",
    imageSrc: "/images/gallery/oak-heritage.jpg",
    imageAlt: "Quarter-sawn oak heritage lounge study with honed travertine and limewash walls",
    href: "/visualise#theme=oak-heritage",
    ctaLabel: "Explore finishes →",
  },
  {
    index: "03",
    heading: "BESPOKE SOURCING LEDGER",
    description:
      "An actionable furniture, art, and decor procurement guide calibrated to your personal taste and budget.",
    imageSrc: "/images/gallery/luxury-velvet.jpg",
    imageAlt: "Tailored burgundy velvet lounge salon with brass lighting and sculptural seating",
    href: "/visualise#theme=contemporary-luxury",
    ctaLabel: "View salon study →",
  },
  {
    index: "04",
    heading: "SPATIAL & EXECUTION BLUEPRINT",
    description:
      "Exact layout proportions and placement choreography for effortless, stress-free realization.",
    imageSrc: "/images/gallery/anime-shibuya.jpg",
    imageAlt: "Backlit hinoki collector study with disciplined spatial layout and shelving",
    href: "/contact",
    ctaLabel: "Request consultation →",
  },
];

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;
const VIEWPORT_ONCE = { once: true, amount: 0.18 } as const;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Pure transparent architectural furniture silhouettes matching the reference aesthetic
 * (no boxy white rectangle behind them — clean monochrome linework & flat fills cycling gently).
 */
function CyclingFurnitureSilhouette({
  group,
  isReduced,
}: {
  group: "seating" | "console" | "bench";
  isReduced: boolean;
}) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isReduced) return;
    const interval = group === "seating" ? 2100 : group === "console" ? 2500 : 2900;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % 3);
    }, interval);
    return () => window.clearInterval(id);
  }, [group, isReduced]);

  const variant = step % 3;

  return (
    <span
      aria-hidden="true"
      className="mx-[0.18em] inline-flex h-[1.06em] w-[1.18em] translate-y-[0.14em] items-center justify-center align-baseline text-[var(--text-muted)] transition-transform duration-500"
    >
      {group === "seating" ? (
        variant === 0 ? (
          /* Minimalist dining chair silhouette (matches reference top line) */
          <svg viewBox="0 0 36 44" fill="none" className="h-full w-auto">
            <rect x="7" y="4" width="22" height="7" rx="1.2" fill="currentColor" fillOpacity="0.62" />
            <rect x="7" y="14" width="22" height="4.5" rx="1" fill="currentColor" fillOpacity="0.45" />
            <rect x="6" y="22" width="24" height="3.2" rx="1" fill="currentColor" fillOpacity="0.72" />
            <path d="M8.5 4V40M27.5 4V40M8.5 31H27.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.75" />
          </svg>
        ) : variant === 1 ? (
          /* Sculptural lounge armchair silhouette */
          <svg viewBox="0 0 42 40" fill="none" className="h-full w-auto">
            <path d="M9 10C9 7.8 10.8 6 13 6H29C31.2 6 33 7.8 33 10V22H9V10Z" fill="currentColor" fillOpacity="0.52" />
            <rect x="5" y="16" width="5" height="12" rx="2" fill="currentColor" fillOpacity="0.72" />
            <rect x="32" y="16" width="5" height="12" rx="2" fill="currentColor" fillOpacity="0.72" />
            <rect x="8" y="22" width="26" height="6" rx="2" fill="currentColor" fillOpacity="0.78" />
            <path d="M11 28L9 36M31 28L33 36" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.78" />
          </svg>
        ) : (
          /* Bar stool / sculptural seat silhouette */
          <svg viewBox="0 0 34 44" fill="none" className="h-full w-auto">
            <ellipse cx="17" cy="9" rx="10" ry="3.5" fill="currentColor" fillOpacity="0.68" />
            <path d="M11 12L8 38H26L23 12" fill="currentColor" fillOpacity="0.46" />
            <path d="M11 12L8 38M23 12L26 38M9.5 29H24.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeOpacity="0.78" />
          </svg>
        )
      ) : group === "console" ? (
        variant === 0 ? (
          /* Sideboard + table lamp silhouette (matches reference second line) */
          <svg viewBox="0 0 44 44" fill="none" className="h-full w-auto">
            <path d="M27 5H33L36 13H24L27 5Z" fill="currentColor" fillOpacity="0.72" />
            <path d="M30 13V21" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.78" />
            <rect x="6" y="21" width="32" height="14" rx="1.4" fill="currentColor" fillOpacity="0.62" />
            <path d="M10 35V40M34 35V40" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.78" />
          </svg>
        ) : variant === 1 ? (
          /* Pedestal round dining table silhouette */
          <svg viewBox="0 0 46 40" fill="none" className="h-full w-auto">
            <ellipse cx="23" cy="11" rx="20" ry="4.5" fill="currentColor" fillOpacity="0.68" />
            <path d="M17 15L14 35H32L29 15H17Z" fill="currentColor" fillOpacity="0.52" />
            <rect x="13" y="34" width="20" height="2.4" rx="1" fill="currentColor" fillOpacity="0.82" />
          </svg>
        ) : (
          /* Open modular shelving unit silhouette */
          <svg viewBox="0 0 44 42" fill="none" className="h-full w-auto">
            <path d="M6 10H38M6 20H38M6 30H38M10 6V37M22 6V37M34 6V37" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.72" />
            <rect x="13" y="13" width="6" height="6" rx="1" fill="currentColor" fillOpacity="0.58" />
            <circle cx="28" cy="26" r="3.2" fill="currentColor" fillOpacity="0.58" />
          </svg>
        )
      ) : variant === 0 ? (
        /* Tapered architectural bench / storage stool (matches reference fourth line) */
        <svg viewBox="0 0 48 34" fill="none" className="h-full w-auto">
          <path d="M8 7H40L44 27H36L34 22H14L12 27H4L8 7Z" fill="currentColor" fillOpacity="0.62" />
          <path d="M8 11H40" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.35" />
        </svg>
      ) : variant === 1 ? (
        /* Tailored gallery bench on slim legs */
        <svg viewBox="0 0 48 34" fill="none" className="h-full w-auto">
          <rect x="4" y="9" width="40" height="8" rx="3" fill="currentColor" fillOpacity="0.68" />
          <path d="M7 17L5 30M41 17L43 30M7 19H41" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.76" />
        </svg>
      ) : (
        /* Low marble kitchen island silhouette */
        <svg viewBox="0 0 48 36" fill="none" className="h-full w-auto">
          <rect x="4" y="13" width="40" height="3" rx="0.8" fill="currentColor" fillOpacity="0.82" />
          <rect x="6" y="16" width="36" height="14" rx="1" fill="currentColor" fillOpacity="0.56" />
          <path d="M24 13V8C24 6.3 25.3 5 27 5C28.4 5 29.5 6 29.5 7.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeOpacity="0.76" />
        </svg>
      )}
    </span>
  );
}

function renderTokenWord(token: Extract<StatementToken, { kind: "word" }>) {
  if (!token.elongatedO) return token.text;
  const oIdx = token.text.indexOf("O");
  if (oIdx < 0) return token.text;
  return (
    <>
      {token.text.slice(0, oIdx)}
      <ElongatedO label="o" strokeWidth={4.1} />
      {token.text.slice(oIdx + 1)}
    </>
  );
}

/**
 * Editorial below-the-fold home sections:
 * 1. Full-viewport sticky scroll-illuminated Editorial Statement (Cormorant Garamond serif +
 *    transparent cycling architectural furniture silhouettes + stretched O's) followed by
 *    a smooth fade-up of the 5-item hairline Furniture Category Showcase Strip.
 * 2. The Lookbook (full-height Bento infinite horizontal marquee + Designer's Eye modal).
 * 3. Iconic Photographic "ABOUT AURÉVE" Editorial Spread fusing the monumental masthead,
 *    vertical outlined spine, and rich photography with the 01–04 commission deliverables.
 */
export function HomeAnimatedSections() {
  const { isReduced } = useMotionLevel();
  const scrollStageRef = useRef<HTMLElement>(null);
  const statementGroupRef = useRef<HTMLDivElement>(null);
  const stripGroupRef = useRef<HTMLDivElement>(null);
  const tokenRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // 60fps direct-DOM scroll-linked word hue sweep + post-sweep furniture strip fade-up
  useEffect(() => {
    const stage = scrollStageRef.current;
    if (!stage) return;

    const total = STATEMENT_TOKENS.length;

    const applyProgress = (progress: number) => {
      // Sweep text hue illumination across progress 0.0 -> 0.72 (natural ~5–7s deliberate scroll)
      const sweepP = clamp01(progress / 0.72);
      const activeCursor = sweepP * (total + 1.5);

      for (let i = 0; i < total; i += 1) {
        const el = tokenRefs.current[i];
        if (!el) continue;
        const local = clamp01((activeCursor - i) / 1.8);
        // Smooth opacity & warm gold -> full ink hue shift
        const opacity = 0.2 + local * 0.8;
        el.style.opacity = opacity.toFixed(3);
        if (local > 0.08 && local < 0.85) {
          el.style.color = "var(--text-accent)";
        } else {
          el.style.color = "";
        }
      }

      // Start statement dead-center vertically while strip is hidden, then glide smoothly upward as the 5-card glass strip rises into view
      const stripP = clamp01((progress - 0.68) / 0.26);
      const easedStrip = stripP * stripP * (3 - 2 * stripP);

      if (statementGroupRef.current && stripGroupRef.current) {
        const stripH = stripGroupRef.current.offsetHeight || 220;
        const centerOffsetY = (1 - easedStrip) * (stripH * 0.52);
        statementGroupRef.current.style.transform = `translate3d(0, ${centerOffsetY.toFixed(1)}px, 0)`;
      }

      if (stripGroupRef.current) {
        const enterY = (1 - easedStrip) * 44;
        stripGroupRef.current.style.opacity = easedStrip.toFixed(3);
        stripGroupRef.current.style.transform = `translate3d(0, ${enterY.toFixed(1)}px, 0)`;
        stripGroupRef.current.style.pointerEvents = easedStrip > 0.35 ? "auto" : "none";
      }
    };

    if (isReduced) {
      applyProgress(1);
      return;
    }

    let rafId = 0;
    const sync = () => {
      rafId = 0;
      const rect = stage.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const progress = clamp01(-rect.top / scrollable);
      applyProgress(progress);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isReduced]);

  return (
    <LazyMotion features={domAnimation}>
      {/* Part 1: Full-Viewport Scroll-Scrubbed Editorial Statement + Post-Sweep Furniture Strip */}
      <section
        ref={scrollStageRef}
        id="how-it-works"
        aria-labelledby="studio-statement-heading"
        className={`relative bg-[var(--surface-page)] text-[var(--text-primary)] ${
          isReduced ? "py-20" : "h-[255svh] sm:h-[285svh]"
        }`}
      >
        <div
          className={`${
            isReduced ? "" : "sticky top-0 h-[100svh]"
          } flex w-full flex-col justify-center overflow-hidden px-5 pt-16 pb-6 sm:px-8 sm:pt-20 sm:pb-8`}
        >
          <div className="mx-auto flex w-full max-w-[1380px] flex-col items-center">
            {/* Centered Luxury Serif Statement (max-w-4xl) with transparent cycling furniture silhouettes & stretched O's */}
            <div
              ref={statementGroupRef}
              className="mx-auto max-w-4xl text-center will-change-transform"
            >
              <p className="font-display text-sm tracking-[0.06em] italic text-[var(--text-muted)] sm:text-[15.5px]">
                What We Do &amp; About Us
              </p>

              <h2
                id="studio-statement-heading"
                className="font-display mt-5 text-[clamp(1.65rem,4.1vw,3.35rem)] leading-[1.22] font-medium tracking-[0.012em] uppercase text-[var(--text-primary)] sm:mt-6"
              >
                {STATEMENT_TOKENS.map((token, idx) => (
                  <span
                    key={`${token.kind}-${idx}`}
                    ref={(el) => {
                      tokenRefs.current[idx] = el;
                    }}
                    style={{ opacity: isReduced ? 1 : 0.2 }}
                    className="inline transition-colors duration-200"
                  >
                    {token.kind === "glyph" ? (
                      <CyclingFurnitureSilhouette group={token.group} isReduced={isReduced} />
                    ) : (
                      renderTokenWord(token)
                    )}{" "}
                  </span>
                ))}
              </h2>
            </div>

            {/* 5-Piece Liquid-Glass Edge Furniture Showcase Strip — fades & rises in after statement hue sweep */}
            <div
              ref={stripGroupRef}
              style={
                isReduced
                  ? undefined
                  : { opacity: 0, transform: "translate3d(0, 44px, 0)", pointerEvents: "none" }
              }
              className="mt-7 w-full will-change-transform sm:mt-10"
            >
              <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pt-1 pb-4 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0 lg:pt-1 lg:pb-4">
                {FURNITURE_SHOWCASE.map((item) => (
                  <div
                    key={item.index}
                    className="w-[58vw] max-w-[215px] shrink-0 snap-start lg:w-auto lg:max-w-none"
                  >
                    <Link
                      href={item.href}
                      className="glass-rim-card group relative flex h-full flex-col justify-between overflow-hidden rounded-[20px] p-3.5 sm:p-4"
                    >
                      <div className="flex items-center justify-end">
                        <span className="font-mono text-[10.5px] tracking-[0.14em] tabular-nums text-[var(--text-muted)] transition-colors duration-300 group-hover:text-[var(--text-accent)]">
                          {item.index}
                        </span>
                      </div>

                      <div className="relative my-3 flex aspect-[16/10] w-full items-center justify-center overflow-hidden sm:my-4">
                        <img
                          src={item.imageSrc}
                          alt={item.imageAlt}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.22)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.06]"
                        />
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
                        <span className="font-mono text-[10.5px] font-medium tracking-[0.16em] uppercase text-[var(--text-primary)]">
                          {item.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className="font-mono text-xs text-[var(--text-muted)] transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text-accent)]"
                        >
                          ↗
                        </span>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural breathing space between the furniture showcase strip and The Lookbook */}
      <div
        aria-hidden="true"
        className="bg-[var(--surface-page)] px-5 py-10 sm:px-8 sm:py-16"
      >
        <div className="mx-auto h-px max-w-[1380px] bg-[var(--border-subtle)]" />
      </div>

      {/* Part 2: The Lookbook — Concept Studies Infinite Bento + Designer's Eye Inspection */}
      <LookbookSection />

      {/* Part 3: Iconic Photographic "ABOUT AURÉVE" Spread — The Atelier Philosophy + 01–04 Deliverables */}
      <section
        id="atelier"
        aria-labelledby="about-aureve-heading"
        className="overflow-x-clip bg-[var(--surface-page)] px-5 pt-12 pb-24 text-[var(--text-primary)] sm:px-8 sm:pt-16 sm:pb-28"
      >
        <div className="mx-auto max-w-[1280px]">
          <m.div
            initial={isReduced ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.8, ease: EDITORIAL_EASE }}
            style={{ transformOrigin: "left center" }}
            className="mb-10 h-px w-full bg-[var(--border-subtle)] md:mb-12"
            aria-hidden="true"
          />

          {/* Monumental Right-Aligned ABOUT AURÉVE Editorial Masthead */}
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12 md:gap-4">
            <m.p
              initial={isReduced ? false : { opacity: 0, x: -22 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: isReduced ? 0 : 0.6, ease: EDITORIAL_EASE }}
              className="font-mono text-[10.5px] leading-[1.55] tracking-[0.18em] uppercase text-[var(--text-accent)] md:col-span-3 md:self-start md:pt-2"
            >
              THE ATELIER —
              <br />
              PHILOSOPHY &amp;
              <br />
              COMMISSION
            </m.p>

            <div className="overflow-hidden pt-5 pb-2 -mt-5 -mb-2 md:col-span-9">
              <m.h2
                id="about-aureve-heading"
                initial={isReduced ? false : { opacity: 0, y: "55%" }}
                whileInView={{ opacity: 1, y: "0%" }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: isReduced ? 0 : 0.72, delay: 0.08, ease: EDITORIAL_EASE }}
                className="font-display text-right text-[clamp(2.4rem,8.4vw,6.8rem)] leading-[1.02] font-normal tracking-[-0.025em] whitespace-nowrap uppercase"
              >
                <span className="text-[var(--text-primary)]">ABOUT </span>
                <span className="text-[#5C3B28] [[data-appearance=burgundy]_&]:text-[var(--gold-300)]">
                  AURÉVE
                </span>
              </m.h2>
            </div>
          </div>

          {/* Quiet House Philosophy Band (Spaces Shaped by Identity, Not Templates) */}
          <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-8 md:mt-12 md:grid-cols-12 md:items-end">
            <div className="md:col-span-6">
              <h3 className="font-display text-[clamp(1.75rem,3vw,2.65rem)] leading-[1.08] font-normal tracking-[-0.015em] text-[var(--text-primary)]">
                Spaces Shaped by Identity, Not Templates.
              </h3>
            </div>
            <div className="md:col-span-6 md:pl-8">
              <p className="max-w-[54ch] text-[14.5px] leading-[1.7] text-[var(--text-secondary)]">
                Grounded in formal interior design academy training, Auréve Studio composes
                personality-driven environments inspired by film, music, sport, anime, and
                architectural heritage—never generic beige formulas.
              </p>
              <p className="font-display mt-3 text-sm italic text-[var(--text-muted)]">
                Auréve Studio — Bespoke Spatial Direction
              </p>
            </div>
          </div>

          {/* Mobile (< md): Horizontal Photographic Editorial Spread (01–04 Deliverables) */}
          <div className="mt-10 md:hidden">
            <div className="mb-4 flex items-center justify-between border-y border-[var(--text-primary)]/20 py-2.5">
              <span
                className="font-display text-lg font-semibold tracking-[0.22em] uppercase text-[var(--text-primary)]"
                style={{
                  WebkitTextFillColor: "transparent",
                  WebkitTextStroke: "0.85px currentColor",
                  opacity: 0.65,
                }}
              >
                AURÉVE · STUDIO
              </span>
              <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
                What You Walk Away With · 01—04 →
              </span>
            </div>

            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3">
              {ATELIER_DELIVERABLES.map((item, idx) => (
                <m.article
                  key={item.index}
                  initial={isReduced ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{
                    duration: isReduced ? 0 : 0.58,
                    delay: isReduced ? 0 : idx * 0.06,
                    ease: EDITORIAL_EASE,
                  }}
                  className="flex w-[84vw] max-w-[332px] shrink-0 snap-center flex-col border border-[var(--border-subtle)] bg-[var(--surface-page)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2">
                    <span className="font-mono text-[10px] tracking-[0.18em] uppercase tabular-nums text-[var(--text-accent)]">
                      {item.index} / 04
                    </span>
                    <span className="h-px w-6 bg-[var(--border-strong)]" aria-hidden="true" />
                  </div>

                  <Link
                    href={item.href}
                    className="group relative block aspect-[16/10] w-full overflow-hidden bg-[var(--surface-media)]"
                  >
                    <img
                      src={item.imageSrc}
                      alt={item.imageAlt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h4 className="font-display text-xl leading-snug font-normal text-[var(--text-primary)]">
                        {item.heading}
                      </h4>
                      <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.14em] uppercase text-[var(--text-accent)]"
                      >
                        <span>{item.ctaLabel}</span>
                      </Link>
                    </div>
                  </div>
                </m.article>
              ))}
            </div>
          </div>

          {/* Desktop (md+): Iconic Architectural Hairline Frame + Vertical Outlined Serif Spine + 4 Photographic Commission Rows */}
          <div className="relative mt-14 hidden md:block">
            <m.div
              aria-hidden="true"
              initial={isReduced ? false : { scaleY: 0, opacity: 0 }}
              whileInView={{ scaleY: 1, opacity: 1 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: isReduced ? 0 : 0.9, ease: EDITORIAL_EASE }}
              style={{ transformOrigin: "top left" }}
              className="pointer-events-none absolute top-0 bottom-0 left-0 w-[43%] border-t border-r border-b border-[var(--text-primary)]/24"
            />

            <div className="grid grid-cols-12 gap-0 py-10">
              <m.div
                aria-hidden="true"
                initial={isReduced ? false : { opacity: 0, y: 34 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: isReduced ? 0 : 0.85, delay: 0.14, ease: EDITORIAL_EASE }}
                className="relative col-span-2 flex items-center justify-center select-none"
              >
                <span
                  className="font-display text-[clamp(4.4rem,6.4vw,6.1rem)] leading-none font-semibold tracking-[0.22em] whitespace-nowrap uppercase text-[var(--text-primary)]"
                  style={{
                    writingMode: "vertical-rl",
                    transform: "rotate(180deg)",
                    WebkitTextFillColor: "transparent",
                    WebkitTextStroke: "1.15px currentColor",
                    opacity: 0.42,
                  }}
                >
                  AURÉVE · STUDIO
                </span>
              </m.div>

              <div className="col-span-10 space-y-14">
                <p className="font-mono text-[10.5px] tracking-[0.22em] uppercase text-[var(--text-accent)]">
                  THE COMMISSION — WHAT YOU WALK AWAY WITH
                </p>

                {ATELIER_DELIVERABLES.map((item, idx) => (
                  <div
                    key={item.index}
                    className="grid grid-cols-10 items-center gap-12"
                  >
                    <m.div
                      initial={isReduced ? false : { opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: isReduced ? 0 : 0.72, delay: idx * 0.04, ease: EDITORIAL_EASE }}
                      className="relative z-10 col-span-5"
                    >
                      <Link
                        href={item.href}
                        className="group block aspect-[16/10] w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-media)]"
                      >
                        <img
                          src={item.imageSrc}
                          alt={item.imageAlt}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.03]"
                        />
                      </Link>
                    </m.div>

                    <m.div
                      initial={isReduced ? false : { opacity: 0, x: 22 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{
                        duration: isReduced ? 0 : 0.68,
                        delay: isReduced ? 0 : 0.08,
                        ease: EDITORIAL_EASE,
                      }}
                      className="col-span-5 flex flex-col justify-center pr-4"
                    >
                      <span className="font-mono text-xs tracking-[0.2em] tabular-nums text-[var(--text-accent)]">
                        {item.index}
                      </span>

                      <div className="mt-2.5 flex items-center justify-between gap-4">
                        <h4 className="font-display text-[1.55rem] leading-snug font-normal tracking-[-0.01em] text-[var(--text-primary)]">
                          {item.heading}
                        </h4>
                        <span
                          aria-hidden="true"
                          className="h-px w-6 shrink-0 bg-[var(--border-strong)]"
                        />
                      </div>

                      <p className="mt-3 max-w-[40ch] text-[14px] leading-[1.66] text-[var(--text-secondary)]">
                        {item.description}
                      </p>

                      <div className="mt-4">
                        <Link
                          href={item.href}
                          className="inline-flex items-center gap-1.5 border-b border-transparent pb-0.5 font-mono text-[10.5px] tracking-[0.14em] uppercase text-[var(--text-accent)] transition-colors hover:border-[var(--text-accent)]"
                        >
                          <span>{item.ctaLabel}</span>
                        </Link>
                      </div>
                    </m.div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-8">
            <Link
              href="/aureve"
              className="inline-flex items-center gap-2 border-b border-[var(--border-strong)] pb-1 font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--text-accent)] hover:text-[var(--text-accent)]"
            >
              <span>Read the Auréve Story</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center gap-2.5 border border-[var(--text-primary)] bg-[var(--text-primary)] px-6 py-2.5 font-mono text-[11px] tracking-[0.16em] uppercase text-[var(--surface-page)] transition-colors hover:bg-transparent hover:text-[var(--text-primary)]"
            >
              <span>Book a Private Consultation</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </LazyMotion>
  );
}
