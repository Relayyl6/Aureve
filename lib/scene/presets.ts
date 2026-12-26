import type { LightingPreset } from "@/lib/configurator/schema";
import { CATALOG_BY_ID, type CatalogEntry } from "./catalog";
import {
  buildDefaultOpeningsForRoom,
  getFloorPlanTemplateById,
  getHouseTemplates,
  mapRoomKindToPackId,
  templateToFloorPlan,
} from "./floorplan";
import type {
  HouseTypeId,
  MaterialChoice,
  RoomKind,
  SceneDocument,
  SceneObject,
} from "./schema";
import { snapPositionToRoomBounds } from "./spatial";

export type PresetRoomType = RoomKind | "study";

type ThemeCuration = {
  id: string;
  lightingPreset: LightingPreset;
  surfaces: {
    floor: MaterialChoice;
    wall: MaterialChoice;
    feature_wall: MaterialChoice;
    ceiling: MaterialChoice;
  };
  /** Curated catalog IDs & optional material/tint overrides per role */
  picks: {
    sofa: string;
    sofaCompact: string;
    sofaColor?: string;
    sofaMaterial?: string;
    chair: string;
    chairColor?: string;
    coffeeTable: string;
    mediaUnit: string;
    tv: string;
    shelf: string;
    storage: string;
    bed: string;
    bedColor?: string;
    bedside: string;
    wardrobe: string;
    diningTable: string;
    diningChair: string;
    desk: string;
    kitchenIsland: string;
    cabinetry: string;
    ceilingLight: string;
    diningLight: string;
    floorLamp: string;
    tableLamp: string;
    wallSconce: string;
    windowCovering: string;
    curtainColor?: string;
    rug: string;
    rugColor?: string;
    artwork: string;
    artAccentColor?: string;
    mirror: string;
    plant: string;
    decor: string;
    ac: string;
    fan: string;
    wallSocket: string;
  };
};

const THEME_CURATIONS: Record<string, ThemeCuration> = {
  sports: {
    id: "sports",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_walnut", tint: "#4A3528" },
      wall: { materialId: "mat_097", tint: "#EBE4DA" },
      feature_wall: { materialId: "mat_fluted_oak", tint: "#4E3626" },
      ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#F5F0E7" },
    },
    picks: {
      sofa: "itm_sofa_modular",
      sofaCompact: "itm_sofa_velvet",
      sofaColor: "#7A1B2C",
      sofaMaterial: "mat_velvet",
      chair: "itm_chair_a_wing",
      chairColor: "#1B4D38",
      coffeeTable: "itm_coffee_glass_brass",
      mediaUnit: "itm_media_low",
      tv: "itm_tv_cinema_screen",
      shelf: "shelf_trophy_vitrine",
      storage: "itm_storage_marble_credenza",
      bed: "itm_bed_wingback",
      bedColor: "#7A1B2C",
      bedside: "itm_nightstand_floating",
      wardrobe: "itm_wardrobe_glass",
      diningTable: "itm_dining_walnut",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_gaming",
      kitchenIsland: "itm_island_dark",
      cabinetry: "itm_cab_fluted_walnut",
      ceilingLight: "itm_chand_halo",
      diningLight: "itm_chand_sputnik",
      floorLamp: "itm_0362",
      tableLamp: "itm_lamp_brass_library",
      wallSconce: "itm_sconce_double_brass",
      windowCovering: "itm_0387",
      curtainColor: "#26252B",
      rug: "itm_rug_geometric",
      rugColor: "#3D393A",
      artwork: "art_jersey_box",
      artAccentColor: "#8F1D24",
      mirror: "itm_mirror_round",
      plant: "itm_plant_fiddle_fig",
      decor: "itm_decor_trophy_set",
      ac: "itm_ac_split_obsidian",
      fan: "itm_fan_matte_black",
      wallSocket: "itm_socket_obsidian",
    },
  },

  anime: {
    id: "anime",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_pale_ash", tint: "#CBB89E" },
      wall: { materialId: "mat_097", tint: "#E9E6E2" },
      feature_wall: { materialId: "mat_indigo_plaster", tint: "#232A46" },
      ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#F3F1EE" },
    },
    picks: {
      sofa: "itm_sofa_modular",
      sofaCompact: "itm_sofa_loveseat",
      sofaColor: "#34394C",
      sofaMaterial: "mat_linen",
      chair: "itm_chair_a_swivel",
      chairColor: "#D8D3CC",
      coffeeTable: "itm_coffee_round_oak",
      mediaUnit: "itm_media_floating",
      tv: "itm_tv_oled_65",
      shelf: "itm_shelf_collector",
      storage: "itm_storage_credenza",
      bed: "itm_bed_platform_oak",
      bedColor: "#E4E0DB",
      bedside: "itm_nightstand_floating",
      wardrobe: "itm_wardrobe_glass",
      diningTable: "itm_dining_fluted_oak",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_gaming",
      kitchenIsland: "itm_island_dark",
      cabinetry: "itm_cab_shaker",
      ceilingLight: "itm_pend_washi",
      diningLight: "itm_pend_washi",
      floorLamp: "itm_floor_tripod",
      tableLamp: "itm_lamp_mushroom",
      wallSconce: "itm_sconce_halo",
      windowCovering: "itm_blinds_roller",
      curtainColor: "#3B3E4A",
      rug: "itm_rug_geometric",
      rugColor: "#CFCBC6",
      artwork: "itm_art_monochrome",
      mirror: "itm_mirror_pebble",
      plant: "itm_plant_bonsai",
      decor: "itm_decor_books_candle",
      ac: "itm_ac_split_obsidian",
      fan: "itm_fan_matte_black",
      wallSocket: "itm_socket_obsidian",
    },
  },

  "oak-heritage": {
    id: "oak-heritage",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_001", tint: "#C4A47A" },
      wall: { materialId: "mat_limewash", tint: "#EFE7D8" },
      feature_wall: { materialId: "mat_fluted_oak", tint: "#A88255" },
      ceiling: { materialId: "mat_097", tint: "#FAF7F2" },
    },
    picks: {
      sofa: "itm_0002",
      sofaCompact: "itm_sofa_loveseat",
      sofaColor: "#EDE6DA",
      sofaMaterial: "mat_boucle",
      chair: "itm_chair_a_sling",
      chairColor: "#9C5B42",
      coffeeTable: "itm_0042",
      mediaUnit: "itm_media_low",
      tv: "itm_tv_frame_65",
      shelf: "itm_shelf_arch",
      storage: "itm_storage_credenza",
      bed: "itm_bed_canopy",
      bedColor: "#E5DAC8",
      bedside: "itm_nightstand_drawer",
      wardrobe: "itm_wardrobe_fluted",
      diningTable: "itm_dining_fluted_oak",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_studio",
      kitchenIsland: "itm_island_travertine_oak",
      cabinetry: "itm_cab_shaker",
      ceilingLight: "itm_0345",
      diningLight: "itm_chand_drum",
      floorLamp: "itm_floor_tripod",
      tableLamp: "itm_lamp_ceramic",
      wallSconce: "itm_sconce_alabaster",
      windowCovering: "itm_0385",
      curtainColor: "#EFE8DC",
      rug: "itm_rug_round_jute",
      rugColor: "#D2BC99",
      artwork: "itm_art_diptych",
      mirror: "itm_mirror_arch",
      plant: "itm_plant_olive",
      decor: "itm_decor_vessels",
      ac: "itm_ac_split_white",
      fan: "itm_fan_oak_3blade",
      wallSocket: "itm_socket_brass",
    },
  },

  "lifestyle-music": {
    id: "lifestyle-music",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_walnut", tint: "#5C402E" },
      wall: { materialId: "mat_limewash", tint: "#E9DFD0" },
      feature_wall: { materialId: "mat_walnut", tint: "#4E3626" },
      ceiling: { materialId: "mat_097", tint: "#F5EFE5" },
    },
    picks: {
      sofa: "itm_sofa_velvet",
      sofaCompact: "itm_sofa_loveseat",
      sofaColor: "#6B2A35",
      sofaMaterial: "mat_velvet",
      chair: "itm_chair_a_sling",
      chairColor: "#8C5236",
      coffeeTable: "itm_coffee_round_oak",
      mediaUnit: "itm_media_low",
      tv: "itm_tv_oled_65",
      shelf: "itm_shelf_arch",
      storage: "itm_storage_credenza",
      bed: "itm_bed_upholstered",
      bedColor: "#9C5B42",
      bedside: "itm_nightstand_drawer",
      wardrobe: "itm_wardrobe_fluted",
      diningTable: "itm_dining_walnut",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_studio",
      kitchenIsland: "itm_island_dark",
      cabinetry: "itm_cab_fluted_walnut",
      ceilingLight: "itm_chand_sputnik",
      diningLight: "itm_pend_sculptural_cone",
      floorLamp: "itm_0362",
      tableLamp: "itm_lamp_brass_library",
      wallSconce: "itm_sconce_double_brass",
      windowCovering: "itm_0387",
      curtainColor: "#5C2A32",
      rug: "itm_rug_geometric",
      rugColor: "#CBB89D",
      artwork: "itm_art_framed",
      mirror: "itm_mirror_round",
      plant: "itm_plant_fiddle_fig",
      decor: "itm_decor_turntable",
      ac: "itm_ac_split_obsidian",
      fan: "itm_fan_brass_caged",
      wallSocket: "itm_socket_brass",
    },
  },

  "lifestyle-film": {
    id: "lifestyle-film",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_walnut", tint: "#423026" },
      wall: { materialId: "mat_charcoal_plaster", tint: "#2E3038" },
      feature_wall: { materialId: "mat_indigo_plaster", tint: "#1B2A49" },
      ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#EAE4DA" },
    },
    picks: {
      sofa: "itm_sofa_velvet",
      sofaCompact: "itm_sofa_velvet",
      sofaColor: "#4E1424",
      sofaMaterial: "mat_velvet",
      chair: "itm_chair_a_wing",
      chairColor: "#1F2A44",
      coffeeTable: "itm_coffee_glass_brass",
      mediaUnit: "itm_media_low",
      tv: "itm_tv_cinema_screen",
      shelf: "shelf_trophy_vitrine",
      storage: "itm_storage_marble_credenza",
      bed: "itm_bed_wingback",
      bedColor: "#232B3A",
      bedside: "itm_nightstand_floating",
      wardrobe: "itm_wardrobe_glass",
      diningTable: "itm_dining_walnut",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_studio",
      kitchenIsland: "itm_island_dark",
      cabinetry: "itm_cab_fluted_walnut",
      ceilingLight: "itm_flush_recessed_arch",
      diningLight: "itm_pend_sculptural_cone",
      floorLamp: "itm_floor_alabaster",
      tableLamp: "itm_lamp_brass_library",
      wallSconce: "itm_sconce_double_brass",
      windowCovering: "itm_0387",
      curtainColor: "#1B2A49",
      rug: "itm_rug_geometric",
      rugColor: "#3D3A3E",
      artwork: "itm_art_monochrome",
      mirror: "itm_mirror_round",
      plant: "itm_plant_fiddle_fig",
      decor: "itm_decor_books_candle",
      ac: "itm_ac_split_obsidian",
      fan: "itm_fan_matte_black",
      wallSocket: "itm_socket_obsidian",
    },
  },

  "lifestyle-travel": {
    id: "lifestyle-travel",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_terrazzo", tint: "#DED4C4" },
      wall: { materialId: "mat_limewash", tint: "#F2E9DC" },
      feature_wall: { materialId: "mat_venetian", tint: "#B77B5B" },
      ceiling: { materialId: "mat_limewash", tint: "#F7F1E8" },
    },
    picks: {
      sofa: "itm_0002",
      sofaCompact: "itm_sofa_loveseat",
      sofaColor: "#EAE0D0",
      sofaMaterial: "mat_linen",
      chair: "itm_chair_a_sling",
      chairColor: "#9C5B42",
      coffeeTable: "itm_coffee_nesting",
      mediaUnit: "itm_media_low",
      tv: "itm_tv_frame_65",
      shelf: "itm_shelf_arch",
      storage: "itm_storage_woven_cabinet",
      bed: "itm_bed_canopy",
      bedColor: "#E5D8C5",
      bedside: "itm_nightstand_pedestal",
      wardrobe: "itm_wardrobe_sliding_oak",
      diningTable: "itm_dining_fluted_oak",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_minimal_study",
      kitchenIsland: "itm_island_travertine_oak",
      cabinetry: "itm_cab_shaker",
      ceilingLight: "itm_pend_woven_rattan",
      diningLight: "itm_pend_woven_rattan",
      floorLamp: "itm_floor_tripod",
      tableLamp: "itm_lamp_ceramic",
      wallSconce: "itm_sconce_alabaster",
      windowCovering: "itm_blinds_roman",
      curtainColor: "#C5A882",
      rug: "itm_rug_round_jute",
      rugColor: "#CEB792",
      artwork: "itm_art_diptych",
      mirror: "itm_mirror_pebble",
      plant: "itm_plant_olive",
      decor: "itm_decor_books_candle",
      ac: "itm_ac_split_white",
      fan: "itm_fan_oak_3blade",
      wallSocket: "itm_socket_brass",
    },
  },

  "lifestyle-art": {
    id: "lifestyle-art",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_honed_marble", tint: "#ECE7DF" },
      wall: { materialId: "mat_gallery_white", tint: "#F7F5F0" },
      feature_wall: { materialId: "mat_travertine", tint: "#E2D7C6" },
      ceiling: { materialId: "mat_gallery_white", tint: "#FAF9F6" },
    },
    picks: {
      sofa: "itm_0002",
      sofaCompact: "itm_sofa_loveseat",
      sofaColor: "#EDE6DA",
      sofaMaterial: "mat_boucle",
      chair: "itm_chair_a_swivel",
      chairColor: "#5B2A86",
      coffeeTable: "itm_0042",
      mediaUnit: "itm_media_travertine",
      tv: "itm_tv_frame_65",
      shelf: "itm_shelf_gallery_ledges",
      storage: "itm_storage_marble_credenza",
      bed: "itm_bed_upholstered",
      bedColor: "#EDE6DA",
      bedside: "itm_nightstand_pedestal",
      wardrobe: "itm_wardrobe_fluted",
      diningTable: "itm_dining_marble",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_minimal_study",
      kitchenIsland: "itm_island_marble",
      cabinetry: "itm_cab_plaster_minimal",
      ceilingLight: "itm_flush_track",
      diningLight: "itm_pend_ribbed_globe",
      floorLamp: "itm_floor_alabaster",
      tableLamp: "itm_lamp_mushroom",
      wallSconce: "itm_sconce_halo",
      windowCovering: "itm_blinds_roller",
      curtainColor: "#EAE5DC",
      rug: "itm_0415",
      rugColor: "#E5DDD0",
      artwork: "itm_art_framed",
      mirror: "itm_mirror_pebble",
      plant: "itm_plant_dried_palms",
      decor: "itm_decor_vessels",
      ac: "itm_ac_cassette",
      fan: "itm_fan_oak_3blade",
      wallSocket: "itm_socket_ivory",
    },
  },

  japandi: {
    id: "japandi",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_pale_ash", tint: "#D5C3AA" },
      wall: { materialId: "mat_limewash", tint: "#F1EAE0" },
      feature_wall: { materialId: "mat_fluted_oak", tint: "#C2A178" },
      ceiling: { materialId: "mat_limewash", tint: "#F7F2E8" },
    },
    picks: {
      sofa: "itm_0002",
      sofaCompact: "itm_sofa_loveseat",
      sofaColor: "#E7DFD2",
      sofaMaterial: "mat_linen",
      chair: "itm_chair_a_swivel",
      chairColor: "#D8CEBC",
      coffeeTable: "itm_coffee_round_oak",
      mediaUnit: "itm_media_floating",
      tv: "itm_tv_frame_65",
      shelf: "itm_shelf_gallery_ledges",
      storage: "itm_storage_woven_cabinet",
      bed: "itm_bed_platform_oak",
      bedColor: "#EFE8DC",
      bedside: "itm_nightstand_drawer",
      wardrobe: "itm_wardrobe_sliding_oak",
      diningTable: "itm_dining_fluted_oak",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_minimal_study",
      kitchenIsland: "itm_island_travertine_oak",
      cabinetry: "itm_cab_shaker",
      ceilingLight: "itm_pend_washi",
      diningLight: "itm_pend_washi",
      floorLamp: "itm_floor_tripod",
      tableLamp: "itm_lamp_ceramic",
      wallSconce: "itm_sconce_halo",
      windowCovering: "itm_blinds_wood",
      curtainColor: "#C2A178",
      rug: "itm_rug_round_jute",
      rugColor: "#D2BC99",
      artwork: "itm_art_diptych",
      mirror: "itm_mirror_pebble",
      plant: "itm_plant_bonsai",
      decor: "itm_decor_vessels",
      ac: "itm_ac_split_white",
      fan: "itm_fan_oak_3blade",
      wallSocket: "itm_socket_ivory",
    },
  },

  "contemporary-luxury": {
    id: "contemporary-luxury",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_honed_marble", tint: "#EAE4DB" },
      wall: { materialId: "mat_097", tint: "#F3ECE2" },
      feature_wall: { materialId: "mat_venetian", tint: "#58222D" },
      ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#FAF7F2" },
    },
    picks: {
      sofa: "itm_sofa_velvet",
      sofaCompact: "itm_sofa_velvet",
      sofaColor: "#5C1B2C",
      sofaMaterial: "mat_velvet",
      chair: "itm_chair_a_swivel",
      chairColor: "#EDE6DA",
      coffeeTable: "itm_coffee_nesting",
      mediaUnit: "itm_media_travertine",
      tv: "itm_tv_frame_65",
      shelf: "itm_shelf_arch",
      storage: "itm_storage_marble_credenza",
      bed: "itm_bed_wingback",
      bedColor: "#58222D",
      bedside: "itm_nightstand_drawer",
      wardrobe: "itm_wardrobe_glass",
      diningTable: "itm_dining_marble",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_studio",
      kitchenIsland: "itm_island_marble",
      cabinetry: "itm_cab_fluted_walnut",
      ceilingLight: "itm_0345",
      diningLight: "itm_0345",
      floorLamp: "itm_0362",
      tableLamp: "itm_lamp_brass_library",
      wallSconce: "itm_sconce_alabaster",
      windowCovering: "itm_curtain_layered",
      curtainColor: "#58222D",
      rug: "itm_0415",
      rugColor: "#E4D9C8",
      artwork: "itm_art_framed",
      mirror: "itm_mirror_arch",
      plant: "itm_plant_fiddle_fig",
      decor: "itm_decor_vessels",
      ac: "itm_ac_cassette",
      fan: "itm_fan_brass_caged",
      wallSocket: "itm_socket_brass",
    },
  },

  neutral: {
    id: "neutral",
    lightingPreset: "daylight",
    surfaces: {
      floor: { materialId: "mat_001", tint: "#C4A47A" },
      wall: { materialId: "mat_097", tint: "#F4EEE3" },
      feature_wall: { materialId: "mat_travertine", tint: "#DDD0BC" },
      ceiling: { materialId: "mat_097", tint: "#FAF7F2" },
    },
    picks: {
      sofa: "itm_0002",
      sofaCompact: "itm_sofa_loveseat",
      sofaColor: "#EDE6DA",
      sofaMaterial: "mat_boucle",
      chair: "itm_chair_a_swivel",
      chairColor: "#DDD3C2",
      coffeeTable: "itm_0042",
      mediaUnit: "itm_media_low",
      tv: "itm_tv_frame_65",
      shelf: "itm_shelf_arch",
      storage: "itm_storage_credenza",
      bed: "itm_bed_upholstered",
      bedColor: "#DFD5C5",
      bedside: "itm_nightstand_drawer",
      wardrobe: "itm_wardrobe_fluted",
      diningTable: "itm_dining_marble",
      diningChair: "itm_chair_dining_oak",
      desk: "itm_desk_minimal_study",
      kitchenIsland: "itm_island_marble",
      cabinetry: "itm_cab_shaker",
      ceilingLight: "itm_chand_halo",
      diningLight: "itm_pend_linen_drum",
      floorLamp: "itm_0362",
      tableLamp: "itm_lamp_ceramic",
      wallSconce: "itm_sconce_alabaster",
      windowCovering: "itm_0385",
      curtainColor: "#EFE8DC",
      rug: "itm_0415",
      rugColor: "#DFD5C5",
      artwork: "itm_art_framed",
      mirror: "itm_mirror_round",
      plant: "itm_plant_olive",
      decor: "itm_decor_vessels",
      ac: "itm_ac_split_white",
      fan: "itm_fan_oak_3blade",
      wallSocket: "itm_socket_brass",
    },
  },
};

function roundMm(val: number): number {
  return Math.round(val * 1000) / 1000;
}

function getThemeCuration(themeId: string): ThemeCuration {
  const key = themeId.trim().toLowerCase();
  return THEME_CURATIONS[key] ?? THEME_CURATIONS.neutral!;
}

function makeSceneObject(
  id: string,
  catalogId: string,
  position: [number, number, number],
  rotationY: number,
  roomDims: { widthM: number; depthM: number; heightM: number },
  options?: {
    slotId?: string;
    label?: string;
    scale?: [number, number, number];
    partOverrides?: Record<string, Partial<MaterialChoice>>;
    state?: SceneObject["state"];
    skipClamp?: boolean;
  },
): SceneObject {
  const entry: CatalogEntry | undefined = CATALOG_BY_ID.get(catalogId);
  const parts: Record<string, MaterialChoice> = {};
  if (entry) {
    for (const part of entry.parts) {
      const override = options?.partOverrides?.[part.id];
      parts[part.id] = {
        materialId: override?.materialId ?? part.defaultMaterialId,
        tint: override?.tint ?? part.defaultColor,
        customColor: override?.customColor,
      };
    }
  }

  const defaultState: SceneObject["state"] =
    options?.state ??
    (entry?.movingPart === "drawer"
      ? { drawerOpen: false }
      : entry?.movingPart === "open_close"
        ? { curtainOpen: 0.3 }
        : entry?.movingPart === "spin"
          ? { fanSpinning: false }
          : entry?.movingPart === "door"
            ? { doorOpen: false }
            : undefined);

  const obj: SceneObject = {
    id,
    slotId: options?.slotId,
    catalogId: entry?.id ?? catalogId,
    label: options?.label ?? entry?.name ?? id,
    category: entry?.category ?? "decor",
    anchor: entry?.anchor ?? "floor",
    transform: {
      position: [...position],
      rotationY,
      scale: options?.scale ? [...options.scale] : [1, 1, 1],
    },
    dimsM: entry ? { ...entry.dimsM } : { w: 0.6, d: 0.6, h: 0.6 },
    parts,
    state: defaultState,
    visible: true,
    reversibility: entry?.reversibility ?? "removable",
  };

  if (!options?.skipClamp) {
    obj.transform.position = snapPositionToRoomBounds(obj, obj.transform.position, roomDims, false);
  }
  return obj;
}

function addLivingRoomObjects(
  objects: Record<string, SceneObject>,
  dims: { widthM: number; depthM: number; heightM: number },
  curation: ThemeCuration,
): void {
  const { widthM, depthM, heightM } = dims;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const p = curation.picks;

  // Pick sofa (use compact variant if room width < 4.75m and modular L-sectional would crowd)
  const sofaCatalogId =
    p.sofa === "itm_sofa_modular" && widthM < 4.75 ? p.sofaCompact : p.sofa;
  const sofaEntry = CATALOG_BY_ID.get(sofaCatalogId)!;
  // Sofa sits along west wall facing east (rotationY = Math.PI / 2):
  // world X extent = sofaEntry.dimsM.d, world Z extent = sofaEntry.dimsM.w
  const sofaHalfX = sofaEntry.dimsM.d / 2;
  const sofaHalfZ = sofaEntry.dimsM.w / 2;
  const sofaX = roundMm(-halfW + sofaHalfX + 0.12);
  // Keep north end clear of the north-west entry door swing (-halfD to -halfD + 0.85)
  const minSofaZ = -halfD + 0.96 + sofaHalfZ;
  const maxSofaZ = halfD - 0.14 - sofaHalfZ;
  const sofaZ = roundMm(
    minSofaZ <= maxSofaZ ? Math.min(maxSofaZ, Math.max(minSofaZ, 0.32)) : 0.28,
  );

  const sofaOverrides: Record<string, Partial<MaterialChoice>> = {};
  if (p.sofaColor || p.sofaMaterial) {
    sofaOverrides.upholstery = {
      materialId: p.sofaMaterial,
      tint: p.sofaColor,
    };
  }
  objects.obj_sofa_main = makeSceneObject(
    "obj_sofa_main",
    sofaCatalogId,
    [sofaX, 0, sofaZ],
    Math.PI / 2,
    dims,
    { slotId: "sofa_main", partOverrides: sofaOverrides },
  );

  // Coffee table placed at ideal 44 cm ergonomic distance in front of the sofa
  const coffeeEntry = CATALOG_BY_ID.get(p.coffeeTable)!;
  const coffeeRotY = coffeeEntry.dimsM.w > coffeeEntry.dimsM.d ? Math.PI / 2 : 0;
  const coffeeHalfX =
    (coffeeRotY === 0 ? coffeeEntry.dimsM.w : coffeeEntry.dimsM.d) / 2;
  const sofaRightX = sofaX + sofaHalfX;
  const coffeeX = roundMm(sofaRightX + 0.44 + coffeeHalfX);
  const coffeeZ = sofaZ;

  objects.obj_coffee_table = makeSceneObject(
    "obj_coffee_table",
    p.coffeeTable,
    [coffeeX, 0, coffeeZ],
    coffeeRotY,
    dims,
    { slotId: "coffee_table" },
  );

  // Area rug beneath sofa & coffee table (excluded from floor-solid overlap)
  const rugEntry = CATALOG_BY_ID.get(p.rug)!;
  const rugScaleX = roundMm(Math.min(1, (widthM - 1.1) / rugEntry.dimsM.w));
  const rugScaleZ = roundMm(Math.min(1, (depthM - 1.2) / rugEntry.dimsM.d));
  objects.obj_rug = makeSceneObject(
    "obj_rug",
    p.rug,
    [roundMm((sofaX + coffeeX) / 2 + 0.2), 0.01, sofaZ],
    0,
    dims,
    {
      slotId: "rug",
      scale: [rugScaleX, 1, rugScaleZ],
      partOverrides: p.rugColor ? { fabric: { tint: p.rugColor } } : undefined,
    },
  );

  // Accent chair facing the coffee table, safely clear of east window (maxX <= halfW - 0.50)
  const chairEntry = CATALOG_BY_ID.get(p.chair)!;
  const chairRadius = Math.hypot(chairEntry.dimsM.w, chairEntry.dimsM.d) / 2;
  const chairX = roundMm(
    Math.max(coffeeX + coffeeHalfX + 0.42 + chairRadius, halfW - 0.56 - chairRadius),
  );
  const clampedChairX = roundMm(Math.min(halfW - 0.52 - chairEntry.dimsM.w / 2, chairX));
  if (clampedChairX - chairEntry.dimsM.w / 2 > coffeeX + coffeeHalfX + 0.12) {
    objects.obj_chair_a = makeSceneObject(
      "obj_chair_a",
      p.chair,
      [clampedChairX, 0, roundMm(sofaZ - 0.08)],
      -Math.PI / 2,
      dims,
      {
        slotId: "chair_a",
        partOverrides: p.chairColor ? { upholstery: { tint: p.chairColor } } : undefined,
      },
    );
  }

  // Media console against north wall (east of the NW entry door swing)
  const mediaEntry = CATALOG_BY_ID.get(p.mediaUnit)!;
  const doorClearRightX = -halfW + 1.24;
  const availNorthW = halfW - 0.65 - doorClearRightX;
  const mediaScaleX = roundMm(Math.min(1, Math.max(0.65, availNorthW / mediaEntry.dimsM.w)));
  const mediaW = mediaEntry.dimsM.w * mediaScaleX;
  const mediaX = roundMm(doorClearRightX + mediaW / 2 + 0.14);
  const mediaY = mediaEntry.anchor === "wall" ? 0.36 : 0;
  const mediaZ = roundMm(-halfD + mediaEntry.dimsM.d / 2 + 0.06);

  objects.obj_media_unit = makeSceneObject(
    "obj_media_unit",
    p.mediaUnit,
    [mediaX, mediaY, mediaZ],
    0,
    dims,
    { slotId: "media_unit", scale: [mediaScaleX, 1, 1] },
  );

  // TV / Cinema screen centered above media console on north wall
  objects.obj_tv = makeSceneObject(
    "obj_tv",
    p.tv,
    [mediaX, 1.38, roundMm(-halfD + 0.04)],
    0,
    dims,
    { slotId: "tv" },
  );

  // Bookshelf or Illuminated Trophy Vitrine against south wall (clear of sofa & east window)
  const shelfEntry = CATALOG_BY_ID.get(p.shelf)!;
  const shelfX = roundMm(
    Math.min(halfW - 1.15, Math.max(sofaRightX + 0.62, 0.25)),
  );
  const shelfY = shelfEntry.anchor === "wall" ? 1.35 : 0;
  const shelfZ = roundMm(halfD - shelfEntry.dimsM.d / 2 - 0.06);
  objects.obj_bookshelf = makeSceneObject(
    "obj_bookshelf",
    p.shelf,
    [shelfX, shelfY, shelfZ],
    Math.PI,
    dims,
    { slotId: "bookshelf" },
  );

  // Indoor plant tucked into north-east corner (outside east window span)
  const plantEntry = CATALOG_BY_ID.get(p.plant)!;
  if (plantEntry.anchor === "tabletop") {
    objects.obj_plant_a = makeSceneObject(
      "obj_plant_a",
      p.plant,
      [roundMm(mediaX + mediaW / 2 - 0.26), roundMm(mediaY + mediaEntry.dimsM.h), mediaZ],
      0,
      dims,
      { slotId: "plant_a" },
    );
  } else {
    objects.obj_plant_a = makeSceneObject(
      "obj_plant_a",
      p.plant,
      [roundMm(halfW - 0.34), 0, roundMm(-halfD + 0.34)],
      0,
      dims,
      { slotId: "plant_a" },
    );
  }

  // Floor lamp in quiet corner clear of east window & shelf
  const floorLampEntry = CATALOG_BY_ID.get(p.floorLamp)!;
  const lampX = roundMm(
    Math.max(shelfX + shelfEntry.dimsM.w / 2 + floorLampEntry.dimsM.w / 2 + 0.22, halfW - 0.84),
  );
  const safeLampX = roundMm(Math.min(halfW - 0.56 - floorLampEntry.dimsM.w / 2, lampX));
  if (safeLampX - floorLampEntry.dimsM.w / 2 > shelfX + shelfEntry.dimsM.w / 2 + 0.08) {
    objects.obj_lamp_floor = makeSceneObject(
      "obj_lamp_floor",
      p.floorLamp,
      [safeLampX, 0, roundMm(halfD - floorLampEntry.dimsM.d / 2 - 0.08)],
      -2.4,
      dims,
      { slotId: "lamp_floor" },
    );
  }

  // Tabletop decor (trophy set, vinyl turntable, ceramic vessels, or art books & candle)
  const decorOnMedia = p.decor === "itm_decor_turntable" || p.decor === "itm_decor_trophy_set";
  objects.obj_decor_main = makeSceneObject(
    "obj_decor_main",
    p.decor,
    decorOnMedia
      ? [roundMm(mediaX - mediaW * 0.24), roundMm(mediaY + mediaEntry.dimsM.h), mediaZ]
      : [coffeeX, roundMm(coffeeEntry.dimsM.h), coffeeZ],
    0,
    dims,
  );

  // Statement Wall Art (e.g. framed jersey shadowbox for sports, canvas/diptych for others) on west wall above sofa
  objects.obj_art_main = makeSceneObject(
    "obj_art_main",
    p.artwork,
    [roundMm(-halfW + 0.04), 1.66, sofaZ],
    Math.PI / 2,
    dims,
    {
      slotId: "art_main",
      partOverrides: p.artAccentColor ? { fabric: { tint: p.artAccentColor } } : undefined,
    },
  );

  // Wall Mirror or Sconce on south wall / north wall
  const mirrorEntry = CATALOG_BY_ID.get(p.mirror)!;
  if (mirrorEntry.anchor === "wall") {
    objects.obj_mirror = makeSceneObject(
      "obj_mirror",
      p.mirror,
      [roundMm(halfW - 0.9), 1.56, roundMm(halfD - 0.04)],
      Math.PI,
      dims,
      { slotId: "mirror" },
    );
  } else {
    objects.obj_sconce_a = makeSceneObject(
      "obj_sconce_a",
      p.wallSconce,
      [roundMm(mediaX - mediaW / 2 - 0.14), 1.55, roundMm(-halfD + 0.05)],
      0,
      dims,
    );
  }

  // Window drapery / blinds on east window
  objects.obj_curtain_drape = makeSceneObject(
    "obj_curtain_drape",
    p.windowCovering,
    [roundMm(halfW - 0.12), 0.16, 0.05],
    -Math.PI / 2,
    dims,
    {
      slotId: "curtain_drape",
      partOverrides: p.curtainColor ? { fabric: { tint: p.curtainColor } } : undefined,
      state: { curtainOpen: 0.35 },
    },
  );

  // Ceiling light + Ceiling fan + AC + Wall socket
  objects.obj_pendant = makeSceneObject(
    "obj_pendant",
    p.ceilingLight,
    [coffeeX, heightM, coffeeZ],
    0,
    dims,
    { slotId: "pendant", state: { lightOn: true } },
  );

  objects.obj_fan = makeSceneObject(
    "obj_fan",
    p.fan,
    [roundMm(Math.min(halfW - 0.9, 0.7)), heightM, roundMm(-0.45)],
    0,
    dims,
    { slotId: "fan", state: { fanSpinning: true } },
  );

  const acEntry = CATALOG_BY_ID.get(p.ac)!;
  objects.obj_ac = makeSceneObject(
    "obj_ac",
    p.ac,
    acEntry.anchor === "ceiling"
      ? [roundMm(-0.4), heightM, roundMm(-0.85)]
      : [roundMm(-0.35), roundMm(heightM - 0.34), roundMm(halfD - 0.12)],
    acEntry.anchor === "ceiling" ? 0 : Math.PI,
    dims,
    { slotId: "ac" },
  );

  objects.obj_wall_socket = makeSceneObject(
    "obj_wall_socket",
    p.wallSocket,
    [roundMm(Math.min(halfW - 0.25, mediaX + mediaW / 2 + 0.16)), 0.38, roundMm(-halfD + 0.02)],
    0,
    dims,
    { slotId: "wall_socket" },
  );
}

function addBedroomObjects(
  objects: Record<string, SceneObject>,
  dims: { widthM: number; depthM: number; heightM: number },
  curation: ThemeCuration,
): void {
  const { widthM, depthM, heightM } = dims;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const p = curation.picks;

  // Bed centered on north wall with generous >= 0.75m clearance on both sides
  const bedEntry = CATALOG_BY_ID.get(p.bed)!;
  const bedX = 0;
  const bedZ = roundMm(-halfD + bedEntry.dimsM.d / 2 + 0.08);
  objects.obj_bed_main = makeSceneObject(
    "obj_bed_main",
    p.bed,
    [bedX, 0, bedZ],
    0,
    dims,
    {
      slotId: "bed_main",
      partOverrides: p.bedColor ? { upholstery: { tint: p.bedColor } } : undefined,
    },
  );

  // Twin Bedside Stands RIGHT beside the bed (with opening drawers!)
  const standEntry = CATALOG_BY_ID.get(p.bedside)!;
  const standHalfW = standEntry.dimsM.w / 2;
  const standY = standEntry.anchor === "wall" ? 0.38 : 0;
  const standZ = roundMm(-halfD + standEntry.dimsM.d / 2 + 0.12);
  const leftStandX = roundMm(
    Math.max(-halfW + standHalfW + 0.08, bedX - bedEntry.dimsM.w / 2 - 0.08 - standHalfW),
  );
  const rightStandX = roundMm(
    Math.min(halfW - standHalfW - 0.08, bedX + bedEntry.dimsM.w / 2 + 0.08 + standHalfW),
  );

  objects.obj_bedside_left = makeSceneObject(
    "obj_bedside_left",
    p.bedside,
    [leftStandX, standY, standZ],
    0,
    dims,
    { slotId: "nightstands", label: `${standEntry.name} (Left)`, state: { drawerOpen: false } },
  );
  objects.obj_bedside_right = makeSceneObject(
    "obj_bedside_right",
    p.bedside,
    [rightStandX, standY, standZ],
    0,
    dims,
    { label: `${standEntry.name} (Right)`, state: { drawerOpen: false } },
  );

  // Bedside table lamps atop each stand
  const lampTopY = roundMm(standY + standEntry.dimsM.h);
  objects.obj_lamp_left = makeSceneObject(
    "obj_lamp_left",
    p.tableLamp,
    [leftStandX, lampTopY, standZ],
    0,
    dims,
    { slotId: "lamp_table", state: { lightOn: true } },
  );
  objects.obj_lamp_right = makeSceneObject(
    "obj_lamp_right",
    p.tableLamp,
    [rightStandX, lampTopY, standZ],
    0,
    dims,
    { state: { lightOn: true } },
  );

  // Wardrobe along south-west wall (completely clear of SE entry door and west window!)
  const wardEntry = CATALOG_BY_ID.get(p.wardrobe)!;
  const wardScaleX = roundMm(Math.min(1, (widthM - 1.55) / wardEntry.dimsM.w));
  const wardW = wardEntry.dimsM.w * wardScaleX;
  const wardX = roundMm(-halfW + wardW / 2 + 0.16);
  const wardZ = roundMm(halfD - wardEntry.dimsM.d / 2 - 0.06);
  objects.obj_wardrobe_main = makeSceneObject(
    "obj_wardrobe_main",
    p.wardrobe,
    [wardX, 0, wardZ],
    Math.PI,
    dims,
    { slotId: "wardrobe_main", scale: [wardScaleX, 1, 1], state: { doorOpen: false } },
  );

  // Area rug under lower portion of bed
  objects.obj_rug = makeSceneObject(
    "obj_rug",
    p.rug,
    [0, 0.01, roundMm(bedZ + 0.45)],
    0,
    dims,
    {
      slotId: "rug",
      scale: [0.85, 1, 0.85],
      partOverrides: p.rugColor ? { fabric: { tint: p.rugColor } } : undefined,
    },
  );

  // Curtains / Blinds on west window
  objects.obj_curtain_drape = makeSceneObject(
    "obj_curtain_drape",
    p.windowCovering,
    [roundMm(-halfW + 0.12), 0.16, 0.3],
    Math.PI / 2,
    dims,
    {
      slotId: "curtain_drape",
      scale: [0.65, 1, 1],
      partOverrides: p.curtainColor ? { fabric: { tint: p.curtainColor } } : undefined,
      state: { curtainOpen: 0.35 },
    },
  );

  // Artwork above headboard + Mirror on east wall
  objects.obj_art_main = makeSceneObject(
    "obj_art_main",
    p.artwork,
    [bedX, 1.78, roundMm(-halfD + 0.04)],
    0,
    dims,
    {
      slotId: "art_main",
      partOverrides: p.artAccentColor ? { fabric: { tint: p.artAccentColor } } : undefined,
    },
  );

  objects.obj_mirror = makeSceneObject(
    "obj_mirror",
    "itm_mirror_round",
    [roundMm(halfW - 0.04), 1.56, roundMm(0.1)],
    -Math.PI / 2,
    dims,
    { slotId: "mirror" },
  );

  // AC, Ceiling Fan, Flush/Pendant Light & Wall Socket
  const acEntry = CATALOG_BY_ID.get(p.ac)!;
  objects.obj_ac = makeSceneObject(
    "obj_ac",
    p.ac,
    acEntry.anchor === "ceiling"
      ? [0.6, heightM, 0.5]
      : [roundMm(halfW - 0.12), roundMm(heightM - 0.34), roundMm(-0.15)],
    acEntry.anchor === "ceiling" ? 0 : -Math.PI / 2,
    dims,
    { slotId: "ac" },
  );

  objects.obj_fan = makeSceneObject(
    "obj_fan",
    p.fan,
    [0, heightM, roundMm(bedZ + 0.25)],
    0,
    dims,
    { slotId: "fan", state: { fanSpinning: true } },
  );

  objects.obj_pendant = makeSceneObject(
    "obj_pendant",
    "itm_flush_dome",
    [roundMm(halfW - 0.85), heightM, roundMm(halfD - 0.85)],
    0,
    dims,
    { slotId: "pendant", state: { lightOn: true } },
  );

  objects.obj_wall_socket = makeSceneObject(
    "obj_wall_socket",
    p.wallSocket,
    [rightStandX, 0.44, roundMm(-halfD + 0.02)],
    0,
    dims,
    { slotId: "wall_socket" },
  );
}

function addStudioObjects(
  objects: Record<string, SceneObject>,
  dims: { widthM: number; depthM: number; heightM: number },
  curation: ThemeCuration,
): void {
  const { widthM, depthM, heightM } = dims;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const p = curation.picks;

  // North-West sleep zone: Bed + opening-drawer bedside stand + lamp
  const bedEntry = CATALOG_BY_ID.get(p.bed)!;
  const bedX = roundMm(-halfW + bedEntry.dimsM.w / 2 + 0.22);
  const bedZ = roundMm(-halfD + bedEntry.dimsM.d / 2 + 0.08);
  objects.obj_bed_main = makeSceneObject(
    "obj_bed_main",
    p.bed,
    [bedX, 0, bedZ],
    0,
    dims,
    {
      slotId: "bed_main",
      partOverrides: p.bedColor ? { upholstery: { tint: p.bedColor } } : undefined,
    },
  );

  const standEntry = CATALOG_BY_ID.get(p.bedside)!;
  const standX = roundMm(bedX + bedEntry.dimsM.w / 2 + 0.08 + standEntry.dimsM.w / 2);
  const standY = standEntry.anchor === "wall" ? 0.38 : 0;
  const standZ = roundMm(-halfD + standEntry.dimsM.d / 2 + 0.12);
  objects.obj_bedside_right = makeSceneObject(
    "obj_bedside_right",
    p.bedside,
    [standX, standY, standZ],
    0,
    dims,
    { slotId: "nightstands", state: { drawerOpen: false } },
  );

  objects.obj_lamp_table = makeSceneObject(
    "obj_lamp_table",
    p.tableLamp,
    [standX, roundMm(standY + standEntry.dimsM.h), standZ],
    0,
    dims,
    { slotId: "lamp_table", state: { lightOn: true } },
  );

  // South-East lounge zone: Slim 2-seater sofa facing north + compact coffee table
  const sofaEntry = CATALOG_BY_ID.get("itm_sofa_loveseat")!;
  const sofaX = roundMm(Math.max(0.28, halfW - 0.56 - sofaEntry.dimsM.w / 2));
  const sofaZ = roundMm(halfD - sofaEntry.dimsM.d / 2 - 0.12);
  objects.obj_sofa_main = makeSceneObject(
    "obj_sofa_main",
    "itm_sofa_loveseat",
    [sofaX, 0, sofaZ],
    Math.PI,
    dims,
    {
      slotId: "sofa_main",
      partOverrides: p.sofaColor
        ? { upholstery: { materialId: p.sofaMaterial, tint: p.sofaColor } }
        : undefined,
    },
  );

  const coffeeEntry = CATALOG_BY_ID.get(p.coffeeTable)!;
  const coffeeScale = 0.78;
  const coffeeZ = roundMm(sofaZ - sofaEntry.dimsM.d / 2 - 0.44 - (coffeeEntry.dimsM.d * coffeeScale) / 2);
  objects.obj_coffee_table = makeSceneObject(
    "obj_coffee_table",
    p.coffeeTable,
    [sofaX, 0, coffeeZ],
    0,
    dims,
    { slotId: "coffee_table", scale: [coffeeScale, 1, coffeeScale] },
  );

  // Wall-mounted TV & floating media ledge on north-east wall
  const tvX = roundMm(Math.min(halfW - 0.85, Math.max(standX + 0.88, sofaX)));
  objects.obj_tv = makeSceneObject(
    "obj_tv",
    "itm_tv_oled_65",
    [tvX, 1.4, roundMm(-halfD + 0.04)],
    0,
    dims,
    { slotId: "tv", scale: [0.85, 0.85, 1] },
  );

  // Rug under lounge area
  objects.obj_rug = makeSceneObject(
    "obj_rug",
    p.rug,
    [sofaX, 0.01, roundMm((sofaZ + coffeeZ) / 2)],
    0,
    dims,
    {
      slotId: "rug",
      scale: [0.7, 1, 0.7],
      partOverrides: p.rugColor ? { fabric: { tint: p.rugColor } } : undefined,
    },
  );

  // Artwork above bed + Curtains on east window + AC + Fan + Pendant + Socket
  objects.obj_art_main = makeSceneObject(
    "obj_art_main",
    p.artwork,
    [bedX, 1.76, roundMm(-halfD + 0.04)],
    0,
    dims,
    {
      slotId: "art_main",
      partOverrides: p.artAccentColor ? { fabric: { tint: p.artAccentColor } } : undefined,
    },
  );

  objects.obj_curtain_drape = makeSceneObject(
    "obj_curtain_drape",
    p.windowCovering,
    [roundMm(halfW - 0.12), 0.16, 0.15],
    -Math.PI / 2,
    dims,
    {
      slotId: "curtain_drape",
      scale: [0.75, 1, 1],
      partOverrides: p.curtainColor ? { fabric: { tint: p.curtainColor } } : undefined,
      state: { curtainOpen: 0.35 },
    },
  );

  objects.obj_pendant = makeSceneObject(
    "obj_pendant",
    p.ceilingLight,
    [sofaX, heightM, coffeeZ],
    0,
    dims,
    { slotId: "pendant", state: { lightOn: true } },
  );

  objects.obj_fan = makeSceneObject(
    "obj_fan",
    p.fan,
    [bedX, heightM, roundMm(bedZ + 0.2)],
    0,
    dims,
    { slotId: "fan", state: { fanSpinning: true } },
  );

  const acEntry = CATALOG_BY_ID.get(p.ac)!;
  objects.obj_ac = makeSceneObject(
    "obj_ac",
    p.ac,
    acEntry.anchor === "ceiling"
      ? [0, heightM, 0]
      : [roundMm(-halfW + 0.12), roundMm(heightM - 0.34), roundMm(0.45)],
    acEntry.anchor === "ceiling" ? 0 : Math.PI / 2,
    dims,
    { slotId: "ac" },
  );

  objects.obj_wall_socket = makeSceneObject(
    "obj_wall_socket",
    p.wallSocket,
    [standX, 0.44, roundMm(-halfD + 0.02)],
    0,
    dims,
    { slotId: "wall_socket" },
  );
}

function addKitchenObjects(
  objects: Record<string, SceneObject>,
  dims: { widthM: number; depthM: number; heightM: number },
  curation: ThemeCuration,
): void {
  const { widthM, depthM, heightM } = dims;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const p = curation.picks;

  // Full-height kitchen cabinetry bank along north wall
  const cabEntry = CATALOG_BY_ID.get(p.cabinetry)!;
  const cabScaleX = roundMm(Math.min(1, Math.max(0.6, (widthM - 0.6) / cabEntry.dimsM.w)));
  objects.obj_cabinetry = makeSceneObject(
    "obj_cabinetry",
    p.cabinetry,
    [0, 0, roundMm(-halfD + cabEntry.dimsM.d / 2 + 0.04)],
    0,
    dims,
    { scale: [cabScaleX, 1, 1] },
  );

  // Island when kitchen has comfortable width & depth
  if (widthM >= 3.4 && depthM >= 3.0) {
    const islandEntry = CATALOG_BY_ID.get(p.kitchenIsland)!;
    const islandScaleX = roundMm(Math.min(1, (widthM - 1.7) / islandEntry.dimsM.w));
    const islandX = roundMm(0.12);
    const islandZ = roundMm(0.05);
    objects.obj_kitchen_island = makeSceneObject(
      "obj_kitchen_island",
      p.kitchenIsland,
      [islandX, 0, islandZ],
      0,
      dims,
      { slotId: "kitchen_island", scale: [islandScaleX, 1, 1] },
    );

    // Pair of bar stools tucked cleanly on south side of island (clear of SW door swing)
    if (depthM >= 3.4 && widthM >= 3.8) {
      const stoolZ = roundMm(islandZ + islandEntry.dimsM.d / 2 + 0.34);
      if (stoolZ + 0.25 < halfD - 0.85) {
        objects.obj_stool_a = makeSceneObject(
          "obj_stool_a",
          "itm_chair_bar_stool",
          [roundMm(islandX - 0.42), 0, stoolZ],
          Math.PI,
          dims,
        );
        objects.obj_stool_b = makeSceneObject(
          "obj_stool_b",
          "itm_chair_bar_stool",
          [roundMm(islandX + 0.42), 0, stoolZ],
          Math.PI,
          dims,
        );
      }
    }

    // Tabletop stoneware decor on island
    objects.obj_decor_main = makeSceneObject(
      "obj_decor_main",
      p.decor,
      [roundMm(islandX + 0.35), 0.9, islandZ],
      0,
      dims,
    );
  }

  // Pendant above island + Blinds on east window + Wall Socket
  objects.obj_pendant = makeSceneObject(
    "obj_pendant",
    p.diningLight,
    [0.12, heightM, 0.05],
    0,
    dims,
    { slotId: "pendant", state: { lightOn: true } },
  );

  objects.obj_curtain_drape = makeSceneObject(
    "obj_curtain_drape",
    "itm_blinds_wood",
    [roundMm(halfW - 0.1), 1.05, 0],
    -Math.PI / 2,
    dims,
    { slotId: "curtain_drape", scale: [0.55, 0.55, 1] },
  );

  objects.obj_wall_socket = makeSceneObject(
    "obj_wall_socket",
    p.wallSocket,
    [roundMm(-halfW + 0.02), 1.15, roundMm(-0.35)],
    Math.PI / 2,
    dims,
    { slotId: "wall_socket" },
  );
}

function addDiningObjects(
  objects: Record<string, SceneObject>,
  dims: { widthM: number; depthM: number; heightM: number },
  curation: ThemeCuration,
): void {
  const { widthM, depthM, heightM } = dims;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const p = curation.picks;

  // Dining table centered with clear walkways
  const tableEntry = CATALOG_BY_ID.get(p.diningTable)!;
  const tableScaleX = roundMm(Math.min(1, (widthM - 2.1) / tableEntry.dimsM.w));
  const tableW = tableEntry.dimsM.w * tableScaleX;
  const tableX = roundMm(0.18);
  const tableZ = roundMm(-0.18);
  objects.obj_dining_table = makeSceneObject(
    "obj_dining_table",
    p.diningTable,
    [tableX, 0, tableZ],
    0,
    dims,
    { slotId: "dining_table", scale: [tableScaleX, 1, 1] },
  );

  // 4 Dining chairs cleanly positioned around the table (10 cm gap, zero overlap)
  const chairEntry = CATALOG_BY_ID.get(p.diningChair)!;
  const chairOffsetZ = tableEntry.dimsM.d / 2 + chairEntry.dimsM.d / 2 + 0.12;
  const chairOffsetX = Math.min(0.55, tableW * 0.27);
  const southChairZ = roundMm(tableZ + chairOffsetZ);
  const northChairZ = roundMm(tableZ - chairOffsetZ);

  objects.obj_chair_n1 = makeSceneObject(
    "obj_chair_n1",
    p.diningChair,
    [roundMm(tableX - chairOffsetX), 0, northChairZ],
    0,
    dims,
  );
  objects.obj_chair_n2 = makeSceneObject(
    "obj_chair_n2",
    p.diningChair,
    [roundMm(tableX + chairOffsetX), 0, northChairZ],
    0,
    dims,
  );
  if (southChairZ + chairEntry.dimsM.d / 2 < halfD - 0.14) {
    objects.obj_chair_s1 = makeSceneObject(
      "obj_chair_s1",
      p.diningChair,
      [roundMm(tableX - chairOffsetX), 0, southChairZ],
      Math.PI,
      dims,
    );
    objects.obj_chair_s2 = makeSceneObject(
      "obj_chair_s2",
      p.diningChair,
      [roundMm(tableX + chairOffsetX), 0, southChairZ],
      Math.PI,
      dims,
    );
  }

  // Sideboard credenza along west wall (north of SW door swing)
  const storageEntry = CATALOG_BY_ID.get(p.storage)!;
  const storageScaleX = roundMm(Math.min(1, (depthM - 1.45) / storageEntry.dimsM.w));
  const storageHalfZ = (storageEntry.dimsM.w * storageScaleX) / 2;
  const storageZ = roundMm(-halfD + storageHalfZ + 0.18);
  const storageX = roundMm(-halfW + storageEntry.dimsM.d / 2 + 0.06);
  if (storageX + storageEntry.dimsM.d / 2 < tableX - tableW / 2 - 0.2) {
    objects.obj_sideboard = makeSceneObject(
      "obj_sideboard",
      p.storage,
      [storageX, 0, storageZ],
      Math.PI / 2,
      dims,
      { scale: [storageScaleX, 1, 1] },
    );
  }

  // Area rug, Tabletop decor, Chandelier, Curtains, Artwork, AC & Wall Socket
  objects.obj_rug = makeSceneObject(
    "obj_rug",
    p.rug,
    [tableX, 0.01, tableZ],
    0,
    dims,
    {
      slotId: "rug",
      scale: [0.9, 1, 0.9],
      partOverrides: p.rugColor ? { fabric: { tint: p.rugColor } } : undefined,
    },
  );

  objects.obj_decor_main = makeSceneObject(
    "obj_decor_main",
    p.decor,
    [tableX, 0.76, tableZ],
    0,
    dims,
  );

  objects.obj_pendant = makeSceneObject(
    "obj_pendant",
    p.diningLight,
    [tableX, heightM, tableZ],
    0,
    dims,
    { slotId: "pendant", state: { lightOn: true } },
  );

  objects.obj_curtain_drape = makeSceneObject(
    "obj_curtain_drape",
    p.windowCovering,
    [roundMm(halfW - 0.12), 0.16, 0],
    -Math.PI / 2,
    dims,
    {
      slotId: "curtain_drape",
      scale: [0.8, 1, 1],
      partOverrides: p.curtainColor ? { fabric: { tint: p.curtainColor } } : undefined,
      state: { curtainOpen: 0.4 },
    },
  );

  objects.obj_art_main = makeSceneObject(
    "obj_art_main",
    p.artwork,
    [tableX, 1.66, roundMm(-halfD + 0.04)],
    0,
    dims,
    {
      slotId: "art_main",
      partOverrides: p.artAccentColor ? { fabric: { tint: p.artAccentColor } } : undefined,
    },
  );

  objects.obj_wall_socket = makeSceneObject(
    "obj_wall_socket",
    p.wallSocket,
    [roundMm(-halfW + 0.02), 0.42, roundMm(storageZ)],
    Math.PI / 2,
    dims,
    { slotId: "wall_socket" },
  );
}

function addStudyObjects(
  objects: Record<string, SceneObject>,
  dims: { widthM: number; depthM: number; heightM: number },
  curation: ThemeCuration,
): void {
  const { widthM, depthM, heightM } = dims;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const p = curation.picks;

  // Desk oriented neatly toward the room center, clear of east window and SE door
  const deskCatalogId = widthM < 3.6 && p.desk === "itm_desk_gaming" ? "itm_desk_minimal_study" : p.desk;
  const deskEntry = CATALOG_BY_ID.get(deskCatalogId)!;
  const deskX = roundMm(-0.15);
  const deskZ = roundMm(-halfD + deskEntry.dimsM.d / 2 + 0.32);
  objects.obj_desk = makeSceneObject(
    "obj_desk",
    deskCatalogId,
    [deskX, 0, deskZ],
    0,
    dims,
  );

  // Study chair cleanly in front of desk
  const chairZ = roundMm(deskZ + deskEntry.dimsM.d / 2 + 0.44);
  objects.obj_chair_a = makeSceneObject(
    "obj_chair_a",
    p.diningChair,
    [deskX, 0, chairZ],
    Math.PI,
    dims,
    { slotId: "chair_a" },
  );

  // Bookshelf / Collector Vitrine against west wall
  const shelfEntry = CATALOG_BY_ID.get(p.shelf)!;
  objects.obj_bookshelf = makeSceneObject(
    "obj_bookshelf",
    p.shelf,
    [roundMm(-halfW + shelfEntry.dimsM.d / 2 + 0.06), shelfEntry.anchor === "wall" ? 1.35 : 0, roundMm(0.35)],
    Math.PI / 2,
    dims,
    { slotId: "bookshelf" },
  );

  // Desk lamp + Tabletop decor on desk
  objects.obj_lamp_table = makeSceneObject(
    "obj_lamp_table",
    p.tableLamp,
    [roundMm(deskX + deskEntry.dimsM.w * 0.3), deskEntry.dimsM.h, deskZ],
    0,
    dims,
    { slotId: "lamp_table", state: { lightOn: true } },
  );

  objects.obj_decor_main = makeSceneObject(
    "obj_decor_main",
    p.decor,
    [roundMm(deskX - deskEntry.dimsM.w * 0.28), deskEntry.dimsM.h, deskZ],
    0,
    dims,
  );

  // Rug, Artwork, Blinds, Ceiling Light, AC & Socket
  objects.obj_rug = makeSceneObject(
    "obj_rug",
    p.rug,
    [deskX, 0.01, roundMm(chairZ - 0.1)],
    0,
    dims,
    {
      slotId: "rug",
      scale: [0.75, 1, 0.75],
      partOverrides: p.rugColor ? { fabric: { tint: p.rugColor } } : undefined,
    },
  );

  objects.obj_art_main = makeSceneObject(
    "obj_art_main",
    p.artwork,
    [deskX, 1.66, roundMm(-halfD + 0.04)],
    0,
    dims,
    {
      slotId: "art_main",
      partOverrides: p.artAccentColor ? { fabric: { tint: p.artAccentColor } } : undefined,
    },
  );

  objects.obj_curtain_drape = makeSceneObject(
    "obj_curtain_drape",
    p.windowCovering,
    [roundMm(halfW - 0.12), 0.78, -0.15],
    -Math.PI / 2,
    dims,
    {
      slotId: "curtain_drape",
      scale: [0.65, 0.72, 1],
      partOverrides: p.curtainColor ? { fabric: { tint: p.curtainColor } } : undefined,
      state: { curtainOpen: 0.4 },
    },
  );

  objects.obj_pendant = makeSceneObject(
    "obj_pendant",
    p.ceilingLight,
    [deskX, heightM, roundMm(deskZ + 0.35)],
    0,
    dims,
    { slotId: "pendant", state: { lightOn: true } },
  );

  const acEntry = CATALOG_BY_ID.get(p.ac)!;
  objects.obj_ac = makeSceneObject(
    "obj_ac",
    p.ac,
    acEntry.anchor === "ceiling"
      ? [0.4, heightM, 0.4]
      : [roundMm(-0.2), roundMm(heightM - 0.34), roundMm(halfD - 0.12)],
    acEntry.anchor === "ceiling" ? 0 : Math.PI,
    dims,
    { slotId: "ac" },
  );

  objects.obj_wall_socket = makeSceneObject(
    "obj_wall_socket",
    p.wallSocket,
    [roundMm(deskX + 0.4), 0.38, roundMm(-halfD + 0.02)],
    0,
    dims,
    { slotId: "wall_socket" },
  );
}

/**
 * Builds a complete, deeply curated, spatially validated SceneDocument for any
 * (houseType, roomType, themeId, optional templateId) combination.
 *
 * - Every curated theme selects bespoke silhouettes, lighting presets, surfaces, and decor
 *   (e.g. `sports` includes framed jersey shadowbox `art_jersey_box`, lit trophy vitrine
 *   `shelf_trophy_vitrine`, deep velvet seating, 75" cinema screen, and fluted walnut).
 * - `bespoke` builds a serene, uncluttered blank white architectural room with only
 *   essential architectural flush lighting and a wall socket so visitors compose piece by piece.
 */
export function buildSceneDocument(
  houseType: HouseTypeId,
  roomType: PresetRoomType,
  themeId: string,
  templateId?: string,
  targetRoomId?: string,
): SceneDocument {
  const normalizedKind: RoomKind = roomType === "study" ? "office" : roomType;
  const normalizedTheme = themeId.trim().toLowerCase();

  const houseTemplates = getHouseTemplates(houseType);
  const template =
    (templateId ? getFloorPlanTemplateById(templateId) : undefined) ??
    houseTemplates[0]!;

  // Find the matching room in the floor plan template (preferring exact targetRoomId), or adapt dimensions
  const matchingPlanRoom =
    (targetRoomId ? template.rooms.find((r) => r.roomId === targetRoomId) : undefined) ??
    template.rooms.find((r) => r.roomType === normalizedKind) ??
    (normalizedKind === "living"
      ? template.rooms.find((r) => r.roomType === "parlour")
      : normalizedKind === "parlour"
        ? template.rooms.find((r) => r.roomType === "living")
        : undefined);

  const fallbackDimsByKind: Record<RoomKind, { widthM: number; depthM: number; heightM: number; label: string }> = {
    living: { widthM: 5.4, depthM: 4.2, heightM: 2.9, label: "Living Room" },
    parlour: { widthM: 5.0, depthM: 4.0, heightM: 2.9, label: "Parlour" },
    bedroom: { widthM: 4.4, depthM: 3.8, heightM: 2.9, label: "Primary Bedroom" },
    kitchen: { widthM: 4.2, depthM: 3.6, heightM: 2.9, label: "Kitchen" },
    dining: { widthM: 4.8, depthM: 4.0, heightM: 2.9, label: "Dining Studio" },
    studio: { widthM: 5.0, depthM: 4.4, heightM: 2.85, label: "Studio Living & Bed" },
    office: { widthM: 4.0, depthM: 3.4, heightM: 2.9, label: "Private Study" },
    bathroom: { widthM: 3.2, depthM: 2.8, heightM: 2.8, label: "Bath Sanctuary" },
  };

  const fallback = fallbackDimsByKind[normalizedKind];
  const activeRoomId = matchingPlanRoom?.roomId ?? `${normalizedKind}-01`;
  const activeRoomLabel = matchingPlanRoom?.label ?? fallback.label;
  const dimsM = matchingPlanRoom
    ? {
        widthM: matchingPlanRoom.widthM,
        depthM: matchingPlanRoom.depthM,
        heightM: matchingPlanRoom.heightM,
      }
    : {
        widthM: fallback.widthM,
        depthM: fallback.depthM,
        heightM: fallback.heightM,
      };
  const openings = matchingPlanRoom
    ? matchingPlanRoom.openings.map((o) => ({ ...o }))
    : buildDefaultOpeningsForRoom(activeRoomId, normalizedKind, dimsM.widthM, dimsM.depthM);

  const floorPlan = templateToFloorPlan(template, matchingPlanRoom?.roomId);
  if (!matchingPlanRoom) {
    floorPlan.rooms.push({
      id: activeRoomId,
      label: activeRoomLabel,
      kind: normalizedKind,
      xM: 0,
      zM: 0,
      widthM: dimsM.widthM,
      depthM: dimsM.depthM,
      heightM: dimsM.heightM,
      roomPackId: mapRoomKindToPackId(normalizedKind),
    });
    floorPlan.activeRoomId = activeRoomId;
  }

  // SPECIAL CASE: `bespoke` starts with a pristine, calm blank white architectural room!
  if (normalizedTheme === "bespoke") {
    const bespokeObjects: Record<string, SceneObject> = {
      obj_pendant: makeSceneObject(
        "obj_pendant",
        "itm_flush_dome",
        [0, dimsM.heightM, 0],
        0,
        dimsM,
        { slotId: "pendant", state: { lightOn: true } },
      ),
      obj_wall_socket: makeSceneObject(
        "obj_wall_socket",
        "itm_socket_ivory",
        [0.6, 0.38, roundMm(-dimsM.depthM / 2 + 0.02)],
        0,
        dimsM,
        { slotId: "wall_socket" },
      ),
    };

    return {
      v: 2,
      id: `scene_${houseType}_${activeRoomId}_bespoke`,
      houseType,
      floorPlan,
      room: {
        id: activeRoomId,
        packId: mapRoomKindToPackId(normalizedKind),
        packVersion: 1,
        name: activeRoomLabel,
        kind: normalizedKind,
        dimsM,
        openings,
        surfaces: {
          floor: { materialId: "mat_pale_ash", tint: "#D9CBB6" },
          wall: { materialId: "mat_gallery_white", tint: "#FAF9F6" },
          wall_main: { materialId: "mat_gallery_white", tint: "#FAF9F6" },
          feature_wall: { materialId: "mat_gallery_white", tint: "#F7F5F0" },
          wall_feature: { materialId: "mat_gallery_white", tint: "#F7F5F0" },
          ceiling: { materialId: "mat_gallery_white", tint: "#FFFFFF" },
        },
      },
      objects: bespokeObjects,
      themeId: "bespoke",
      mode: "owner",
      lighting: {
        preset: "daylight",
        groups: {
          daylight: { on: true, level: 0.9 },
          ceiling: { on: true, level: 0.55 },
          lamps: { on: false, level: 0 },
        },
      },
      camera: {
        viewpointId: "vp_overview",
        yaw: 0.42,
        pitch: -0.14,
      },
      meta: {
        createdWith: "aureve-studio-v2",
        baselineThemeId: "bespoke",
      },
    };
  }

  // Deeply curated theme room!
  const curation = getThemeCuration(normalizedTheme);
  const objects: Record<string, SceneObject> = {};

  switch (normalizedKind) {
    case "bedroom":
      addBedroomObjects(objects, dimsM, curation);
      break;
    case "studio":
      addStudioObjects(objects, dimsM, curation);
      break;
    case "kitchen":
      addKitchenObjects(objects, dimsM, curation);
      break;
    case "dining":
      addDiningObjects(objects, dimsM, curation);
      break;
    case "office":
      addStudyObjects(objects, dimsM, curation);
      break;
    case "living":
    case "parlour":
    case "bathroom":
    default:
      addLivingRoomObjects(objects, dimsM, curation);
      break;
  }

  return {
    v: 2,
    id: `scene_${houseType}_${activeRoomId}_${curation.id}`,
    houseType,
    floorPlan,
    room: {
      id: activeRoomId,
      packId: mapRoomKindToPackId(normalizedKind),
      packVersion: 1,
      name: activeRoomLabel,
      kind: normalizedKind,
      dimsM,
      openings,
      surfaces: {
        floor: { ...curation.surfaces.floor },
        wall: { ...curation.surfaces.wall },
        wall_main: { ...curation.surfaces.wall },
        feature_wall: { ...curation.surfaces.feature_wall },
        wall_feature: { ...curation.surfaces.feature_wall },
        ceiling: { ...curation.surfaces.ceiling },
      },
    },
    objects,
    themeId: curation.id,
    mode: "owner",
    lighting: {
      preset: curation.lightingPreset,
      groups: {
        daylight: {
          on: curation.lightingPreset !== "evening",
          level: curation.lightingPreset === "daylight" ? 0.92 : curation.lightingPreset === "golden" ? 0.72 : 0.25,
        },
        ceiling: { on: true, level: 0.7 },
        lamps: { on: curation.lightingPreset !== "daylight", level: 0.82 },
      },
    },
    camera: {
      viewpointId: "vp_overview",
      yaw: 0.42,
      pitch: -0.14,
    },
    meta: {
      createdWith: "aureve-studio-v2",
      baselineThemeId: curation.id,
    },
  };
}
