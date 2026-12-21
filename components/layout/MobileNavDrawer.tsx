"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { LazyMotion, domAnimation, m } from "motion/react";
import { Wordmark } from "@/components/brand/Wordmark";
import { useAppearanceMode } from "@/lib/design-session";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

type ScatteredNavItem = {
  index: string;
  label: string;
  href: string;
  hint: string;
  angleDeg: number;
  bandClass: string;
  align: "left" | "right";
  sizeClass: string;
  /** Distinct per-item entry choreography so mobile nav feels bespoke rather than repetitive */
  entry: {
    x: number;
    y: number;
    rotate: number;
    scale: number;
  };
};

const SCATTERED_NAV_ITEMS: readonly ScatteredNavItem[] = [
  {
    index: "01",
    label: "Visualise",
    href: "/visualise",
    hint: "3D room studio",
    angleDeg: -2.2,
    bandClass: "justify-start pl-1 sm:pl-10",
    align: "left",
    sizeClass: "text-[clamp(2.45rem,9.8vw,3.85rem)]",
    entry: { x: -34, y: 10, rotate: -6, scale: 0.96 },
  },
  {
    index: "02",
    label: "Design Line",
    href: "/designs",
    hint: "Saved & curated looks",
    angleDeg: 2.0,
    bandClass: "justify-end pr-2 sm:pr-12",
    align: "right",
    sizeClass: "text-[clamp(2.25rem,8.4vw,3.5rem)]",
    entry: { x: 38, y: -6, rotate: 6, scale: 0.94 },
  },
  {
    index: "03",
    label: "Auréve",
    href: "/aureve",
    hint: "Our Abuja story",
    angleDeg: -1.8,
    bandClass: "justify-start pl-5 sm:pl-24",
    align: "left",
    sizeClass: "text-[clamp(2.4rem,9.2vw,3.75rem)]",
    entry: { x: -24, y: 24, rotate: -4, scale: 0.92 },
  },
  {
    index: "04",
    label: "Contact",
    href: "/contact",
    hint: "Book a consultation",
    angleDeg: 1.6,
    bandClass: "justify-end pr-4 sm:pr-16",
    align: "right",
    sizeClass: "text-[clamp(2.25rem,8.8vw,3.55rem)]",
    entry: { x: 26, y: 20, rotate: 4, scale: 0.95 },
  },
];

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Full-screen scattered editorial mobile navigation drawer (lazy-loaded on menu toggle).
 * Powered by Motion (`LazyMotion` + `domAnimation`) with distinct per-band directional choreography.
 * Reduced-motion behaviour: removes rotations and entry motion while preserving the staggered layout.
 */
export function MobileNavDrawer({
  onClose,
  isStudio = false,
  surface,
}: {
  onClose: () => void;
  isStudio?: boolean;
  surface?: "light" | "dark";
}) {
  const pathname = usePathname() ?? "/";
  const appearance = useAppearanceMode();
  const { isReduced } = useMotionLevel();
  const resolvedSurface: "light" | "dark" =
    surface ?? (appearance === "burgundy" ? "dark" : "light");
  const isDark = resolvedSurface === "dark";

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <m.div
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        data-glass-tone={resolvedSurface}
        initial={isReduced ? false : { opacity: 0, clipPath: "inset(0% 0% 100% 0%)" }}
        animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
        transition={{ duration: isReduced ? 0 : 0.42, ease: EDITORIAL_EASE }}
        className="glass-surface-strong fixed inset-0 z-50 flex h-[100dvh] flex-col justify-between overflow-hidden px-5 py-5 sm:px-10 sm:py-7"
      >
        {/* Subtle breathing ambient depth orbs behind frosted surface */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <m.div
            initial={isReduced ? false : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: isReduced ? 0 : 0.75, ease: EDITORIAL_EASE }}
            className="absolute -top-24 -left-20 h-72 w-72 rounded-full blur-3xl"
            style={{
              background: isDark
                ? "radial-gradient(circle, rgba(122,31,54,0.34) 0%, rgba(42,0,10,0) 70%)"
                : "radial-gradient(circle, rgba(217,165,102,0.22) 0%, rgba(250,247,242,0) 70%)",
            }}
          />
          <m.div
            initial={isReduced ? false : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: isReduced ? 0 : 0.85, delay: 0.1, ease: EDITORIAL_EASE }}
            className="absolute -right-24 bottom-16 h-80 w-80 rounded-full blur-3xl"
            style={{
              background: isDark
                ? "radial-gradient(circle, rgba(217,165,102,0.16) 0%, rgba(20,5,10,0) 72%)"
                : "radial-gradient(circle, rgba(90,15,36,0.11) 0%, rgba(250,247,242,0) 72%)",
            }}
          />
        </div>

        {/* Top editorial bar */}
        <m.div
          initial={isReduced ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: isReduced ? 0 : 0.36, delay: 0.06, ease: EDITORIAL_EASE }}
          className="relative z-10 flex items-center justify-between gap-4"
        >
          <Link
            href="/"
            onClick={onClose}
            aria-label="Auréve Studio home"
            className="inline-flex min-h-[44px] items-center"
          >
            <Wordmark surface={resolvedSurface} />
          </Link>

          <m.button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            data-glass-tone={resolvedSurface}
            whileHover={isReduced ? undefined : { rotate: 90, scale: 1.04 }}
            whileTap={isReduced ? undefined : { scale: 0.92 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="glass-surface glass-surface-interactive inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </m.button>
        </m.div>

        {/* Scattered editorial composition — varied per-item spring choreography */}
        <nav
          aria-label="Mobile navigation"
          className="no-scrollbar relative z-10 flex flex-1 flex-col justify-evenly gap-1 overflow-x-hidden overflow-y-auto py-3"
        >
          {SCATTERED_NAV_ITEMS.map((item, idx) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const isRight = item.align === "right";

            return (
              <m.div
                key={item.href}
                initial={
                  isReduced
                    ? false
                    : {
                        opacity: 0,
                        x: item.entry.x,
                        y: item.entry.y,
                        rotate: item.entry.rotate,
                        scale: item.entry.scale,
                      }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                  y: 0,
                  rotate: isReduced ? 0 : item.angleDeg,
                  scale: 1,
                }}
                whileHover={
                  isReduced
                    ? undefined
                    : {
                        rotate: 0,
                        x: isRight ? -6 : 6,
                        scale: 1.03,
                      }
                }
                whileTap={isReduced ? undefined : { scale: 0.96 }}
                transition={{
                  type: "spring",
                  stiffness: 230,
                  damping: 22,
                  delay: isReduced ? 0 : 0.08 + idx * 0.065,
                }}
                className={`flex w-full items-center ${item.bandClass}`}
              >
                <Link
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`group relative inline-flex min-h-[52px] max-w-full flex-col justify-center px-2 py-1.5 ${
                    isRight ? "items-end text-right" : "items-start text-left"
                  }`}
                >
                  <span className="inline-flex items-baseline gap-2.5">
                    {!isRight ? (
                      <m.span
                        aria-hidden="true"
                        initial={isReduced ? false : { scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 20,
                          delay: isReduced ? 0 : 0.18 + idx * 0.065,
                        }}
                        className={`h-2 w-2 shrink-0 self-center rounded-full ${
                          active
                            ? isDark
                              ? "bg-[var(--gold-300)] shadow-[0_0_12px_rgba(227,194,122,0.75)]"
                              : "bg-[var(--burgundy-800)] ring-2 ring-[var(--gold-400)]/60"
                            : isDark
                              ? "bg-[var(--gold-400)]/45 group-hover:bg-[var(--gold-300)]"
                              : "bg-[var(--gold-400)]/75 group-hover:bg-[var(--burgundy-800)]"
                        }`}
                      />
                    ) : null}

                    <span
                      className={`font-display leading-[0.98] tracking-[-0.02em] ${item.sizeClass} ${
                        active
                          ? isDark
                            ? "italic text-[var(--gold-300)]"
                            : "italic text-[var(--burgundy-800)]"
                          : isDark
                            ? "text-[var(--ivory-50)] group-hover:text-[var(--gold-300)]"
                            : "text-[#2A0C16] group-hover:text-[var(--burgundy-800)]"
                      }`}
                    >
                      {item.label}
                    </span>

                    {isRight ? (
                      <m.span
                        aria-hidden="true"
                        initial={isReduced ? false : { scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 20,
                          delay: isReduced ? 0 : 0.18 + idx * 0.065,
                        }}
                        className={`h-2 w-2 shrink-0 self-center rounded-full ${
                          active
                            ? isDark
                              ? "bg-[var(--gold-300)] shadow-[0_0_12px_rgba(227,194,122,0.75)]"
                              : "bg-[var(--burgundy-800)] ring-2 ring-[var(--gold-400)]/60"
                            : isDark
                              ? "bg-[var(--gold-400)]/45 group-hover:bg-[var(--gold-300)]"
                              : "bg-[var(--gold-400)]/75 group-hover:bg-[var(--burgundy-800)]"
                        }`}
                      />
                    ) : null}
                  </span>

                  <span
                    className={`mt-1 inline-flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.2em] ${
                      isRight ? "flex-row-reverse" : "flex-row"
                    } ${
                      active
                        ? isDark
                          ? "text-[var(--gold-300)]"
                          : "text-[var(--burgundy-800)]"
                        : isDark
                          ? "text-[var(--ivory-50)]/70"
                          : "text-[#6B4E56]"
                    }`}
                  >
                    <span className="tabular-nums opacity-75">{item.index}</span>
                    <m.span
                      aria-hidden="true"
                      initial={isReduced ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: isReduced ? 0 : 0.35,
                        delay: isReduced ? 0 : 0.22 + idx * 0.065,
                        ease: EDITORIAL_EASE,
                      }}
                      style={{ transformOrigin: isRight ? "right center" : "left center" }}
                      className={`h-px w-6 ${
                        active
                          ? isDark
                            ? "bg-[var(--gold-300)]"
                            : "bg-[var(--burgundy-800)]"
                          : isDark
                            ? "bg-[var(--gold-400)]/45"
                            : "bg-[var(--gold-700)]/45"
                      }`}
                    />
                    <span>{item.hint}</span>
                  </span>
                </Link>
              </m.div>
            );
          })}
        </nav>

        {/* Bottom editorial action rail */}
        <m.div
          initial={isReduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: isReduced ? 0 : 0.42, delay: 0.32, ease: EDITORIAL_EASE }}
          className="relative z-10 flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between"
        >
          <Link
            href="/contact"
            onClick={onClose}
            className={`btn-aureve inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium tracking-wide sm:w-auto ${
              isStudio
                ? isDark
                  ? "btn-aureve-gold"
                  : "btn-aureve-primary"
                : isDark
                  ? "btn-aureve-secondary-dark"
                  : "btn-aureve-secondary-light"
            }`}
          >
            Book a consultation
          </Link>
          {!isStudio ? (
            <Link
              href="/visualise"
              onClick={onClose}
              className={`btn-aureve inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium tracking-wide sm:w-auto ${
                isDark ? "btn-aureve-gold" : "btn-aureve-primary"
              }`}
            >
              Visualise your space →
            </Link>
          ) : null}
        </m.div>
      </m.div>
    </LazyMotion>
  );
}
