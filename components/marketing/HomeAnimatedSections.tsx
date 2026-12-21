"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LazyMotion, domAnimation, m } from "motion/react";
import { PillButton } from "@/components/ui/PillButton";
import { LookbookSection } from "@/components/marketing/LookbookSection";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type ProcessStep = {
  index: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  tag: string;
  visual: "gallery" | "direction" | "customise" | "home";
};

type StudioHighlight = {
  id: string;
  metric: string;
  heading: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
  ctaLabel: string;
};

const PROCESS_STEPS: readonly ProcessStep[] = [
  {
    index: "01",
    eyebrow: "STEP ONE",
    title: "Walk the Gallery",
    subtitle: "Glide past curated rooms shaped by real interiors.",
    tag: "Curated Rooms",
    visual: "gallery",
  },
  {
    index: "02",
    eyebrow: "STEP TWO",
    title: "Choose Your Direction",
    subtitle: "Start from sports, anime, oak heritage, or calm luxury.",
    tag: "10+ Moods & Themes",
    visual: "direction",
  },
  {
    index: "03",
    eyebrow: "STEP THREE",
    title: "Customise in 3D",
    subtitle: "Swap walls, sofas, lighting, or upload your own art.",
    tag: "Live 3D & Uploads",
    visual: "customise",
  },
  {
    index: "04",
    eyebrow: "STEP FOUR",
    title: "Bring It Home",
    subtitle: "Save your look and book a private studio session.",
    tag: "Private Consultation",
    visual: "home",
  },
];

const STUDIO_HIGHLIGHTS: readonly StudioHighlight[] = [
  {
    id: "collections",
    metric: "10+",
    heading: "CURATED COLLECTIONS",
    description:
      "From oak-filled heritage lounges and Kyoto collector studies to match-day spaces and a blank Bespoke canvas — every direction opens directly in full-scale 3D.",
    imageSrc: "/images/gallery/oak-heritage.jpg",
    imageAlt: "Oak-filled heritage interior direction with slatted panelling and warm plaster",
    href: "/visualise#theme=oak-heritage",
    ctaLabel: "Enter in 3D →",
  },
  {
    id: "pieces",
    metric: "1,164",
    heading: "STUDIO PIECES",
    description:
      "Real-scale furniture, architectural lighting, textiles, and finishes curated for Abuja homes so you can swap, recolour, and arrange every piece before ordering.",
    imageSrc: "/images/gallery/anime-shibuya.jpg",
    imageAlt: "Collector study interior with warm backlit oak shelving and tailored seating",
    href: "/visualise#theme=anime",
    ctaLabel: "Open 3D studio →",
  },
  {
    id: "layouts",
    metric: "6",
    heading: "RESIDENCE LAYOUTS",
    description:
      "Self-Contain, Room & Parlour, 1- to 3-Bed Flats, and Duplexes — complete with synced 2D floor plans, live room dimensions, and bespoke consultation briefs.",
    imageSrc: "/images/gallery/sports-red.jpg",
    imageAlt: "Match-day lounge interior with fluted walnut panelling and deep velvet seating",
    href: "/designs",
    ctaLabel: "Explore all directions →",
  },
];

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;
const VIEWPORT_ONCE = { once: true, amount: 0.22 } as const;

function RadialBadgeIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="h-3.5 w-3.5 text-[var(--text-accent)]"
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.15" strokeOpacity="0.35" />
      <circle cx="8" cy="8" r="2.25" fill="currentColor" />
    </svg>
  );
}

/**
 * Distinct, intuitive miniature choreography inside each How It Works card.
 * Silky editorial eases (never jittery/jagged), honoring prefers-reduced-motion cleanly.
 */
function AnimatedStepVisual({
  kind,
  isReduced,
}: {
  kind: ProcessStep["visual"];
  isReduced: boolean;
}) {
  if (kind === "gallery") {
    return (
      <div
        aria-hidden="true"
        className="relative my-4 flex h-[112px] items-center justify-center"
      >
        <div className="relative h-[98px] w-[212px]">
          <m.div
            initial={isReduced ? false : { opacity: 0, x: 18, rotate: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, x: 0, rotate: -7, scale: 1 }}
            whileHover={isReduced ? undefined : { x: -6, rotate: -10 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.65, delay: 0.14, ease: EDITORIAL_EASE }}
            className="absolute top-2.5 left-1.5 h-[76px] w-[82px] overflow-hidden rounded-xl border-2 border-[var(--surface-card-elevated)] bg-[var(--surface-media)] shadow-[0_10px_22px_rgba(28,18,22,0.13)]"
          >
            <img
              src="/images/gallery/sports-red.jpg"
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </m.div>

          <m.div
            initial={isReduced ? false : { opacity: 0, x: -18, rotate: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, x: 0, rotate: 7, scale: 1 }}
            whileHover={isReduced ? undefined : { x: 6, rotate: 10 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.65, delay: 0.2, ease: EDITORIAL_EASE }}
            className="absolute top-2.5 right-1.5 h-[76px] w-[82px] overflow-hidden rounded-xl border-2 border-[var(--surface-card-elevated)] bg-[var(--surface-media)] shadow-[0_10px_22px_rgba(28,18,22,0.13)]"
          >
            <img
              src="/images/gallery/luxury-velvet.jpg"
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </m.div>

          <m.div
            initial={isReduced ? false : { opacity: 0, y: 12, scale: 0.92 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={isReduced ? undefined : { y: -4, scale: 1.04 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.6, delay: 0.08, ease: EDITORIAL_EASE }}
            className="absolute top-0.5 left-1/2 z-10 h-[86px] w-[94px] -translate-x-1/2 overflow-hidden rounded-xl border-2 border-[var(--surface-card-elevated)] bg-[var(--surface-media)] shadow-[0_12px_26px_rgba(28,18,22,0.16)]"
          >
            <img
              src="/images/gallery/oak-heritage.jpg"
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </m.div>
        </div>
      </div>
    );
  }

  if (kind === "direction") {
    return (
      <div
        aria-hidden="true"
        className="relative my-4 flex h-[112px] items-center justify-center"
      >
        <m.div
          initial={isReduced ? false : { opacity: 0, y: 14, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          whileHover={isReduced ? undefined : { y: -3 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: isReduced ? 0 : 0.55, delay: 0.14, ease: EDITORIAL_EASE }}
          className="relative w-full max-w-[232px]"
        >
          <div className="relative flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card-elevated)] p-2.5 shadow-sm">
            <img
              src="/images/gallery/anime-shibuya.jpg"
              alt=""
              loading="lazy"
              decoding="async"
              className="h-12 w-12 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold leading-tight text-[var(--text-primary)]">
                Anime · Oak · Luxury
              </p>
              <p className="mt-0.5 truncate text-[10px] leading-tight text-[var(--text-muted)]">
                Tailored Finishes
              </p>
              <div className="mt-1.5 flex items-center gap-1.5">
                {["#5E172A", "#C5A059", "#2E3B59"].map((hex, sIdx) => (
                  <m.span
                    key={hex}
                    initial={isReduced ? false : { scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      type: "spring",
                      stiffness: 360,
                      damping: 22,
                      delay: isReduced ? 0 : 0.25 + sIdx * 0.08,
                    }}
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <m.span
              initial={isReduced ? false : { scale: 0, rotate: -35 }}
              whileInView={{ scale: 1, rotate: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{
                type: "spring",
                stiffness: 340,
                damping: 18,
                delay: isReduced ? 0 : 0.42,
              }}
              className="absolute -top-2.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--surface-card)] bg-[#4A0E1E] text-[#FAF9F6] shadow-sm"
            >
              <svg viewBox="0 0 16 16" fill="none" className="h-3 w-3">
                <path
                  d="M3.75 8.25L6.5 11L12.25 5.25"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </m.span>
          </div>
        </m.div>
      </div>
    );
  }

  if (kind === "customise") {
    return (
      <div
        aria-hidden="true"
        className="relative my-4 flex h-[112px] items-center justify-center"
      >
        <m.div
          initial={isReduced ? false : { opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: isReduced ? 0 : 0.6, delay: 0.12, ease: EDITORIAL_EASE }}
          className="relative h-24 w-full overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[#1C1216] shadow-md"
        >
          <m.img
            src="/images/gallery/japandi-washi.jpg"
            alt=""
            loading="lazy"
            decoding="async"
            initial={isReduced ? false : { scale: 1.09 }}
            whileInView={{ scale: 1 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.9, ease: EDITORIAL_EASE }}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1216]/45 via-transparent to-[#1C1216]/20" />

          <m.span
            initial={isReduced ? false : { opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.45, delay: 0.28, ease: EDITORIAL_EASE }}
            className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full border border-white/35 bg-[#1C1216]/55 px-2 py-0.5 text-[9.5px] font-medium tracking-[0.04em] text-[#FAF9F6] backdrop-blur-md"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#E6C282]" />
            Live 3D
          </m.span>

          <m.span
            initial={isReduced ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.45, delay: 0.34, ease: EDITORIAL_EASE }}
            className="absolute bottom-2 left-2 rounded-full border border-white/35 bg-white/85 px-2.5 py-0.5 text-[9.5px] font-medium text-[#1C1216] backdrop-blur-md"
          >
            Swap Finishes &amp; Art
          </m.span>

          <m.span
            animate={isReduced ? undefined : { scale: [1, 1.16, 1], opacity: [0.9, 1, 0.9] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[42%] right-[24%] flex h-6 w-6 items-center justify-center rounded-full border border-[#E6C282] bg-[#C5A059]/20 shadow-[0_0_0_4px_rgba(197,160,89,0.18)]"
          >
            <span className="h-2 w-2 rounded-full bg-[#FAF9F6] ring-2 ring-[#C5A059]" />
          </m.span>
        </m.div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="relative my-4 flex h-[112px] items-center justify-center"
    >
      <m.div
        initial={isReduced ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: isReduced ? 0 : 0.55, delay: 0.14, ease: EDITORIAL_EASE }}
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card-elevated)] p-2 shadow-sm"
      >
        <div className="grid grid-cols-2 gap-1.5">
          <m.div
            initial={isReduced ? false : { opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.5, delay: 0.22, ease: EDITORIAL_EASE }}
            className="h-14 overflow-hidden rounded-lg bg-[var(--surface-media)]"
          >
            <img
              src="/images/gallery/luxury-velvet.jpg"
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </m.div>
          <m.div
            initial={isReduced ? false : { opacity: 0, x: 8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.5, delay: 0.28, ease: EDITORIAL_EASE }}
            className="h-14 overflow-hidden rounded-lg bg-[var(--surface-media)]"
          >
            <img
              src="/images/gallery/bespoke-atelier.jpg"
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </m.div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-1.5">
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 text-[9.5px] font-medium text-[var(--chip-text)]">
            42+ Angles
          </span>
          <span className="rounded-full bg-[#4A0E1E] px-2.5 py-0.5 text-[9.5px] font-medium text-[#FAF9F6]">
            Ready For Abuja
          </span>
        </div>
      </m.div>
    </div>
  );
}

/**
 * Choreographed Motion sections for Home:
 * 1. How It Works — silky per-card & inner-element Framer Motion choreography + interactive mobile step deck
 * 2. About Auréve — varied non-repetitive editorial reveals (mask rise, hairline draw, shutter, opposing glide, depth lift)
 */
export function HomeAnimatedSections() {
  const { isReduced } = useMotionLevel();
  const [activeMobileStep, setActiveMobileStep] = useState(0);
  const [showBackToGallery, setShowBackToGallery] = useState(false);
  const mobileDeckRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToGallery(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const jumpToMobileStep = (idx: number) => {
    setActiveMobileStep(idx);
    const deck = mobileDeckRef.current;
    const card = deck?.children[idx] as HTMLElement | undefined;
    if (card) {
      card.scrollIntoView({
        behavior: isReduced ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  };

  return (
    <LazyMotion features={domAnimation}>
      {/* Unmistakable quick return from Overview / Lookbook back up into the 3D Gallery */}
      {showBackToGallery ? (
        <button
          type="button"
          onClick={() =>
            window.scrollTo({ top: 0, behavior: isReduced ? "auto" : "smooth" })
          }
          aria-label="Scroll back up to 3D Gallery"
          className="glass-surface fixed right-4 bottom-5 z-30 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[rgb(255_252_247_/_0.88)] px-4 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#2A0C16] shadow-[0_10px_28px_rgba(24,10,15,0.14)] backdrop-blur-md transition-colors hover:bg-[#4A0E1E] hover:text-[#FAF9F6] sm:right-7 sm:bottom-7 [[data-appearance=burgundy]_&]:border-[#E8C98F]/35 [[data-appearance=burgundy]_&]:bg-[rgb(24_5_11_/_0.82)] [[data-appearance=burgundy]_&]:text-[#E8C98F] [[data-appearance=burgundy]_&]:hover:bg-[#E8C98F] [[data-appearance=burgundy]_&]:hover:text-[#16050B]"
        >
          ↑ 3D Gallery
        </button>
      ) : null}

      {/* Part 1: How It Works — Interactive mobile step deck (< md) + choreographed 4-step editorial flow (md+) */}
      <section
        id="how-it-works"
        className="overflow-x-clip bg-[var(--surface-page)] px-5 py-14 text-[var(--text-primary)] sm:px-8 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px]">
          <m.div
            initial={isReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.6, ease: EDITORIAL_EASE }}
            className="flex flex-col items-center text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--chip-bg)] px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(26,18,21,0.04)]">
              <RadialBadgeIcon />
              <span>HOW IT WORKS</span>
            </span>
            <h2 className="font-display mx-auto mt-4 max-w-4xl text-center text-[clamp(1.85rem,3.25vw,2.8rem)] leading-[1.12] tracking-[-0.02em] text-[var(--text-primary)]">
              Experience Your Space In Four Steps
              <br className="hidden sm:block" /> Before A Single Piece Is Ordered.
            </h2>
          </m.div>

          {/* Mobile (< md): Interactive horizontal swipeable editorial step deck with live step switcher */}
          <div className="mt-7 md:hidden">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="How it works steps"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1"
              >
                {PROCESS_STEPS.map((step, idx) => {
                  const active = idx === activeMobileStep;
                  return (
                    <button
                      key={step.index}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => jumpToMobileStep(idx)}
                      className={`relative rounded-full px-3 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                        active ? "text-[#FAF9F6]" : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {active ? (
                        <m.span
                          layoutId="how-step-pill"
                          transition={{ type: "spring", stiffness: 360, damping: 28 }}
                          className="absolute inset-0 rounded-full bg-[#4A0E1E] [[data-appearance=burgundy]_&]:bg-[#E8C98F]"
                        />
                      ) : null}
                      <span
                        className={`relative z-10 ${
                          active ? "[[data-appearance=burgundy]_&]:text-[#16050B]" : ""
                        }`}
                      >
                        {step.index}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[10px] font-medium tracking-[0.16em] uppercase text-[var(--text-muted)]">
                Swipe steps →
              </span>
            </div>

            <div
              ref={mobileDeckRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const cardW = el.clientWidth * 0.84;
                if (cardW > 0) {
                  const idx = Math.max(
                    0,
                    Math.min(PROCESS_STEPS.length - 1, Math.round(el.scrollLeft / cardW)),
                  );
                  if (idx !== activeMobileStep) setActiveMobileStep(idx);
                }
              }}
              className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-3"
            >
              {PROCESS_STEPS.map((step, index) => (
                <m.article
                  key={step.eyebrow}
                  initial={isReduced ? false : { opacity: 0, y: 18, scale: 0.97 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{
                    duration: isReduced ? 0 : 0.55,
                    delay: isReduced ? 0 : index * 0.06,
                    ease: EDITORIAL_EASE,
                  }}
                  className="relative flex min-h-[280px] w-[84vw] max-w-[332px] shrink-0 snap-center flex-col justify-between rounded-[26px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 shadow-[0_12px_30px_-20px_rgba(42,12,22,0.16)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        {step.eyebrow}
                      </p>
                      <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-accent)]">
                        {step.index} / 04
                      </span>
                    </div>
                    <h3 className="font-display mt-1.5 text-[22px] leading-tight text-[var(--text-primary)]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {step.subtitle}
                    </p>
                  </div>

                  <AnimatedStepVisual kind={step.visual} isReduced={isReduced} />

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex w-fit items-center rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--chip-text)]">
                      {step.tag}
                    </span>
                    {index < PROCESS_STEPS.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => jumpToMobileStep(index + 1)}
                        className="text-[11px] font-medium text-[var(--text-accent)]"
                      >
                        Next →
                      </button>
                    ) : null}
                  </div>
                </m.article>
              ))}
            </div>
          </div>

          {/* Tablet / Desktop (md+): 4-step editorial grid with distinct smooth reveals & hover lift */}
          <div className="mt-8 hidden grid-cols-2 gap-4 md:grid lg:grid-cols-4">
            {PROCESS_STEPS.map((step, index) => {
              const cardInitial = isReduced
                ? false
                : index === 0
                  ? { opacity: 0, y: 24 }
                  : index === 1
                    ? { opacity: 0, x: -16, y: 14 }
                    : index === 2
                      ? { opacity: 0, scale: 0.95, y: 16 }
                      : { opacity: 0, x: 16, y: 20 };

              return (
                <m.div
                  key={step.eyebrow}
                  initial={cardInitial}
                  whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  whileHover={isReduced ? undefined : { y: -4 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{
                    duration: isReduced ? 0 : 0.62,
                    delay: isReduced ? 0 : index * 0.09,
                    ease: EDITORIAL_EASE,
                  }}
                  className="relative flex min-h-[276px] flex-col justify-between rounded-[28px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 shadow-[0_10px_28px_-22px_rgba(42,12,22,0.16)] transition-colors hover:border-[var(--border-strong)] sm:p-6"
                >
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      {step.eyebrow}
                    </p>
                    <h3 className="font-display mt-1.5 text-[22px] leading-tight text-[var(--text-primary)]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {step.subtitle}
                    </p>
                  </div>

                  <AnimatedStepVisual kind={step.visual} isReduced={isReduced} />

                  <span className="inline-flex w-fit items-center rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-4 py-1.5 text-xs font-medium text-[var(--chip-text)] shadow-[0_2px_10px_rgba(28,18,22,0.05)]">
                    {step.tag}
                  </span>

                  {index < PROCESS_STEPS.length - 1 ? (
                    <m.div
                      aria-hidden="true"
                      initial={isReduced ? false : { opacity: 0, scale: 0.6 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 22,
                        delay: isReduced ? 0 : 0.25 + index * 0.1,
                      }}
                      className="pointer-events-none absolute -right-6 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] shadow-[0_4px_14px_rgba(28,18,22,0.08)] lg:flex"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4A0E1E] text-[#FAF9F6]">
                        <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                          <path
                            d="M3.5 8H12.5M12.5 8L8.75 4.25M12.5 8L8.75 11.75"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </m.div>
                  ) : null}
                </m.div>
              );
            })}
          </div>

          <m.div
            initial={isReduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.5, delay: 0.18, ease: EDITORIAL_EASE }}
            className="mt-7 flex flex-wrap items-center justify-center gap-3"
          >
            <PillButton href="/visualise" variant="primary">
              Enter the 3D Room
            </PillButton>
            <PillButton href="/contact" variant="secondary-light">
              Book a Consultation
            </PillButton>
          </m.div>
        </div>
      </section>

      {/* Infinite Full-Height Horizontal Spatial Lookbook */}
      <LookbookSection />

      {/* Part 2: About Auréve — Varied architectural Framer Motion choreography */}
      <section
        aria-labelledby="about-aureve-heading"
        className="overflow-x-clip bg-[var(--surface-page)] px-5 pt-10 pb-20 text-[var(--text-primary)] sm:px-8 sm:pt-14 sm:pb-24"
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

          {/* Top Editorial Header: Horizontal-glide eyebrow + vertical-mask rising headline */}
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12 md:gap-4">
            <m.p
              initial={isReduced ? false : { opacity: 0, x: -22 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: isReduced ? 0 : 0.6, ease: EDITORIAL_EASE }}
              className="text-[11px] leading-[1.45] font-medium tracking-[0.14em] uppercase text-[var(--text-secondary)] md:col-span-2 md:self-start md:pt-2"
            >
              LEARN MORE
              <br />
              ABOUT THE
              <br />
              STUDIO
            </m.p>

            <div className="overflow-hidden pt-5 pb-2 -mt-5 -mb-2 md:col-span-10">
              <m.h2
                id="about-aureve-heading"
                initial={isReduced ? false : { opacity: 0, y: "55%" }}
                whileInView={{ opacity: 1, y: "0%" }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: isReduced ? 0 : 0.72, delay: 0.08, ease: EDITORIAL_EASE }}
                className="text-right text-[clamp(2.3rem,8.4vw,6.8rem)] leading-[1.06] font-normal tracking-[-0.03em] whitespace-nowrap uppercase"
              >
                <span className="text-[var(--text-primary)]">ABOUT </span>
                <span className="text-[#5C3B28] [[data-appearance=burgundy]_&]:text-[var(--gold-300)]">
                  AURÉVE
                </span>
              </m.h2>
            </div>
          </div>

          {/* Mobile (< md): Horizontal editorial snap-scroll spread */}
          <div className="mt-8 md:hidden">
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
              <span className="text-[10px] font-medium tracking-[0.16em] uppercase text-[var(--text-muted)]">
                Swipe 01—03 →
              </span>
            </div>

            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3">
              {STUDIO_HIGHLIGHTS.map((item, idx) => (
                <m.article
                  key={item.id}
                  initial={isReduced ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{
                    duration: isReduced ? 0 : 0.58,
                    delay: isReduced ? 0 : idx * 0.08,
                    ease: EDITORIAL_EASE,
                  }}
                  className="flex w-[84vw] max-w-[332px] shrink-0 snap-center flex-col border border-[var(--text-primary)]/18 bg-[var(--surface-card)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2">
                    <span className="text-[10px] font-medium tracking-[0.18em] uppercase tabular-nums text-[var(--text-muted)]">
                      0{idx + 1} / 0{STUDIO_HIGHLIGHTS.length}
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
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[2rem] leading-none font-medium tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
                          {item.metric}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-px w-5 shrink-0 bg-[var(--border-strong)]"
                        />
                      </div>

                      <h3 className="mt-2 text-sm leading-snug font-medium tracking-[0.06em] uppercase text-[var(--text-primary)]">
                        {item.heading}
                      </h3>

                      <p className="mt-2 text-[12.5px] leading-[1.55] text-[var(--text-secondary)]">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--text-accent)]"
                      >
                        <span>{item.ctaLabel}</span>
                      </Link>
                    </div>
                  </div>
                </m.article>
              ))}
            </div>
          </div>

          {/* Desktop (md+): Architectural Hairline Frame + Vertical Outlined Serif Mark + 3 Varied Split Rows */}
          <div className="relative mt-16 hidden md:block">
            <m.div
              aria-hidden="true"
              initial={isReduced ? false : { scaleY: 0, opacity: 0 }}
              whileInView={{ scaleY: 1, opacity: 1 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: isReduced ? 0 : 0.9, ease: EDITORIAL_EASE }}
              style={{ transformOrigin: "top left" }}
              className="pointer-events-none absolute top-0 bottom-0 left-0 w-[43%] border-t border-r border-b border-[var(--text-primary)]/28"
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
                    opacity: 0.44,
                  }}
                >
                  AURÉVE · STUDIO
                </span>
              </m.div>

              {/* Stacked Editorial Rows — each row uses a distinct architectural transition */}
              <div className="col-span-10 space-y-14">
                {STUDIO_HIGHLIGHTS.map((item, idx) => {
                  const photoMotion = isReduced
                    ? {}
                    : idx === 0
                      ? {
                          initial: { opacity: 0, clipPath: "inset(0% 0% 18% 0%)" },
                          whileInView: { opacity: 1, clipPath: "inset(0% 0% 0% 0%)" },
                        }
                      : idx === 1
                        ? {
                            initial: { opacity: 0, x: -30 },
                            whileInView: { opacity: 1, x: 0 },
                          }
                        : {
                            initial: { opacity: 0, y: 28, scale: 0.96 },
                            whileInView: { opacity: 1, y: 0, scale: 1 },
                          };

                  const copyMotion = isReduced
                    ? {}
                    : idx === 0
                      ? {
                          initial: { opacity: 0, y: 24 },
                          whileInView: { opacity: 1, y: 0 },
                        }
                      : idx === 1
                        ? {
                            initial: { opacity: 0, x: 30 },
                            whileInView: { opacity: 1, x: 0 },
                          }
                        : {
                            initial: { opacity: 0, y: 20, x: 14 },
                            whileInView: { opacity: 1, y: 0, x: 0 },
                          };

                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-10 items-center gap-12"
                    >
                      <m.div
                        {...photoMotion}
                        viewport={VIEWPORT_ONCE}
                        transition={{ duration: isReduced ? 0 : 0.72, ease: EDITORIAL_EASE }}
                        className="relative z-10 col-span-5"
                      >
                        <Link
                          href={item.href}
                          className="group block aspect-[16/10] w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-media)] shadow-[0_14px_34px_rgba(28,18,22,0.08)]"
                        >
                          <m.img
                            src={item.imageSrc}
                            alt={item.imageAlt}
                            loading="lazy"
                            decoding="async"
                            initial={isReduced ? false : { scale: 1.07 }}
                            whileInView={{ scale: 1 }}
                            viewport={VIEWPORT_ONCE}
                            transition={{ duration: isReduced ? 0 : 0.95, ease: EDITORIAL_EASE }}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </Link>
                      </m.div>

                      <m.div
                        {...copyMotion}
                        viewport={VIEWPORT_ONCE}
                        transition={{
                          duration: isReduced ? 0 : 0.68,
                          delay: isReduced ? 0 : 0.1,
                          ease: EDITORIAL_EASE,
                        }}
                        className="col-span-5 flex flex-col justify-center pr-4"
                      >
                        <span className="text-[clamp(2.5rem,4.4vw,3.5rem)] leading-none font-medium tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
                          {item.metric}
                        </span>

                        <div className="mt-2.5 flex items-center justify-between gap-4">
                          <h3 className="text-[1.3rem] leading-snug font-normal tracking-[0.04em] uppercase text-[var(--text-primary)]">
                            {item.heading}
                          </h3>
                          <m.span
                            aria-hidden="true"
                            initial={isReduced ? false : { scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={VIEWPORT_ONCE}
                            transition={{
                              duration: isReduced ? 0 : 0.5,
                              delay: isReduced ? 0 : 0.24,
                              ease: EDITORIAL_EASE,
                            }}
                            style={{ transformOrigin: "left center" }}
                            className="h-px w-6 shrink-0 bg-[var(--border-strong)]"
                          />
                        </div>

                        <p className="mt-3.5 max-w-[38ch] text-[13.5px] leading-[1.6] text-[var(--text-secondary)]">
                          {item.description}
                        </p>

                        <div className="mt-4">
                          <Link
                            href={item.href}
                            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] uppercase text-[var(--text-accent)] transition-opacity hover:opacity-75"
                          >
                            <span>{item.ctaLabel}</span>
                          </Link>
                        </div>
                      </m.div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <m.div
            initial={isReduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: isReduced ? 0 : 0.5, delay: 0.12, ease: EDITORIAL_EASE }}
            className="mt-10 flex justify-center md:mt-14 md:justify-end"
          >
            <PillButton href="/aureve" variant="secondary-light">
              Read the Auréve Story →
            </PillButton>
          </m.div>
        </div>
      </section>
    </LazyMotion>
  );
}
