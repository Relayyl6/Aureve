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
  environmentIntensity: number;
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
    envIntensity: number;
    hemiSky: string;
    hemiGround: string;
    fillColor: string;
  }
> = {
  daylight: {
    background: "#EAE5DC",
    exposure: 1.09,
    envIntensity: 0.72,
    hemiSky: "#F7FAFF",
    hemiGround: "#C9B79F",
    fillColor: "#F6EFE4",
  },
  golden: {
    background: "#DED3C3",
    exposure: 1.08,
    envIntensity: 0.64,
    hemiSky: "#FFD8A8",
    hemiGround: "#AD8763",
    fillColor: "#FFE2BC",
  },
  evening: {
    background: "#2C2524",
    exposure: 1.06,
    envIntensity: 0.42,
    hemiSky: "#8DA4CC",
    hemiGround: "#6B5242",
    fillColor: "#D9C3AC",
  },
  night: {
    background: "#1A1718",
    exposure: 1.04,
    envIntensity: 0.3,
    hemiSky: "#5C7196",
    hemiGround: "#3F322B",
    fillColor: "#C7B29B",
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

  // Physically balanced architectural rig paired with PMREM IBL environment bounce:
  // keeps shadows sculpted, dark wood/marble rich, and ivory bouclé never blown out.
  const hemiIntensity =
    (preset === "night" ? 0.2 : preset === "evening" ? 0.26 : 0.34) +
    0.42 * wDaylight +
    0.14 * wCeiling +
    0.1 * wLamps;
  const keyIntensity =
    (preset === "night" ? 0.14 : 0.2) +
    (preset === "golden" ? 1.85 : 1.55) * wDaylight;
  const fillIntensity = 0.14 + 0.24 * wDaylight + 0.12 * wCeiling;
  const ceilingIntensity = 2.15 * wCeiling + (wCeiling === 0 ? 0.12 * wDaylight : 0);
  const lampPrimaryIntensity = 2.6 * wLamps;
  const lampSecondaryIntensity = 1.65 * wLamps;
  const environmentIntensity = Math.max(
    0.18,
    atmosphere.envIntensity * (0.45 + 0.42 * wDaylight + 0.18 * wCeiling + 0.14 * wLamps),
  );

  // Golden hour lowers sun elevation for longer, cinematic interior shadows
  const keyPos: readonly [number, number, number] =
    preset === "golden"
      ? [-3.4, 2.35, 1.85]
      : preset === "evening" || preset === "night"
        ? [-2.8, 3.1, 1.5]
        : [-2.9, 3.55, 1.8];

  return {
    preset,
    background: atmosphere.background,
    exposure: atmosphere.exposure,
    environmentIntensity,
    groups: resolvedGroups,
    hemisphere: {
      skyColor: atmosphere.hemiSky,
      groundColor: atmosphere.hemiGround,
      intensity: hemiIntensity,
    },
    keyLight: {
      color: presetWeights.daylight.colour,
      intensity: keyIntensity,
      position: keyPos,
    },
    fillLight: {
      color: atmosphere.fillColor,
      intensity: fillIntensity,
      position: [2.6, 2.1, 1.7],
    },
    ceilingLight: {
      color: presetWeights.ceiling.colour,
      intensity: ceilingIntensity,
      position: [0, 2.55, -0.1],
    },
    lampPrimary: {
      color: presetWeights.lamps.colour,
      intensity: lampPrimaryIntensity,
      position: [1.45, 1.52, -0.95],
    },
    lampSecondary: {
      color: presetWeights.lamps.colour,
      intensity: lampSecondaryIntensity,
      position: [-1.45, 1.38, -0.88],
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
