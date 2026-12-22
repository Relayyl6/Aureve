"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import {
  CATALOG_GROUPS,
  SCENE_CATALOG,
  getCategoryLabel,
  type CatalogEntry,
  type CatalogGroupId,
} from "@/lib/scene/catalog";
import type { SceneCommand } from "@/lib/scene/commands";
import { getGlobalSceneStore } from "@/lib/scene/store";
import { searchVaultItemsClient } from "@/lib/scene/vault-client";
import type { VaultCatalogItem } from "@/lib/scene/vault-types";
import { getStudioGlass } from "./studioGlass";

export type AddObjectSheetProps = {
  open: boolean;
  isDark: boolean;
  readOnly?: boolean;
  mode?: "owner" | "renter";
  onDispatch?: (cmd: SceneCommand) => void;
  onAdded?: (catalogId: string) => void;
  onClose: () => void;
};

function formatDimsCm(dimsM: { w: number; d: number; h: number }): string {
  const w = Math.round(dimsM.w * 100);
  const d = Math.round(dimsM.d * 100);
  const h = Math.round(dimsM.h * 100);
  return `${w} × ${d} × ${h} cm`;
}

/**
 * Floating Add Object browser ("Add" studio action).
 * Filterable by all 8 Auréve catalog groups + live search with one-tap placement.
 */
export function AddObjectSheet({
  open,
  isDark,
  readOnly = false,
  mode = "owner",
  onDispatch,
  onAdded,
  onClose,
}: AddObjectSheetProps) {
  const [selectedGroup, setSelectedGroup] = useState<"all" | CatalogGroupId>("all");
  const [query, setQuery] = useState("");
  const [vaultResults, setVaultResults] = useState<VaultCatalogItem[]>([]);
  const [vaultLoading, setVaultLoading] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  // Debounced SQLite archive vault search (runs only when user queries 2+ characters)
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setVaultResults([]);
      setVaultLoading(false);
      return;
    }

    const controller = new AbortController();
    setVaultLoading(true);
    const timer = setTimeout(() => {
      const activeTheme = getGlobalSceneStore().getState().doc.themeId;
      void searchVaultItemsClient(
        {
          q: trimmed,
          themeId: activeTheme,
          limit: 20,
        },
        controller.signal,
      )
        .then((res) => {
          setVaultResults(res.items);
        })
        .catch(() => {
          if (!controller.signal.aborted) setVaultResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setVaultLoading(false);
        });
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const activeCategorySet = useMemo(() => {
    if (selectedGroup === "all") return null;
    const group = CATALOG_GROUPS.find((g) => g.id === selectedGroup);
    return group ? new Set<string>(group.categories) : null;
  }, [selectedGroup]);

  const filteredItems = useMemo<CatalogEntry[]>(() => {
    const q = query.trim().toLowerCase();
    return SCENE_CATALOG.filter((item) => {
      if (activeCategorySet && !activeCategorySet.has(item.category)) {
        return false;
      }
      if (!q) return true;
      const catLabel = getCategoryLabel(item.category).toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        catLabel.includes(q)
      );
    });
  }, [activeCategorySet, query]);

  const filteredVaultItems = useMemo(() => {
    if (!activeCategorySet) return vaultResults;
    return vaultResults.filter((v) => activeCategorySet.has(v.category));
  }, [activeCategorySet, vaultResults]);

  if (!open) return null;

  const glass = getStudioGlass(isDark);

  const handleAdd = (item: CatalogEntry) => {
    if (readOnly) return;
    const cmd: SceneCommand = { type: "add_object", catalogId: item.id };
    if (onDispatch) {
      onDispatch(cmd);
    } else {
      getGlobalSceneStore().getState().dispatch(cmd);
    }
    onAdded?.(item.id);
    onClose();
  };

  const handleAddVaultItem = (item: VaultCatalogItem) => {
    if (readOnly) return;
    const cmd: SceneCommand = {
      type: "add_object",
      catalogId: item.id,
      label: item.name,
      parametricSpec: item.parametricSpec,
    };
    if (onDispatch) {
      onDispatch(cmd);
    } else {
      getGlobalSceneStore().getState().dispatch(cmd);
    }
    onAdded?.(item.id);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add object to room"
      data-surface={isDark ? "dark" : "light"}
      data-glass-tone={isDark ? "dark" : "light"}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(24_4_10_/_0.42)] backdrop-blur-xs md:items-center md:p-6"
    >
      <div
        className={`glass-surface-strong fixed inset-x-2 bottom-2 flex max-h-[68dvh] flex-col overflow-hidden rounded-3xl md:static md:max-h-[min(82dvh,680px)] md:w-full md:max-w-[700px] md:rounded-3xl ${
          isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
        }`}
      >
        {/* Mobile drag-handle cue */}
        <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
          <span
            className={`h-1 w-10 rounded-full ${
              isDark ? "bg-[var(--ivory-50)]/28" : "bg-[#4A0E1E]/22"
            }`}
          />
        </div>

        {/* Header */}
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 pt-2 pb-3 md:px-6 md:pt-5 md:pb-4 ${glass.divider}`}
        >
          <div className="min-w-0">
            <p className={`font-micro text-[10px] ${glass.muted}`}>Auréve object library</p>
            <h2 className={`font-display mt-0.5 truncate text-xl md:text-2xl ${glass.heading}`}>
              Add to your room
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add object library"
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Search & Category Pills */}
        <div className={`shrink-0 space-y-2.5 border-b px-4 py-3 md:px-6 ${glass.divider}`}>
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 ${glass.muted}`}
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sofas, chandeliers, marble tables, curtains..."
              aria-label="Search room objects"
              className={`min-h-[44px] w-full appearance-none rounded-full border pr-10 pl-9 text-xs outline-none ring-0 transition-colors focus:outline-none focus:ring-0 ${
                isDark
                  ? "border-[color-mix(in_srgb,var(--gold-400)_32%,transparent)] bg-black/30 text-[var(--ivory-50)] placeholder:text-[var(--ivory-50)]/45 focus:border-[var(--gold-400)]"
                  : "border-[rgb(90_15_36_/_0.18)] bg-white/85 text-[#2A0C16] placeholder:text-[#2A0C16]/45 focus:border-[#5A0F24]"
              }`}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className={`absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full ${glass.inactivePill}`}
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div
            role="tablist"
            aria-label="Object categories"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedGroup === "all"}
              onClick={() => setSelectedGroup("all")}
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                selectedGroup === "all"
                  ? glass.activePill
                  : `${glass.divider} ${glass.inactivePill}`
              }`}
            >
              All ({SCENE_CATALOG.length})
            </button>
            {CATALOG_GROUPS.map((group) => {
              const active = selectedGroup === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedGroup(group.id)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? glass.activePill
                      : `${glass.divider} ${glass.inactivePill}`
                  }`}
                >
                  {group.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Item Grid */}
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-6"
        >
          {filteredItems.length === 0 && filteredVaultItems.length === 0 && !vaultLoading ? (
            <div
              className={`rounded-2xl border border-dashed px-4 py-8 text-center text-xs ${glass.divider} ${glass.muted}`}
            >
              Nothing matched that search. Try a furniture type, finish, or room zone.
            </div>
          ) : (
            <div className="space-y-5">
              {filteredItems.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {filteredItems.map((item) => {
                    const catLabel = getCategoryLabel(item.category);
                    const isPermanentInRenter = mode === "renter" && item.reversibility === "permanent";
                    return (
                      <article
                        key={item.id}
                        className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                          isDark
                            ? "border-[color-mix(in_srgb,var(--gold-400)_22%,transparent)] bg-[var(--ivory-50)]/5 hover:border-[var(--gold-400)]/45"
                            : "border-[rgb(90_15_36_/_0.12)] bg-white/75 hover:border-[#5A0F24]/30"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                isDark
                                  ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-black/25 text-[var(--ivory-50)]/90"
                                  : "border-[rgb(90_15_36_/_0.14)] bg-[var(--ivory-50)] text-[#5A0F24]"
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                style={{ backgroundColor: item.previewHex }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{catLabel}</span>
                            </span>
                            <span className={`shrink-0 text-[11px] tabular-nums ${glass.muted}`}>
                              {formatDimsCm(item.dimsM)}
                            </span>
                          </div>

                          <h3 className={`text-sm font-medium leading-snug ${glass.heading}`}>
                            {item.name}
                          </h3>
                          <p className={`line-clamp-2 text-xs leading-relaxed ${glass.muted}`}>
                            {item.shortDesc}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          {isPermanentInRenter ? (
                            <span className={`text-[11px] ${glass.muted}`}>Permanent fixture</span>
                          ) : item.reversibility === "landlord-approval" && mode === "renter" ? (
                            <span className={`text-[11px] ${glass.muted}`}>Check with landlord</span>
                          ) : (
                            <span className={`text-[11px] ${glass.muted}`}>
                              {item.parts.length} {item.parts.length === 1 ? "finish" : "custom parts"}
                            </span>
                          )}

                          <button
                            type="button"
                            disabled={readOnly}
                            onClick={() => handleAdd(item)}
                            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#C89B54]/60 bg-[#4A0E1E] px-4 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] disabled:opacity-50"
                          >
                            <Plus size={14} aria-hidden="true" />
                            <span>Add to room</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : null}

              {vaultLoading ? (
                <div className={`px-1 text-xs ${glass.muted}`}>
                  Searching Auréve Studio archive vault...
                </div>
              ) : null}

              {filteredVaultItems.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className={`font-micro text-[10px] tracking-[0.14em] uppercase ${glass.muted}`}>
                      Archive Vault · Custom Silhouettes ({filteredVaultItems.length})
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredVaultItems.map((v) => {
                      const catLabel = getCategoryLabel(v.category);
                      return (
                        <article
                          key={v.id}
                          className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                            isDark
                              ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-[var(--ivory-50)]/8 hover:border-[var(--gold-400)]/55"
                              : "border-[rgb(90_15_36_/_0.16)] bg-[#FCF8F0] hover:border-[#5A0F24]/35"
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                  isDark
                                    ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-black/25 text-[var(--ivory-50)]/90"
                                    : "border-[rgb(90_15_36_/_0.14)] bg-[var(--ivory-50)] text-[#5A0F24]"
                                }`}
                              >
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                  style={{ backgroundColor: v.previewHex }}
                                  aria-hidden="true"
                                />
                                <span className="truncate">{catLabel}</span>
                              </span>
                              <span className={`shrink-0 text-[11px] tabular-nums ${glass.muted}`}>
                                {formatDimsCm(v.dimsM)}
                              </span>
                            </div>

                            <h3 className={`text-sm font-medium leading-snug ${glass.heading}`}>
                              {v.name}
                            </h3>
                            <p className={`line-clamp-2 text-xs leading-relaxed ${glass.muted}`}>
                              {v.shortDesc}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className={`text-[11px] ${glass.muted}`}>
                              {v.themeLabel} · {v.parametricSpec.parts.length} sculpted parts
                            </span>

                            <button
                              type="button"
                              disabled={readOnly}
                              onClick={() => handleAddVaultItem(v)}
                              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#C89B54]/60 bg-[#4A0E1E] px-4 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] disabled:opacity-50"
                            >
                              <Plus size={14} aria-hidden="true" />
                              <span>Add to room</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
