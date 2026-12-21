"use client";

import { Lamp, Moon, Sun, Sunrise } from "lucide-react";
import type { DesignState, LightingPreset } from "@/lib/configurator/schema";
import { LIVING_01_LIGHTING_PRESETS, type LightGroupId } from "@/lib/configurator/lighting";
import { copy } from "@/lib/copy";
import { getStudioGlass } from "./studioGlass";

type LightingPopoverProps = {
  open: boolean;
  lighting: DesignState["lighting"];
  readOnly: boolean;
  isDark: boolean;
  onSelectPreset: (preset: LightingPreset) => void;
  onToggleGroup: (groupId: LightGroupId) => void;
};

const PRESETS: ReadonlyArray<{
  id: LightingPreset;
  icon: typeof Sun;
}> = [
  { id: "daylight", icon: Sun },
  { id: "golden", icon: Sunrise },
  { id: "evening", icon: Lamp },
  { id: "night", icon: Moon },
];

const LIGHT_GROUPS: ReadonlyArray<{ id: LightGroupId; label: string; hint: string }> = [
  { id: "daylight", label: "Daylight", hint: "Window sun & bounce" },
  { id: "ceiling", label: "Ceiling", hint: "Pendant & cove wash" },
  { id: "lamps", label: "Lamps", hint: "Floor & table glow" },
];

function isGroupOn(lighting: DesignState["lighting"], groupId: LightGroupId): boolean {
  const override = lighting.groups?.[groupId];
  if (override) {
    return override.on && override.level > 0.01;
  }
  return LIVING_01_LIGHTING_PRESETS[lighting.preset][groupId].intensity > 0.01;
}

/**
 * Compact frosted-glass Lighting popover with the 4 architectural moods
 * plus individual additive light-group switches (Daylight / Ceiling / Lamps).
 */
export function LightingPopover({
  open,
  lighting,
  readOnly,
  isDark,
  onSelectPreset,
  onToggleGroup,
}: LightingPopoverProps) {
  if (!open) return null;

  const glass = getStudioGlass(isDark);

  return (
    <div
      role="dialog"
      aria-label="Room lighting controls"
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      className={`pointer-events-auto absolute top-full right-0 z-30 mt-2 w-[276px] rounded-2xl p-3.5 overscroll-contain ${glass.surfaceStrong}`}
    >
      <div className="mb-2.5 flex items-center justify-between">
        <p className={`font-micro text-[10px] ${glass.muted}`}>Lighting mood</p>
        <span className={`text-[11px] font-medium ${glass.heading}`}>
          {copy.viz.lights[lighting.preset]}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Lighting presets">
        {PRESETS.map(({ id, icon: Icon }) => {
          const active = lighting.preset === id;
          return (
            <button
              key={id}
              type="button"
              disabled={readOnly}
              aria-pressed={active}
              onClick={() => onSelectPreset(id)}
              className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors disabled:opacity-50 ${
                active
                  ? isDark
                    ? "border-[var(--gold-400)] bg-[var(--burgundy-700)] text-[var(--ivory-50)]"
                    : "border-[var(--gold-700)] bg-[#4A0E1E] text-[var(--ivory-50)]"
                  : isDark
                    ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 text-[var(--ivory-50)]/85 hover:bg-[var(--ivory-50)]/12"
                    : "border-[rgb(90_15_36_/_0.12)] bg-white/60 text-[#2A0C16] hover:border-[#5A0F24]/35 hover:bg-white/90"
              }`}
            >
              <Icon size={13} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{copy.viz.lights[id]}</span>
            </button>
          );
        })}
      </div>

      <div className={`mt-3 border-t pt-3 ${glass.divider}`}>
        <p className={`font-micro mb-2 text-[10px] ${glass.muted}`}>Light layers</p>
        <div className="space-y-1.5">
          {LIGHT_GROUPS.map((group) => {
            const on = isGroupOn(lighting, group.id);
            return (
              <button
                key={group.id}
                type="button"
                role="switch"
                disabled={readOnly}
                aria-checked={on}
                onClick={() => onToggleGroup(group.id)}
                className={`flex min-h-[36px] w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left transition-colors disabled:opacity-50 ${
                  isDark ? "hover:bg-[var(--ivory-50)]/8" : "hover:bg-[#5A0F24]/6"
                }`}
              >
                <span className="min-w-0">
                  <span className={`block text-xs font-medium ${glass.heading}`}>{group.label}</span>
                  <span className={`block text-[10px] ${glass.muted}`}>{group.hint}</span>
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
    </div>
  );
}
