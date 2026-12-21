import { createStore } from "zustand/vanilla";
import { LIVING_01_LIGHTING_PRESETS, type LightGroupId } from "./lighting";
import type { DesignState, LightingPreset } from "./schema";

export type LightingGroupPatch = {
  on?: boolean;
  level?: number;
};

export type ConfiguratorHistoryState = {
  current: DesignState;
  initial: DesignState;
  past: DesignState[];
  future: DesignState[];
  selectedTarget: { kind: "slot" | "surface"; id: string } | null;
  setMode: (mode: "owner" | "renter") => void;
  setTheme: (themeId: string, nextState?: DesignState) => void;
  setSurfaceMaterial: (surfaceId: string, materialId: string, tint?: string) => void;
  setSlotItem: (slotId: string, itemId: string | null, variantId?: string) => void;
  setSlotTint: (slotId: string, tint: string) => void;
  setSlotPartTint: (slotId: string, tint: string) => void;
  switchRoom: (nextState: DesignState) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  setLightingGroup: (groupId: LightGroupId, patch: LightingGroupPatch) => void;
  setViewpoint: (viewpointId: string, yaw?: number, pitch?: number) => void;
  selectTarget: (target: { kind: "slot" | "surface"; id: string } | null) => void;
  clearSelection: () => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
};

const MAX_HISTORY = 40;

function pushHistory(past: DesignState[], prev: DesignState): DesignState[] {
  const next = [...past, prev];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

/**
 * Single source of truth DesignState store (AGENTS rule 16).
 */
export function createDesignStore(initialState: DesignState) {
  return createStore<ConfiguratorHistoryState>((set) => ({
    current: initialState,
    initial: initialState,
    past: [],
    future: [],
    selectedTarget: null,

    setMode: (mode) =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: { ...s.current, mode },
      })),

    setTheme: (themeId, nextState) =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: nextState ?? { ...s.current, themeId },
      })),

    setSurfaceMaterial: (surfaceId, materialId, tint) =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: {
          ...s.current,
          surfaces: {
            ...s.current.surfaces,
            [surfaceId]: { ...s.current.surfaces[surfaceId], materialId, tint },
          },
        },
      })),

    setSlotItem: (slotId, itemId, variantId) =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: {
          ...s.current,
          slots: {
            ...s.current.slots,
            [slotId]: { ...s.current.slots[slotId], itemId, variantId },
          },
        },
      })),

    setSlotTint: (slotId, tint) =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: {
          ...s.current,
          slots: {
            ...s.current.slots,
            [slotId]: {
              itemId: s.current.slots[slotId]?.itemId ?? null,
              ...s.current.slots[slotId],
              variantId: tint,
            },
          },
        },
      })),

    setSlotPartTint: (slotId, tint) =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: {
          ...s.current,
          slots: {
            ...s.current.slots,
            [slotId]: {
              itemId: s.current.slots[slotId]?.itemId ?? null,
              ...s.current.slots[slotId],
              variantId: tint,
            },
          },
        },
      })),

    switchRoom: (nextState) =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: nextState,
        selectedTarget: null,
      })),

    setLightingPreset: (preset) =>
      set((s) => {
        const weights = LIVING_01_LIGHTING_PRESETS[preset];
        return {
          past: pushHistory(s.past, s.current),
          future: [],
          current: {
            ...s.current,
            lighting: {
              ...s.current.lighting,
              preset,
              groups: {
                daylight: {
                  on: weights.daylight.intensity > 0,
                  level: weights.daylight.intensity,
                },
                ceiling: {
                  on: weights.ceiling.intensity > 0,
                  level: weights.ceiling.intensity,
                },
                lamps: {
                  on: weights.lamps.intensity > 0,
                  level: weights.lamps.intensity,
                },
              },
            },
          },
        };
      }),

    setLightingGroup: (groupId, patch) =>
      set((s) => {
        const existingGroups = s.current.lighting.groups ?? {};
        const presetWeights = LIVING_01_LIGHTING_PRESETS[s.current.lighting.preset];
        const fallbackLevel = presetWeights[groupId].intensity;
        const prev = existingGroups[groupId] ?? {
          on: fallbackLevel > 0,
          level: fallbackLevel,
        };
        const clampedPatchLevel =
          patch.level !== undefined ? Math.min(1, Math.max(0, patch.level)) : undefined;
        const nextOn =
          patch.on !== undefined
            ? patch.on
            : clampedPatchLevel !== undefined
              ? clampedPatchLevel > 0
              : prev.on;
        const nextLevel =
          clampedPatchLevel !== undefined
            ? clampedPatchLevel
            : nextOn && prev.level === 0
              ? groupId === "daylight"
                ? 1
                : 0.75
              : prev.level;

        return {
          past: pushHistory(s.past, s.current),
          future: [],
          current: {
            ...s.current,
            lighting: {
              ...s.current.lighting,
              groups: {
                ...existingGroups,
                [groupId]: { on: nextOn, level: nextLevel },
              },
            },
          },
        };
      }),

    setViewpoint: (viewpointId, yaw = 0, pitch = 0) =>
      set((s) => ({
        selectedTarget: null,
        current: {
          ...s.current,
          camera: { viewpointId, yaw, pitch },
        },
      })),

    selectTarget: (selectedTarget) => set({ selectedTarget }),

    clearSelection: () => set({ selectedTarget: null }),

    undo: () =>
      set((s) => {
        if (s.past.length === 0) return s;
        const previous = s.past[s.past.length - 1];
        if (!previous) return s;
        return {
          current: previous,
          past: s.past.slice(0, -1),
          future: [s.current, ...s.future],
        };
      }),

    redo: () =>
      set((s) => {
        if (s.future.length === 0) return s;
        const next = s.future[0];
        if (!next) return s;
        return {
          current: next,
          past: pushHistory(s.past, s.current),
          future: s.future.slice(1),
        };
      }),

    reset: () =>
      set((s) => ({
        past: pushHistory(s.past, s.current),
        future: [],
        current: s.initial,
        selectedTarget: null,
      })),
  }));
}
