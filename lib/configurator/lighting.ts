import type { DesignState, LightingPreset } from "./schema";

export type LightGroupId = "daylight" | "ceiling" | "lamps";

export type LightGroupWeight = {
  intensity: number;
  colour: string;
};

export type LightingPresetWeights = Record<LightGroupId, LightGroupWeight>;

export type LightGroupControls = DesignState["lighting"]["groups"];

export type RoomLightRig = {
  preset: LightingPreset;
  background: string;
  exposure: number;
  groups: LightingPresetWeights;
  hemisphere: {
    skyColor: string;
    groundColor: string;
    intensity: number;
  };
  keyLight: {
    color: string;
    intensity: number;
    position: readonly [number, number, number];
  };
  fillLight: {
    color: string;
    intensity: number;
    position: readonly [number, number, number];
  };
  ceilingLight: {
    color: string;
    intensity: number;
    position: readonly [number, number, number];
  };
  lampPrimary: {
    color: string;
    intensity: number;
    position: readonly [number, number, number];
  };
  lampSecondary: {
    color: string;
    intensity: number;
    position: readonly [number, number, number];
  };
};

export const LIGHTING_CROSSFADE_MS = 320;

/**
 * Default light group weights for living-01 from ROOM-SPEC-LIVING-01.md §4.
 * Presets blend the three light groups additively without reloading textures.
 */
export const LIVING_01_LIGHTING_PRESETS: Record<LightingPreset, LightingPresetWeights> = {
  daylight: {
    daylight: { intensity: 1.0, colour: "#FFFFFF" },
    ceiling: { intensity: 0.0, colour: "#FFE6C4" },
    lamps: { intensity: 0.0, colour: "#FFD08A" },
  },
  golden: {
    daylight: { intensity: 0.55, colour: "#FFD9A8" },
    ceiling: { intensity: 0.2, colour: "#FFE6C4" },
    lamps: { intensity: 0.25, colour: "#FFD08A" },
  },
  evening: {
    daylight: { intensity: 0.08, colour: "#7F9BC8" },
    ceiling: { intensity: 0.6, colour: "#FFE0B0" },
    lamps: { intensity: 0.85, colour: "#FFC878" },
  },
  night: {
    daylight: { intensity: 0.0, colour: "#7F9BC8" },
    ceiling: { intensity: 0.35, colour: "#FFDDAA" },
    lamps: { intensity: 0.9, colour: "#FFC070" },
  },
};

const PRESET_ATMOSPHERE: Record<
  LightingPreset,
  {
    background: string;
    exposure: number;
    hemiSky: string;
    hemiGround: string;
    fillColor: string;
  }
> = {
  daylight: {
    background: "#EFECE6",
    exposure: 1.2,
    hemiSky: "#FFFDF9",
    hemiGround: "#D6C8B6",
    fillColor: "#F9F6F0",
  },
  golden: {
    background: "#E8E0D4",
    exposure: 1.16,
    hemiSky: "#FFE5C2",
    hemiGround: "#C5A382",
    fillColor: "#FFE8CA",
  },
  evening: {
    background: "#3C3432",
    exposure: 1.14,
    hemiSky: "#B8C6DE",
    hemiGround: "#7D6554",
    fillColor: "#E4D5C4",
  },
  night: {
    background: "#262222",
    exposure: 1.12,
    hemiSky: "#8496B6",
    hemiGround: "#54453C",
    fillColor: "#D6C6B4",
  },
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function resolveGroupIntensity(
  baseIntensity: number,
  groups: LightGroupControls | undefined,
  id: LightGroupId,
): number {
  const control = groups?.[id];
  if (!control) return clamp01(baseIntensity);
  return control.on ? clamp01(control.level) : 0;
}

/**
 * Resolves the complete 3D room lighting rig from a preset (ROOM-SPEC-LIVING-01.md §4)
 * modulated by optional additive light group overrides (`daylight`, `ceiling`, `lamps`).
 */
export function getRoomLightRig(
  preset: LightingPreset,
  groups?: LightGroupControls,
): RoomLightRig {
  const presetWeights = LIVING_01_LIGHTING_PRESETS[preset];
  const atmosphere = PRESET_ATMOSPHERE[preset];

  const wDaylight = resolveGroupIntensity(presetWeights.daylight.intensity, groups, "daylight");
  const wCeiling = resolveGroupIntensity(presetWeights.ceiling.intensity, groups, "ceiling");
  const wLamps = resolveGroupIntensity(presetWeights.lamps.intensity, groups, "lamps");

  const resolvedGroups: LightingPresetWeights = {
    daylight: { intensity: wDaylight, colour: presetWeights.daylight.colour },
    ceiling: { intensity: wCeiling, colour: presetWeights.ceiling.colour },
    lamps: { intensity: wLamps, colour: presetWeights.lamps.colour },
  };

  // Balanced studio architectural bounce keeps dark finishes and deep corners crisp and legible
  const hemiIntensity =
    (preset === "night" ? 0.42 : 0.46) + 0.68 * wDaylight + 0.18 * wCeiling + 0.14 * wLamps;
  const keyIntensity = 0.28 + 1.32 * wDaylight;
  const fillIntensity = 0.26 + 0.36 * wDaylight + 0.14 * wCeiling;
  const ceilingIntensity = 1.65 * wCeiling + (wCeiling === 0 ? 0.16 * wDaylight : 0);
  const lampPrimaryIntensity = 1.85 * wLamps;
  const lampSecondaryIntensity = 1.05 * wLamps;

  return {
    preset,
    background: atmosphere.background,
    exposure: atmosphere.exposure,
    groups: resolvedGroups,
    hemisphere: {
      skyColor: atmosphere.hemiSky,
      groundColor: atmosphere.hemiGround,
      intensity: hemiIntensity,
    },
    keyLight: {
      color: presetWeights.daylight.colour,
      intensity: keyIntensity,
      position: [-2.5, 3.6, 1.9],
    },
    fillLight: {
      color: atmosphere.fillColor,
      intensity: fillIntensity,
      position: [2.5, 2.3, 1.6],
    },
    ceilingLight: {
      color: presetWeights.ceiling.colour,
      intensity: ceilingIntensity,
      position: [0, 2.58, -0.1],
    },
    lampPrimary: {
      color: presetWeights.lamps.colour,
      intensity: lampPrimaryIntensity,
      position: [1.42, 1.55, -1.0],
    },
    lampSecondary: {
      color: presetWeights.lamps.colour,
      intensity: lampSecondaryIntensity,
      position: [-1.5, 1.35, -0.9],
    },
  };
}

/** Returns smooth lighting crossfade duration (~320 ms, reduced to 100 ms under reduced motion). */
export function getLightCrossfadeDurationMs(reducedMotion: boolean): number {
  return reducedMotion ? 100 : LIGHTING_CROSSFADE_MS;
}

export function interpolateWeight(from: number, to: number, alpha: number): number {
  const t = clamp01(alpha);
  return from + (to - from) * t;
}
