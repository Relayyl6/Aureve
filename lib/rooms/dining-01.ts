import type { RoomPack } from "@/lib/configurator/schema";

/**
 * True-metre architectural shell dimensions for dining-01.
 */
export const DINING_01_DIMENSIONS = {
  widthM: 5.6,
  depthM: 4.4,
  heightM: 3.0,
  skirtingHeightM: 0.11,
} as const;

/**
 * Room Pack manifest for dining-01.
 * Placeholder asset keys are used until GLB/KTX2 assets are baked and published.
 */
export const DINING_01_ROOM_PACK: RoomPack = {
  id: "dining-01",
  version: 1,
  name: "Dining Studio",
  shell: { glb: "[PLACEHOLDER:rooms/dining-01/v1/shell.glb]", bytes: 0 },
  panorama: { webp: "[PLACEHOLDER:rooms/dining-01/v1/panorama.webp]", bytes: 0 },
  lightGroups: [
    {
      id: "daylight",
      lightmap: "[PLACEHOLDER:dining-01/lm-daylight.ktx2]",
      bytes: 0,
      defaultColour: "#FFFFFF",
      defaultIntensity: 1.0,
    },
    {
      id: "ceiling",
      lightmap: "[PLACEHOLDER:dining-01/lm-ceiling.ktx2]",
      bytes: 0,
      defaultColour: "#FFE6C4",
      defaultIntensity: 0.0,
    },
    {
      id: "lamps",
      lightmap: "[PLACEHOLDER:dining-01/lm-lamps.ktx2]",
      bytes: 0,
      defaultColour: "#FFD08A",
      defaultIntensity: 0.0,
    },
  ],
  presets: [
    {
      id: "daylight",
      weights: {
        daylight: { intensity: 1.0, colour: "#FFFFFF" },
        ceiling: { intensity: 0.0, colour: "#FFE6C4" },
        lamps: { intensity: 0.0, colour: "#FFD08A" },
      },
    },
    {
      id: "golden",
      weights: {
        daylight: { intensity: 0.55, colour: "#FFD9A8" },
        ceiling: { intensity: 0.25, colour: "#FFE6C4" },
        lamps: { intensity: 0.3, colour: "#FFD08A" },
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
      allowedGroups: ["Paint and wall finish looks", "Wood finishes", "Stone and tile", "Colour families"],
      reversibility: "landlord-approval",
      uvScaleM: 1.0,
    },
    {
      id: "floor",
      label: "Flooring",
      mesh: "surf__floor",
      allowedGroups: ["Wood finishes", "Stone and tile"],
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
      id: "dining_table",
      label: "Dining table",
      anchor: "slot__dining_table",
      categories: ["table-dining"],
      footprintM: { w: 2.4, d: 1.05, h: 0.76 },
    },
    {
      id: "dining_chairs",
      label: "Dining chairs",
      anchor: "slot__dining_chairs",
      categories: ["seating-dining"],
      footprintM: { w: 2.6, d: 1.6, h: 0.84 },
    },
    {
      id: "credenza_main",
      label: "Credenza",
      anchor: "slot__credenza_main",
      categories: ["storage-credenza"],
      footprintM: { w: 1.9, d: 0.48, h: 0.82 },
    },
    {
      id: "chandelier_main",
      label: "Chandelier",
      anchor: "slot__chandelier_main",
      categories: ["lighting-ceiling"],
      footprintM: { w: 1.1, d: 0.45, h: 0.75 },
    },
    {
      id: "dining_rug",
      label: "Dining rug",
      anchor: "slot__dining_rug",
      categories: ["rug"],
      footprintM: { w: 3.2, d: 2.4, h: 0.04 },
    },
    {
      id: "wall_art_main",
      label: "Wall art",
      anchor: "slot__wall_art_main",
      categories: ["wall-art"],
      footprintM: { w: 1.3, d: 0.06, h: 0.9 },
    },
    {
      id: "plant_corner",
      label: "Corner plant",
      anchor: "slot__plant_corner",
      categories: ["plant-large"],
      footprintM: { w: 0.7, d: 0.7, h: 1.75 },
    },
    {
      id: "curtains",
      label: "Curtains",
      anchor: "slot__curtains",
      categories: ["window-treatment"],
      footprintM: { w: 3.0, d: 0.28, h: 2.9 },
    },
    {
      id: "bar_cart",
      label: "Bar cart",
      anchor: "slot__bar_cart",
      categories: ["storage-bar"],
      footprintM: { w: 0.86, d: 0.44, h: 0.84 },
    },
    {
      id: "wall_sconces",
      label: "Wall sconces",
      anchor: "slot__wall_sconces",
      categories: ["lighting-wall"],
      footprintM: { w: 2.6, d: 0.16, h: 0.42 },
    },
  ],
  viewpoints: [
    { id: "vp_hero", label: "Overview", node: "vp__hero", fovPortrait: 65, fovLandscape: 55 },
    { id: "vp_table", label: "Table & chairs", node: "vp__table", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_credenza", label: "Credenza & art", node: "vp__credenza", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_window", label: "Window & drapes", node: "vp__window", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_corner", label: "Bar & corner", node: "vp__corner", fovPortrait: 62, fovLandscape: 52 },
  ],
  hotspots: [
    { id: "hs_dining_table", target: "slot", ref: "dining_table", node: "hs__dining_table" },
    { id: "hs_dining_chairs", target: "slot", ref: "dining_chairs", node: "hs__dining_chairs" },
    { id: "hs_credenza_main", target: "slot", ref: "credenza_main", node: "hs__credenza_main" },
    { id: "hs_chandelier_main", target: "slot", ref: "chandelier_main", node: "hs__chandelier_main" },
    { id: "hs_wall_feature", target: "surface", ref: "wall_feature", node: "hs__wall_feature" },
    { id: "hs_dining_rug", target: "slot", ref: "dining_rug", node: "hs__dining_rug" },
    { id: "hs_bar_cart", target: "slot", ref: "bar_cart", node: "hs__bar_cart" },
    { id: "hs_wall_sconces", target: "slot", ref: "wall_sconces", node: "hs__wall_sconces" },
  ],
};
