"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useActiveDesignState, useAppearanceMode } from "@/lib/design-session";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";
import { ROOM_TABS, type RoomId } from "@/lib/rooms/room-registry";
import {
  queryCatalogSections,
  resolveEntryHref,
  type SearchEntry,
} from "@/lib/search/catalog-index";
import { searchVaultItemsClient } from "@/lib/scene/vault-client";
import type { VaultCatalogItem } from "@/lib/scene/vault-types";

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
};

const VALID_ROOM_IDS = new Set<string>(ROOM_TABS.map((t) => t.id));

const BROWSE_PILLS = [
  { label: "Sports Lounge", query: "Sports" },
  { label: "Anime Atelier", query: "Anime" },
  { label: "Oak Heritage", query: "Oak Heritage" },
  { label: "Single Bedroom", query: "Bedroom" },
  { label: "Kitchen", query: "Kitchen" },
  { label: "Self-Contain", query: "Self-Contain" },
  { label: "Design Line", href: "/designs" },
  { label: "3D Studio", href: "/visualise" },
] as const;

/**
 * Calm, outline-free command search palette (`Ctrl/Cmd K`) inspired by editorial
 * pill collections (INSPIRATION-ANALYSIS.md F17). Preserves full ARIA listbox & keyboard nav.
 */
export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const appearance = useAppearanceMode();
  const activeDesign = useActiveDesignState();
  const { isReduced } = useMotionLevel();
  const isDark = appearance === "burgundy";

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [vaultMatches, setVaultMatches] = useState<VaultCatalogItem[]>([]);
  const [vaultSearching, setVaultSearching] = useState(false);
  const [anchorRect, setAnchorRect] = useState<{
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!open || typeof document === "undefined") return;
    let rafId = 0;
    const syncRect = () => {
      const btn = document.querySelector<HTMLElement>('[data-search-trigger="true"]');
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      if (r.top < 0) {
        rafId = window.requestAnimationFrame(syncRect);
        return;
      }
      setAnchorRect({
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      });
    };
    syncRect();
    window.addEventListener("resize", syncRect);
    window.addEventListener("scroll", syncRect, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncRect);
      window.removeEventListener("scroll", syncRect);
    };
  }, [open]);

  const activeRoomId = useMemo<RoomId>(
    () =>
      activeDesign?.roomId && VALID_ROOM_IDS.has(activeDesign.roomId)
        ? (activeDesign.roomId as RoomId)
        : "living-01",
    [activeDesign?.roomId],
  );
  const activeThemeId = activeDesign?.themeId ?? "oak-heritage";

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setVaultMatches([]);
      setVaultSearching(false);
      return;
    }

    const controller = new AbortController();
    setVaultSearching(true);
    const timer = setTimeout(() => {
      void searchVaultItemsClient(
        { q: trimmed, themeId: activeThemeId, limit: 10 },
        controller.signal,
      )
        .then((res) => setVaultMatches(res.items))
        .catch(() => {
          if (!controller.signal.aborted) setVaultMatches([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setVaultSearching(false);
        });
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeThemeId, open, query]);

  const flatEntries = useMemo<SearchEntry[]>(() => {
    const sections = queryCatalogSections(query, "All");
    const combined: SearchEntry[] = [];
    for (const sec of sections) {
      for (const entry of sec.entries) {
        combined.push(entry);
        if (combined.length >= 14) break;
      }
      if (combined.length >= 14) break;
    }
    for (const item of vaultMatches) {
      combined.push({
        id: item.id,
        category: "Items",
        label: item.name,
        subtitle: `${item.themeLabel} · ${Math.round(item.dimsM.w * 100)}×${Math.round(item.dimsM.d * 100)} cm archive silhouette`,
        keywords: item.tags.join(" "),
        href: `/visualise?vaultItem=${encodeURIComponent(item.id)}#theme=${encodeURIComponent(item.themeId || activeThemeId)}&room=${encodeURIComponent(activeRoomId)}`,
        themeId: item.themeId,
        roomId: activeRoomId,
      });
    }
    return combined;
  }, [activeRoomId, activeThemeId, query, vaultMatches]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery("");
    setActiveIndex(0);
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const handleClose = useCallback(() => {
    onClose();
    requestAnimationFrame(() => previousFocusRef.current?.focus?.());
  }, [onClose]);

  const handleSelectEntry = useCallback(
    (entry: SearchEntry) => {
      const targetHref = entry.href.includes("vaultItem=")
        ? entry.href
        : resolveEntryHref(entry, activeThemeId, activeRoomId);
      handleClose();
      router.push(targetHref);
    },
    [activeThemeId, activeRoomId, handleClose, router],
  );

  const clampedIndex = flatEntries.length > 0 ? Math.min(activeIndex, flatEntries.length - 1) : 0;

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-palette-index="${clampedIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: "nearest", behavior: "auto" });
  }, [clampedIndex, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (flatEntries.length > 0) {
          setActiveIndex((prev) => (prev + 1) % flatEntries.length);
        }
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (flatEntries.length > 0) {
          setActiveIndex((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
        }
        return;
      }
      if (e.key === "Enter" && flatEntries.length > 0) {
        const chosen = flatEntries[clampedIndex];
        if (chosen) {
          e.preventDefault();
          handleSelectEntry(chosen);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, flatEntries, clampedIndex, handleClose, handleSelectEntry]);

  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(open && isReduced);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setRendered(true);
      setVisible(isReduced);
    } else {
      setVisible(false);
      if (isReduced) {
        setRendered(false);
      }
    }
  }

  useEffect(() => {
    if (open) {
      if (isReduced) return;
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }
    if (!rendered) return;
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, isReduced ? 0 : 210);
    return () => window.clearTimeout(timer);
  }, [isReduced, open, rendered]);

  if (!rendered) return null;

  const isShown = visible;
  const activeDescendantId =
    flatEntries[clampedIndex] ? `palette-opt-${flatEntries[clampedIndex]!.id}` : undefined;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const panelW = typeof window !== "undefined" ? Math.min(480, Math.max(300, vw - 24)) : 460;
  const panelTop = anchorRect ? Math.round(anchorRect.bottom + 10) : 72;
  // Ensure panel spans comfortably past Search trigger edges so both concave shoulder fillets land cleanly on flat top border
  const desiredLeft = anchorRect ? anchorRect.right + 30 - panelW : 0;
  const panelLeft = anchorRect
    ? Math.max(12, Math.min(desiredLeft, vw - panelW - 12))
    : undefined;
  const neckLeft = anchorRect ? anchorRect.left : 0;
  const neckWidth = anchorRect ? anchorRect.width : 0;
  const neckTop = anchorRect ? Math.round(anchorRect.top + anchorRect.height * 0.48) : 0;
  const anchorCenterX = anchorRect
    ? Math.round(anchorRect.left + anchorRect.width / 2)
    : Math.round(vw - 88);
  const anchorCenterY = anchorRect
    ? Math.round(anchorRect.top + anchorRect.height * 0.5)
    : 34;
  // Upper straight neck ends right at panelTop - 13 where the 14px SVG corner fillets take over cleanly
  const collarTop = panelTop - 13;
  const straightNeckHeight = Math.max(2, collarTop - neckTop);
  const hasRightRoom = panelLeft !== undefined && anchorRect ? panelLeft + panelW - anchorRect.right >= 18 : false;
  const hasLeftRoom = panelLeft !== undefined && anchorRect ? anchorRect.left - panelLeft >= 18 : false;
  const stemSurfaceHex = isDark ? "#1C070F" : "#FCF9F3";
  const stemBorderHex = isDark ? "rgba(227, 194, 122, 0.3)" : "#DFD5C6";

  return (
    <div
      aria-hidden={!isShown}
      className={`fixed inset-0 z-[42] ${isShown ? "pointer-events-auto" : "pointer-events-none"}`}
      role="presentation"
    >
      {/* Clear neutral click-outside overlay (never tints the page background pink) */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={`fixed inset-0 z-0 ${
          isDark ? "bg-black/32 backdrop-blur-[2px]" : "bg-black/[0.04] backdrop-blur-[1px]"
        } ${isReduced ? "" : "transition-opacity duration-200 ease-out"} ${
          isShown ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Unified animated rig: panel + concave vector bridge collar stay pixel-locked on both enter and exit */}
      <div
        style={{
          transformOrigin: `${anchorCenterX}px ${anchorCenterY}px`,
          transform: isReduced
            ? undefined
            : isShown
              ? "translate3d(0, 0, 0) scale(1)"
              : "translate3d(0, -10px, 0) scale(0.96)",
          opacity: isShown ? 1 : 0,
          transition: isReduced
            ? "none"
            : isShown
              ? "transform 280ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease-out"
              : "transform 190ms cubic-bezier(0.32, 0, 0.2, 1), opacity 160ms ease-out",
        }}
        className="pointer-events-none fixed inset-0 z-10 will-change-transform"
      >
        {/* Seamless vector-filleted bridge collar descending smoothly from behind the Search pill */}
        {anchorRect && anchorRect.top >= 0 ? (
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10">
            {/* Straight upper bridge with left/right 1px borders ending cleanly at fillet tangent y = collarTop */}
            <div
              style={{
                left: `${neckLeft}px`,
                top: `${neckTop}px`,
                width: `${neckWidth}px`,
                height: `${straightNeckHeight}px`,
                backgroundColor: stemSurfaceHex,
                borderLeft: `1px solid ${stemBorderHex}`,
                borderRight: `1px solid ${stemBorderHex}`,
              }}
              className="pointer-events-none fixed"
            />
            {/* Borderless lower flare collar extending 2px past panelTop to erase panel top border ONLY across the stem opening */}
            <div
              style={{
                left: `${neckLeft}px`,
                top: `${collarTop}px`,
                width: `${neckWidth}px`,
                height: "15px",
                backgroundColor: stemSurfaceHex,
              }}
              className="pointer-events-none fixed"
            >
              {/* Crisp SVG left concave shoulder fillet — tangent to stem left border at y=0 and panel top border at y=13.5 */}
              {hasLeftRoom ? (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  className="absolute top-0 -left-[13px]"
                >
                  <path d="M 13.5 0 A 13.5 13.5 0 0 1 0 13.5 L 0 14 L 14 14 Z" fill={stemSurfaceHex} />
                  <path d="M 13.5 0 A 13.5 13.5 0 0 1 0 13.5" stroke={stemBorderHex} strokeWidth="1" />
                </svg>
              ) : (
                <span
                  style={{ backgroundColor: stemBorderHex }}
                  className="absolute top-0 bottom-[1px] left-0 w-px"
                />
              )}

              {/* Crisp SVG right concave shoulder fillet — tangent to stem right border at y=0 and panel top border at y=13.5 */}
              {hasRightRoom ? (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  className="absolute top-0 -right-[13px]"
                >
                  <path d="M 0.5 0 A 13.5 13.5 0 0 0 14 13.5 L 14 14 L 0 14 Z" fill={stemSurfaceHex} />
                  <path d="M 0.5 0 A 13.5 13.5 0 0 0 14 13.5" stroke={stemBorderHex} strokeWidth="1" />
                </svg>
              ) : (
                <span
                  style={{ backgroundColor: stemBorderHex }}
                  className="absolute top-0 right-0 bottom-[1px] w-px"
                />
              )}
            </div>
          </div>
        ) : null}

        <div
          style={
            anchorRect && panelLeft !== undefined
              ? {
                  position: "fixed",
                  top: `${panelTop}px`,
                  left: `${panelLeft}px`,
                  width: `${panelW}px`,
                }
              : undefined
          }
          className={`pointer-events-none z-0 ${
            anchorRect && panelLeft !== undefined
              ? ""
              : "relative mx-auto flex max-w-[1440px] justify-end px-3 pt-[70px] sm:px-6 lg:px-8"
          }`}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search Auréve Studio"
            className={`pointer-events-auto w-full overflow-hidden rounded-[22px] border ${
              isDark
                ? "border-[#E3C27A]/30 bg-[#1C070F] text-[#FAF9F6] shadow-[0_24px_56px_-16px_rgba(0,0,0,0.75)]"
                : "border-[#DFD5C6] bg-[#FCF9F3] text-[#2A0C16] shadow-[0_22px_52px_-16px_rgba(42,12,22,0.18)]"
            }`}
          >
        {/* Outline-free Search Bar Row */}
        <div
          className={`flex items-center gap-3 border-b px-5 py-4 ${
            isDark ? "border-[#FAF9F6]/12" : "border-[#4A0E1E]/10"
          }`}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            className={isDark ? "shrink-0 text-[#E3C27A]" : "shrink-0 text-[#7A5E35]"}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="20" y1="20" x2="16.5" y2="16.5" />
          </svg>

          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-listbox"
            aria-activedescendant={activeDescendantId}
            aria-autocomplete="list"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search rooms, directions, furniture, or finishes…"
            className="w-full appearance-none border-none bg-transparent text-[15px] outline-none ring-0 focus:border-none focus:outline-none focus:ring-0 placeholder:text-[#8E7D82] [[data-appearance=burgundy]_&]:placeholder:text-[#FAF9F6]/42"
          />

          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] opacity-65 hover:opacity-100"
            >
              Clear
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleClose}
            className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase transition ${
              isDark
                ? "border-[#FAF9F6]/20 text-[#FAF9F6]/70 hover:text-[#FAF9F6]"
                : "border-[#4A0E1E]/18 text-[#5A484E] hover:text-[#2A0C16]"
            }`}
          >
            Esc
          </button>
        </div>

        {/* Calm Collection Pill Shortcuts */}
        <div
          className={`border-b px-5 py-3.5 ${
            isDark ? "border-[#FAF9F6]/10" : "border-[#4A0E1E]/8"
          }`}
        >
          <p
            className={`mb-2.5 font-mono text-[9.5px] tracking-[0.2em] uppercase ${
              isDark ? "text-[#C9A86A]" : "text-[#7A5E35]"
            }`}
          >
            Browse Collections
          </p>
          <div className="flex flex-wrap gap-1.5">
            {BROWSE_PILLS.map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => {
                  if ("href" in pill) {
                    handleClose();
                    router.push(pill.href);
                  } else {
                    setQuery(pill.query);
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  isDark
                    ? "border-[#FAF9F6]/14 bg-[#FAF9F6]/[0.04] text-[#FAF9F6]/85 hover:border-[#E3C27A]/50 hover:bg-[#FAF9F6]/10"
                    : "border-[#4A0E1E]/14 bg-white/80 text-[#3B262C] hover:border-[#4A0E1E]/40 hover:bg-white"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Result Listbox */}
        <div
          ref={listRef}
          id="command-palette-listbox"
          role="listbox"
          aria-label="Search results"
          className="no-scrollbar max-h-[42vh] overflow-y-auto px-3 py-2.5"
        >
          {flatEntries.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm opacity-60">
              {vaultSearching
                ? `Searching Auréve Studio archive for “${query}”…`
                : `No matching spaces or pieces found for “${query}”.`}
            </p>
          ) : (
            <div className="space-y-0.5">
              {flatEntries.map((entry, idx) => {
                const isSelected = idx === clampedIndex;
                return (
                  <button
                    key={entry.id}
                    id={`palette-opt-${entry.id}`}
                    data-palette-index={idx}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelectEntry(entry)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                      isSelected
                        ? isDark
                          ? "bg-[#FAF9F6]/12 text-[#FAF9F6]"
                          : "bg-[#4A0E1E]/8 text-[#2A0C16]"
                        : isDark
                          ? "text-[#FAF9F6]/80 hover:bg-[#FAF9F6]/6"
                          : "text-[#3B262C] hover:bg-[#4A0E1E]/4"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium">{entry.label}</p>
                      <p className="truncate text-[11px] opacity-60">{entry.subtitle}</p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-[9.5px] tracking-[0.14em] uppercase ${
                        isSelected
                          ? isDark
                            ? "text-[#E3C27A]"
                            : "text-[#4A0E1E]"
                          : "opacity-45"
                      }`}
                    >
                      {entry.category} →
                    </span>
                  </button>
                );
              })}
            </div>
            )}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
