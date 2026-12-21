import type { RoomPack } from "@/lib/configurator/schema";

/**
 * True-metre architectural shell dimensions for kitchen-01.
 */
export const KITCHEN_01_DIMENSIONS = {
  widthM: 5.6,
  depthM: 4.4,
  heightM: 3.0,
  skirtingHeightM: 0.11,
} as const;

/**
 * Room Pack manifest for kitchen-01.
 * Placeholder asset keys are used until GLB/KTX2 assets are baked and published.
 */
export const KITCHEN_01_ROOM_PACK: RoomPack = {
  id: "kitchen-01",
  version: 1,
  name: "Kitchen",
  shell: { glb: "[PLACEHOLDER:rooms/kitchen-01/v1/shell.glb]", bytes: 0 },
  panorama: { webp: "[PLACEHOLDER:rooms/kitchen-01/v1/panorama.webp]", bytes: 0 },
  lightGroups: [
    {
      id: "daylight",
      lightmap: "[PLACEHOLDER:kitchen-01/lm-daylight.ktx2]",
      bytes: 0,
      defaultColour: "#FFFFFF",
      defaultIntensity: 1.0,
    },
    {
      id: "ceiling",
      lightmap: "[PLACEHOLDER:kitchen-01/lm-ceiling.ktx2]",
      bytes: 0,
      defaultColour: "#FFE8C8",
      defaultIntensity: 0.25,
    },
    {
      id: "lamps",
      lightmap: "[PLACEHOLDER:kitchen-01/lm-lamps.ktx2]",
      bytes: 0,
      defaultColour: "#FFD494",
      defaultIntensity: 0.15,
    },
  ],
  presets: [
    {
      id: "daylight",
      weights: {
        daylight: { intensity: 1.0, colour: "#FFFFFF" },
        ceiling: { intensity: 0.15, colour: "#FFE8C8" },
        lamps: { intensity: 0.0, colour: "#FFD494" },
      },
    },
    {
      id: "golden",
      weights: {
        daylight: { intensity: 0.55, colour: "#FFD9A8" },
        ceiling: { intensity: 0.3, colour: "#FFE6C4" },
        lamps: { intensity: 0.35, colour: "#FFD08A" },
      },
    },
    {
      id: "evening",
      weights: {
        daylight: { intensity: 0.08, colour: "#7F9BC8" },
        ceiling: { intensity: 0.65, colour: "#FFE0B0" },
        lamps: { intensity: 0.85, colour: "#FFC878" },
      },
    },
    {
      id: "night",
      weights: {
        daylight: { intensity: 0.0, colour: "#7F9BC8" },
        ceiling: { intensity: 0.4, colour: "#FFDDAA" },
        lamps: { intensity: 0.9, colour: "#FFC070" },
      },
    },
  ],
  surfaces: [
    {
      id: "wall_main",
      label: "Walls",
      mesh: "surf__wall_main",
      allowedGroups: ["Paint and wall finish looks", "Colour families"],
      reversibility: "landlord-approval",
      uvScaleM: 1.0,
    },
    {
      id: "wall_feature",
      label: "Feature wall",
      mesh: "surf__wall_feature",
      allowedGroups: ["Stone and tile", "Wood finishes", "Paint and wall finish looks", "Colour families"],
      reversibility: "landlord-approval",
      uvScaleM: 1.0,
    },
    {
      id: "floor",
      label: "Flooring",
      mesh: "surf__floor",
      allowedGroups: ["Stone and tile", "Wood finishes"],
      reversibility: "permanent",
      uvScaleM: 1.0,
    },
    {
      id: "skirting",
      label: "Skirting",
      mesh: "surf__skirting",
      allowedGroups: ["Paint and wall finish looks", "Wood finishes", "Colour families"],
      reversibility: "permanent",
      uvScaleM: 1.0,
    },
    {
      id: "ceiling",
      label: "Ceiling",
      mesh: "surf__ceiling",
      allowedGroups: ["Paint and wall finish looks", "Colour families"],
      reversibility: "landlord-approval",
      uvScaleM: 1.0,
    },
  ],
  slots: [
    {
      id: "kitchen_island",
      label: "Kitchen island",
      anchor: "slot__kitchen_island",
      categories: ["kitchen-island"],
      footprintM: { w: 2.4, d: 1.0, h: 0.92 },
    },
    {
      id: "bar_stools",
      label: "Bar stools",
      anchor: "slot__bar_stools",
      categories: ["seating-bar"],
      footprintM: { w: 2.1, d: 0.5, h: 0.95 },
    },
    {
      id: "cabinetry_main",
      label: "Cabinetry",
      anchor: "slot__cabinetry_main",
      categories: ["kitchen-cabinetry"],
      footprintM: { w: 4.2, d: 0.65, h: 2.4 },
    },
    {
      id: "backsplash_wall",
      label: "Backsplash",
      anchor: "slot__backsplash_wall",
      categories: ["kitchen-backsplash"],
      footprintM: { w: 4.2, d: 0.04, h: 0.65 },
    },
    {
      id: "pendant_island",
      label: "Island pendants",
      anchor: "slot__pendant_island",
      categories: ["lighting-ceiling"],
      footprintM: { w: 1.8, d: 0.35, h: 0.9 },
    },
    {
      id: "range_hood",
      label: "Range hood",
      anchor: "slot__range_hood",
      categories: ["kitchen-appliance"],
      footprintM: { w: 0.9, d: 0.55, h: 0.9 },
    },
    {
      id: "counter_decor",
      label: "Counter styling",
      anchor: "slot__counter_decor",
      categories: ["decor-small"],
      footprintM: { w: 0.7, d: 0.35, h: 0.42 },
    },
    {
      id: "plant_corner",
      label: "Corner plant",
      anchor: "slot__plant_corner",
      categories: ["plant-large"],
      footprintM: { w: 0.65, d: 0.65, h: 1.65 },
    },
    {
      id: "runner_rug",
      label: "Kitchen runner",
      anchor: "slot__runner_rug",
      categories: ["rug"],
      footprintM: { w: 2.92, d: 0.76, h: 0.02 },
    },
  ],
  viewpoints: [
    { id: "vp_hero", label: "Overview", node: "vp__hero", fovPortrait: 65, fovLandscape: 55 },
    { id: "vp_island", label: "Island & stools", node: "vp__island", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_cabinetry", label: "Cabinetry & hob", node: "vp__cabinetry", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_window", label: "Window", node: "vp__window", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_corner", label: "Corner", node: "vp__corner", fovPortrait: 64, fovLandscape: 54 },
  ],
  hotspots: [
    { id: "hs_kitchen_island", target: "slot", ref: "kitchen_island", node: "hs__kitchen_island" },
    { id: "hs_bar_stools", target: "slot", ref: "bar_stools", node: "hs__bar_stools" },
    { id: "hs_cabinetry_main", target: "slot", ref: "cabinetry_main", node: "hs__cabinetry_main" },
    { id: "hs_pendant_island", target: "slot", ref: "pendant_island", node: "hs__pendant_island" },
    { id: "hs_runner_rug", target: "slot", ref: "runner_rug", node: "hs__runner_rug" },
    { id: "hs_wall_main", target: "surface", ref: "wall_main", node: "hs__wall_main" },
    { id: "hs_floor", target: "surface", ref: "floor", node: "hs__floor" },
  ],
};
