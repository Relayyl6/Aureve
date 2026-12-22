"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { lazy, Suspense, useEffect, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { AppearanceToggle } from "@/components/layout/AppearanceToggle";
import { countDesignItems, useActiveDesignState, useAppearanceMode } from "@/lib/design-session";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";

const loadCommandPalette = () =>
  import("@/components/layout/CommandPalette").then((m) => ({ default: m.CommandPalette }));

const CommandPalette = lazy(loadCommandPalette);

const DesignDrawer = lazy(() =>
  import("@/components/configurator/DesignDrawer").then((m) => ({ default: m.DesignDrawer })),
);

const MobileNavDrawer = lazy(() =>
  import("@/components/layout/MobileNavDrawer").then((m) => ({ default: m.MobileNavDrawer })),
);

const NAV_ITEMS = [
  { label: "Visualise", href: "/visualise" },
  { label: "Design Line", href: "/designs" },
  { label: "Auréve", href: "/aureve" },
  { label: "Contact", href: "/contact" },
] as const;

/**
 * R19 Global Utility Bar Header (INSPIRATION-ANALYSIS.md F35, DESIGN.md §10.3, PAGES.md §1).
 * Includes Search (Ctrl/Cmd K), Appearance toggle, and My design drawer trigger in frosted glass pills.
 * Reduced-motion behaviour: scroll hide/show and mobile menu snap without animation.
 */
export function Header({ surface }: { surface?: "light" | "dark" }) {
  const pathname = usePathname() ?? "/";
  const appearance = useAppearanceMode();
  const resolvedSurface: "light" | "dark" =
    surface ?? (appearance === "burgundy" ? "dark" : "light");
  const isStudio = pathname.startsWith("/visualise");
  const { isReduced } = useMotionLevel();
  const activeState = useActiveDesignState();
  const itemCount = countDesignItems(activeState);

  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);

  const openDrawer = () => {
    if (isStudio && typeof window !== "undefined") {
      window.dispatchEvent(new Event("aureve:open-studio-drawer"));
      return;
    }
    setDrawerMounted(true);
    setDrawerOpen(true);
  };

  useEffect(() => {
    if (isStudio) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      if (Math.abs(currentY - lastY) < 16) return;
      setHidden(currentY > 120 && currentY > lastY);
      lastY = currentY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isStudio]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCommandPalette();
    }, 750);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        void loadCommandPalette();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const isHidden = !isStudio && hidden;
  const isDark = resolvedSurface === "dark";
  const textColor = isDark
    ? "text-[var(--ivory-50)]"
    : "text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[var(--ivory-50)]";
  const glassTone = surface;
  const pillBase =
    "glass-surface glass-surface-interactive pointer-events-auto inline-flex min-h-[40px] shrink-0 items-center rounded-full sm:min-h-[42px]";

  return (
    <>
      <header
        className={`${pathname === "/" || isStudio || pathname.startsWith("/contact") ? "fixed inset-x-0" : "sticky"} pointer-events-none top-0 ${paletteOpen ? "z-[55]" : "z-40"} border-none bg-transparent ${
          isReduced ? "" : "transition-transform duration-300"
        } ${isHidden ? "-translate-y-full" : "translate-y-0"}`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-1 px-2 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-4">
            <Link
              href="/"
              aria-label="Auréve Studio home"
              data-glass-tone={glassTone}
              className={`${pillBase} px-2.5 py-1 sm:px-4 sm:py-1.5`}
            >
              <Wordmark
                surface={resolvedSurface}
                className="[&>span:first-child]:text-[1.04rem] sm:[&>span:first-child]:text-[1.7rem] [&>span:last-child]:mt-0.5 [&>span:last-child]:gap-1 sm:[&>span:last-child]:mt-1 sm:[&>span:last-child]:gap-2"
              />
            </Link>

            <nav
              aria-label="Primary"
              data-glass-tone={glassTone}
              className="glass-surface pointer-events-auto hidden items-center gap-1 rounded-full px-2 py-1 lg:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm tracking-wide transition-colors ${textColor} ${
                      active ? "bg-current/10 font-medium" : "opacity-80 hover:bg-current/5 hover:opacity-100"
                    }`}
                  >
                    {item.label}
                    {active ? (
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-3.5 bottom-1 h-[1.5px] rounded-full ${
                          isDark
                            ? "bg-[var(--gold-400)]"
                            : "bg-[#5A0F24] [[data-appearance=burgundy]_&]:bg-[var(--gold-400)]"
                        }`}
                      />
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right utility rail (R19) — reflective frosted glass pills */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            <button
              type="button"
              data-search-trigger="true"
              aria-expanded={paletteOpen}
              onPointerEnter={() => void loadCommandPalette()}
              onFocus={() => void loadCommandPalette()}
              onClick={() => {
                void loadCommandPalette();
                setPaletteOpen((prev) => !prev);
              }}
              aria-label="Search rooms, items, and materials (Ctrl K)"
              data-glass-tone={glassTone}
              className={`${pillBase} min-w-[40px] justify-center gap-2 px-0 text-xs sm:min-w-0 sm:px-4`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.5" y2="16.5" />
              </svg>
              <span className="hidden opacity-80 sm:inline">Search</span>
              <kbd
                className={`${isStudio ? "hidden xl:inline" : "hidden md:inline"} rounded border border-current/25 px-1.5 py-0.5 text-[10px] opacity-70`}
              >
                Ctrl K
              </kbd>
            </button>

            <AppearanceToggle surface={glassTone} />

            {isStudio ? (
              <Link
                href="/contact"
                data-glass-tone={glassTone}
                className="glass-surface glass-surface-interactive pointer-events-auto hidden min-h-[42px] items-center whitespace-nowrap rounded-full px-3.5 text-xs font-medium md:inline-flex"
              >
                Book a consultation
              </Link>
            ) : null}

            <button
              type="button"
              onClick={openDrawer}
              data-glass-tone={glassTone}
              className={`${pillBase} gap-1 whitespace-nowrap px-2 text-[11px] font-medium sm:gap-2 sm:px-3.5 sm:text-xs`}
            >
              <span>My design</span>
              <span className="tabular-nums opacity-80">· {itemCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              data-glass-tone={glassTone}
              className={`${pillBase} min-w-[40px] justify-center sm:min-w-[42px] lg:hidden`}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="4" y1="8" x2="20" y2="8" />
                <line x1="4" y1="16" x2="20" y2="16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <Suspense fallback={null}>
          <MobileNavDrawer
            onClose={() => setMenuOpen(false)}
            isStudio={isStudio}
            surface={resolvedSurface}
          />
        </Suspense>
      ) : null}

      {paletteOpen ? (
        <Suspense
          fallback={
            <div
              role="dialog"
              aria-label="Loading search"
              className="fixed inset-x-3 top-20 z-[101] mx-auto max-w-[400px] overflow-hidden rounded-[22px] border border-[rgba(255,255,255,0.65)] bg-[rgba(255,255,255,0.92)] p-4 shadow-[0_24px_60px_rgba(32,14,19,0.18)] backdrop-blur-2xl sm:left-auto sm:right-6"
            >
              <div className="flex items-center gap-2.5 border-b border-black/10 pb-3 text-sm opacity-60">
                <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-current/30" />
                <span>Opening search…</span>
              </div>
            </div>
          }
        >
          <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        </Suspense>
      ) : null}
      {drawerMounted || drawerOpen ? (
        <Suspense fallback={null}>
          <DesignDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
