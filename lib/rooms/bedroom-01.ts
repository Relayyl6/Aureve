import type { RoomPack } from "@/lib/configurator/schema";

/**
 * True-metre architectural shell dimensions for bedroom-01.
 */
export const BEDROOM_01_DIMENSIONS = {
  widthM: 5.6,
  depthM: 4.4,
  heightM: 3.0,
  skirtingHeightM: 0.11,
} as const;

/**
 * Room Pack manifest for bedroom-01.
 * Placeholder asset keys are used until GLB/KTX2 assets are baked and published.
 */
export const BEDROOM_01_ROOM_PACK: RoomPack = {
  id: "bedroom-01",
  version: 1,
  name: "Single Bedroom",
  shell: { glb: "[PLACEHOLDER:rooms/bedroom-01/v1/shell.glb]", bytes: 0 },
  panorama: { webp: "[PLACEHOLDER:rooms/bedroom-01/v1/panorama.webp]", bytes: 0 },
  lightGroups: [
    {
      id: "daylight",
      lightmap: "[PLACEHOLDER:bedroom-01/lm-daylight.ktx2]",
      bytes: 0,
      defaultColour: "#FFFFFF",
      defaultIntensity: 1.0,
    },
    {
      id: "ceiling",
      lightmap: "[PLACEHOLDER:bedroom-01/lm-ceiling.ktx2]",
      bytes: 0,
      defaultColour: "#FFE6C4",
      defaultIntensity: 0.0,
    },
    {
      id: "lamps",
      lightmap: "[PLACEHOLDER:bedroom-01/lm-lamps.ktx2]",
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
        ceiling: { intensity: 0.2, colour: "#FFE6C4" },
        lamps: { intensity: 0.3, colour: "#FFD08A" },
      },
    },
    {
      id: "evening",
      weights: {
        daylight: { intensity: 0.08, colour: "#7F9BC8" },
        ceiling: { intensity: 0.5, colour: "#FFE0B0" },
        lamps: { intensity: 0.85, colour: "#FFC878" },
      },
    },
    {
      id: "night",
      weights: {
        daylight: { intensity: 0.0, colour: "#7F9BC8" },
        ceiling: { intensity: 0.25, colour: "#FFDDAA" },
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
      id: "bed_main",
      label: "Bed & headboard",
      anchor: "slot__bed_main",
      categories: ["bed-primary"],
      footprintM: { w: 1.85, d: 2.15, h: 1.35 },
    },
    {
      id: "bedding_set",
      label: "Bedding & throws",
      anchor: "slot__bedding_set",
      categories: ["soft-bedding"],
      footprintM: { w: 1.75, d: 2.05, h: 0.55 },
    },
    {
      id: "nightstands",
      label: "Nightstands",
      anchor: "slot__nightstands",
      categories: ["table-nightstand"],
      footprintM: { w: 0.55, d: 0.45, h: 0.58 },
    },
    {
      id: "bedroom_rug",
      label: "Area rug",
      anchor: "slot__bedroom_rug",
      categories: ["rug"],
      footprintM: { w: 2.6, d: 2.0, h: 0.04 },
    },
    {
      id: "reading_chair",
      label: "Reading chair",
      anchor: "slot__reading_chair",
      categories: ["seating-accent"],
      footprintM: { w: 0.82, d: 0.84, h: 0.88 },
    },
    {
      id: "wardrobe_main",
      label: "Wardrobe",
      anchor: "slot__wardrobe_main",
      categories: ["storage-wardrobe"],
      footprintM: { w: 2.0, d: 0.62, h: 2.4 },
    },
    {
      id: "pendant_main",
      label: "Ceiling pendant",
      anchor: "slot__pendant_main",
      categories: ["lighting-ceiling"],
      footprintM: { w: 0.55, d: 0.55, h: 0.75 },
    },
    {
      id: "wall_art_main",
      label: "Wall art",
      anchor: "slot__wall_art_main",
      categories: ["wall-art"],
      footprintM: { w: 1.1, d: 0.06, h: 0.8 },
    },
    {
      id: "plant_corner",
      label: "Corner plant",
      anchor: "slot__plant_corner",
      categories: ["plant-large"],
      footprintM: { w: 0.65, d: 0.65, h: 1.65 },
    },
    {
      id: "curtains",
      label: "Curtains",
      anchor: "slot__curtains",
      categories: ["window-treatment"],
      footprintM: { w: 2.8, d: 0.28, h: 2.85 },
    },
    {
      id: "bed_bench",
      label: "Bed bench",
      anchor: "slot__bed_bench",
      categories: ["seating-small"],
      footprintM: { w: 1.48, d: 0.46, h: 0.46 },
    },
    {
      id: "dressing_table",
      label: "Dressing table",
      anchor: "slot__dressing_table",
      categories: ["table-console"],
      footprintM: { w: 1.15, d: 0.46, h: 1.45 },
    },
  ],
  viewpoints: [
    { id: "vp_hero", label: "Overview", node: "vp__hero", fovPortrait: 65, fovLandscape: 55 },
    { id: "vp_bed", label: "Bed & headboard", node: "vp__bed", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_corner", label: "Reading corner", node: "vp__corner", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_wardrobe", label: "Wardrobe", node: "vp__wardrobe", fovPortrait: 62, fovLandscape: 52 },
    { id: "vp_window", label: "Window", node: "vp__window", fovPortrait: 62, fovLandscape: 52 },
  ],
  hotspots: [
    { id: "hs_bed_main", target: "slot", ref: "bed_main", node: "hs__bed_main" },
    { id: "hs_bedding_set", target: "slot", ref: "bedding_set", node: "hs__bedding_set" },
    { id: "hs_wardrobe_main", target: "slot", ref: "wardrobe_main", node: "hs__wardrobe_main" },
    { id: "hs_reading_chair", target: "slot", ref: "reading_chair", node: "hs__reading_chair" },
    { id: "hs_wall_feature", target: "surface", ref: "wall_feature", node: "hs__wall_feature" },
    { id: "hs_bedroom_rug", target: "slot", ref: "bedroom_rug", node: "hs__bedroom_rug" },
    { id: "hs_bed_bench", target: "slot", ref: "bed_bench", node: "hs__bed_bench" },
    { id: "hs_dressing_table", target: "slot", ref: "dressing_table", node: "hs__dressing_table" },
  ],
};
