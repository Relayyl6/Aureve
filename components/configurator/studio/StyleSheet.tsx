"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { Check, Lamp, Moon, RotateCcw, Sun, Sunrise, X } from "lucide-react";
import { OwnerRenterToggle } from "@/components/configurator/panels/OwnerRenterToggle";
import { LIVING_01_LIGHTING_PRESETS, type LightGroupId } from "@/lib/configurator/lighting";
import type { DesignState, LightingPreset } from "@/lib/configurator/schema";
import { copy } from "@/lib/copy";
import { GALLERY_PREFERENCE_THEMES } from "@/lib/gallery/theme-collections";
import type { SceneCommand } from "@/lib/scene/commands";
import type { SceneDocument } from "@/lib/scene/schema";
import { getGlobalSceneStore } from "@/lib/scene/store";
import { getStudioGlass } from "./studioGlass";

export type StyleSheetProps = {
  open: boolean;
  isDark: boolean;
  readOnly?: boolean;
  roomName: string;
  selectedThemeId: string;
  mode: "owner" | "renter";
  lighting: DesignState["lighting"];
  compareMode?: boolean;
  sceneDoc?: SceneDocument;
  onSelectTheme?: (themeId: string) => void;
  onSelectLightingPreset?: (preset: LightingPreset) => void;
  onToggleLightGroup?: (groupId: LightGroupId) => void;
  onChangeMode?: (mode: "owner" | "renter") => void;
  onResetRoom?: () => void;
  onToggleCompare?: () => void;
  onDispatch?: (cmd: SceneCommand) => void;
  onClose: () => void;
};

const LIGHTING_PRESETS: ReadonlyArray<{
  id: LightingPreset;
  label: string;
  icon: typeof Sun;
}> = [
  { id: "daylight", label: "Daylight", icon: Sun },
  { id: "golden", label: "Golden", icon: Sunrise },
  { id: "evening", label: "Evening", icon: Lamp },
  { id: "night", label: "Night", icon: Moon },
];

const LIGHT_GROUPS: ReadonlyArray<{ id: LightGroupId; label: string; hint: string }> = [
  { id: "daylight", label: "Daylight", hint: "Window sun & bounce" },
  { id: "ceiling", label: "Ceiling", hint: "Pendant & cove wash" },
  { id: "lamps", label: "Lamps", hint: "Floor & table glow" },
];

function isLightGroupOn(lighting: DesignState["lighting"], groupId: LightGroupId): boolean {
  const override = lighting.groups?.[groupId];
  if (override) {
    return override.on && override.level > 0.01;
  }
  return LIVING_01_LIGHTING_PRESETS[lighting.preset][groupId].intensity > 0.01;
}

/**
 * Unified Style Sheet ("Style" studio action):
 * Curated Themes & Collections (including Bespoke blank white studio canvas),
 * Lighting Mood & Light Layers, Owner/Renter Mode, Before/After Compare, and 1-tap Reset.
 */
export function StyleSheet({
  open,
  isDark,
  readOnly = false,
  roomName,
  selectedThemeId,
  mode,
  lighting,
  compareMode = false,
  sceneDoc,
  onSelectTheme,
  onSelectLightingPreset,
  onToggleLightGroup,
  onChangeMode,
  onResetRoom,
  onDispatch,
  onClose,
}: StyleSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  // Put Bespoke (Blank white studio canvas) first, followed by all 9 curated collections
  const orderedThemes = useMemo(() => {
    const bespoke = GALLERY_PREFERENCE_THEMES.find((t) => t.id === "bespoke");
    const rest = GALLERY_PREFERENCE_THEMES.filter((t) => t.id !== "bespoke");
    return bespoke ? [bespoke, ...rest] : [...GALLERY_PREFERENCE_THEMES];
  }, []);

  if (!open) return null;

  const glass = getStudioGlass(isDark);
  const activeThemeId = sceneDoc?.themeId ?? selectedThemeId;
  const resolvedActiveTheme = activeThemeId === "neutral" ? "bespoke" : activeThemeId;
  const effectiveLighting = sceneDoc?.lighting ?? lighting;
  const effectiveMode = sceneDoc?.mode ?? mode;
  const effectiveRoomName = sceneDoc?.room.name ?? roomName;

  const handleThemePick = (themeId: string) => {
    if (readOnly) return;
    if (onSelectTheme) {
      onSelectTheme(themeId);
    } else if (onDispatch) {
      onDispatch({ type: "apply_theme", themeId });
    } else {
      getGlobalSceneStore().getState().applyTheme(themeId);
    }
  };

  const handleLightingPreset = (preset: LightingPreset) => {
    if (readOnly) return;
    if (onSelectLightingPreset) {
      onSelectLightingPreset(preset);
    } else if (onDispatch) {
      onDispatch({ type: "set_lighting", preset });
    } else {
      getGlobalSceneStore().getState().dispatch({ type: "set_lighting", preset });
    }
  };

  const handleReset = () => {
    if (readOnly) return;
    if (onResetRoom) {
      onResetRoom();
    } else {
      getGlobalSceneStore().getState().resetRoom();
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Room style, lighting and mode"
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
        className={`glass-surface-strong fixed inset-x-2 bottom-2 flex max-h-[68dvh] flex-col overflow-hidden rounded-3xl md:static md:max-h-[min(82dvh,680px)] md:w-full md:max-w-[660px] md:rounded-3xl ${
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
            <p className={`font-micro text-[10px] ${glass.muted}`}>
              {effectiveRoomName} · Atmosphere &amp; collection
            </p>
            <h2 className={`font-display mt-0.5 truncate text-xl md:text-2xl ${glass.heading}`}>
              Style &amp; Lighting
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close style controls"
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 md:p-6"
        >
          {/* 1. Themes & Collections */}
          <section aria-label="Themes and collections" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>Themes &amp; Collections</p>
              <span className={`text-[11px] ${glass.muted}`}>Tap to transform room</span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {orderedThemes.map((theme) => {
                const isBespoke = theme.id === "bespoke";
                const active = resolvedActiveTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    disabled={readOnly}
                    aria-pressed={active}
                    onClick={() => handleThemePick(theme.id)}
                    className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors disabled:opacity-50 ${
                      active
                        ? isDark
                          ? "border-[var(--gold-400)] bg-[var(--burgundy-800)]/75 ring-1 ring-[var(--gold-400)]/45"
                          : "border-[var(--gold-700)] bg-[var(--ivory-100)]/95 ring-1 ring-[var(--gold-700)]/40"
                        : isDark
                          ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 hover:border-[var(--gold-400)]/45"
                          : "border-[rgb(90_15_36_/_0.12)] bg-white/75 hover:border-[#5A0F24]/35"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex shrink-0 items-center" aria-hidden="true">
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: theme.accentHex }}
                          />
                          <span
                            className="-ml-1.5 h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: theme.secondaryHex }}
                          />
                          <span
                            className="-ml-1.5 h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: theme.washHex }}
                          />
                        </span>
                        <span className={`truncate text-sm font-medium ${glass.heading}`}>
                          {isBespoke ? "Bespoke" : theme.shortName}
                        </span>
                      </div>

                      <p className={`line-clamp-2 text-xs leading-snug ${glass.muted}`}>
                        {isBespoke ? "Blank white studio canvas" : theme.tagline}
                      </p>
                    </div>

                    {active ? (
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isDark
                            ? "bg-[var(--gold-400)] text-[#2A000A]"
                            : "bg-[#4A0E1E] text-[var(--ivory-50)]"
                        }`}
                      >
                        <Check size={12} aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Lighting Presets + Light Group Switches */}
          <section
            aria-label="Lighting controls"
            className={`space-y-3 border-t pt-4 ${glass.divider}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>Lighting mood</p>
              <span className={`text-xs font-medium ${glass.heading}`}>
                {copy.viz.lights[effectiveLighting.preset]}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Lighting presets">
              {LIGHTING_PRESETS.map(({ id, label, icon: Icon }) => {
                const active = effectiveLighting.preset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={readOnly}
                    aria-pressed={active}
                    onClick={() => handleLightingPreset(id)}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors disabled:opacity-50 ${
                      active
                        ? isDark
                          ? "border-[var(--gold-400)] bg-[var(--burgundy-700)] text-[var(--ivory-50)]"
                          : "border-[var(--gold-700)] bg-[#4A0E1E] text-[var(--ivory-50)]"
                        : isDark
                          ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 text-[var(--ivory-50)]/85 hover:bg-[var(--ivory-50)]/12"
                          : "border-[rgb(90_15_36_/_0.14)] bg-white/70 text-[#2A0C16] hover:border-[#5A0F24]/35"
                    }`}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-1">
              <p className={`font-micro text-[10px] ${glass.muted}`}>Light layers</p>
              <div className="grid gap-1.5 sm:grid-cols-3">
                {LIGHT_GROUPS.map((group) => {
                  const on = isLightGroupOn(effectiveLighting, group.id);
                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="switch"
                      disabled={readOnly || !onToggleLightGroup}
                      aria-checked={on}
                      onClick={() => onToggleLightGroup?.(group.id)}
                      className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-55 ${
                        isDark
                          ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 hover:bg-[var(--ivory-50)]/10"
                          : "border-[rgb(90_15_36_/_0.12)] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className={`block text-xs font-medium ${glass.heading}`}>
                          {group.label}
                        </span>
                        <span className={`block truncate text-[10px] ${glass.muted}`}>
                          {group.hint}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                          on
                            ? isDark
                              ? "border-[var(--gold-400)] bg-[var(--burgundy-700)]"
                              : "border-[#4A0E1E] bg-[#4A0E1E]"
                            : isDark
                              ? "border-[var(--ivory-50)]/25 bg-[var(--ivory-50)]/10"
                              : "border-[rgb(90_15_36_/_0.2)] bg-[rgb(90_15_36_/_0.1)]"
                        }`}
                      >
                        <span
                          className={`h-3.5 w-3.5 rounded-full transition-transform ${
                            on
                              ? "translate-x-[17px] bg-[var(--gold-300)]"
                              : isDark
                                ? "translate-x-[3px] bg-[var(--ivory-50)]/70"
                                : "translate-x-[3px] bg-white"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Owner / Renter Mode */}
          {!readOnly && onChangeMode ? (
            <section
              aria-label="Home ownership mode"
              className={`border-t pt-4 ${glass.divider}`}
            >
              <OwnerRenterToggle
                mode={effectiveMode}
                onChange={onChangeMode}
                isDark={isDark}
                compact
              />
            </section>
          ) : null}

          {/* 4. Wall Art Gallery Wing & 1-Tap Reset */}
          <section
            aria-label="Wall Art Gallery"
            className={`flex items-center justify-between gap-3 border-t pt-4 ${glass.divider}`}
          >
            <div>
              <p className={`font-micro text-[10px] ${glass.muted}`}>Art Wing</p>
              <p className={`mt-0.5 text-xs ${glass.heading}`}>Curated wall plates for your 3D room</p>
            </div>
            <Link
              href="/gallery"
              onClick={onClose}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <span>Wall Art Gallery</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </section>

          {!readOnly ? (
            <section
              aria-label="Room reset"
              className={`border-t pt-4 ${glass.divider}`}
            >
              <button
                type="button"
                onClick={handleReset}
                className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset room</span>
              </button>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
