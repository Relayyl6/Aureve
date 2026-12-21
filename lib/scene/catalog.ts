import type { FloorPlan, HouseTypeId, ObjectAnchor, RoomOpening } from "./schema";

export type MaterialFamily =
  | "fabric"
  | "boucle"
  | "velvet"
  | "linen"
  | "leather"
  | "sheer"
  | "wool-weave"
  | "jute"
  | "wood"
  | "stone"
  | "marble"
  | "travertine"
  | "glass"
  | "metal"
  | "ceramic"
  | "plaster"
  | "paper"
  | "rattan"
  | "acrylic"
  | "matte-polymer";

export type PartRole =
  | "upholstery"
  | "legs"
  | "frame"
  | "top"
  | "base"
  | "shade"
  | "hardware"
  | "fabric"
  | "glass"
  | "surface"
  | "body"
  | "blades"
  | "foliage"
  | "pot"
  | "canvas";

export type SurfaceId = "floor" | "wall" | "feature_wall" | "ceiling";

export type SurfaceMaterialDef = {
  id: string;
  name: string;
  family: MaterialFamily;
  colorHex: string;
  roughness: number;
  metalness: number;
  pattern: string;
};

export type CatalogPartDef = {
  id: string;
  label: string;
  role: PartRole;
  allowedFamilies: readonly MaterialFamily[];
  defaultMaterialId: string;
  defaultColor: string;
};

export type MovingPartFlag = "drawer" | "door" | "open_close" | "spin" | "switch";

export type MovingPartDef = {
  id: string;
  label: string;
  kind: "drawer" | "door" | "curtain" | "blades" | "switch";
  /** Clearance required in metres when opened */
  clearanceM: number;
};

export type CatalogCategory =
  | "chandelier"
  | "pendant"
  | "flush-light"
  | "floor-lamp"
  | "table-lamp"
  | "wall-sconce"
  | "sofa"
  | "chair"
  | "footrest"
  | "bed"
  | "bedside-table"
  | "coffee-table"
  | "dining-table"
  | "desk"
  | "shelf"
  | "storage"
  | "media-unit"
  | "wardrobe"
  | "kitchen-island"
  | "cabinetry"
  | "floor"
  | "wall"
  | "ceiling"
  | "window"
  | "door"
  | "curtain"
  | "blinds"
  | "rug"
  | "mirror"
  | "plant"
  | "artwork"
  | "decor"
  | "ac"
  | "fan"
  | "tv"
  | "wall-socket";

export type CatalogEntry = {
  id: string;
  category: CatalogCategory;
  name: string;
  shortDesc: string;
  geometryKey: string;
  /** Distinct silhouette / 3D procedural geometry preset identifier */
  meshStyle: string;
  /** Short machine-readable silhouette tag for badges and renderer routing */
  shapeTag: string;
  anchor: ObjectAnchor;
  dimsM: { w: number; d: number; h: number };
  parts: readonly CatalogPartDef[];
  movingPart?: MovingPartFlag;
  movingParts?: readonly MovingPartDef[];
  supportsCustomArt?: boolean;
  themeFit: readonly string[];
  reversibility: "removable" | "landlord-approval" | "permanent";
  /** Optional thumbnail image or swatch color */
  previewHex: string;
};

export type MaterialDef = {
  id: string;
  name: string;
  family: MaterialFamily;
  defaultHex: string;
  roughness: number;
  metalness: number;
  sheen?: number;
  opacity?: number;
  realSizeM: number;
  reversibility: "removable" | "landlord-approval" | "permanent";
};

export type CatalogGroupId =
  | "seating"
  | "bedroom"
  | "tables-storage"
  | "lighting"
  | "soft-furnishings"
  | "art-decor"
  | "fixtures-tech"
  | "architectural";

export type CatalogGroup = {
  id: CatalogGroupId;
  label: string;
  categories: readonly CatalogCategory[];
};

export const CATALOG_GROUPS: readonly CatalogGroup[] = [
  {
    id: "seating",
    label: "Seating",
    categories: ["sofa", "chair", "footrest"],
  },
  {
    id: "bedroom",
    label: "Bedroom",
    categories: ["bed", "bedside-table", "wardrobe"],
  },
  {
    id: "tables-storage",
    label: "Tables & Storage",
    categories: [
      "coffee-table",
      "dining-table",
      "desk",
      "shelf",
      "storage",
      "media-unit",
      "kitchen-island",
      "cabinetry",
    ],
  },
  {
    id: "lighting",
    label: "Lighting",
    categories: [
      "chandelier",
      "pendant",
      "flush-light",
      "floor-lamp",
      "table-lamp",
      "wall-sconce",
    ],
  },
  {
    id: "soft-furnishings",
    label: "Soft Furnishings",
    categories: ["curtain", "blinds", "rug"],
  },
  {
    id: "art-decor",
    label: "Art & Decor",
    categories: ["artwork", "mirror", "plant", "decor"],
  },
  {
    id: "fixtures-tech",
    label: "Fixtures & Tech",
    categories: ["ac", "fan", "tv", "wall-socket"],
  },
  {
    id: "architectural",
    label: "Architectural",
    categories: ["floor", "wall", "ceiling", "window", "door"],
  },
] as const;

/**
 * Curated physically-plausible material catalog with real PBR responses.
 */
export const MATERIAL_CATALOG: readonly MaterialDef[] = [
  { id: "mat_boucle", name: "Tactile Bouclé", family: "boucle", defaultHex: "#EDE6DA", roughness: 0.92, metalness: 0, sheen: 0.35, realSizeM: 0.4, reversibility: "removable" },
  { id: "mat_velvet", name: "Plush Velvet", family: "velvet", defaultHex: "#5C1B2C", roughness: 0.82, metalness: 0, sheen: 0.72, realSizeM: 0.45, reversibility: "removable" },
  { id: "mat_linen", name: "Woven Linen", family: "linen", defaultHex: "#E5DAC8", roughness: 0.88, metalness: 0, sheen: 0.18, realSizeM: 0.35, reversibility: "removable" },
  { id: "mat_leather", name: "Full-Grain Saddle Leather", family: "leather", defaultHex: "#8C5236", roughness: 0.46, metalness: 0.04, sheen: 0.25, realSizeM: 0.8, reversibility: "removable" },
  { id: "mat_sheer", name: "Daylight Ripple Sheer", family: "sheer", defaultHex: "#FAF7F2", roughness: 0.94, metalness: 0, opacity: 0.45, realSizeM: 0.3, reversibility: "removable" },
  { id: "mat_wool_rug", name: "Hand-Knotted Wool Weave", family: "wool-weave", defaultHex: "#DFD5C5", roughness: 0.96, metalness: 0, realSizeM: 0.6, reversibility: "removable" },
  { id: "mat_jute", name: "Natural Woven Jute", family: "jute", defaultHex: "#D2BC99", roughness: 0.97, metalness: 0, realSizeM: 0.5, reversibility: "removable" },
  { id: "mat_001", name: "Natural White Oak", family: "wood", defaultHex: "#C4A47A", roughness: 0.52, metalness: 0.02, realSizeM: 1.0, reversibility: "permanent" },
  { id: "mat_pale_ash", name: "Pale Natural Ash", family: "wood", defaultHex: "#D7C5AD", roughness: 0.5, metalness: 0.02, realSizeM: 1.0, reversibility: "permanent" },
  { id: "mat_fluted_oak", name: "Fluted Smoked Oak", family: "wood", defaultHex: "#6E4E37", roughness: 0.56, metalness: 0.02, realSizeM: 0.6, reversibility: "landlord-approval" },
  { id: "mat_walnut", name: "Smoked Walnut", family: "wood", defaultHex: "#4E3626", roughness: 0.48, metalness: 0.02, realSizeM: 1.0, reversibility: "removable" },
  { id: "mat_honed_marble", name: "Honed Calacatta Marble", family: "marble", defaultHex: "#ECE7DF", roughness: 0.28, metalness: 0.04, realSizeM: 1.2, reversibility: "permanent" },
  { id: "mat_nero_marble", name: "Nero Marquina Marble", family: "marble", defaultHex: "#1D1C1E", roughness: 0.24, metalness: 0.06, realSizeM: 1.2, reversibility: "permanent" },
  { id: "mat_travertine", name: "Honed Roman Travertine", family: "travertine", defaultHex: "#DDD0BC", roughness: 0.44, metalness: 0.02, realSizeM: 0.9, reversibility: "landlord-approval" },
  { id: "mat_terrazzo", name: "Warm Architectural Terrazzo", family: "stone", defaultHex: "#E3DCD0", roughness: 0.4, metalness: 0.02, realSizeM: 0.85, reversibility: "permanent" },
  { id: "mat_alabaster", name: "Translucent Carved Alabaster", family: "stone", defaultHex: "#F4EDE0", roughness: 0.36, metalness: 0.02, opacity: 0.92, realSizeM: 0.5, reversibility: "removable" },
  { id: "mat_glass_clear", name: "Architectural Tempered Glass", family: "glass", defaultHex: "#DCE7ED", roughness: 0.08, metalness: 0.12, opacity: 0.32, realSizeM: 1.0, reversibility: "removable" },
  { id: "mat_glass_smoked", name: "Smoked Bronze Glass", family: "glass", defaultHex: "#554C46", roughness: 0.12, metalness: 0.16, opacity: 0.5, realSizeM: 1.0, reversibility: "removable" },
  { id: "mat_acrylic", name: "Frosted Optical Acrylic", family: "acrylic", defaultHex: "#F5F2EB", roughness: 0.22, metalness: 0.04, opacity: 0.82, realSizeM: 0.6, reversibility: "removable" },
  { id: "mat_brass", name: "Brushed Champagne Brass", family: "metal", defaultHex: "#C5A059", roughness: 0.26, metalness: 0.86, realSizeM: 0.5, reversibility: "removable" },
  { id: "mat_bronze", name: "Aged Architectural Bronze", family: "metal", defaultHex: "#4A3C31", roughness: 0.34, metalness: 0.78, realSizeM: 0.5, reversibility: "removable" },
  { id: "mat_matte_black_metal", name: "Powder-Coated Matte Black", family: "metal", defaultHex: "#232224", roughness: 0.45, metalness: 0.65, realSizeM: 0.5, reversibility: "removable" },
  { id: "mat_ceramic", name: "Hand-Thrown Stoneware Ceramic", family: "ceramic", defaultHex: "#DDD3C4", roughness: 0.55, metalness: 0.02, realSizeM: 0.3, reversibility: "removable" },
  { id: "mat_terracotta", name: "Warm Terracotta Clay", family: "ceramic", defaultHex: "#B56A4A", roughness: 0.74, metalness: 0.01, realSizeM: 0.35, reversibility: "removable" },
  { id: "mat_097", name: "Matte Architectural Plaster", family: "plaster", defaultHex: "#F4EEE3", roughness: 0.86, metalness: 0, realSizeM: 1.5, reversibility: "landlord-approval" },
  { id: "mat_gallery_white", name: "Pure Gallery Matte White", family: "plaster", defaultHex: "#FAF9F6", roughness: 0.88, metalness: 0, realSizeM: 1.5, reversibility: "landlord-approval" },
  { id: "mat_limewash", name: "Mineral Limewash", family: "plaster", defaultHex: "#EFE7D8", roughness: 0.9, metalness: 0, realSizeM: 1.4, reversibility: "landlord-approval" },
  { id: "mat_venetian", name: "Burnished Venetian Plaster", family: "plaster", defaultHex: "#58222D", roughness: 0.62, metalness: 0.04, realSizeM: 1.2, reversibility: "landlord-approval" },
  { id: "mat_charcoal_plaster", name: "Matte Charcoal Plaster", family: "plaster", defaultHex: "#27272B", roughness: 0.84, metalness: 0.02, realSizeM: 1.4, reversibility: "landlord-approval" },
  { id: "mat_indigo_plaster", name: "Tokyo Dusk Indigo Plaster", family: "plaster", defaultHex: "#212842", roughness: 0.84, metalness: 0.02, realSizeM: 1.4, reversibility: "landlord-approval" },
  { id: "mat_ceiling_tray_cove", name: "POP Tray Plaster + Cove LED", family: "plaster", defaultHex: "#FAF7F2", roughness: 0.84, metalness: 0, realSizeM: 1.6, reversibility: "permanent" },
  { id: "mat_washi", name: "Handmade Washi Paper", family: "paper", defaultHex: "#F7F1E5", roughness: 0.92, metalness: 0, opacity: 0.88, realSizeM: 0.4, reversibility: "removable" },
  { id: "mat_rattan", name: "Woven Cane & Rattan", family: "rattan", defaultHex: "#B89365", roughness: 0.84, metalness: 0, realSizeM: 0.35, reversibility: "removable" },
  { id: "mat_matte_polymer", name: "Architectural Matte Finish", family: "matte-polymer", defaultHex: "#F1EEE8", roughness: 0.42, metalness: 0.08, realSizeM: 0.5, reversibility: "removable" },
  { id: "mat_marble_print_fabric", name: "Marble-Print Drapery Fabric", family: "fabric", defaultHex: "#E3DDD4", roughness: 0.86, metalness: 0, sheen: 0.25, realSizeM: 0.75, reversibility: "removable" },
  { id: "mat_silk_glass_grey", name: "Silk-Sheen Glass-Grey Textile", family: "fabric", defaultHex: "#C7D0D4", roughness: 0.62, metalness: 0.04, sheen: 0.58, realSizeM: 0.4, reversibility: "removable" },
];

export const MATERIALS_BY_ID = new Map(MATERIAL_CATALOG.map((m) => [m.id, m]));

export function getMaterialById(id: string): MaterialDef | undefined {
  return MATERIALS_BY_ID.get(id);
}

/**
 * Plausible architectural surface options for floor, wall, feature_wall, and ceiling.
 */
export const SURFACE_MATERIALS: Record<SurfaceId, readonly SurfaceMaterialDef[]> = {
  floor: [
    { id: "mat_001", name: "Herringbone Natural Oak", family: "wood", colorHex: "#C4A47A", roughness: 0.52, metalness: 0.02, pattern: "herringbone" },
    { id: "mat_pale_ash", name: "Pale Natural Ash Plank", family: "wood", colorHex: "#D7C5AD", roughness: 0.5, metalness: 0.02, pattern: "wide-plank" },
    { id: "mat_walnut", name: "Smoked Walnut Plank", family: "wood", colorHex: "#4E3626", roughness: 0.48, metalness: 0.02, pattern: "wide-plank" },
    { id: "mat_honed_marble", name: "Honed Calacatta Marble", family: "marble", colorHex: "#ECE7DF", roughness: 0.28, metalness: 0.04, pattern: "veined-slab" },
    { id: "mat_terrazzo", name: "Warm Architectural Terrazzo", family: "stone", colorHex: "#E3DCD0", roughness: 0.4, metalness: 0.02, pattern: "terrazzo" },
    { id: "mat_travertine", name: "Honed Roman Travertine", family: "travertine", colorHex: "#DDD0BC", roughness: 0.44, metalness: 0.02, pattern: "travertine-tile" },
  ],
  wall: [
    { id: "mat_gallery_white", name: "Pure Gallery White", family: "plaster", colorHex: "#FAF9F6", roughness: 0.88, metalness: 0, pattern: "matte-smooth" },
    { id: "mat_097", name: "Matte Alabaster Plaster", family: "plaster", colorHex: "#F4EEE3", roughness: 0.86, metalness: 0, pattern: "matte-plaster" },
    { id: "mat_limewash", name: "Mineral Limewash", family: "plaster", colorHex: "#EFE7D8", roughness: 0.9, metalness: 0, pattern: "limewash" },
    { id: "mat_linen", name: "Woven Flax Wallcovering", family: "linen", colorHex: "#E5DAC8", roughness: 0.88, metalness: 0, pattern: "linen-weave" },
    { id: "mat_charcoal_plaster", name: "Matte Charcoal Plaster", family: "plaster", colorHex: "#27272B", roughness: 0.84, metalness: 0.02, pattern: "matte-plaster" },
  ],
  feature_wall: [
    { id: "mat_fluted_oak", name: "Vertical Fluted Smoked Oak", family: "wood", colorHex: "#6E4E37", roughness: 0.56, metalness: 0.02, pattern: "vertical-fluted" },
    { id: "mat_walnut", name: "Acoustic Slatted Walnut", family: "wood", colorHex: "#4E3626", roughness: 0.48, metalness: 0.02, pattern: "acoustic-slats" },
    { id: "mat_travertine", name: "Honed Travertine Slab", family: "travertine", colorHex: "#DDD0BC", roughness: 0.44, metalness: 0.02, pattern: "travertine-slab" },
    { id: "mat_venetian", name: "Auréve Burgundy Venetian Plaster", family: "plaster", colorHex: "#58222D", roughness: 0.62, metalness: 0.04, pattern: "venetian-trowel" },
    { id: "mat_indigo_plaster", name: "Tokyo Dusk Indigo Plaster", family: "plaster", colorHex: "#212842", roughness: 0.84, metalness: 0.02, pattern: "mineral-wash" },
    { id: "mat_nero_marble", name: "Nero Marquina Marble Wall", family: "marble", colorHex: "#1D1C1E", roughness: 0.24, metalness: 0.06, pattern: "veined-slab" },
    { id: "mat_gallery_white", name: "Clean Architectural White", family: "plaster", colorHex: "#F7F5F0", roughness: 0.88, metalness: 0, pattern: "matte-smooth" },
  ],
  ceiling: [
    { id: "mat_gallery_white", name: "Crisp Matte White Ceiling", family: "plaster", colorHex: "#FFFFFF", roughness: 0.88, metalness: 0, pattern: "matte-smooth" },
    { id: "mat_097", name: "Soft Ivory Shadow-Gap Plaster", family: "plaster", colorHex: "#FAF7F2", roughness: 0.86, metalness: 0, pattern: "shadow-gap" },
    { id: "mat_ceiling_tray_cove", name: "POP Tray + Warm Cove LED", family: "plaster", colorHex: "#FAF7F2", roughness: 0.84, metalness: 0, pattern: "pop-tray-cove" },
    { id: "mat_limewash", name: "Warm Mineral Limewash", family: "plaster", colorHex: "#F2ECE0", roughness: 0.9, metalness: 0, pattern: "limewash" },
    { id: "mat_001", name: "Timber-Trimmed Oak Coffer", family: "wood", colorHex: "#C4A47A", roughness: 0.54, metalness: 0.02, pattern: "timber-coffer" },
  ],
};

const SOFT_UPHOLSTERY: readonly MaterialFamily[] = ["boucle", "velvet", "linen", "leather", "fabric"];
const RIGID_TOP: readonly MaterialFamily[] = ["wood", "marble", "travertine", "stone", "glass", "ceramic", "matte-polymer"];
const RIGID_FRAME: readonly MaterialFamily[] = ["wood", "metal", "stone", "travertine", "rattan", "matte-polymer"];
const DRAPERY_FABRIC: readonly MaterialFamily[] = ["linen", "velvet", "sheer", "fabric"];
const BLIND_MATERIAL: readonly MaterialFamily[] = ["wood", "fabric", "linen", "metal", "rattan"];
const RUG_MATERIAL: readonly MaterialFamily[] = ["wool-weave", "jute", "fabric"];
const LAMP_SHADE: readonly MaterialFamily[] = ["linen", "paper", "glass", "metal", "ceramic", "fabric", "rattan", "stone"];
const APPLIANCE_BODY: readonly MaterialFamily[] = ["matte-polymer", "metal", "glass"];

export type MaterialPlausibilityResult =
  | { plausible: true; resolvedMaterialId: string; family: MaterialFamily }
  | {
      plausible: false;
      reason: string;
      closestMaterialId: string;
      closestLabel: string;
    };

const IMPLAUSIBLE_FALLBACKS: Partial<
  Record<PartRole, Partial<Record<MaterialFamily, { id: string; label: string; why: string }>>>
> = {
  fabric: {
    marble: {
      id: "mat_marble_print_fabric",
      label: "marble-print drapery fabric",
      why: "Solid marble is too heavy and rigid to drape as a curtain",
    },
    stone: {
      id: "mat_linen",
      label: "stone-toned woven linen",
      why: "Solid stone cannot hang or fold softly as drapery",
    },
    glass: {
      id: "mat_sheer",
      label: "translucent daylight sheer",
      why: "Glass cannot fold like curtains",
    },
    metal: {
      id: "mat_silk_glass_grey",
      label: "metallic-sheen woven drapery",
      why: "Solid sheet metal will not drape smoothly on a track",
    },
  },
  upholstery: {
    glass: {
      id: "mat_silk_glass_grey",
      label: "silk-sheen glass-grey upholstery fabric",
      why: "Glass is rigid and fragile and cannot be used for soft cushions or upholstery",
    },
    marble: {
      id: "mat_marble_print_fabric",
      label: "marble-veined jacquard fabric",
      why: "Solid marble is stone-hard and unsuitable for soft seating upholstery",
    },
    stone: {
      id: "mat_boucle",
      label: "stone-toned tactile bouclé",
      why: "Raw stone cannot cushion seating",
    },
    metal: {
      id: "mat_leather",
      label: "burnished metallic-tone leather",
      why: "Bare metal is cold and unyielding as soft upholstery",
    },
    wood: {
      id: "mat_linen",
      label: "warm oak-toned woven linen",
      why: "Solid timber cannot be used as soft cushion fabric",
    },
  },
  top: {
    sheer: {
      id: "mat_glass_clear",
      label: "clear tempered glass",
      why: "Fabric sheer cannot support items as a tabletop",
    },
    boucle: {
      id: "mat_travertine",
      label: "warm honed travertine",
      why: "Soft bouclé fabric is impractical for a flat table top",
    },
  },
};

/**
 * Checks whether a requested material family is physically plausible for an object part.
 * If implausible (e.g. marble curtain, glass cushions, marble on sofa fabric), returns a
 * crisp 1-line explanation and the closest believable alternative.
 */
export function checkMaterialPlausibility(
  part: Pick<CatalogPartDef, "role" | "allowedFamilies" | "label">,
  requestedMaterialIdOrFamily: string,
): MaterialPlausibilityResult {
  const mat = MATERIALS_BY_ID.get(requestedMaterialIdOrFamily);
  const requestedFamily = (mat?.family ??
    requestedMaterialIdOrFamily.trim().toLowerCase()) as MaterialFamily;

  if (part.allowedFamilies.includes(requestedFamily)) {
    const resolved =
      mat ??
      MATERIAL_CATALOG.find((m) => m.family === requestedFamily) ??
      MATERIAL_CATALOG[0]!;
    return {
      plausible: true,
      resolvedMaterialId: resolved.id,
      family: resolved.family,
    };
  }

  const customFallback = IMPLAUSIBLE_FALLBACKS[part.role]?.[requestedFamily];
  if (customFallback) {
    return {
      plausible: false,
      reason: `${customFallback.why} — try ${customFallback.label} instead.`,
      closestMaterialId: customFallback.id,
      closestLabel: customFallback.label,
    };
  }

  const fallbackFamily = part.allowedFamilies[0] ?? "linen";
  const fallbackMat =
    MATERIAL_CATALOG.find((m) => m.family === fallbackFamily) ?? MATERIAL_CATALOG[0]!;
  return {
    plausible: false,
    reason: `${requestedFamily} isn't believable on ${part.label.toLowerCase()} — try ${fallbackMat.name.toLowerCase()} instead.`,
    closestMaterialId: fallbackMat.id,
    closestLabel: fallbackMat.name,
  };
}

function upholsteryAndLegs(
  defaultFabric: string,
  defaultColor: string,
  legMat = "mat_walnut",
  legColor = "#4E3626",
): CatalogPartDef[] {
  return [
    {
      id: "upholstery",
      label: "Upholstery",
      role: "upholstery",
      allowedFamilies: SOFT_UPHOLSTERY,
      defaultMaterialId: defaultFabric,
      defaultColor,
    },
    {
      id: "legs",
      label: "Legs & Plinth",
      role: "legs",
      allowedFamilies: RIGID_FRAME,
      defaultMaterialId: legMat,
      defaultColor: legColor,
    },
  ];
}

function topAndBase(
  topMat: string,
  topColor: string,
  baseMat = "mat_walnut",
  baseColor = "#5A4030",
): CatalogPartDef[] {
  return [
    {
      id: "top",
      label: "Top Surface",
      role: "top",
      allowedFamilies: RIGID_TOP,
      defaultMaterialId: topMat,
      defaultColor: topColor,
    },
    {
      id: "base",
      label: "Base & Legs",
      role: "base",
      allowedFamilies: RIGID_FRAME,
      defaultMaterialId: baseMat,
      defaultColor: baseColor,
    },
  ];
}

/**
 * Unified Data-Driven Catalog covering EVERY swappable category.
 * Every category offers >= 3 visibly distinct silhouettes with distinct meshStyle/shapeTag,
 * dimensions, per-part allowed material families, and realistic moving-part flags.
 */
export const SCENE_CATALOG: readonly CatalogEntry[] = [
  // =========================================================================
  // LIGHTING: chandelier (4), pendant (5), flush-light (4), floor-lamp (3),
  //           table-lamp (3), wall-sconce (3)
  // =========================================================================
  {
    id: "itm_0345",
    category: "chandelier",
    name: "Tiered Brass & Crystal Chandelier",
    shortDesc: "Cascading brushed-brass rings with faceted crystal & opal diffusers.",
    geometryKey: "chandelier_tiered_crystal",
    meshStyle: "chandelier_tiered_crystal",
    shapeTag: "tiered-brass-crystal",
    anchor: "ceiling",
    dimsM: { w: 0.92, d: 0.92, h: 0.74 },
    parts: [
      { id: "hardware", label: "Brass Frame & Rods", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "shade", label: "Crystal & Opal Globes", role: "shade", allowedFamilies: LAMP_SHADE, defaultMaterialId: "mat_glass_clear", defaultColor: "#FFF8EC" },
    ],
    themeFit: ["contemporary-luxury", "neutral", "oak-heritage"],
    reversibility: "landlord-approval",
    previewHex: "#C5A059",
  },
  {
    id: "itm_chand_sputnik",
    category: "chandelier",
    name: "Linear Brass Sputnik Chandelier",
    shortDesc: "Architectural horizontal starburst rods tipped with warm frosted globes.",
    geometryKey: "chandelier_sputnik_linear",
    meshStyle: "chandelier_sputnik_linear",
    shapeTag: "sputnik-linear",
    anchor: "ceiling",
    dimsM: { w: 1.18, d: 0.46, h: 0.62 },
    parts: [
      { id: "hardware", label: "Linear Arms", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "shade", label: "Frosted Globes", role: "shade", allowedFamilies: ["glass", "acrylic"], defaultMaterialId: "mat_glass_clear", defaultColor: "#FFF6E6" },
    ],
    themeFit: ["lifestyle-music", "sports", "contemporary-luxury"],
    reversibility: "landlord-approval",
    previewHex: "#B89352",
  },
  {
    id: "itm_chand_halo",
    category: "chandelier",
    name: "Alabaster & Brass Halo Chandelier",
    shortDesc: "Luminous suspended alabaster ring framed in satin champagne brass.",
    geometryKey: "chandelier_alabaster_halo",
    meshStyle: "chandelier_alabaster_halo",
    shapeTag: "alabaster-halo",
    anchor: "ceiling",
    dimsM: { w: 0.88, d: 0.88, h: 0.68 },
    parts: [
      { id: "shade", label: "Alabaster Ring", role: "shade", allowedFamilies: ["stone", "travertine", "glass", "acrylic"], defaultMaterialId: "mat_alabaster", defaultColor: "#F6EFE2" },
      { id: "hardware", label: "Halo Rim", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["contemporary-luxury", "lifestyle-art", "sports"],
    reversibility: "landlord-approval",
    previewHex: "#EFE6D6",
  },
  {
    id: "itm_chand_drum",
    category: "chandelier",
    name: "Tailored Drum Linen Chandelier",
    shortDesc: "Double-tier tailored flax linen shade with a soft bottom diffuser.",
    geometryKey: "chandelier_drum_linen",
    meshStyle: "chandelier_drum_linen",
    shapeTag: "drum-linen",
    anchor: "ceiling",
    dimsM: { w: 0.84, d: 0.84, h: 0.64 },
    parts: [
      { id: "shade", label: "Linen Drum", role: "shade", allowedFamilies: LAMP_SHADE, defaultMaterialId: "mat_linen", defaultColor: "#EDE5D7" },
      { id: "hardware", label: "Suspension", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    themeFit: ["oak-heritage", "lifestyle-travel", "neutral"],
    reversibility: "landlord-approval",
    previewHex: "#E7DDD0",
  },

  // Pendants
  {
    id: "itm_pend_ribbed_globe",
    category: "pendant",
    name: "Ribbed Glass Globe Pendant",
    shortDesc: "Mouth-blown fluted glass orb casting crisp refracted evening light.",
    geometryKey: "pendant_ribbed_globe",
    meshStyle: "pendant_ribbed_globe",
    shapeTag: "ribbed-glass-globe",
    anchor: "ceiling",
    dimsM: { w: 0.38, d: 0.38, h: 0.72 },
    parts: [
      { id: "shade", label: "Ribbed Glass", role: "shade", allowedFamilies: ["glass", "acrylic"], defaultMaterialId: "mat_glass_clear", defaultColor: "#FAF4E8" },
      { id: "hardware", label: "Brass Collar", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["contemporary-luxury", "lifestyle-art", "neutral"],
    reversibility: "landlord-approval",
    previewHex: "#F4EDE0",
  },
  {
    id: "itm_pend_sculptural_cone",
    category: "pendant",
    name: "Sculptural Brass Cone Pendant",
    shortDesc: "Architectural spun-metal cone focusing a warm pool of light downward.",
    geometryKey: "pendant_sculptural_cone",
    meshStyle: "pendant_sculptural_cone",
    shapeTag: "sculptural-cone",
    anchor: "ceiling",
    dimsM: { w: 0.44, d: 0.44, h: 0.7 },
    parts: [
      { id: "shade", label: "Spun Cone", role: "shade", allowedFamilies: ["metal", "ceramic"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#262527" },
      { id: "hardware", label: "Inner Brass Accent", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["lifestyle-music", "sports", "lifestyle-film"],
    reversibility: "landlord-approval",
    previewHex: "#2C2B2D",
  },
  {
    id: "itm_pend_woven_rattan",
    category: "pendant",
    name: "Woven Rattan Dome Pendant",
    shortDesc: "Hand-plaited cane dome filtering dappled organic warmth across dining & lounge.",
    geometryKey: "pendant_woven_rattan",
    meshStyle: "pendant_woven_rattan",
    shapeTag: "woven-rattan",
    anchor: "ceiling",
    dimsM: { w: 0.64, d: 0.64, h: 0.72 },
    parts: [
      { id: "shade", label: "Woven Rattan", role: "shade", allowedFamilies: ["rattan", "wood", "linen"], defaultMaterialId: "mat_rattan", defaultColor: "#B89365" },
      { id: "hardware", label: "Canopy", role: "hardware", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    themeFit: ["lifestyle-travel", "oak-heritage", "japandi"],
    reversibility: "landlord-approval",
    previewHex: "#B89365",
  },
  {
    id: "itm_pend_washi",
    category: "pendant",
    name: "Ribbed Washi Paper Lantern",
    shortDesc: "Oversized handmade rice-paper lantern casting soft Tokyo & Kyoto calm.",
    geometryKey: "pendant_washi_lantern",
    meshStyle: "pendant_washi_lantern",
    shapeTag: "washi-lantern",
    anchor: "ceiling",
    dimsM: { w: 0.68, d: 0.68, h: 0.74 },
    parts: [
      { id: "shade", label: "Washi Shade", role: "shade", allowedFamilies: LAMP_SHADE, defaultMaterialId: "mat_washi", defaultColor: "#F7F1E5" },
      { id: "hardware", label: "Cord & Canopy", role: "hardware", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#262424" },
    ],
    themeFit: ["japandi", "anime", "oak-heritage"],
    reversibility: "landlord-approval",
    previewHex: "#F5EFE3",
  },
  {
    id: "itm_pend_linen_drum",
    category: "pendant",
    name: "Organic Linen Drum Pendant",
    shortDesc: "Tailored warm flax drum diffuser suspended on a brass stem.",
    geometryKey: "pendant_linen_drum",
    meshStyle: "pendant_linen_drum",
    shapeTag: "linen-drum",
    anchor: "ceiling",
    dimsM: { w: 0.72, d: 0.72, h: 0.66 },
    parts: [
      { id: "shade", label: "Drum Shade", role: "shade", allowedFamilies: LAMP_SHADE, defaultMaterialId: "mat_linen", defaultColor: "#EDE5D7" },
      { id: "hardware", label: "Stem", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["oak-heritage", "lifestyle-travel", "neutral"],
    reversibility: "landlord-approval",
    previewHex: "#E7DDD0",
  },

  // Flush lights
  {
    id: "itm_flush_brass_disc",
    category: "flush-light",
    name: "Brushed Brass Disc Flush Mount",
    shortDesc: "Ultra-thin spun brass ceiling disc haloing warm indirect glow.",
    geometryKey: "flush_brass_disc",
    meshStyle: "flush_brass_disc",
    shapeTag: "brushed-brass-disc",
    anchor: "ceiling",
    dimsM: { w: 0.48, d: 0.48, h: 0.09 },
    parts: [
      { id: "hardware", label: "Brass Disc", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "shade", label: "Diffuser", role: "shade", allowedFamilies: ["glass", "acrylic"], defaultMaterialId: "mat_acrylic", defaultColor: "#FFF8EC" },
    ],
    themeFit: ["contemporary-luxury", "oak-heritage", "neutral"],
    reversibility: "landlord-approval",
    previewHex: "#C5A059",
  },
  {
    id: "itm_flush_dome",
    category: "flush-light",
    name: "Opal Glass Flush Ceiling Dome",
    shortDesc: "Low-profile frosted opal dome ideal for clean architectural ceilings.",
    geometryKey: "flush_opal_dome",
    meshStyle: "flush_opal_dome",
    shapeTag: "opal-dome",
    anchor: "ceiling",
    dimsM: { w: 0.42, d: 0.42, h: 0.14 },
    parts: [
      { id: "shade", label: "Opal Dome", role: "shade", allowedFamilies: ["glass", "acrylic"], defaultMaterialId: "mat_glass_clear", defaultColor: "#FFF9EE" },
      { id: "hardware", label: "Trim Ring", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["neutral", "bespoke", "japandi"],
    reversibility: "landlord-approval",
    previewHex: "#FAF5EC",
  },
  {
    id: "itm_flush_recessed_arch",
    category: "flush-light",
    name: "Recessed Architectural Downlight Array",
    shortDesc: "Trimless plaster-in warm-dimming downlights keeping sightlines serene.",
    geometryKey: "flush_recessed_arch",
    meshStyle: "flush_recessed_arch",
    shapeTag: "recessed-architectural",
    anchor: "ceiling",
    dimsM: { w: 0.9, d: 0.9, h: 0.04 },
    parts: [
      { id: "hardware", label: "Inner Baffle", role: "hardware", allowedFamilies: ["metal", "matte-polymer"], defaultMaterialId: "mat_matte_polymer", defaultColor: "#F5F2EC" },
    ],
    themeFit: ["bespoke", "lifestyle-film", "japandi", "contemporary-luxury"],
    reversibility: "permanent",
    previewHex: "#F5F2EC",
  },
  {
    id: "itm_flush_track",
    category: "flush-light",
    name: "Architectural Gallery Track Rail",
    shortDesc: "Slim ceiling track with 3 aimable museum spotlight heads.",
    geometryKey: "flush_track_spots",
    meshStyle: "flush_track_spots",
    shapeTag: "gallery-track-rail",
    anchor: "ceiling",
    dimsM: { w: 1.4, d: 0.12, h: 0.16 },
    parts: [
      { id: "hardware", label: "Track & Heads", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#232224" },
    ],
    themeFit: ["lifestyle-art", "sports", "anime"],
    reversibility: "landlord-approval",
    previewHex: "#2C2B2D",
  },

  // Floor lamps
  {
    id: "itm_0362",
    category: "floor-lamp",
    name: "Arched Brass & Travertine Floor Lamp",
    shortDesc: "Sweeping brushed-brass arc over a weighted travertine cylinder.",
    geometryKey: "floor_lamp_arch",
    meshStyle: "floor_lamp_arch",
    shapeTag: "arc-brass",
    anchor: "floor",
    dimsM: { w: 0.45, d: 0.78, h: 1.88 },
    parts: [
      { id: "hardware", label: "Arc Stem", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "base", label: "Counterweight Base", role: "base", allowedFamilies: ["travertine", "marble", "metal"], defaultMaterialId: "mat_travertine", defaultColor: "#DDD0BC" },
    ],
    themeFit: ["contemporary-luxury", "neutral", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#C5A059",
  },
  {
    id: "itm_floor_tripod",
    category: "floor-lamp",
    name: "Oak Tripod Linen Floor Lamp",
    shortDesc: "Sculpted three-leg oak tripod crowned with a warm linen shade.",
    geometryKey: "floor_lamp_tripod",
    meshStyle: "floor_lamp_tripod",
    shapeTag: "tripod-linen",
    anchor: "floor",
    dimsM: { w: 0.56, d: 0.56, h: 1.62 },
    parts: [
      { id: "base", label: "Tripod Legs", role: "base", allowedFamilies: ["wood", "metal"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
      { id: "shade", label: "Linen Shade", role: "shade", allowedFamilies: LAMP_SHADE, defaultMaterialId: "mat_linen", defaultColor: "#F2EADF" },
    ],
    themeFit: ["oak-heritage", "japandi", "anime", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_floor_alabaster",
    category: "floor-lamp",
    name: "Alabaster Column Floor Lamp",
    shortDesc: "Monolithic glowing carved alabaster totem on a bronze plinth.",
    geometryKey: "floor_lamp_alabaster_column",
    meshStyle: "floor_lamp_alabaster_column",
    shapeTag: "alabaster-column",
    anchor: "floor",
    dimsM: { w: 0.34, d: 0.34, h: 1.54 },
    parts: [
      { id: "shade", label: "Alabaster Column", role: "shade", allowedFamilies: ["stone", "travertine", "paper", "glass"], defaultMaterialId: "mat_alabaster", defaultColor: "#F4EDE0" },
      { id: "base", label: "Bronze Plinth", role: "base", allowedFamilies: ["metal", "stone"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    themeFit: ["contemporary-luxury", "lifestyle-art", "lifestyle-film"],
    reversibility: "removable",
    previewHex: "#F0E7D8",
  },

  // Table lamps
  {
    id: "itm_lamp_ceramic",
    category: "table-lamp",
    name: "Ceramic Pleated Table Lamp",
    shortDesc: "Hand-thrown stoneware base crowned with a finely pleated linen shade.",
    geometryKey: "table_lamp_ceramic",
    meshStyle: "table_lamp_ceramic_pleated",
    shapeTag: "ceramic-pleated",
    anchor: "tabletop",
    dimsM: { w: 0.34, d: 0.34, h: 0.56 },
    parts: [
      { id: "base", label: "Ceramic Base", role: "base", allowedFamilies: ["ceramic", "stone", "travertine", "metal"], defaultMaterialId: "mat_ceramic", defaultColor: "#D8CBB8" },
      { id: "shade", label: "Pleated Shade", role: "shade", allowedFamilies: LAMP_SHADE, defaultMaterialId: "mat_linen", defaultColor: "#F5EFE4" },
    ],
    themeFit: ["oak-heritage", "lifestyle-travel", "neutral"],
    reversibility: "removable",
    previewHex: "#D8CBB8",
  },
  {
    id: "itm_lamp_mushroom",
    category: "table-lamp",
    name: "Opal Glass Mushroom Lamp",
    shortDesc: "Softly glowing sculptural dome lamp for desks, consoles, and nightstands.",
    geometryKey: "table_lamp_mushroom",
    meshStyle: "table_lamp_mushroom",
    shapeTag: "mushroom-glass",
    anchor: "tabletop",
    dimsM: { w: 0.3, d: 0.3, h: 0.42 },
    parts: [
      { id: "shade", label: "Opal Dome", role: "shade", allowedFamilies: ["glass", "metal", "ceramic"], defaultMaterialId: "mat_glass_clear", defaultColor: "#FFF6E5" },
      { id: "base", label: "Stem", role: "base", allowedFamilies: ["metal", "glass", "ceramic"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["anime", "contemporary-luxury", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#F5E7CE",
  },
  {
    id: "itm_lamp_brass_library",
    category: "table-lamp",
    name: "Brushed Brass Library Lamp",
    shortDesc: "Tailored architectural dome task lamp in warm brushed champagne brass.",
    geometryKey: "table_lamp_brass_library",
    meshStyle: "table_lamp_brass_library",
    shapeTag: "brass-library",
    anchor: "tabletop",
    dimsM: { w: 0.32, d: 0.28, h: 0.48 },
    parts: [
      { id: "shade", label: "Metal Hood", role: "shade", allowedFamilies: ["metal", "ceramic"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "base", label: "Weighted Foot", role: "base", allowedFamilies: ["metal", "marble", "travertine"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    themeFit: ["lifestyle-music", "lifestyle-film", "sports", "contemporary-luxury"],
    reversibility: "removable",
    previewHex: "#C5A059",
  },

  // Wall sconces
  {
    id: "itm_sconce_alabaster",
    category: "wall-sconce",
    name: "Fluted Alabaster Wall Sconce",
    shortDesc: "Carved translucent stone half-cylinder held by minimal brass clasps.",
    geometryKey: "sconce_fluted_alabaster",
    meshStyle: "sconce_fluted_alabaster",
    shapeTag: "fluted-alabaster",
    anchor: "wall",
    dimsM: { w: 0.16, d: 0.12, h: 0.44 },
    parts: [
      { id: "shade", label: "Alabaster Diffuser", role: "shade", allowedFamilies: ["stone", "travertine", "glass"], defaultMaterialId: "mat_alabaster", defaultColor: "#F4EDE0" },
      { id: "hardware", label: "Backplate", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["contemporary-luxury", "oak-heritage", "neutral"],
    reversibility: "landlord-approval",
    previewHex: "#F0E7D8",
  },
  {
    id: "itm_sconce_double_brass",
    category: "wall-sconce",
    name: "Double Brass Tube Sconce",
    shortDesc: "Twin vertical warm-dimming tubes washing fluted walls with golden glow.",
    geometryKey: "sconce_double_brass",
    meshStyle: "sconce_double_brass",
    shapeTag: "double-brass-tube",
    anchor: "wall",
    dimsM: { w: 0.14, d: 0.1, h: 0.56 },
    parts: [
      { id: "hardware", label: "Brass Tubes", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "shade", label: "Glass Rods", role: "shade", allowedFamilies: ["glass", "acrylic"], defaultMaterialId: "mat_glass_clear", defaultColor: "#FFF6E5" },
    ],
    themeFit: ["lifestyle-film", "sports", "contemporary-luxury"],
    reversibility: "landlord-approval",
    previewHex: "#C5A059",
  },
  {
    id: "itm_sconce_halo",
    category: "wall-sconce",
    name: "Minimal Halo Wall Sconce",
    shortDesc: "Sculptural circular disc floating off the wall with soft rear halo glow.",
    geometryKey: "sconce_minimal_halo",
    meshStyle: "sconce_minimal_halo",
    shapeTag: "minimal-halo",
    anchor: "wall",
    dimsM: { w: 0.28, d: 0.07, h: 0.28 },
    parts: [
      { id: "hardware", label: "Disc Face", role: "hardware", allowedFamilies: ["metal", "travertine", "ceramic"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    themeFit: ["japandi", "anime", "lifestyle-art"],
    reversibility: "landlord-approval",
    previewHex: "#5B4A3C",
  },

  // =========================================================================
  // SEATING: sofa (4), chair (5), footrest (3)
  // =========================================================================
  {
    id: "itm_0002",
    category: "sofa",
    name: "Curved Bouclé 3-Seater Sofa",
    shortDesc: "Low-slung organic crescent silhouette on a recessed walnut plinth.",
    geometryKey: "sofa_curved_boucle",
    meshStyle: "sofa_curved_boucle",
    shapeTag: "curved-boucle",
    anchor: "floor",
    dimsM: { w: 2.25, d: 0.96, h: 0.82 },
    parts: upholsteryAndLegs("mat_boucle", "#EDE6DA", "mat_walnut", "#4A3423"),
    themeFit: ["contemporary-luxury", "oak-heritage", "japandi", "neutral"],
    reversibility: "removable",
    previewHex: "#EDE6DA",
  },
  {
    id: "itm_sofa_modular",
    category: "sofa",
    name: "Deep Modular L-Sectional",
    shortDesc: "Generous chaise sectional built for matchday lounging and movie nights.",
    geometryKey: "sofa_modular_l",
    meshStyle: "sofa_modular_l",
    shapeTag: "modular-l-sectional",
    anchor: "floor",
    dimsM: { w: 2.42, d: 1.56, h: 0.8 },
    parts: upholsteryAndLegs("mat_velvet", "#7A1B2C", "mat_walnut", "#3B2B22"),
    themeFit: ["sports", "anime", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#7A1B2C",
  },
  {
    id: "itm_sofa_velvet",
    category: "sofa",
    name: "Deep Tufted Velvet Lounge Sofa",
    shortDesc: "Tailored vertical fluting in plush velvet with a brushed-brass plinth.",
    geometryKey: "sofa_tufted_velvet",
    meshStyle: "sofa_tufted_velvet",
    shapeTag: "deep-tufted-lounge",
    anchor: "floor",
    dimsM: { w: 2.22, d: 0.94, h: 0.84 },
    parts: upholsteryAndLegs("mat_velvet", "#5C1B2C", "mat_brass", "#C5A059"),
    themeFit: ["sports", "lifestyle-film", "contemporary-luxury"],
    reversibility: "removable",
    previewHex: "#5C1B2C",
  },
  {
    id: "itm_sofa_loveseat",
    category: "sofa",
    name: "Slim 2-Seater Apartment Sofa",
    shortDesc: "Space-smart tailored sofa sized for self-contain studios and parlours.",
    geometryKey: "sofa_loveseat_2s",
    meshStyle: "sofa_loveseat_2s",
    shapeTag: "slim-2-seater",
    anchor: "floor",
    dimsM: { w: 1.66, d: 0.84, h: 0.8 },
    parts: upholsteryAndLegs("mat_linen", "#D5C8B8", "mat_001", "#A88255"),
    themeFit: ["bespoke", "lifestyle-music", "lifestyle-travel", "japandi"],
    reversibility: "removable",
    previewHex: "#D5C8B8",
  },

  // Chairs
  {
    id: "itm_chair_a_swivel",
    category: "chair",
    name: "Sculptural Barrel Lounge Chair",
    shortDesc: "Embracing curved armchair resting on a concealed 360-degree plinth.",
    geometryKey: "chair_barrel_swivel",
    meshStyle: "chair_barrel_swivel",
    shapeTag: "barrel-lounge",
    anchor: "floor",
    dimsM: { w: 0.82, d: 0.8, h: 0.78 },
    parts: upholsteryAndLegs("mat_boucle", "#DDD3C2", "mat_bronze", "#4A3C31"),
    themeFit: ["neutral", "contemporary-luxury", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#DDD3C2",
  },
  {
    id: "itm_chair_a_wing",
    category: "chair",
    name: "Winged Accent Reading Chair",
    shortDesc: "High-back listening & reading armchair on slender tapered bronze legs.",
    geometryKey: "chair_wing_lounge",
    meshStyle: "chair_wing_lounge",
    shapeTag: "winged-accent",
    anchor: "floor",
    dimsM: { w: 0.8, d: 0.84, h: 0.96 },
    parts: upholsteryAndLegs("mat_velvet", "#1F4A36", "mat_bronze", "#4A3C31"),
    themeFit: ["sports", "lifestyle-music", "lifestyle-film"],
    reversibility: "removable",
    previewHex: "#1F4A36",
  },
  {
    id: "itm_chair_a_sling",
    category: "chair",
    name: "Oak Swivel & Saddle Lounge Chair",
    shortDesc: "Exposed architectural white oak frame with supple saddle-stitched leather.",
    geometryKey: "chair_oak_sling",
    meshStyle: "chair_oak_sling",
    shapeTag: "oak-swivel-lounge",
    anchor: "floor",
    dimsM: { w: 0.76, d: 0.82, h: 0.79 },
    parts: upholsteryAndLegs("mat_leather", "#9C5B42", "mat_001", "#C4A47A"),
    themeFit: ["oak-heritage", "lifestyle-travel", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#9C5B42",
  },
  {
    id: "itm_chair_dining_oak",
    category: "chair",
    name: "Curved Oak & Linen Dining Chair",
    shortDesc: "Steam-bent solid oak backrest paired with a tailored linen seat pad.",
    geometryKey: "chair_dining_oak",
    meshStyle: "chair_dining_oak",
    shapeTag: "dining-chair",
    anchor: "floor",
    dimsM: { w: 0.52, d: 0.54, h: 0.8 },
    parts: upholsteryAndLegs("mat_linen", "#E5DAC8", "mat_001", "#B99164"),
    themeFit: ["oak-heritage", "japandi", "neutral", "contemporary-luxury"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_chair_bar_stool",
    category: "chair",
    name: "Brass & Leather Counter Bar Stool",
    shortDesc: "Slender architectural kitchen island stool with low curved back support.",
    geometryKey: "chair_bar_stool",
    meshStyle: "chair_bar_stool",
    shapeTag: "bar-stool",
    anchor: "floor",
    dimsM: { w: 0.46, d: 0.46, h: 0.92 },
    parts: upholsteryAndLegs("mat_leather", "#8C5236", "mat_brass", "#C5A059"),
    themeFit: ["contemporary-luxury", "oak-heritage", "sports"],
    reversibility: "removable",
    previewHex: "#8C5236",
  },

  // Footrests / Ottomans
  {
    id: "itm_footrest_pouf",
    category: "footrest",
    name: "Pleated Bouclé Ottoman Pouf",
    shortDesc: "Cylindrical ottoman resting on a slim brushed-brass shadow plinth.",
    geometryKey: "footrest_pouf",
    meshStyle: "footrest_pouf",
    shapeTag: "boucle-pouf",
    anchor: "floor",
    dimsM: { w: 0.62, d: 0.62, h: 0.42 },
    parts: upholsteryAndLegs("mat_boucle", "#E5DDD0", "mat_brass", "#C5A059"),
    themeFit: ["neutral", "contemporary-luxury", "japandi"],
    reversibility: "removable",
    previewHex: "#E5DDD0",
  },
  {
    id: "itm_footrest_bench",
    category: "footrest",
    name: "Tufted Leather Ottoman Bench",
    shortDesc: "Tailored rectangular leather footrest bench with solid walnut legs.",
    geometryKey: "footrest_bench",
    meshStyle: "footrest_bench",
    shapeTag: "leather-bench",
    anchor: "floor",
    dimsM: { w: 0.92, d: 0.48, h: 0.42 },
    parts: upholsteryAndLegs("mat_leather", "#8C5236", "mat_walnut", "#4E3626"),
    themeFit: ["sports", "oak-heritage", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#8C5236",
  },
  {
    id: "itm_footrest_velvet_drum",
    category: "footrest",
    name: "Channel-Tufted Velvet Ottoman Drum",
    shortDesc: "Plush fluted drum ottoman with a concealed recessed bronze collar.",
    geometryKey: "footrest_velvet_drum",
    meshStyle: "footrest_velvet_drum",
    shapeTag: "velvet-drum",
    anchor: "floor",
    dimsM: { w: 0.68, d: 0.68, h: 0.4 },
    parts: upholsteryAndLegs("mat_velvet", "#5C1B2C", "mat_bronze", "#4A3C31"),
    themeFit: ["contemporary-luxury", "lifestyle-film", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#5C1B2C",
  },

  // =========================================================================
  // BEDROOM & STORAGE: bed (4), bedside-table (3), wardrobe (3)
  // =========================================================================
  {
    id: "itm_bed_upholstered",
    category: "bed",
    name: "Channel Upholstered King Bed",
    shortDesc: "Plush fabric-wrapped frame with a wide vertical-channel headboard.",
    geometryKey: "bed_upholstered",
    meshStyle: "bed_upholstered",
    shapeTag: "channel-upholstered",
    anchor: "floor",
    dimsM: { w: 1.78, d: 2.14, h: 1.26 },
    parts: [
      { id: "upholstery", label: "Headboard & Frame", role: "upholstery", allowedFamilies: SOFT_UPHOLSTERY, defaultMaterialId: "mat_linen", defaultColor: "#DFD5C5" },
      { id: "legs", label: "Base Feet", role: "legs", allowedFamilies: RIGID_FRAME, defaultMaterialId: "mat_walnut", defaultColor: "#4E3626" },
    ],
    themeFit: ["contemporary-luxury", "neutral", "sports"],
    reversibility: "removable",
    previewHex: "#DFD5C5",
  },
  {
    id: "itm_bed_canopy",
    category: "bed",
    name: "Four-Poster Oak Canopy Bed",
    shortDesc: "Slender architectural solid-oak or bronze four-poster frame.",
    geometryKey: "bed_canopy",
    meshStyle: "bed_canopy",
    shapeTag: "four-poster-canopy",
    anchor: "floor",
    dimsM: { w: 1.8, d: 2.16, h: 2.12 },
    parts: [
      { id: "frame", label: "Canopy Posts", role: "frame", allowedFamilies: ["wood", "metal"], defaultMaterialId: "mat_001", defaultColor: "#B89364" },
      { id: "upholstery", label: "Headboard Cushion", role: "upholstery", allowedFamilies: SOFT_UPHOLSTERY, defaultMaterialId: "mat_velvet", defaultColor: "#5C1B2C" },
    ],
    themeFit: ["contemporary-luxury", "lifestyle-travel", "oak-heritage"],
    reversibility: "removable",
    previewHex: "#B89364",
  },
  {
    id: "itm_bed_platform_oak",
    category: "bed",
    name: "Floating Low Platform Bed",
    shortDesc: "Floating Japandi timber platform frame with slatted headboard detailing.",
    geometryKey: "bed_platform_oak",
    meshStyle: "bed_platform_oak",
    shapeTag: "floating-platform",
    anchor: "floor",
    dimsM: { w: 1.72, d: 2.1, h: 0.96 },
    parts: [
      { id: "frame", label: "Timber Frame", role: "frame", allowedFamilies: ["wood"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
      { id: "upholstery", label: "Bedding", role: "upholstery", allowedFamilies: SOFT_UPHOLSTERY, defaultMaterialId: "mat_linen", defaultColor: "#F2ECE1" },
    ],
    themeFit: ["japandi", "oak-heritage", "anime"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_bed_wingback",
    category: "bed",
    name: "Wingback Tufted King Bed",
    shortDesc: "Embracing sculpted wingback headboard in plush velvet or bouclé.",
    geometryKey: "bed_wingback_tufted",
    meshStyle: "bed_wingback_tufted",
    shapeTag: "wingback-tufted",
    anchor: "floor",
    dimsM: { w: 1.84, d: 2.16, h: 1.38 },
    parts: [
      { id: "upholstery", label: "Wingback Upholstery", role: "upholstery", allowedFamilies: SOFT_UPHOLSTERY, defaultMaterialId: "mat_velvet", defaultColor: "#58222D" },
      { id: "legs", label: "Brass Legs", role: "legs", allowedFamilies: RIGID_FRAME, defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["contemporary-luxury", "lifestyle-film", "sports"],
    reversibility: "removable",
    previewHex: "#58222D",
  },

  // Bedside stands (all with interactive drawer!)
  {
    id: "itm_nightstand_drawer",
    category: "bedside-table",
    name: "Fluted Oak 2-Drawer Bedside Stand",
    shortDesc: "Tactile fluted wood nightstand with smooth opening & closing drawers.",
    geometryKey: "bedside_fluted_drawer",
    meshStyle: "bedside_fluted_drawer",
    shapeTag: "fluted-oak-2drawer",
    anchor: "floor",
    dimsM: { w: 0.52, d: 0.44, h: 0.54 },
    parts: [
      { id: "top", label: "Top Surface", role: "top", allowedFamilies: RIGID_TOP, defaultMaterialId: "mat_travertine", defaultColor: "#DDD0BC" },
      { id: "base", label: "Cabinet & Drawers", role: "base", allowedFamilies: ["wood", "matte-polymer"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
      { id: "hardware", label: "Drawer Pulls", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "drawer",
    movingParts: [{ id: "top_drawer", label: "Top Drawer", kind: "drawer", clearanceM: 0.34 }],
    themeFit: ["oak-heritage", "japandi", "neutral", "contemporary-luxury"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_nightstand_pedestal",
    category: "bedside-table",
    name: "Travertine Pedestal Drawer Stand",
    shortDesc: "Monolithic honed stone bedside pedestal with a concealed push-latch drawer.",
    geometryKey: "bedside_pedestal_stone",
    meshStyle: "bedside_pedestal_stone",
    shapeTag: "travertine-pedestal",
    anchor: "floor",
    dimsM: { w: 0.46, d: 0.46, h: 0.54 },
    parts: [
      { id: "top", label: "Stone Body", role: "top", allowedFamilies: ["travertine", "marble", "wood", "ceramic"], defaultMaterialId: "mat_travertine", defaultColor: "#DDD0BC" },
      { id: "base", label: "Concealed Drawer", role: "base", allowedFamilies: ["wood", "travertine", "stone"], defaultMaterialId: "mat_walnut", defaultColor: "#5A4030" },
    ],
    movingPart: "drawer",
    movingParts: [{ id: "top_drawer", label: "Concealed Drawer", kind: "drawer", clearanceM: 0.3 }],
    themeFit: ["lifestyle-art", "lifestyle-travel", "contemporary-luxury"],
    reversibility: "removable",
    previewHex: "#DDD0BC",
  },
  {
    id: "itm_nightstand_floating",
    category: "bedside-table",
    name: "Floating Walnut Drawer Stand",
    shortDesc: "Clean cantilevered walnut bedside drawer keeping floor space open.",
    geometryKey: "bedside_floating_drawer",
    meshStyle: "bedside_floating_drawer",
    shapeTag: "floating-walnut-drawer",
    anchor: "wall",
    dimsM: { w: 0.5, d: 0.38, h: 0.22 },
    parts: [
      { id: "base", label: "Drawer Box", role: "base", allowedFamilies: ["wood", "matte-polymer"], defaultMaterialId: "mat_walnut", defaultColor: "#4E3626" },
      { id: "hardware", label: "Handle", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "drawer",
    movingParts: [{ id: "top_drawer", label: "Floating Drawer", kind: "drawer", clearanceM: 0.32 }],
    themeFit: ["anime", "japandi", "sports"],
    reversibility: "landlord-approval",
    previewHex: "#4E3626",
  },

  // Wardrobes
  {
    id: "itm_wardrobe_fluted",
    category: "wardrobe",
    name: "Recessed Fluted Oak Wardrobe",
    shortDesc: "Twin-bay hinged fluted timber wardrobe with brushed-brass vertical pulls.",
    geometryKey: "wardrobe_fluted",
    meshStyle: "wardrobe_fluted",
    shapeTag: "recessed-fluted",
    anchor: "floor",
    dimsM: { w: 1.6, d: 0.56, h: 2.38 },
    parts: [
      { id: "frame", label: "Doors & Carcass", role: "frame", allowedFamilies: ["wood", "matte-polymer"], defaultMaterialId: "mat_fluted_oak", defaultColor: "#B99164" },
      { id: "hardware", label: "Pulls", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "door",
    movingParts: [{ id: "wardrobe_door", label: "Wardrobe Door", kind: "door", clearanceM: 0.55 }],
    themeFit: ["oak-heritage", "neutral", "contemporary-luxury"],
    reversibility: "landlord-approval",
    previewHex: "#B99164",
  },
  {
    id: "itm_wardrobe_glass",
    category: "wardrobe",
    name: "Glass-Front Atelier Wardrobe",
    shortDesc: "Bronze-framed tinted smoked-glass wardrobe with warm interior lighting.",
    geometryKey: "wardrobe_smoked_glass",
    meshStyle: "wardrobe_smoked_glass",
    shapeTag: "glass-front-atelier",
    anchor: "floor",
    dimsM: { w: 1.72, d: 0.58, h: 2.4 },
    parts: [
      { id: "frame", label: "Metal Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_bronze", defaultColor: "#3D3228" },
      { id: "glass", label: "Smoked Glass Doors", role: "glass", allowedFamilies: ["glass"], defaultMaterialId: "mat_glass_smoked", defaultColor: "#554C46" },
    ],
    movingPart: "door",
    movingParts: [{ id: "wardrobe_door", label: "Closet Door", kind: "door", clearanceM: 0.55 }],
    themeFit: ["contemporary-luxury", "anime", "sports", "lifestyle-film"],
    reversibility: "landlord-approval",
    previewHex: "#4A3C31",
  },
  {
    id: "itm_wardrobe_sliding_oak",
    category: "wardrobe",
    name: "Sliding White-Oak Wardrobe",
    shortDesc: "Space-saving Japanese-inspired sliding oak panel wardrobe with zero swing clearance.",
    geometryKey: "wardrobe_sliding_oak",
    meshStyle: "wardrobe_sliding_oak",
    shapeTag: "sliding-oak",
    anchor: "floor",
    dimsM: { w: 1.65, d: 0.56, h: 2.36 },
    parts: [
      { id: "frame", label: "Sliding Panels", role: "frame", allowedFamilies: ["wood", "linen", "matte-polymer"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
      { id: "hardware", label: "Track & Recessed Pulls", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#262527" },
    ],
    movingPart: "door",
    movingParts: [{ id: "wardrobe_door", label: "Slide Panel", kind: "door", clearanceM: 0.05 }],
    themeFit: ["japandi", "lifestyle-travel", "bespoke"],
    reversibility: "landlord-approval",
    previewHex: "#C4A47A",
  },

  // =========================================================================
  // TABLES & STORAGE: coffee-table (4), dining-table (3), desk (3), shelf (4),
  //                   storage (3), media-unit (3), kitchen-island (3), cabinetry (3)
  // =========================================================================
  {
    id: "itm_0042",
    category: "coffee-table",
    name: "Travertine Oval Coffee Table",
    shortDesc: "Sculpted honed Roman travertine oval top on twin monolithic plinths.",
    geometryKey: "coffee_table_plinth",
    meshStyle: "coffee_table_travertine_oval",
    shapeTag: "travertine-oval",
    anchor: "floor",
    dimsM: { w: 1.24, d: 0.66, h: 0.36 },
    parts: topAndBase("mat_travertine", "#DDD0BC", "mat_travertine", "#C9BCAA"),
    themeFit: ["contemporary-luxury", "oak-heritage", "lifestyle-art", "neutral"],
    reversibility: "removable",
    previewHex: "#DDD0BC",
  },
  {
    id: "itm_coffee_glass_brass",
    category: "coffee-table",
    name: "Smoked Glass & Brass Round Table",
    shortDesc: "Circular smoked-bronze glass surface floating over brushed champagne brass.",
    geometryKey: "coffee_table_glass_round",
    meshStyle: "coffee_table_glass_round",
    shapeTag: "smoked-glass-round",
    anchor: "floor",
    dimsM: { w: 0.96, d: 0.96, h: 0.39 },
    parts: topAndBase("mat_glass_smoked", "#554C46", "mat_brass", "#C5A059"),
    themeFit: ["sports", "lifestyle-film", "contemporary-luxury"],
    reversibility: "removable",
    previewHex: "#6D5E52",
  },
  {
    id: "itm_coffee_round_oak",
    category: "coffee-table",
    name: "Fluted Oak Drum Coffee Table",
    shortDesc: "Warm circular solid-oak table wrapped in vertical reeded timber.",
    geometryKey: "coffee_table_round_oak",
    meshStyle: "coffee_table_round_oak",
    shapeTag: "fluted-oak-drum",
    anchor: "floor",
    dimsM: { w: 0.94, d: 0.94, h: 0.37 },
    parts: topAndBase("mat_001", "#C4A47A", "mat_fluted_oak", "#A88255"),
    themeFit: ["japandi", "oak-heritage", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_coffee_nesting",
    category: "coffee-table",
    name: "Sculptural Marble Nesting Tables",
    shortDesc: "Paired asymmetric stone-top nesting duo on slender aged-bronze rings.",
    geometryKey: "coffee_table_nesting",
    meshStyle: "coffee_table_nesting",
    shapeTag: "sculptural-nesting",
    anchor: "floor",
    dimsM: { w: 1.16, d: 0.72, h: 0.4 },
    parts: topAndBase("mat_honed_marble", "#ECE7DF", "mat_bronze", "#4A3C31"),
    themeFit: ["contemporary-luxury", "lifestyle-art", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#ECE7DF",
  },

  // Dining tables
  {
    id: "itm_dining_fluted_oak",
    category: "dining-table",
    name: "Fluted Oak Architectural Dining Table",
    shortDesc: "Six-seater warm oak dining surface anchored by twin reeded pedestals.",
    geometryKey: "dining_table_fluted_oak",
    meshStyle: "dining_table_fluted_oak",
    shapeTag: "fluted-oak-dining",
    anchor: "floor",
    dimsM: { w: 2.1, d: 1.02, h: 0.76 },
    parts: topAndBase("mat_001", "#C4A47A", "mat_fluted_oak", "#A88255"),
    themeFit: ["oak-heritage", "japandi", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_dining_marble",
    category: "dining-table",
    name: "Calacatta Marble Plinth Dining Table",
    shortDesc: "Honed stone dining slab resting on sculpted travertine columns.",
    geometryKey: "dining_table_marble",
    meshStyle: "dining_table_marble",
    shapeTag: "marble-plinth-dining",
    anchor: "floor",
    dimsM: { w: 2.2, d: 1.05, h: 0.76 },
    parts: topAndBase("mat_honed_marble", "#ECE7DF", "mat_travertine", "#D5C8B5"),
    themeFit: ["contemporary-luxury", "lifestyle-art", "neutral"],
    reversibility: "removable",
    previewHex: "#ECE7DF",
  },
  {
    id: "itm_dining_walnut",
    category: "dining-table",
    name: "Oval Smoked Walnut Trestle Table",
    shortDesc: "Soft-edged dark walnut oval top on architectural angled trestle legs.",
    geometryKey: "dining_table_walnut_oval",
    meshStyle: "dining_table_walnut_oval",
    shapeTag: "walnut-trestle-dining",
    anchor: "floor",
    dimsM: { w: 2.1, d: 1.06, h: 0.76 },
    parts: topAndBase("mat_walnut", "#5A4030", "mat_walnut", "#4A3326"),
    themeFit: ["oak-heritage", "lifestyle-music", "sports", "lifestyle-film"],
    reversibility: "removable",
    previewHex: "#5A4030",
  },

  // Desks
  {
    id: "itm_desk_studio",
    category: "desk",
    name: "Executive Walnut Desk",
    shortDesc: "Tailored architectural walnut desk with twin drawers and brass inlays.",
    geometryKey: "desk_walnut_studio",
    meshStyle: "desk_walnut_studio",
    shapeTag: "executive-walnut",
    anchor: "floor",
    dimsM: { w: 1.48, d: 0.7, h: 0.75 },
    parts: topAndBase("mat_walnut", "#5A4030", "mat_bronze", "#4A3C31"),
    movingPart: "drawer",
    movingParts: [{ id: "desk_drawer", label: "Desk Drawer", kind: "drawer", clearanceM: 0.36 }],
    themeFit: ["oak-heritage", "contemporary-luxury", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#5A4030",
  },
  {
    id: "itm_desk_minimal_study",
    category: "desk",
    name: "Compact Minimalist Study Desk",
    shortDesc: "Slim solid-oak writing desk scaled gracefully for bedrooms and alcoves.",
    geometryKey: "desk_minimal_study",
    meshStyle: "desk_minimal_study",
    shapeTag: "compact-minimalist",
    anchor: "floor",
    dimsM: { w: 1.18, d: 0.56, h: 0.74 },
    parts: topAndBase("mat_001", "#C4A47A", "mat_001", "#B08D63"),
    movingPart: "drawer",
    movingParts: [{ id: "desk_drawer", label: "Pencil Drawer", kind: "drawer", clearanceM: 0.3 }],
    themeFit: ["japandi", "neutral", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_desk_gaming",
    category: "desk",
    name: "L-Shaped Gaming & Studio Desk",
    shortDesc: "Wide matte-charcoal creator workstation with cable management channel.",
    geometryKey: "desk_l_studio",
    meshStyle: "desk_l_studio",
    shapeTag: "l-shaped-studio",
    anchor: "floor",
    dimsM: { w: 1.62, d: 1.15, h: 0.74 },
    parts: topAndBase("mat_matte_polymer", "#25262B", "mat_matte_black_metal", "#1D1E22"),
    themeFit: ["anime", "sports", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#25262B",
  },

  // Shelves
  {
    id: "itm_shelf_arch",
    category: "shelf",
    name: "Arched Brass & Oak Bookcase",
    shortDesc: "Tall arched champagne-brass étagère with warm solid-oak shelves.",
    geometryKey: "shelf_arched_brass",
    meshStyle: "shelf_arched_brass",
    shapeTag: "arched-brass-bookcase",
    anchor: "floor",
    dimsM: { w: 0.88, d: 0.34, h: 1.98 },
    parts: [
      { id: "frame", label: "Brass Arch Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "top", label: "Oak Shelves", role: "top", allowedFamilies: ["wood", "marble", "travertine"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
    ],
    themeFit: ["oak-heritage", "neutral", "contemporary-luxury", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#C5A059",
  },
  {
    id: "itm_shelf_gallery_ledges",
    category: "shelf",
    name: "Floating Oak Gallery Ledges",
    shortDesc: "Trio of cantilevered solid-oak wall ledges for framed prints and ceramics.",
    geometryKey: "shelf_floating_ledges",
    meshStyle: "shelf_floating_ledges",
    shapeTag: "floating-oak-ledges",
    anchor: "wall",
    dimsM: { w: 1.24, d: 0.22, h: 0.92 },
    parts: [
      { id: "frame", label: "Timber Ledges", role: "frame", allowedFamilies: ["wood", "travertine", "metal"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
    ],
    themeFit: ["japandi", "lifestyle-art", "lifestyle-travel"],
    reversibility: "landlord-approval",
    previewHex: "#C4A47A",
  },
  {
    id: "shelf_trophy_vitrine",
    category: "shelf",
    name: "Lit Trophy & Collector Vitrine",
    shortDesc: "Warm LED-illuminated smoked walnut & tempered-glass display vitrine.",
    geometryKey: "shelf_trophy_vitrine",
    meshStyle: "shelf_trophy_vitrine",
    shapeTag: "lit-trophy-vitrine",
    anchor: "floor",
    dimsM: { w: 0.96, d: 0.36, h: 2.04 },
    parts: [
      { id: "frame", label: "Walnut & Brass Frame", role: "frame", allowedFamilies: ["wood", "metal"], defaultMaterialId: "mat_walnut", defaultColor: "#3D2B20" },
      { id: "glass", label: "Display Glass", role: "glass", allowedFamilies: ["glass", "acrylic"], defaultMaterialId: "mat_glass_clear", defaultColor: "#DCE7ED" },
    ],
    movingPart: "door",
    movingParts: [{ id: "vitrine_door", label: "Glass Door", kind: "door", clearanceM: 0.45 }],
    themeFit: ["sports", "anime", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#3D2B20",
  },
  {
    id: "itm_shelf_collector",
    category: "shelf",
    name: "Backlit Tokyo Collector Shelf",
    shortDesc: "Recessed charcoal & ash backlit shelving calibrated for manga and art objects.",
    geometryKey: "shelf_collector_vitrine",
    meshStyle: "shelf_collector_vitrine",
    shapeTag: "backlit-collector-shelf",
    anchor: "floor",
    dimsM: { w: 1.0, d: 0.36, h: 2.02 },
    parts: [
      { id: "frame", label: "Cabinet Frame", role: "frame", allowedFamilies: ["wood", "metal"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#25262B" },
      { id: "glass", label: "Acrylic Shelves", role: "glass", allowedFamilies: ["glass", "acrylic"], defaultMaterialId: "mat_glass_clear", defaultColor: "#DCE7ED" },
    ],
    movingPart: "door",
    movingParts: [{ id: "vitrine_door", label: "Glass Door", kind: "door", clearanceM: 0.45 }],
    themeFit: ["anime", "sports", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#25262B",
  },

  // Storage
  {
    id: "itm_storage_credenza",
    category: "storage",
    name: "Fluted Oak Sideboard",
    shortDesc: "Four-door reeded timber storage sideboard elevated on brushed-brass feet.",
    geometryKey: "storage_fluted_credenza",
    meshStyle: "storage_fluted_sideboard",
    shapeTag: "fluted-oak-sideboard",
    anchor: "floor",
    dimsM: { w: 1.64, d: 0.46, h: 0.78 },
    parts: topAndBase("mat_travertine", "#DDD0BC", "mat_fluted_oak", "#B58E63"),
    movingPart: "door",
    movingParts: [{ id: "sideboard_door", label: "Cabinet Doors", kind: "door", clearanceM: 0.42 }],
    themeFit: ["oak-heritage", "contemporary-luxury", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#B58E63",
  },
  {
    id: "itm_storage_marble_credenza",
    category: "storage",
    name: "Marble-Top Architectural Credenza",
    shortDesc: "Honed Calacatta slab crowning a smoked-walnut handleless dining credenza.",
    geometryKey: "storage_marble_credenza",
    meshStyle: "storage_marble_credenza",
    shapeTag: "marble-top-credenza",
    anchor: "floor",
    dimsM: { w: 1.74, d: 0.46, h: 0.76 },
    parts: topAndBase("mat_honed_marble", "#ECE7DF", "mat_walnut", "#4E3626"),
    movingPart: "door",
    movingParts: [{ id: "sideboard_door", label: "Credenza Doors", kind: "door", clearanceM: 0.42 }],
    themeFit: ["contemporary-luxury", "lifestyle-art", "neutral"],
    reversibility: "removable",
    previewHex: "#ECE7DF",
  },
  {
    id: "itm_storage_woven_cabinet",
    category: "storage",
    name: "Tall Woven Cane & Oak Cabinet",
    shortDesc: "Airy two-door storage armoire inlaid with natural woven rattan panels.",
    geometryKey: "storage_tall_woven",
    meshStyle: "storage_tall_woven",
    shapeTag: "tall-woven-cabinet",
    anchor: "floor",
    dimsM: { w: 0.94, d: 0.44, h: 1.72 },
    parts: [
      { id: "frame", label: "Oak Frame", role: "frame", allowedFamilies: ["wood"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
      { id: "body", label: "Woven Panels", role: "body", allowedFamilies: ["rattan", "linen", "wood"], defaultMaterialId: "mat_rattan", defaultColor: "#B89365" },
    ],
    movingPart: "door",
    movingParts: [{ id: "cabinet_door", label: "Woven Doors", kind: "door", clearanceM: 0.46 }],
    themeFit: ["lifestyle-travel", "japandi", "oak-heritage"],
    reversibility: "removable",
    previewHex: "#B89365",
  },

  // Media units
  {
    id: "itm_media_low",
    category: "media-unit",
    name: "Low Walnut Media Console",
    shortDesc: "Architectural lowline TV & vinyl console with soft-close drawers.",
    geometryKey: "media_unit_fluted",
    meshStyle: "media_unit_walnut_low",
    shapeTag: "low-walnut-console",
    anchor: "floor",
    dimsM: { w: 1.84, d: 0.45, h: 0.42 },
    parts: topAndBase("mat_travertine", "#E4D9C8", "mat_walnut", "#5A4030"),
    movingPart: "drawer",
    movingParts: [{ id: "media_drawer", label: "Console Drawer", kind: "drawer", clearanceM: 0.36 }],
    themeFit: ["neutral", "sports", "lifestyle-music", "lifestyle-film"],
    reversibility: "removable",
    previewHex: "#5A4030",
  },
  {
    id: "itm_media_floating",
    category: "media-unit",
    name: "Floating Slatted Media Console",
    shortDesc: "Wall-hung acoustic oak slatted media unit with concealed cable routing.",
    geometryKey: "media_unit_floating",
    meshStyle: "media_unit_floating_slatted",
    shapeTag: "floating-slatted",
    anchor: "wall",
    dimsM: { w: 2.0, d: 0.38, h: 0.28 },
    parts: topAndBase("mat_001", "#C4A47A", "mat_fluted_oak", "#A88255"),
    themeFit: ["japandi", "anime", "contemporary-luxury"],
    reversibility: "landlord-approval",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_media_travertine",
    category: "media-unit",
    name: "Travertine Plinth Media Console",
    shortDesc: "Monolithic honed travertine hearth bench grounding gallery living walls.",
    geometryKey: "media_unit_travertine_plinth",
    meshStyle: "media_unit_travertine_plinth",
    shapeTag: "travertine-plinth",
    anchor: "floor",
    dimsM: { w: 1.92, d: 0.44, h: 0.36 },
    parts: topAndBase("mat_travertine", "#DDD0BC", "mat_travertine", "#C9BCAA"),
    themeFit: ["lifestyle-art", "contemporary-luxury", "oak-heritage"],
    reversibility: "removable",
    previewHex: "#DDD0BC",
  },

  // Kitchen islands & cabinetry
  {
    id: "itm_island_marble",
    category: "kitchen-island",
    name: "Waterfall Marble Kitchen Island",
    shortDesc: "Mitered Calacatta waterfall island with fluted oak seating recess.",
    geometryKey: "kitchen_island_waterfall",
    meshStyle: "kitchen_island_waterfall",
    shapeTag: "waterfall-marble-island",
    anchor: "floor",
    dimsM: { w: 2.0, d: 0.9, h: 0.9 },
    parts: topAndBase("mat_honed_marble", "#ECE7DF", "mat_fluted_oak", "#B99164"),
    themeFit: ["contemporary-luxury", "neutral", "oak-heritage"],
    reversibility: "permanent",
    previewHex: "#ECE7DF",
  },
  {
    id: "itm_island_dark",
    category: "kitchen-island",
    name: "Nero Stone & Smoked Walnut Island",
    shortDesc: "Dramatic honed dark marble countertop paired with ribbed walnut.",
    geometryKey: "kitchen_island_dark",
    meshStyle: "kitchen_island_dark",
    shapeTag: "nero-walnut-island",
    anchor: "floor",
    dimsM: { w: 2.1, d: 0.92, h: 0.9 },
    parts: topAndBase("mat_nero_marble", "#222124", "mat_walnut", "#4E3626"),
    themeFit: ["contemporary-luxury", "sports", "lifestyle-film"],
    reversibility: "permanent",
    previewHex: "#262528",
  },
  {
    id: "itm_island_travertine_oak",
    category: "kitchen-island",
    name: "Travertine & Pale Oak Prep Island",
    shortDesc: "Organic honed travertine top over light natural white oak joinery.",
    geometryKey: "kitchen_island_travertine",
    meshStyle: "kitchen_island_travertine",
    shapeTag: "travertine-oak-island",
    anchor: "floor",
    dimsM: { w: 1.9, d: 0.88, h: 0.9 },
    parts: topAndBase("mat_travertine", "#DDD0BC", "mat_001", "#C4A47A"),
    themeFit: ["japandi", "lifestyle-travel", "oak-heritage"],
    reversibility: "permanent",
    previewHex: "#DDD0BC",
  },
  {
    id: "itm_cab_shaker",
    category: "cabinetry",
    name: "Architectural Flat-Panel Cabinetry",
    shortDesc: "Handleless warm white oak full-height kitchen cabinetry.",
    geometryKey: "cabinetry_flat",
    meshStyle: "cabinetry_flat_oak",
    shapeTag: "flat-panel-oak",
    anchor: "wall",
    dimsM: { w: 3.0, d: 0.6, h: 2.35 },
    parts: [
      { id: "frame", label: "Cabinet Fronts", role: "frame", allowedFamilies: ["wood", "matte-polymer"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
    ],
    movingPart: "door",
    movingParts: [{ id: "cab_door", label: "Cabinet Doors", kind: "door", clearanceM: 0.45 }],
    themeFit: ["neutral", "japandi", "oak-heritage"],
    reversibility: "permanent",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_cab_fluted_walnut",
    category: "cabinetry",
    name: "Fluted Smoked Walnut Cabinetry",
    shortDesc: "Reeded dark walnut pantry and counter bank accented with brass hardware.",
    geometryKey: "cabinetry_fluted_walnut",
    meshStyle: "cabinetry_fluted_walnut",
    shapeTag: "fluted-walnut-cab",
    anchor: "wall",
    dimsM: { w: 3.0, d: 0.6, h: 2.35 },
    parts: [
      { id: "frame", label: "Walnut Fronts", role: "frame", allowedFamilies: ["wood"], defaultMaterialId: "mat_walnut", defaultColor: "#4E3626" },
      { id: "hardware", label: "Brass Pulls", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "door",
    movingParts: [{ id: "cab_door", label: "Cabinet Doors", kind: "door", clearanceM: 0.45 }],
    themeFit: ["contemporary-luxury", "sports", "lifestyle-film"],
    reversibility: "permanent",
    previewHex: "#4E3626",
  },
  {
    id: "itm_cab_plaster_minimal",
    category: "cabinetry",
    name: "Handleless Matte Ivory Cabinetry",
    shortDesc: "Monolithic satin-ivory kitchen joinery blending quietly into plaster walls.",
    geometryKey: "cabinetry_matte_ivory",
    meshStyle: "cabinetry_matte_ivory",
    shapeTag: "handleless-ivory-cab",
    anchor: "wall",
    dimsM: { w: 3.0, d: 0.6, h: 2.35 },
    parts: [
      { id: "frame", label: "Lacquer Fronts", role: "frame", allowedFamilies: ["matte-polymer", "wood"], defaultMaterialId: "mat_matte_polymer", defaultColor: "#F1EEE8" },
    ],
    movingPart: "door",
    movingParts: [{ id: "cab_door", label: "Cabinet Doors", kind: "door", clearanceM: 0.45 }],
    themeFit: ["lifestyle-art", "bespoke", "japandi"],
    reversibility: "permanent",
    previewHex: "#F1EEE8",
  },

  // =========================================================================
  // SOFT FURNISHINGS: curtain (3), blinds (3), rug (3)
  // =========================================================================
  {
    id: "itm_0385",
    category: "curtain",
    name: "Full-Height Linen Sheer Curtain",
    shortDesc: "Ripple-fold weighted linen sheer softening warm daylight across glass.",
    geometryKey: "curtain_ripple_fold",
    meshStyle: "curtain_linen_sheer",
    shapeTag: "linen-sheer",
    anchor: "window",
    dimsM: { w: 2.8, d: 0.16, h: 2.46 },
    parts: [
      { id: "fabric", label: "Sheer Linen", role: "fabric", allowedFamilies: DRAPERY_FABRIC, defaultMaterialId: "mat_sheer", defaultColor: "#FAF7F2" },
      { id: "hardware", label: "Track & Rod", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "open_close",
    movingParts: [{ id: "curtain_draw", label: "Draw Curtains", kind: "curtain", clearanceM: 0.1 }],
    themeFit: ["contemporary-luxury", "neutral", "oak-heritage", "japandi"],
    reversibility: "removable",
    previewHex: "#F5EFE4",
  },
  {
    id: "itm_0387",
    category: "curtain",
    name: "Velvet Blackout Drape",
    shortDesc: "Heavy acoustic velvet cinema drapes with generous architectural floor break.",
    geometryKey: "curtain_velvet_blackout",
    meshStyle: "curtain_velvet_blackout",
    shapeTag: "velvet-blackout",
    anchor: "window",
    dimsM: { w: 2.8, d: 0.2, h: 2.46 },
    parts: [
      { id: "fabric", label: "Velvet Panels", role: "fabric", allowedFamilies: DRAPERY_FABRIC, defaultMaterialId: "mat_velvet", defaultColor: "#58222D" },
      { id: "hardware", label: "Rod", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    movingPart: "open_close",
    movingParts: [{ id: "curtain_draw", label: "Draw Curtains", kind: "curtain", clearanceM: 0.1 }],
    themeFit: ["lifestyle-film", "sports", "lifestyle-music", "contemporary-luxury"],
    reversibility: "removable",
    previewHex: "#58222D",
  },
  {
    id: "itm_curtain_layered",
    category: "curtain",
    name: "Double-Track Layered Drapery",
    shortDesc: "Tailored flax side drapes layered over translucent ripple-fold daylight sheers.",
    geometryKey: "curtain_double_layered",
    meshStyle: "curtain_double_layered",
    shapeTag: "double-track-layered",
    anchor: "window",
    dimsM: { w: 2.9, d: 0.22, h: 2.48 },
    parts: [
      { id: "fabric", label: "Outer Drape", role: "fabric", allowedFamilies: DRAPERY_FABRIC, defaultMaterialId: "mat_linen", defaultColor: "#D6C8B4" },
      { id: "hardware", label: "Double Track", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "open_close",
    movingParts: [{ id: "curtain_draw", label: "Draw Curtains", kind: "curtain", clearanceM: 0.12 }],
    themeFit: ["contemporary-luxury", "oak-heritage", "neutral"],
    reversibility: "removable",
    previewHex: "#D6C8B4",
  },

  // Blinds
  {
    id: "itm_blinds_wood",
    category: "blinds",
    name: "Warm Oak Venetian Slats",
    shortDesc: "50 mm architectural timber slats for crisp horizontal daylight control.",
    geometryKey: "blinds_wood_venetian",
    meshStyle: "blinds_wood_venetian",
    shapeTag: "oak-venetian-slats",
    anchor: "window",
    dimsM: { w: 2.6, d: 0.08, h: 2.3 },
    parts: [
      { id: "fabric", label: "Oak Slats", role: "fabric", allowedFamilies: BLIND_MATERIAL, defaultMaterialId: "mat_001", defaultColor: "#B99164" },
    ],
    movingPart: "open_close",
    movingParts: [{ id: "blinds_raise", label: "Tilt / Raise Blinds", kind: "curtain", clearanceM: 0.05 }],
    themeFit: ["japandi", "oak-heritage", "sports"],
    reversibility: "removable",
    previewHex: "#B99164",
  },
  {
    id: "itm_blinds_roman",
    category: "blinds",
    name: "Woven Bamboo Roman Shade",
    shortDesc: "Soft horizontal pleated natural bamboo & linen folds inside the reveal.",
    geometryKey: "blinds_roman_linen",
    meshStyle: "blinds_woven_bamboo_roman",
    shapeTag: "woven-bamboo-roman",
    anchor: "window",
    dimsM: { w: 2.6, d: 0.08, h: 2.3 },
    parts: [
      { id: "fabric", label: "Woven Shade", role: "fabric", allowedFamilies: BLIND_MATERIAL, defaultMaterialId: "mat_rattan", defaultColor: "#C5A882" },
    ],
    movingPart: "open_close",
    movingParts: [{ id: "blinds_raise", label: "Raise Roman Shade", kind: "curtain", clearanceM: 0.05 }],
    themeFit: ["lifestyle-travel", "japandi", "oak-heritage"],
    reversibility: "removable",
    previewHex: "#C5A882",
  },
  {
    id: "itm_blinds_roller",
    category: "blinds",
    name: "Sleek Architectural Roller Shade",
    shortDesc: "Minimal motorised sunscreen roller disappearing into a recessed pelmet.",
    geometryKey: "blinds_sleek_roller",
    meshStyle: "blinds_sleek_roller",
    shapeTag: "sleek-roller-shade",
    anchor: "window",
    dimsM: { w: 2.6, d: 0.06, h: 2.3 },
    parts: [
      { id: "fabric", label: "Roller Screen", role: "fabric", allowedFamilies: DRAPERY_FABRIC, defaultMaterialId: "mat_linen", defaultColor: "#D8D2C8" },
      { id: "hardware", label: "Pelmet", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#262527" },
    ],
    movingPart: "open_close",
    movingParts: [{ id: "blinds_raise", label: "Lower / Raise Shade", kind: "curtain", clearanceM: 0.04 }],
    themeFit: ["anime", "lifestyle-art", "bespoke"],
    reversibility: "removable",
    previewHex: "#D8D2C8",
  },

  // Rugs
  {
    id: "itm_0415",
    category: "rug",
    name: "Hand-Knotted Wool Bouclé Rug",
    shortDesc: "Generous soft-pile wool bouclé rug anchoring the primary seating group.",
    geometryKey: "rug_rect_wool",
    meshStyle: "rug_wool_boucle",
    shapeTag: "hand-knotted-wool",
    anchor: "floor",
    dimsM: { w: 2.8, d: 2.0, h: 0.02 },
    parts: [
      { id: "fabric", label: "Wool Pile", role: "fabric", allowedFamilies: RUG_MATERIAL, defaultMaterialId: "mat_wool_rug", defaultColor: "#DFD5C5" },
    ],
    themeFit: ["contemporary-luxury", "neutral", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#DFD5C5",
  },
  {
    id: "itm_rug_round_jute",
    category: "rug",
    name: "Flatweave Jute Border Rug",
    shortDesc: "Organic woven natural jute rug framed with a tailored cotton border.",
    geometryKey: "rug_round_jute",
    meshStyle: "rug_flatweave_jute",
    shapeTag: "flatweave-jute-border",
    anchor: "floor",
    dimsM: { w: 2.4, d: 1.9, h: 0.02 },
    parts: [
      { id: "fabric", label: "Woven Jute", role: "fabric", allowedFamilies: RUG_MATERIAL, defaultMaterialId: "mat_jute", defaultColor: "#D2BC99" },
    ],
    themeFit: ["japandi", "oak-heritage", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#D2BC99",
  },
  {
    id: "itm_rug_geometric",
    category: "rug",
    name: "Sculptural Geometric Relief Rug",
    shortDesc: "High-low hand-carved wool rug introducing subtle architectural relief.",
    geometryKey: "rug_sculptural_geometric",
    meshStyle: "rug_sculptural_geometric",
    shapeTag: "sculptural-geometric",
    anchor: "floor",
    dimsM: { w: 2.9, d: 2.1, h: 0.025 },
    parts: [
      { id: "fabric", label: "Carved Wool", role: "fabric", allowedFamilies: RUG_MATERIAL, defaultMaterialId: "mat_wool_rug", defaultColor: "#CFC4B4" },
    ],
    themeFit: ["sports", "anime", "lifestyle-music", "lifestyle-film"],
    reversibility: "removable",
    previewHex: "#CFC4B4",
  },

  // =========================================================================
  // ART & DECOR: mirror (3), plant (4), artwork (5), decor (4)
  // =========================================================================
  {
    id: "itm_mirror_arch",
    category: "mirror",
    name: "Arched Brass Floor Mirror",
    shortDesc: "Tall sculptural leaning arch mirror framed in brushed champagne brass.",
    geometryKey: "mirror_arch_tall",
    meshStyle: "mirror_arch_tall",
    shapeTag: "arched-brass-floor",
    anchor: "floor",
    dimsM: { w: 0.76, d: 0.08, h: 1.88 },
    parts: [
      { id: "frame", label: "Arch Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["contemporary-luxury", "oak-heritage", "bespoke"],
    reversibility: "removable",
    previewHex: "#B89352",
  },
  {
    id: "itm_mirror_pebble",
    category: "mirror",
    name: "Organic Pebble Wall Mirror",
    shortDesc: "Asymmetric hand-shaped wall mirror softening linear architectural walls.",
    geometryKey: "mirror_organic_pebble",
    meshStyle: "mirror_organic_pebble",
    shapeTag: "organic-pebble",
    anchor: "wall",
    dimsM: { w: 0.74, d: 0.04, h: 0.96 },
    parts: [
      { id: "frame", label: "Slim Rim", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    themeFit: ["lifestyle-art", "japandi", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#5B4A3C",
  },
  {
    id: "itm_mirror_round",
    category: "mirror",
    name: "Sunlit Round Brass Mirror",
    shortDesc: "Circular brushed-brass gallery mirror expanding room daylight.",
    geometryKey: "mirror_round_brass",
    meshStyle: "mirror_round_brass",
    shapeTag: "sunlit-round-brass",
    anchor: "wall",
    dimsM: { w: 0.82, d: 0.04, h: 0.82 },
    parts: [
      { id: "frame", label: "Mirror Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["contemporary-luxury", "neutral", "oak-heritage"],
    reversibility: "removable",
    previewHex: "#C5A059",
  },

  // Plants
  {
    id: "itm_plant_olive",
    category: "plant",
    name: "Olive Tree in Terracotta Vessel",
    shortDesc: "Graceful multi-stem olive tree planted in a hand-thrown terracotta pot.",
    geometryKey: "plant_olive_tree",
    meshStyle: "plant_olive_terracotta",
    shapeTag: "olive-terracotta",
    anchor: "floor",
    dimsM: { w: 0.54, d: 0.54, h: 1.7 },
    parts: [
      { id: "pot", label: "Terracotta Vessel", role: "pot", allowedFamilies: ["ceramic", "travertine", "stone", "rattan", "wood"], defaultMaterialId: "mat_terracotta", defaultColor: "#B56A4A" },
    ],
    themeFit: ["oak-heritage", "lifestyle-travel", "neutral"],
    reversibility: "removable",
    previewHex: "#5B6F49",
  },
  {
    id: "itm_plant_fiddle_fig",
    category: "plant",
    name: "Fiddle-Leaf Fig in Fluted Stone",
    shortDesc: "Sculptural broad-leaf indoor tree seated in a honed travertine planter.",
    geometryKey: "plant_fiddle_stone",
    meshStyle: "plant_fiddle_stone",
    shapeTag: "fiddle-leaf-stone",
    anchor: "floor",
    dimsM: { w: 0.56, d: 0.56, h: 1.78 },
    parts: [
      { id: "pot", label: "Stone Planter", role: "pot", allowedFamilies: ["travertine", "stone", "ceramic", "metal"], defaultMaterialId: "mat_travertine", defaultColor: "#DDD0BC" },
    ],
    themeFit: ["contemporary-luxury", "lifestyle-music", "sports"],
    reversibility: "removable",
    previewHex: "#445E3B",
  },
  {
    id: "itm_plant_dried_palms",
    category: "plant",
    name: "Sculptural Dried Palms in Amphora",
    shortDesc: "Architectural bleached palm fronds arranged in a matte stoneware amphora.",
    geometryKey: "plant_dried_palms",
    meshStyle: "plant_dried_palms",
    shapeTag: "dried-palms",
    anchor: "floor",
    dimsM: { w: 0.44, d: 0.44, h: 1.48 },
    parts: [
      { id: "pot", label: "Ceramic Amphora", role: "pot", allowedFamilies: ["ceramic", "travertine", "stone"], defaultMaterialId: "mat_ceramic", defaultColor: "#DDD3C4" },
    ],
    themeFit: ["japandi", "lifestyle-art", "lifestyle-travel"],
    reversibility: "removable",
    previewHex: "#CBB898",
  },
  {
    id: "itm_plant_bonsai",
    category: "plant",
    name: "Sculpted Indoor Bonsai & Raku Bowl",
    shortDesc: "Architectural low stoneware bonsai for quiet Japandi & Anime desks.",
    geometryKey: "plant_bonsai_raku",
    meshStyle: "plant_bonsai_raku",
    shapeTag: "bonsai-raku",
    anchor: "tabletop",
    dimsM: { w: 0.36, d: 0.28, h: 0.42 },
    parts: [
      { id: "pot", label: "Raku Bowl", role: "pot", allowedFamilies: ["ceramic", "stone"], defaultMaterialId: "mat_ceramic", defaultColor: "#333130" },
    ],
    themeFit: ["japandi", "anime", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#4E6342",
  },

  // Artwork
  {
    id: "itm_art_framed",
    category: "artwork",
    name: "Framed Gallery Canvas",
    shortDesc: "Statement museum-framed canvas — upload your own custom photograph or artwork.",
    geometryKey: "art_single_frame",
    meshStyle: "art_single_frame",
    shapeTag: "framed-gallery-canvas",
    anchor: "wall",
    dimsM: { w: 1.38, d: 0.04, h: 0.94 },
    parts: [
      { id: "frame", label: "Gallery Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    supportsCustomArt: true,
    themeFit: ["contemporary-luxury", "lifestyle-art", "oak-heritage", "bespoke", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#C5A059",
  },
  {
    id: "art_jersey_box",
    category: "artwork",
    name: "Framed Jersey & Memorabilia Shadowbox",
    shortDesc: "Deep archival shadowbox displaying a tailored match jersey — customisable club colours.",
    geometryKey: "art_jersey_shadowbox",
    meshStyle: "art_jersey_shadowbox",
    shapeTag: "jersey-shadowbox",
    anchor: "wall",
    dimsM: { w: 0.96, d: 0.08, h: 1.18 },
    parts: [
      { id: "frame", label: "Shadowbox Frame", role: "frame", allowedFamilies: ["wood", "metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "fabric", label: "Jersey Accent", role: "fabric", allowedFamilies: ["fabric", "linen", "velvet"], defaultMaterialId: "mat_linen", defaultColor: "#8F1D24" },
    ],
    supportsCustomArt: true,
    themeFit: ["sports"],
    reversibility: "removable",
    previewHex: "#8F1D24",
  },
  {
    id: "itm_art_diptych",
    category: "artwork",
    name: "Diptych Architectural Study",
    shortDesc: "Paired vertical canvases framing serene tonal geometry and relief.",
    geometryKey: "art_diptych",
    meshStyle: "art_diptych",
    shapeTag: "diptych-study",
    anchor: "wall",
    dimsM: { w: 1.42, d: 0.04, h: 0.88 },
    parts: [
      { id: "frame", label: "Oak Frames", role: "frame", allowedFamilies: ["wood", "metal"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
    ],
    supportsCustomArt: true,
    themeFit: ["lifestyle-art", "lifestyle-travel", "japandi", "oak-heritage"],
    reversibility: "removable",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_art_monochrome",
    category: "artwork",
    name: "Monochrome Fine-Art Print",
    shortDesc: "Crisp gallery-matted monochrome photographic or ink study under glass.",
    geometryKey: "art_monochrome_print",
    meshStyle: "art_monochrome_print",
    shapeTag: "monochrome-print",
    anchor: "wall",
    dimsM: { w: 1.12, d: 0.04, h: 0.86 },
    parts: [
      { id: "frame", label: "Matte Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#232224" },
    ],
    supportsCustomArt: true,
    themeFit: ["anime", "lifestyle-film", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#2A292C",
  },
  {
    id: "itm_art_triptych",
    category: "artwork",
    name: "Architectural 3-Panel Triptych",
    shortDesc: "Three balanced vertical frames spanning above the sofa or headboard.",
    geometryKey: "art_triptych",
    meshStyle: "art_triptych",
    shapeTag: "triptych-panels",
    anchor: "wall",
    dimsM: { w: 1.48, d: 0.04, h: 0.84 },
    parts: [
      { id: "frame", label: "Timber Frames", role: "frame", allowedFamilies: ["wood", "metal"], defaultMaterialId: "mat_walnut", defaultColor: "#6E4F37" },
    ],
    supportsCustomArt: true,
    themeFit: ["lifestyle-art", "anime", "lifestyle-music"],
    reversibility: "removable",
    previewHex: "#6E4F37",
  },

  // Decor
  {
    id: "itm_decor_vessels",
    category: "decor",
    name: "Sculptural Stoneware Trio",
    shortDesc: "Curated trio of hand-thrown stoneware vessels in matte mineral glazes.",
    geometryKey: "decor_vessel_trio",
    meshStyle: "decor_vessel_trio",
    shapeTag: "stoneware-trio",
    anchor: "tabletop",
    dimsM: { w: 0.42, d: 0.26, h: 0.28 },
    parts: [
      { id: "body", label: "Stoneware Vessels", role: "body", allowedFamilies: ["ceramic", "travertine", "stone", "metal"], defaultMaterialId: "mat_ceramic", defaultColor: "#D8CBB8" },
    ],
    themeFit: ["oak-heritage", "japandi", "neutral", "contemporary-luxury", "lifestyle-art"],
    reversibility: "removable",
    previewHex: "#D8CBB8",
  },
  {
    id: "itm_decor_books_candle",
    category: "decor",
    name: "Stacked Art Books & Amber Candle",
    shortDesc: "Hardcover architecture monographs topped with a brushed-brass amber candle.",
    geometryKey: "decor_books_candle",
    meshStyle: "decor_books_candle",
    shapeTag: "books-and-candle",
    anchor: "tabletop",
    dimsM: { w: 0.36, d: 0.28, h: 0.22 },
    parts: [
      { id: "body", label: "Book Linen & Vessel", role: "body", allowedFamilies: ["linen", "paper", "ceramic", "metal"], defaultMaterialId: "mat_linen", defaultColor: "#E5DAC8" },
      { id: "hardware", label: "Candle Brass", role: "hardware", allowedFamilies: ["metal", "glass"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["lifestyle-travel", "contemporary-luxury", "neutral", "lifestyle-film"],
    reversibility: "removable",
    previewHex: "#C5A059",
  },
  {
    id: "itm_decor_trophy_set",
    category: "decor",
    name: "Collector Display & Trophy Set",
    shortDesc: "Sculpted architectural brass cup & matchday memorabilia plinth trio.",
    geometryKey: "decor_trophy_set",
    meshStyle: "decor_trophy_set",
    shapeTag: "collector-trophy-set",
    anchor: "tabletop",
    dimsM: { w: 0.48, d: 0.24, h: 0.36 },
    parts: [
      { id: "hardware", label: "Polished Brass Cups", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "base", label: "Walnut Plinths", role: "base", allowedFamilies: ["wood", "marble"], defaultMaterialId: "mat_walnut", defaultColor: "#3D2B20" },
    ],
    themeFit: ["sports", "anime"],
    reversibility: "removable",
    previewHex: "#C5A059",
  },
  {
    id: "itm_decor_turntable",
    category: "decor",
    name: "Acoustic Vinyl Turntable",
    shortDesc: "Precision belt-drive walnut plinth turntable with brushed-brass tonearm.",
    geometryKey: "decor_vinyl_turntable",
    meshStyle: "decor_vinyl_turntable",
    shapeTag: "vinyl-turntable",
    anchor: "tabletop",
    dimsM: { w: 0.46, d: 0.36, h: 0.16 },
    parts: [
      { id: "base", label: "Walnut Plinth", role: "base", allowedFamilies: ["wood", "matte-polymer", "metal"], defaultMaterialId: "mat_walnut", defaultColor: "#4E3626" },
      { id: "hardware", label: "Platter & Tonearm", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    themeFit: ["lifestyle-music", "oak-heritage", "anime"],
    reversibility: "removable",
    previewHex: "#4E3626",
  },

  // =========================================================================
  // FIXTURES & TECH: ac (3), fan (3), tv (3), wall-socket (3)
  // =========================================================================
  {
    id: "itm_ac_split_white",
    category: "ac",
    name: "Matte-White Split Inverter AC",
    shortDesc: "Whisper-quiet matte alabaster wall-mounted inverter unit.",
    geometryKey: "ac_split_matte",
    meshStyle: "ac_split_matte",
    shapeTag: "matte-white-split",
    anchor: "wall",
    dimsM: { w: 0.92, d: 0.2, h: 0.24 },
    parts: [
      { id: "body", label: "Casing", role: "body", allowedFamilies: APPLIANCE_BODY, defaultMaterialId: "mat_matte_polymer", defaultColor: "#F2EFEA" },
    ],
    themeFit: ["neutral", "japandi", "oak-heritage", "bespoke"],
    reversibility: "permanent",
    previewHex: "#F2EFEA",
  },
  {
    id: "itm_ac_split_obsidian",
    category: "ac",
    name: "Brushed-Graphite Designer AC",
    shortDesc: "Low-glare matte charcoal split AC blending into cinema & sports walls.",
    geometryKey: "ac_split_obsidian",
    meshStyle: "ac_split_obsidian",
    shapeTag: "brushed-graphite-ac",
    anchor: "wall",
    dimsM: { w: 0.94, d: 0.2, h: 0.25 },
    parts: [
      { id: "body", label: "Casing", role: "body", allowedFamilies: APPLIANCE_BODY, defaultMaterialId: "mat_matte_black_metal", defaultColor: "#252427" },
    ],
    themeFit: ["sports", "anime", "lifestyle-film", "contemporary-luxury"],
    reversibility: "permanent",
    previewHex: "#252427",
  },
  {
    id: "itm_ac_cassette",
    category: "ac",
    name: "Slim Ceiling Cassette AC",
    shortDesc: "Recessed 4-way architectural ceiling diffuser keeping walls uninterrupted.",
    geometryKey: "ac_ceiling_cassette",
    meshStyle: "ac_ceiling_cassette",
    shapeTag: "slim-ceiling-cassette",
    anchor: "ceiling",
    dimsM: { w: 0.84, d: 0.84, h: 0.08 },
    parts: [
      { id: "body", label: "Ceiling Grille", role: "body", allowedFamilies: APPLIANCE_BODY, defaultMaterialId: "mat_matte_polymer", defaultColor: "#F6F3EE" },
    ],
    themeFit: ["contemporary-luxury", "lifestyle-art", "bespoke"],
    reversibility: "permanent",
    previewHex: "#F6F3EE",
  },

  // Ceiling fans
  {
    id: "itm_fan_oak_3blade",
    category: "fan",
    name: "Warm Walnut 3-Blade Ceiling Fan",
    shortDesc: "Silent DC motor ceiling fan with sculpted solid timber blades.",
    geometryKey: "fan_oak_3blade",
    meshStyle: "fan_oak_3blade",
    shapeTag: "walnut-3-blade",
    anchor: "ceiling",
    dimsM: { w: 1.32, d: 1.32, h: 0.34 },
    parts: [
      { id: "blades", label: "Timber Blades", role: "blades", allowedFamilies: ["wood", "matte-polymer", "metal"], defaultMaterialId: "mat_walnut", defaultColor: "#6E4E37" },
      { id: "hardware", label: "Motor Housing", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "spin",
    movingParts: [{ id: "fan_spin", label: "Run Fan", kind: "blades", clearanceM: 0.3 }],
    themeFit: ["oak-heritage", "japandi", "lifestyle-travel", "neutral"],
    reversibility: "landlord-approval",
    previewHex: "#6E4E37",
  },
  {
    id: "itm_fan_matte_black",
    category: "fan",
    name: "Matte-Black 5-Blade Modern Fan",
    shortDesc: "Sleek modern low-profile fan with warm integrated dimmable LED hub.",
    geometryKey: "fan_black_5blade",
    meshStyle: "fan_black_5blade",
    shapeTag: "matte-black-5-blade",
    anchor: "ceiling",
    dimsM: { w: 1.28, d: 1.28, h: 0.3 },
    parts: [
      { id: "blades", label: "Blades", role: "blades", allowedFamilies: ["metal", "wood", "matte-polymer"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#232224" },
      { id: "hardware", label: "Hub", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "spin",
    movingParts: [{ id: "fan_spin", label: "Run Fan", kind: "blades", clearanceM: 0.3 }],
    themeFit: ["sports", "anime", "lifestyle-film", "contemporary-luxury"],
    reversibility: "landlord-approval",
    previewHex: "#232224",
  },
  {
    id: "itm_fan_brass_caged",
    category: "fan",
    name: "Brushed-Brass Caged Architectural Fan",
    shortDesc: "Compact sculptural brass fandelier blending quiet airflow with warm light.",
    geometryKey: "fan_brass_caged",
    meshStyle: "fan_brass_caged",
    shapeTag: "brass-caged-fan",
    anchor: "ceiling",
    dimsM: { w: 0.68, d: 0.68, h: 0.36 },
    parts: [
      { id: "hardware", label: "Brass Cage", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "blades", label: "Inner Blades", role: "blades", allowedFamilies: ["wood", "metal", "matte-polymer"], defaultMaterialId: "mat_walnut", defaultColor: "#4E3626" },
    ],
    movingPart: "spin",
    movingParts: [{ id: "fan_spin", label: "Run Fan", kind: "blades", clearanceM: 0.25 }],
    themeFit: ["contemporary-luxury", "lifestyle-music", "lifestyle-travel"],
    reversibility: "landlord-approval",
    previewHex: "#C5A059",
  },

  // TVs
  {
    id: "itm_tv_oled_65",
    category: "tv",
    name: "65-Inch Slim OLED Wall-Mount",
    shortDesc: "Razor-thin zero-gap OLED wall display with deep contrast.",
    geometryKey: "tv_slim_oled_65",
    meshStyle: "tv_slim_oled_65",
    shapeTag: "65-slim-oled",
    anchor: "wall",
    dimsM: { w: 1.44, d: 0.035, h: 0.83 },
    parts: [
      { id: "frame", label: "Slim Bezel", role: "frame", allowedFamilies: ["metal", "matte-polymer"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#1B1B1E" },
    ],
    themeFit: ["neutral", "anime", "lifestyle-music"],
    reversibility: "landlord-approval",
    previewHex: "#1B1B1E",
  },
  {
    id: "itm_tv_frame_65",
    category: "tv",
    name: "Framed Gallery Art TV",
    shortDesc: "Matte anti-glare art-mode display bordered by a tailored oak or brass bezel.",
    geometryKey: "tv_gallery_frame",
    meshStyle: "tv_gallery_frame",
    shapeTag: "framed-gallery-tv",
    anchor: "wall",
    dimsM: { w: 1.46, d: 0.045, h: 0.85 },
    parts: [
      { id: "frame", label: "Gallery Bezel", role: "frame", allowedFamilies: ["wood", "metal", "matte-polymer"], defaultMaterialId: "mat_001", defaultColor: "#B99164" },
    ],
    supportsCustomArt: true,
    themeFit: ["oak-heritage", "contemporary-luxury", "lifestyle-art", "japandi"],
    reversibility: "landlord-approval",
    previewHex: "#B99164",
  },
  {
    id: "itm_tv_cinema_screen",
    category: "tv",
    name: "75-Inch Cinema Screen",
    shortDesc: "Expansive matchday & private-screening wall display with warm bias glow.",
    geometryKey: "tv_cinema_screen",
    meshStyle: "tv_cinema_screen",
    shapeTag: "75-cinema-screen",
    anchor: "wall",
    dimsM: { w: 1.68, d: 0.045, h: 0.96 },
    parts: [
      { id: "frame", label: "Cinema Bezel", role: "frame", allowedFamilies: ["velvet", "metal", "matte-polymer"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#141418" },
    ],
    themeFit: ["sports", "lifestyle-film", "anime"],
    reversibility: "landlord-approval",
    previewHex: "#141418",
  },

  // Wall sockets
  {
    id: "itm_socket_brass",
    category: "wall-socket",
    name: "Brushed Brass Double Switch & Socket",
    shortDesc: "Screwless architectural brass faceplate with dual 13A outlets & toggle.",
    geometryKey: "socket_twin_brass",
    meshStyle: "socket_twin_brass",
    shapeTag: "brushed-brass-double",
    anchor: "wall",
    dimsM: { w: 0.15, d: 0.015, h: 0.09 },
    parts: [
      { id: "hardware", label: "Faceplate", role: "hardware", allowedFamilies: ["metal", "matte-polymer", "glass"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "switch",
    themeFit: ["contemporary-luxury", "oak-heritage", "neutral"],
    reversibility: "permanent",
    previewHex: "#C5A059",
  },
  {
    id: "itm_socket_obsidian",
    category: "wall-socket",
    name: "Matte Black USB-C Plate",
    shortDesc: "Flush tempered-glass & matte-black power plate with fast USB-C ports.",
    geometryKey: "socket_glass_black",
    meshStyle: "socket_glass_black",
    shapeTag: "matte-black-usbc",
    anchor: "wall",
    dimsM: { w: 0.15, d: 0.015, h: 0.09 },
    parts: [
      { id: "hardware", label: "Glass Plate", role: "hardware", allowedFamilies: ["glass", "metal", "matte-polymer"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#1E1E22" },
    ],
    movingPart: "switch",
    themeFit: ["anime", "sports", "lifestyle-film"],
    reversibility: "permanent",
    previewHex: "#1E1E22",
  },
  {
    id: "itm_socket_ivory",
    category: "wall-socket",
    name: "Flush Ivory Architectural Plate",
    shortDesc: "Discreet plaster-matched matte ivory switch & socket plate.",
    geometryKey: "socket_flush_ivory",
    meshStyle: "socket_flush_ivory",
    shapeTag: "flush-ivory-plate",
    anchor: "wall",
    dimsM: { w: 0.15, d: 0.014, h: 0.09 },
    parts: [
      { id: "hardware", label: "Ivory Plate", role: "hardware", allowedFamilies: ["matte-polymer", "metal"], defaultMaterialId: "mat_matte_polymer", defaultColor: "#F5F2EC" },
    ],
    movingPart: "switch",
    themeFit: ["bespoke", "japandi", "lifestyle-art", "neutral"],
    reversibility: "permanent",
    previewHex: "#F5F2EC",
  },

  // =========================================================================
  // ARCHITECTURAL SHELL & OPENINGS: floor (3), wall (3), ceiling (3),
  //                                 window (3), door (3)
  // =========================================================================
  {
    id: "itm_floor_herringbone",
    category: "floor",
    name: "Herringbone Oak Parquet",
    shortDesc: "Classic warm European oak herringbone timber planks.",
    geometryKey: "surface_floor_herringbone",
    meshStyle: "surface_floor_herringbone",
    shapeTag: "herringbone-oak",
    anchor: "floor",
    dimsM: { w: 5.4, d: 4.2, h: 0.02 },
    parts: [{ id: "surface", label: "Flooring", role: "surface", allowedFamilies: ["wood", "marble", "travertine", "stone"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" }],
    themeFit: ["oak-heritage", "contemporary-luxury", "neutral"],
    reversibility: "permanent",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_floor_marble",
    category: "floor",
    name: "Large-Format Honed Marble Tile",
    shortDesc: "Luminous large-slab Calacatta or Pietra Grey stone floor.",
    geometryKey: "surface_floor_marble",
    meshStyle: "surface_floor_marble",
    shapeTag: "honed-marble-tile",
    anchor: "floor",
    dimsM: { w: 5.4, d: 4.2, h: 0.02 },
    parts: [{ id: "surface", label: "Marble Slab", role: "surface", allowedFamilies: ["marble", "travertine", "stone"], defaultMaterialId: "mat_honed_marble", defaultColor: "#ECE7DF" }],
    themeFit: ["contemporary-luxury", "lifestyle-art", "bespoke"],
    reversibility: "permanent",
    previewHex: "#ECE7DF",
  },
  {
    id: "itm_floor_terrazzo",
    category: "floor",
    name: "Warm Architectural Terrazzo",
    shortDesc: "Fine chalk and ochre aggregate stone terrazzo floor.",
    geometryKey: "surface_floor_terrazzo",
    meshStyle: "surface_floor_terrazzo",
    shapeTag: "warm-terrazzo",
    anchor: "floor",
    dimsM: { w: 5.4, d: 4.2, h: 0.02 },
    parts: [{ id: "surface", label: "Terrazzo", role: "surface", allowedFamilies: ["stone", "travertine", "marble"], defaultMaterialId: "mat_terrazzo", defaultColor: "#E3DCD0" }],
    themeFit: ["lifestyle-travel", "japandi", "bespoke"],
    reversibility: "permanent",
    previewHex: "#E3DCD0",
  },

  // Walls
  {
    id: "itm_wall_plaster",
    category: "wall",
    name: "Matte Mineral Limewash Wall",
    shortDesc: "Soft hand-trowelled architectural limewash plaster finish.",
    geometryKey: "surface_wall_limewash",
    meshStyle: "surface_wall_limewash",
    shapeTag: "mineral-limewash",
    anchor: "wall",
    dimsM: { w: 5.4, d: 0.05, h: 2.9 },
    parts: [{ id: "surface", label: "Wall Finish", role: "surface", allowedFamilies: ["plaster", "wood", "marble", "travertine", "linen"], defaultMaterialId: "mat_limewash", defaultColor: "#EFE7D8" }],
    themeFit: ["japandi", "oak-heritage", "lifestyle-travel", "lifestyle-art"],
    reversibility: "landlord-approval",
    previewHex: "#EFE7D8",
  },
  {
    id: "itm_wall_fluted_oak",
    category: "wall",
    name: "Vertical Fluted Oak Panelling",
    shortDesc: "Warm acoustic vertical timber ribs adding architectural rhythm.",
    geometryKey: "surface_wall_fluted",
    meshStyle: "surface_wall_fluted",
    shapeTag: "vertical-fluted-oak",
    anchor: "wall",
    dimsM: { w: 4.0, d: 0.04, h: 2.9 },
    parts: [{ id: "surface", label: "Timber Slats", role: "surface", allowedFamilies: ["wood"], defaultMaterialId: "mat_fluted_oak", defaultColor: "#A88255" }],
    themeFit: ["oak-heritage", "sports", "lifestyle-music", "japandi"],
    reversibility: "landlord-approval",
    previewHex: "#A88255",
  },
  {
    id: "itm_wall_venetian",
    category: "wall",
    name: "Burnished Venetian Plaster Wall",
    shortDesc: "Luminous multi-coat mineral plaster with subtle tonal depth.",
    geometryKey: "surface_wall_venetian",
    meshStyle: "surface_wall_venetian",
    shapeTag: "venetian-plaster",
    anchor: "wall",
    dimsM: { w: 4.8, d: 0.04, h: 2.9 },
    parts: [{ id: "surface", label: "Venetian Plaster", role: "surface", allowedFamilies: ["plaster", "stone", "travertine"], defaultMaterialId: "mat_venetian", defaultColor: "#58222D" }],
    themeFit: ["contemporary-luxury", "lifestyle-film", "lifestyle-art"],
    reversibility: "landlord-approval",
    previewHex: "#58222D",
  },

  // Ceilings
  {
    id: "itm_ceiling_plain",
    category: "ceiling",
    name: "Clean Shadow-Gap Matte Ceiling",
    shortDesc: "Minimalist flat plaster ceiling with crisp perimeter shadow reveal.",
    geometryKey: "ceiling_plain",
    meshStyle: "ceiling_plain",
    shapeTag: "shadow-gap-plain",
    anchor: "ceiling",
    dimsM: { w: 5.4, d: 4.2, h: 0.05 },
    parts: [{ id: "surface", label: "Ceiling Plaster", role: "surface", allowedFamilies: ["plaster", "wood"], defaultMaterialId: "mat_097", defaultColor: "#FAF7F2" }],
    themeFit: ["japandi", "lifestyle-art", "bespoke"],
    reversibility: "permanent",
    previewHex: "#FAF7F2",
  },
  {
    id: "itm_ceiling_tray",
    category: "ceiling",
    name: "POP Tray Ceiling + Warm Cove LED",
    shortDesc: "Recessed architectural tray ceiling glowing with warm indirect LED.",
    geometryKey: "ceiling_tray_cove",
    meshStyle: "ceiling_tray_cove",
    shapeTag: "pop-tray-cove",
    anchor: "ceiling",
    dimsM: { w: 5.4, d: 4.2, h: 0.16 },
    parts: [{ id: "surface", label: "POP Tray", role: "surface", allowedFamilies: ["plaster", "wood"], defaultMaterialId: "mat_ceiling_tray_cove", defaultColor: "#FAF7F2" }],
    themeFit: ["contemporary-luxury", "sports", "anime", "lifestyle-film"],
    reversibility: "permanent",
    previewHex: "#F4EFE6",
  },
  {
    id: "itm_ceiling_coffer",
    category: "ceiling",
    name: "Timber-Trimmed Architectural Coffer",
    shortDesc: "Warm oak acoustic ceiling beams framing recessed plaster bays.",
    geometryKey: "ceiling_timber_coffer",
    meshStyle: "ceiling_timber_coffer",
    shapeTag: "timber-coffer",
    anchor: "ceiling",
    dimsM: { w: 5.4, d: 4.2, h: 0.18 },
    parts: [{ id: "surface", label: "Oak Coffer", role: "surface", allowedFamilies: ["wood", "plaster"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" }],
    themeFit: ["oak-heritage", "lifestyle-music", "lifestyle-travel"],
    reversibility: "permanent",
    previewHex: "#C4A47A",
  },

  // Windows
  {
    id: "itm_window_arched",
    category: "window",
    name: "Tall Arched Black-Steel Window",
    shortDesc: "Architectural arched reveal framed in slender powder-coated steel mullions.",
    geometryKey: "window_arched",
    meshStyle: "window_arched_steel",
    shapeTag: "tall-arched-steel",
    anchor: "window",
    dimsM: { w: 1.6, d: 0.12, h: 2.25 },
    parts: [{ id: "frame", label: "Steel Mullions", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#232224" }],
    themeFit: ["lifestyle-travel", "oak-heritage", "contemporary-luxury"],
    reversibility: "permanent",
    previewHex: "#232224",
  },
  {
    id: "itm_window_full",
    category: "window",
    name: "Floor-to-Ceiling Sliding Glass",
    shortDesc: "Expansive full-height sliding glazing flooding the interior with daylight.",
    geometryKey: "window_floor_to_ceiling",
    meshStyle: "window_floor_to_ceiling",
    shapeTag: "floor-ceiling-sliding",
    anchor: "window",
    dimsM: { w: 2.8, d: 0.08, h: 2.38 },
    parts: [{ id: "frame", label: "Aluminium Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_matte_black_metal", defaultColor: "#262527" }],
    movingPart: "open_close",
    themeFit: ["contemporary-luxury", "anime", "bespoke", "neutral"],
    reversibility: "permanent",
    previewHex: "#262527",
  },
  {
    id: "itm_window_casement",
    category: "window",
    name: "Classic Casement Pair",
    shortDesc: "Balanced twin side-hinged casement windows with warm bronze trims.",
    geometryKey: "window_casement_pair",
    meshStyle: "window_casement_pair",
    shapeTag: "classic-casement-pair",
    anchor: "window",
    dimsM: { w: 1.5, d: 0.1, h: 1.75 },
    parts: [{ id: "frame", label: "Casement Frame", role: "frame", allowedFamilies: ["metal", "wood"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" }],
    movingPart: "open_close",
    themeFit: ["oak-heritage", "japandi", "neutral"],
    reversibility: "permanent",
    previewHex: "#4A3C31",
  },

  // Doors
  {
    id: "itm_door_oak_flush",
    category: "door",
    name: "Fluted Walnut Pivot Door",
    shortDesc: "Statement architectural reeded walnut pivot door with brass bar pull.",
    geometryKey: "door_oak_flush",
    meshStyle: "door_walnut_pivot",
    shapeTag: "fluted-walnut-pivot",
    anchor: "wall",
    dimsM: { w: 0.94, d: 0.06, h: 2.15 },
    parts: [
      { id: "frame", label: "Door Leaf", role: "frame", allowedFamilies: ["wood", "matte-polymer"], defaultMaterialId: "mat_walnut", defaultColor: "#5A4030" },
      { id: "hardware", label: "Brass Pull", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
    ],
    movingPart: "door",
    movingParts: [{ id: "door_leaf", label: "Open Door", kind: "door", clearanceM: 0.9 }],
    themeFit: ["oak-heritage", "contemporary-luxury", "sports"],
    reversibility: "permanent",
    previewHex: "#5A4030",
  },
  {
    id: "itm_door_panel_oak",
    category: "door",
    name: "Panelled White-Oak Door",
    shortDesc: "Classic architectural panelled oak leaf with satin bronze lever.",
    geometryKey: "door_panelled_oak",
    meshStyle: "door_panelled_oak",
    shapeTag: "panelled-oak",
    anchor: "wall",
    dimsM: { w: 0.9, d: 0.05, h: 2.1 },
    parts: [
      { id: "frame", label: "Oak Panels", role: "frame", allowedFamilies: ["wood", "matte-polymer"], defaultMaterialId: "mat_001", defaultColor: "#C4A47A" },
      { id: "hardware", label: "Lever Handle", role: "hardware", allowedFamilies: ["metal"], defaultMaterialId: "mat_bronze", defaultColor: "#4A3C31" },
    ],
    movingPart: "door",
    movingParts: [{ id: "door_leaf", label: "Open Door", kind: "door", clearanceM: 0.88 }],
    themeFit: ["neutral", "japandi", "lifestyle-travel"],
    reversibility: "permanent",
    previewHex: "#C4A47A",
  },
  {
    id: "itm_door_glass_steel",
    category: "door",
    name: "Glass-and-Brass Atelier Door",
    shortDesc: "Slender champagne-brass grid door glazed with fluted privacy glass.",
    geometryKey: "door_glass_bronze",
    meshStyle: "door_glass_bronze",
    shapeTag: "glass-brass-atelier",
    anchor: "wall",
    dimsM: { w: 0.92, d: 0.06, h: 2.15 },
    parts: [
      { id: "frame", label: "Atelier Frame", role: "frame", allowedFamilies: ["metal"], defaultMaterialId: "mat_brass", defaultColor: "#C5A059" },
      { id: "glass", label: "Reeded Glass", role: "glass", allowedFamilies: ["glass"], defaultMaterialId: "mat_glass_clear", defaultColor: "#DCE7ED" },
    ],
    movingPart: "door",
    movingParts: [{ id: "door_leaf", label: "Open Door", kind: "door", clearanceM: 0.92 }],
    themeFit: ["lifestyle-art", "bespoke", "contemporary-luxury"],
    reversibility: "permanent",
    previewHex: "#C5A059",
  },
];

export const CATALOG_BY_ID = new Map(SCENE_CATALOG.map((item) => [item.id, item]));

const CATEGORY_ALIASES: Record<string, CatalogCategory> = {
  flush_light: "flush-light",
  floor_lamp: "floor-lamp",
  table_lamp: "table-lamp",
  wall_sconce: "wall-sconce",
  bedside_stand: "bedside-table",
  bedside_table: "bedside-table",
  coffee_table: "coffee-table",
  dining_table: "dining-table",
  media_unit: "media-unit",
  kitchen_island: "kitchen-island",
  blind: "blinds",
  art: "artwork",
  ac_unit: "ac",
  ceiling_fan: "fan",
  wall_socket: "wall-socket",
};

const CATEGORY_LABELS: Record<CatalogCategory, string> = {
  chandelier: "Chandeliers",
  pendant: "Pendant Lights",
  "flush-light": "Flush Ceiling Lights",
  "floor-lamp": "Floor Lamps",
  "table-lamp": "Table Lamps",
  "wall-sconce": "Wall Sconces",
  sofa: "Sofas & Sectionals",
  chair: "Chairs & Stools",
  footrest: "Ottomans & Poufs",
  bed: "Beds",
  "bedside-table": "Bedside Stands",
  "coffee-table": "Coffee Tables",
  "dining-table": "Dining Tables",
  desk: "Desks",
  shelf: "Shelving & Vitrines",
  storage: "Sideboards & Storage",
  "media-unit": "Media Consoles",
  wardrobe: "Wardrobes",
  "kitchen-island": "Kitchen Islands",
  cabinetry: "Kitchen Cabinetry",
  floor: "Flooring",
  wall: "Wall Finishes",
  ceiling: "Ceilings",
  window: "Windows",
  door: "Doors",
  curtain: "Curtains & Drapery",
  blinds: "Blinds & Shades",
  rug: "Area Rugs",
  mirror: "Mirrors",
  plant: "Indoor Plants",
  artwork: "Wall Art & Frames",
  decor: "Objects & Decor",
  ac: "Air Conditioning",
  fan: "Ceiling Fans",
  tv: "TV & Cinema Screens",
  "wall-socket": "Switches & Sockets",
};

export function normalizeCategory(category: string): CatalogCategory | string {
  const key = category.trim().toLowerCase();
  return CATEGORY_ALIASES[key] ?? key;
}

export function getCategoryLabel(category: string): string {
  if (category.trim().toLowerCase() === "table") {
    return "Tables";
  }
  const normalized = normalizeCategory(category) as CatalogCategory;
  return (
    CATEGORY_LABELS[normalized] ??
    category
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
}

/**
 * Returns all plausible MaterialDefs allowed on a given variant's part.
 */
export function getMaterialsForPart(variantId: string, partId: string): MaterialDef[] {
  const entry = CATALOG_BY_ID.get(variantId);
  if (!entry) return [];
  const part = entry.parts.find((p) => p.id === partId) ?? entry.parts[0];
  if (!part) return [];
  return MATERIAL_CATALOG.filter((m) => part.allowedFamilies.includes(m.family));
}

export function getCatalogAlternatives(category: string): CatalogEntry[] {
  const raw = category.trim().toLowerCase();
  if (raw === "table") {
    return SCENE_CATALOG.filter(
      (i) => i.category === "coffee-table" || i.category === "dining-table",
    );
  }
  const normalized = normalizeCategory(raw);
  // Ceiling lighting categories can cross-swap sensibly while keeping exact matches first
  if (
    normalized === "chandelier" ||
    normalized === "pendant" ||
    normalized === "flush-light"
  ) {
    const exact = SCENE_CATALOG.filter((i) => i.category === normalized);
    const siblings = SCENE_CATALOG.filter(
      (i) =>
        i.category !== normalized &&
        (i.category === "chandelier" ||
          i.category === "pendant" ||
          i.category === "flush-light"),
    );
    return [...exact, ...siblings];
  }
  if (normalized === "curtain" || normalized === "blinds") {
    const exact = SCENE_CATALOG.filter((i) => i.category === normalized);
    const siblings = SCENE_CATALOG.filter(
      (i) => i.category !== normalized && (i.category === "curtain" || i.category === "blinds"),
    );
    return [...exact, ...siblings];
  }
  return SCENE_CATALOG.filter((i) => i.category === normalized);
}

/**
 * 6 Real Residential House Types & Editable Floor Plan Templates (Abuja & global living).
 */
export type HouseTypeTemplate = {
  id: HouseTypeId;
  name: string;
  shortName: string;
  tagline: string;
  totalAreaSqm: number;
  floorPlans: readonly FloorPlan[];
  defaultOpeningsByRoom?: Record<string, RoomOpening[]>;
};

export const HOUSE_TYPE_TEMPLATES: readonly HouseTypeTemplate[] = [
  {
    id: "self-contain",
    name: "Self-Contain Studio",
    shortName: "Self-Contain",
    tagline: "Smart open-plan sleeping, lounging, and kitchenette in one efficient footprint.",
    totalAreaSqm: 26,
    floorPlans: [
      {
        templateId: "fp_self_contain_standard",
        houseType: "self-contain",
        label: "Standard Self-Contain",
        activeRoomId: "studio-01",
        rooms: [
          { id: "studio-01", label: "Studio Living & Bed", kind: "studio", xM: 0, zM: 0, widthM: 4.8, depthM: 4.4, heightM: 2.85, roomPackId: "bedroom-01" },
          { id: "kitchen-01", label: "Kitchenette", kind: "kitchen", xM: 4.8, zM: 0, widthM: 2.6, depthM: 2.8, heightM: 2.85, roomPackId: "kitchen-01" },
        ],
      },
      {
        templateId: "fp_self_contain_open",
        houseType: "self-contain",
        label: "Open Plan Studio",
        activeRoomId: "living-01",
        rooms: [
          { id: "living-01", label: "Lounge Zone", kind: "living", xM: 0, zM: 0, widthM: 4.4, depthM: 3.8, heightM: 2.85, roomPackId: "living-01" },
          { id: "bedroom-01", label: "Sleeping Alcove", kind: "bedroom", xM: 4.4, zM: 0, widthM: 3.6, depthM: 3.4, heightM: 2.85, roomPackId: "bedroom-01" },
        ],
      },
    ],
  },
  {
    id: "single-bedroom-parlour",
    name: "Single Bedroom with Parlour",
    shortName: "Room & Parlour",
    tagline: "Classic Abuja room-and-parlour layout with a welcoming sitting room and private bedroom.",
    totalAreaSqm: 44,
    floorPlans: [
      {
        templateId: "fp_room_parlour_standard",
        houseType: "single-bedroom-parlour",
        label: "Standard Room & Parlour",
        activeRoomId: "living-01",
        rooms: [
          { id: "living-01", label: "Parlour", kind: "parlour", xM: 0, zM: 0, widthM: 4.8, depthM: 3.8, heightM: 2.9, roomPackId: "living-01" },
          { id: "bedroom-01", label: "Single Bedroom", kind: "bedroom", xM: 4.8, zM: 0, widthM: 4.0, depthM: 3.6, heightM: 2.9, roomPackId: "bedroom-01" },
          { id: "kitchen-01", label: "Kitchen", kind: "kitchen", xM: 0, zM: 3.8, widthM: 3.4, depthM: 3.0, heightM: 2.9, roomPackId: "kitchen-01" },
        ],
      },
      {
        templateId: "fp_room_parlour_open",
        houseType: "single-bedroom-parlour",
        label: "Open-Kitchen Parlour",
        activeRoomId: "living-01",
        rooms: [
          { id: "living-01", label: "Parlour & Dining", kind: "parlour", xM: 0, zM: 0, widthM: 5.2, depthM: 4.0, heightM: 2.9, roomPackId: "living-01" },
          { id: "bedroom-01", label: "Bedroom", kind: "bedroom", xM: 5.2, zM: 0, widthM: 4.0, depthM: 3.6, heightM: 2.9, roomPackId: "bedroom-01" },
          { id: "kitchen-01", label: "Open Kitchen", kind: "kitchen", xM: 0, zM: 4.0, widthM: 3.6, depthM: 3.0, heightM: 2.9, roomPackId: "kitchen-01" },
        ],
      },
    ],
  },
  {
    id: "1-bedroom-flat",
    name: "1-Bedroom Flat",
    shortName: "1-Bed Flat",
    tagline: "Spacious living room, separate kitchen, and private en-suite bedroom.",
    totalAreaSqm: 62,
    floorPlans: [
      {
        templateId: "fp_1bed_standard",
        houseType: "1-bedroom-flat",
        label: "Standard 1-Bedroom Flat",
        activeRoomId: "living-01",
        rooms: [
          { id: "living-01", label: "Living Room", kind: "living", xM: 0, zM: 0, widthM: 5.2, depthM: 4.2, heightM: 2.9, roomPackId: "living-01" },
          { id: "bedroom-01", label: "Primary Bedroom", kind: "bedroom", xM: 5.2, zM: 0, widthM: 4.2, depthM: 3.8, heightM: 2.9, roomPackId: "bedroom-01" },
          { id: "kitchen-01", label: "Kitchen", kind: "kitchen", xM: 0, zM: 4.2, widthM: 3.8, depthM: 3.4, heightM: 2.9, roomPackId: "kitchen-01" },
          { id: "dining-01", label: "Dining Nook", kind: "dining", xM: 3.8, zM: 4.2, widthM: 3.8, depthM: 3.4, heightM: 2.9, roomPackId: "dining-01" },
        ],
      },
    ],
  },
  {
    id: "2-bedroom-flat",
    name: "2-Bedroom Flat",
    shortName: "2-Bed Flat",
    tagline: "Generous Abuja family apartment with lounge, dining, kitchen, and two bedrooms.",
    totalAreaSqm: 96,
    floorPlans: [
      {
        templateId: "fp_2bed_standard",
        houseType: "2-bedroom-flat",
        label: "Standard 2-Bedroom Flat",
        activeRoomId: "living-01",
        rooms: [
          { id: "living-01", label: "Living Room", kind: "living", xM: 0, zM: 0, widthM: 5.4, depthM: 4.2, heightM: 2.9, roomPackId: "living-01" },
          { id: "dining-01", label: "Dining Area", kind: "dining", xM: 5.4, zM: 0, widthM: 4.4, depthM: 3.8, heightM: 2.9, roomPackId: "dining-01" },
          { id: "kitchen-01", label: "Kitchen", kind: "kitchen", xM: 5.4, zM: 3.8, widthM: 4.2, depthM: 3.6, heightM: 2.9, roomPackId: "kitchen-01" },
          { id: "bedroom-01", label: "Primary Bedroom", kind: "bedroom", xM: 0, zM: 4.2, widthM: 4.4, depthM: 3.8, heightM: 2.9, roomPackId: "bedroom-01" },
          { id: "bedroom-02", label: "Guest Bedroom", kind: "bedroom", xM: 0, zM: 8.0, widthM: 4.0, depthM: 3.6, heightM: 2.9, roomPackId: "bedroom-01" },
        ],
      },
    ],
  },
  {
    id: "3-bedroom-flat",
    name: "3-Bedroom Flat",
    shortName: "3-Bed Flat",
    tagline: "Expansive three-bedroom residence with formal dining, study, and family kitchen.",
    totalAreaSqm: 138,
    floorPlans: [
      {
        templateId: "fp_3bed_standard",
        houseType: "3-bedroom-flat",
        label: "Standard 3-Bedroom Flat",
        activeRoomId: "living-01",
        rooms: [
          { id: "living-01", label: "Main Lounge", kind: "living", xM: 0, zM: 0, widthM: 5.8, depthM: 4.4, heightM: 3.0, roomPackId: "living-01" },
          { id: "dining-01", label: "Formal Dining", kind: "dining", xM: 5.8, zM: 0, widthM: 4.6, depthM: 4.0, heightM: 3.0, roomPackId: "dining-01" },
          { id: "kitchen-01", label: "Family Kitchen", kind: "kitchen", xM: 5.8, zM: 4.0, widthM: 4.6, depthM: 3.8, heightM: 3.0, roomPackId: "kitchen-01" },
          { id: "bedroom-01", label: "Primary Suite", kind: "bedroom", xM: 0, zM: 4.4, widthM: 4.6, depthM: 4.0, heightM: 3.0, roomPackId: "bedroom-01" },
          { id: "bedroom-02", label: "Bedroom 2", kind: "bedroom", xM: 0, zM: 8.4, widthM: 4.0, depthM: 3.6, heightM: 3.0, roomPackId: "bedroom-01" },
          { id: "office-01", label: "Private Study", kind: "office", xM: 4.0, zM: 8.4, widthM: 3.8, depthM: 3.4, heightM: 3.0, roomPackId: "living-01" },
        ],
      },
    ],
  },
  {
    id: "duplex",
    name: "Executive Duplex",
    shortName: "Duplex",
    tagline: "Two-level Maitama/Guzape residence with grand reception, dining studio, study, and suites.",
    totalAreaSqm: 220,
    floorPlans: [
      {
        templateId: "fp_duplex_standard",
        houseType: "duplex",
        label: "Standard Executive Duplex",
        activeRoomId: "living-01",
        rooms: [
          { id: "living-01", label: "Grand Living Salon", kind: "living", xM: 0, zM: 0, widthM: 6.2, depthM: 4.8, heightM: 3.1, roomPackId: "living-01" },
          { id: "dining-01", label: "Dining Studio", kind: "dining", xM: 6.2, zM: 0, widthM: 5.2, depthM: 4.4, heightM: 3.1, roomPackId: "dining-01" },
          { id: "kitchen-01", label: "Chef's Kitchen", kind: "kitchen", xM: 6.2, zM: 4.4, widthM: 5.2, depthM: 4.0, heightM: 3.1, roomPackId: "kitchen-01" },
          { id: "bedroom-01", label: "Upper Primary Suite", kind: "bedroom", xM: 0, zM: 4.8, widthM: 5.0, depthM: 4.2, heightM: 3.0, roomPackId: "bedroom-01" },
          { id: "office-01", label: "Executive Study", kind: "office", xM: 0, zM: 9.0, widthM: 4.2, depthM: 3.6, heightM: 3.0, roomPackId: "living-01" },
        ],
      },
    ],
  },
];

export function getHouseTypeTemplate(id: HouseTypeId): HouseTypeTemplate {
  return HOUSE_TYPE_TEMPLATES.find((t) => t.id === id) ?? HOUSE_TYPE_TEMPLATES[1]!;
}
