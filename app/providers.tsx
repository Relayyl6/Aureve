"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAppearanceMode } from "@/lib/design-session";
import { CalmModeContext } from "@/lib/motion/useMotionLevel";

const CALM_MODE_STORAGE_KEY = "aureve:calm-mode";
const CALM_MODE_EVENT = "aureve:calm-mode-change";

function subscribeCalmMode(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CALM_MODE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CALM_MODE_EVENT, onStoreChange);
  };
}

function getCalmModeSnapshot(): boolean {
  try {
    return window.localStorage.getItem(CALM_MODE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

type LenisLike = {
  raf: (t: number) => void;
  destroy: () => void;
  scrollTo: (target: number, opts?: { immediate?: boolean }) => void;
};
let activeLenis: LenisLike | null = null;

function MarketingLenis({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    // Let touch devices use hardware-native scrolling without a continuous JS RAF loop
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let disposed = false;
    let rafId = 0;

    void import("lenis").then(({ default: Lenis }) => {
      if (disposed) return;
      const lenis = new Lenis({
        lerp: 0.22,
        wheelMultiplier: 1.45,
        touchMultiplier: 1.6,
        smoothWheel: true,
        syncTouch: false,
        respectReducedMotion: true,
      }) as LenisLike;
      activeLenis = lenis;
      const raf = (time: number) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      activeLenis?.destroy();
      activeLenis = null;
    };
  }, [active]);

  return null;
}

/**
 * Root client providers: Calm mode state + lazy Lenis (marketing routes only).
 * Reduced-motion behaviour: disables Lenis smooth scrolling when OS reduced-motion or Calm mode is active.
 */
export function Providers({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const calmMode = useSyncExternalStore(subscribeCalmMode, getCalmModeSnapshot, () => false);
  const appearance = useAppearanceMode();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.appearance = appearance;
    root.dataset.surface = appearance === "burgundy" ? "dark" : "light";
  }, [appearance]);

  useEffect(() => {
    if (pathname !== "/") return;
    if (window.location.hash === "#gallery") {
      activeLenis?.scrollTo(0, { immediate: true });
      window.scrollTo(0, 0);
    }
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element | null)?.closest('a[href="/#gallery"]')) return;
      e.preventDefault();
      activeLenis?.scrollTo(0, { immediate: calmMode });
      window.scrollTo({ top: 0, behavior: calmMode ? "auto" : "smooth" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [calmMode, pathname]);

  const setCalmMode = (value: boolean) => {
    try {
      window.localStorage.setItem(CALM_MODE_STORAGE_KEY, value ? "1" : "0");
      window.dispatchEvent(new Event(CALM_MODE_EVENT));
    } catch {
      // Storage may be blocked in private browsing; ignore gracefully.
    }
  };

  const isConfiguratorRoute =
    pathname.startsWith("/visualise") || pathname.startsWith("/d/") || pathname.startsWith("/admin");

  return (
    <CalmModeContext.Provider value={{ calmMode, setCalmMode }}>
      <MarketingLenis active={!isConfiguratorRoute && !calmMode} />
      {children}
    </CalmModeContext.Provider>
  );
}
