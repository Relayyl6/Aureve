"use client";

import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { Coverflow } from "@/components/gallery/Coverflow";
import { ThemePicker } from "@/components/configurator/panels/ThemePicker";
import { ViewToggle } from "@/components/ui/ViewToggle";
import type { LightingPreset, ThemePack } from "@/lib/configurator/schema";
import {
  GALLERY_PREFERENCE_THEMES,
  getPreferenceTheme,
} from "@/lib/gallery/theme-collections";
import { copy } from "@/lib/copy";
import { getStudioGlass } from "./studioGlass";

const PREFERENCE_LIGHTING_PRESETS: Record<string, LightingPreset> = {
  sports: "evening",
  anime: "night",
  "oak-heritage": "golden",
  "lifestyle-music": "evening",
  "lifestyle-film": "night",
  "lifestyle-travel": "golden",
  "lifestyle-art": "daylight",
  japandi: "daylight",
  "contemporary-luxury": "evening",
  bespoke: "daylight",
  neutral: "daylight",
};

type ThemeSheetProps = {
  open: boolean;
  roomName: string;
  themes: ThemePack[];
  selectedThemeId: string;
  lifestyleText: string;
  isDark: boolean;
  onLifestyleTextChange: (text: string) => void;
  onSelectTheme: (themeId: string) => void;
  onClose: () => void;
};

/**
 * Sleek floating frosted-glass Theme modal presenting all 10 Auréve preference themes
 * with instant 1-tap switching, plus Gallery (Coverflow) and Details (ThemePicker) views.
 */
export function ThemeSheet({
  open,
  roomName,
  themes,
  selectedThemeId,
  lifestyleText,
  isDark,
  onLifestyleTextChange,
  onSelectTheme,
  onClose,
}: ThemeSheetProps) {
  const [view, setView] = useState<"quick" | "gallery" | "list">("quick");

  // Always expose all 10 Auréve preference themes inside the studio switcher
  const allPreferencePacks = useMemo<ThemePack[]>(() => {
    const byId = new Map(themes.map((t) => [t.id, t]));
    return GALLERY_PREFERENCE_THEMES.map((pref) => {
      const existing = byId.get(pref.id);
      if (existing) return existing;
      return {
        id: pref.id,
        name: pref.name,
        tagline: pref.tagline,
        accentHex: pref.accentHex,
        washHex: pref.washHex,
        lightingPreset: PREFERENCE_LIGHTING_PRESETS[pref.id] ?? "daylight",
        status: "published" as const,
      };
    });
  }, [themes]);

  const pickerThemes = useMemo<ThemePack[]>(() => {
    if (allPreferencePacks.some((t) => t.id === "neutral")) {
      return allPreferencePacks;
    }
    const bespoke = getPreferenceTheme("bespoke");
    return [
      ...allPreferencePacks,
      {
        id: "neutral",
        name: copy.themes.neutral.name,
        tagline: copy.themes.neutral.oneLiner,
        accentHex: bespoke.accentHex,
        washHex: bespoke.washHex,
        lightingPreset: "daylight",
        status: "published" as const,
      },
    ];
  }, [allPreferencePacks]);

  if (!open) return null;

  const glass = getStudioGlass(isDark);
  const resolvedSelectedId = selectedThemeId === "neutral" ? "bespoke" : selectedThemeId;
  const activeTheme =
    allPreferencePacks.find((t) => t.id === resolvedSelectedId) ??
    themes.find((t) => t.id === selectedThemeId) ??
    allPreferencePacks[allPreferencePacks.length - 1];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose a room theme"
      data-surface={isDark ? "dark" : "light"}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(24_4_10_/_0.48)] backdrop-blur-sm md:items-center md:p-6"
    >
      <div
        className={`glass-surface-strong fixed inset-x-2 bottom-2 flex max-h-[60dvh] flex-col overflow-hidden rounded-3xl md:static md:max-h-[min(88dvh,760px)] md:w-full md:max-w-[980px] md:rounded-2xl ${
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
          className={`flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b px-4 py-3 md:px-7 md:py-4 ${glass.divider}`}
        >
          <div className="min-w-0">
            <p className={`font-micro truncate text-[10px] ${glass.muted}`}>
              {roomName} · Theme studio
            </p>
            <h2 className={`font-display mt-0.5 truncate text-xl sm:text-2xl md:text-3xl ${glass.heading}`}>
              {copy.viz.introTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Theme browser view"
              className={`inline-flex rounded-full border p-0.5 text-xs ${glass.divider}`}
            >
              <button
                type="button"
                aria-pressed={view === "quick"}
                onClick={() => setView("quick")}
                className={`min-h-[36px] rounded-full px-2.5 font-medium transition-colors sm:px-3 ${
                  view === "quick" ? glass.activePill : glass.inactivePill
                }`}
              >
                All {allPreferencePacks.length}
              </button>
              <button
                type="button"
                aria-pressed={view === "gallery"}
                onClick={() => setView("gallery")}
                className={`min-h-[36px] rounded-full px-2.5 font-medium transition-colors sm:px-3 ${
                  view === "gallery" ? glass.activePill : glass.inactivePill
                }`}
              >
                Gallery
              </button>
              <button
                type="button"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
                className={`min-h-[36px] rounded-full px-2.5 font-medium transition-colors sm:px-3 ${
                  view === "list" ? glass.activePill : glass.inactivePill
                }`}
              >
                Details
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close theme chooser"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 md:px-7 md:py-6"
        >
          {view === "quick" ? (
            <div
              role="radiogroup"
              aria-label="Room preference themes"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {allPreferencePacks.map((theme) => {
                const pref = getPreferenceTheme(theme.id);
                const active =
                  theme.id === selectedThemeId ||
                  (selectedThemeId === "neutral" && theme.id === "bespoke");
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onSelectTheme(theme.id)}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? isDark
                          ? "border-[var(--gold-400)] bg-[var(--burgundy-800)]/75 ring-1 ring-[var(--gold-400)]/50"
                          : "border-[var(--gold-700)] bg-[var(--ivory-100)]/90 ring-1 ring-[var(--gold-700)]/40"
                        : isDark
                          ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 hover:border-[var(--gold-400)]/50 hover:bg-[var(--ivory-50)]/10"
                          : "border-[rgb(90_15_36_/_0.12)] bg-white/70 hover:border-[#5A0F24]/35 hover:bg-white/95"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-5 w-5 rounded-full border border-black/15 shadow-xs"
                            style={{ backgroundColor: theme.accentHex }}
                            aria-hidden="true"
                          />
                          <span
                            className="h-5 w-5 -ml-2.5 rounded-full border border-black/15 shadow-xs"
                            style={{ backgroundColor: pref.secondaryHex }}
                            aria-hidden="true"
                          />
                          <span
                            className="h-5 w-5 -ml-2.5 rounded-full border border-black/15 shadow-xs"
                            style={{ backgroundColor: theme.washHex }}
                            aria-hidden="true"
                          />
                          <span className={`font-micro text-[10px] ${glass.muted}`}>
                            {copy.viz.lights[theme.lightingPreset]}
                          </span>
                        </div>
                        {active ? (
                          <span
                            className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
                              isDark
                                ? "bg-[var(--gold-400)] text-[#2A000A]"
                                : "bg-[#4A0E1E] text-[var(--ivory-50)]"
                            }`}
                          >
                            <Check size={12} aria-hidden="true" />
                          </span>
                        ) : null}
                      </div>

                      <h3 className={`font-display mt-3 text-xl leading-snug ${glass.heading}`}>
                        {pref.shortName}
                      </h3>
                      <p className={`mt-1 text-xs leading-relaxed ${glass.muted}`}>
                        {theme.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : view === "gallery" ? (
            <div className="space-y-4">
              <div className="flex justify-end">
                <ViewToggle
                  view="gallery"
                  onChange={(next) => setView(next === "gallery" ? "gallery" : "list")}
                  surface={isDark ? "dark" : "light"}
                />
              </div>
              <Coverflow
                themes={allPreferencePacks}
                selectedThemeId={resolvedSelectedId}
                onSelectTheme={onSelectTheme}
              />
            </div>
          ) : (
            <ThemePicker
              themes={pickerThemes}
              selectedThemeId={selectedThemeId}
              lifestyleText={lifestyleText}
              onLifestyleTextChange={onLifestyleTextChange}
              onSelectTheme={onSelectTheme}
            />
          )}
        </div>

        {/* Footer */}
        <div
          className={`flex shrink-0 flex-wrap items-center justify-between gap-3 border-t px-4 py-3 md:px-7 md:py-3.5 ${glass.divider}`}
        >
          <p className={`text-xs ${glass.muted}`}>
            Active theme:{" "}
            <strong className={`font-medium ${glass.heading}`}>
              {activeTheme?.name ?? selectedThemeId}
            </strong>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-full bg-[#4A0E1E] px-5 text-xs font-medium text-[var(--ivory-50)] transition-colors hover:bg-[#5A0F24]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
