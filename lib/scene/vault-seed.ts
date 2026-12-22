import type { CatalogCategory } from "@/lib/scene/catalog";
import type { ParametricPart } from "@/lib/scene/schema";
import type { VaultCatalogItem } from "@/lib/scene/vault-types";

type ThemePaletteSpec = {
  themeId: string;
  themeLabel: string;
  prefix: string;
  wood: { label: string; color: string; rough: number };
  upholstery: { label: string; color: string; rough: number };
  accentFabric: { label: string; color: string; rough: number };
  stone: { label: string; color: string; rough: number };
  metal: { label: string; color: string; rough: number; metal: number };
  liner: { label: string; color: string };
  glassTint: string;
  keywords: string;
};

const THEME_PALETTES: readonly ThemePaletteSpec[] = [
  {
    themeId: "sports",
    themeLabel: "Sports & Football Lounge",
    prefix: "Matchday",
    wood: { label: "Smoked Oiled Walnut", color: "#4A3122", rough: 0.56 },
    upholstery: { label: "Oxblood Club Velvet", color: "#7C1B24", rough: 0.86 },
    accentFabric: { label: "Saddle Cognac Hide", color: "#8C5230", rough: 0.78 },
    stone: { label: "Obsidian Nero Marquina", color: "#23252A", rough: 0.24 },
    metal: { label: "Brushed Trophy Brass", color: "#C5A059", rough: 0.26, metal: 0.88 },
    liner: { label: "Deep Charcoal Felt", color: "#1F2127" },
    glassTint: "#EBDCC5",
    keywords: "club lounge jersey matchday sports trophy bar stadium leather crimson",
  },
  {
    themeId: "anime",
    themeLabel: "Anime Collector Atelier",
    prefix: "Shibuya",
    wood: { label: "Charred Cedar Yakisugi", color: "#2E272B", rough: 0.62 },
    upholstery: { label: "Indigo Dyed Bouclé", color: "#36446B", rough: 0.88 },
    accentFabric: { label: "Sakura Clay Linen", color: "#D9A7A4", rough: 0.85 },
    stone: { label: "Honed Basalt Slate", color: "#3B3D47", rough: 0.3 },
    metal: { label: "Anodised Champagne Bronze", color: "#BFA27A", rough: 0.32, metal: 0.84 },
    liner: { label: "Ink Sumi Matte", color: "#26252D" },
    glassTint: "#FCEEE5",
    keywords: "anime kyoto shibuya collector manga display showcase hinoki sakura indigo",
  },
  {
    themeId: "oak-heritage",
    themeLabel: "Warm Oak Heritage",
    prefix: "Iroko & Oak",
    wood: { label: "Quarter-Sawn Abuja Oak", color: "#8B5E3C", rough: 0.58 },
    upholstery: { label: "Warm Ecru Bouclé", color: "#E9E0D1", rough: 0.9 },
    accentFabric: { label: "Indigo Adire Cushion", color: "#364C6E", rough: 0.86 },
    stone: { label: "Roman Travertine", color: "#DFD3BE", rough: 0.34 },
    metal: { label: "Antique Burnished Brass", color: "#B89352", rough: 0.28, metal: 0.85 },
    liner: { label: "Sanded Cedar Veneer", color: "#6F4B30" },
    glassTint: "#FFF3DC",
    keywords: "oak iroko heritage travertine nigerian craft adire warm classic parlour",
  },
  {
    themeId: "lifestyle-music",
    themeLabel: "Vinyl & Listening Room",
    prefix: "Hi-Fi Acoustic",
    wood: { label: "Amber Acoustic Rosewood", color: "#6D3E26", rough: 0.52 },
    upholstery: { label: "Cognac Tobacco Corduroy", color: "#8E5434", rough: 0.84 },
    accentFabric: { label: "Moss Olive Wool", color: "#556046", rough: 0.87 },
    stone: { label: "Warm Sandstone Plinth", color: "#CFC1AE", rough: 0.35 },
    metal: { label: "Turntable Satin Gold", color: "#C89D54", rough: 0.25, metal: 0.88 },
    liner: { label: "Slatted Acoustic Ebony", color: "#28221F" },
    glassTint: "#FFE6BF",
    keywords: "vinyl record player turntable acoustic speaker hifi listening jazz music console",
  },
  {
    themeId: "lifestyle-film",
    themeLabel: "Private Cinema Salon",
    prefix: "Projection",
    wood: { label: "Ebonised Espresso Ash", color: "#2B2220", rough: 0.55 },
    upholstery: { label: "Burgundy Theatre Mohair", color: "#5D1527", rough: 0.85 },
    accentFabric: { label: "Champagne Silk Piping", color: "#D6C4A8", rough: 0.72 },
    stone: { label: "Smoked Emperador Marble", color: "#443630", rough: 0.26 },
    metal: { label: "Muted Pewter Bronze", color: "#9E8460", rough: 0.3, metal: 0.82 },
    liner: { label: "Midnight Acoustic Suede", color: "#1E191B" },
    glassTint: "#FFE3BD",
    keywords: "cinema theatre screening projector velvet armchair lounge noir dark movie",
  },
  {
    themeId: "lifestyle-travel",
    themeLabel: "Global Collector Salon",
    prefix: "Nomad",
    wood: { label: "Sunlit Teak & Rattan", color: "#9C6D44", rough: 0.6 },
    upholstery: { label: "Terracotta Clay Linen", color: "#B0654A", rough: 0.88 },
    accentFabric: { label: "Oatmeal Kilim Weave", color: "#DFD1BE", rough: 0.9 },
    stone: { label: "Sandstone Limewash Slab", color: "#E2D5C2", rough: 0.35 },
    metal: { label: "Hand-Forged Aged Bronze", color: "#9A7B56", rough: 0.35, metal: 0.8 },
    liner: { label: "Woven Raphia Matte", color: "#B3926D" },
    glassTint: "#FFF1DA",
    keywords: "travel collector marrakech amalfi safari linen terracotta artisan cabinet",
  },
  {
    themeId: "lifestyle-art",
    themeLabel: "Curated Gallery Studio",
    prefix: "Atelier",
    wood: { label: "Bleached Ash Frame", color: "#C5B096", rough: 0.58 },
    upholstery: { label: "Gallery Ivory Chenille", color: "#EDE6DA", rough: 0.87 },
    accentFabric: { label: "Ochre Plinth Velvet", color: "#B6823E", rough: 0.84 },
    stone: { label: "Honed Calacatta Slab", color: "#EDEBE6", rough: 0.22 },
    metal: { label: "Museum Unlacquered Brass", color: "#C49C56", rough: 0.24, metal: 0.88 },
    liner: { label: "Archival Linen Mat", color: "#DCD4C7" },
    glassTint: "#FFF8EE",
    keywords: "gallery sculpture museum plinth marble calacatta art pedestal studio curator",
  },
  {
    themeId: "japandi",
    themeLabel: "Quiet Japandi Sanctuary",
    prefix: "Wabi Hinoki",
    wood: { label: "Natural Blonde Hinoki", color: "#C8A986", rough: 0.62 },
    upholstery: { label: "Unbleached Washi Bouclé", color: "#F1ECE2", rough: 0.91 },
    accentFabric: { label: "Warm Stone Flax", color: "#BEB5A6", rough: 0.89 },
    stone: { label: "Matte Honed Limestone", color: "#E4DEC9", rough: 0.34 },
    metal: { label: "Patina Tea-Bronze", color: "#6E5D4F", rough: 0.42, metal: 0.72 },
    liner: { label: "Natural Ash Cedar", color: "#A98D6C" },
    glassTint: "#FFF6E3",
    keywords: "japandi zen hinoki minimalist low profile timber washi paper lantern tatami",
  },
  {
    themeId: "contemporary-luxury",
    themeLabel: "Contemporary Abuja Luxury",
    prefix: "Maitama",
    wood: { label: "Bookmatched Figured Walnut", color: "#583B29", rough: 0.5 },
    upholstery: { label: "Champagne Cashmere Velvet", color: "#DFD5C5", rough: 0.84 },
    accentFabric: { label: "Auréve Deep Burgundy", color: "#5A0F24", rough: 0.83 },
    stone: { label: "Bianco Carrara Veined Stone", color: "#ECEAE4", rough: 0.2 },
    metal: { label: "Champagne Mirror Brass", color: "#D1B06C", rough: 0.2, metal: 0.92 },
    liner: { label: "Satin Cognac Timber", color: "#442E21" },
    glassTint: "#FFF4DF",
    keywords: "luxury maitama contemporary villa marble brass chandelier velvet curved sofa",
  },
  {
    themeId: "bespoke",
    themeLabel: "Auréve Signature Studio",
    prefix: "Auréve Atelier",
    wood: { label: "Ebonised Smoked Oak", color: "#3B2D25", rough: 0.56 },
    upholstery: { label: "Alabaster Signature Bouclé", color: "#EFEAE1", rough: 0.89 },
    accentFabric: { label: "Royal Claret Velvet", color: "#4A0E1E", rough: 0.84 },
    stone: { label: "Fluted Travertine Stone", color: "#E3D9C7", rough: 0.29 },
    metal: { label: "Hairline Brushed Gold", color: "#C89B54", rough: 0.24, metal: 0.9 },
    liner: { label: "Warm Stone Lacquer", color: "#C7BCA9" },
    glassTint: "#FFF3DC",
    keywords: "aureve bespoke custom white gallery timeless abuja signature flagship",
  },
];

function part(
  id: string,
  label: string,
  shape: ParametricPart["shape"],
  position: [number, number, number],
  size: [number, number, number],
  materialFamily: string,
  color: string,
  roughness: number,
  metalness = 0.04,
  rotation: [number, number, number] = [0, 0, 0],
): ParametricPart {
  return {
    id,
    label,
    shape,
    position: position.map((v) => Math.round(v * 1000) / 1000) as [number, number, number],
    rotation,
    size: size.map((v) => Math.max(0.008, Math.round(v * 1000) / 1000)) as [number, number, number],
    materialFamily,
    color,
    roughness,
    metalness,
  };
}

function buildSculptedSofa(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("plinth", "Timber plinth", "rounded-box", [0, 0.11, 0], [2.24, 0.07, 0.94], "wood", t.wood.color, t.wood.rough),
    part("leg_fl", "Front-left ferrule leg", "cylinder", [-0.98, 0.045, 0.37], [0.048, 0.09, 0.048], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("leg_fr", "Front-right ferrule leg", "cylinder", [0.98, 0.045, 0.37], [0.048, 0.09, 0.048], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("leg_bl", "Rear-left ferrule leg", "cylinder", [-0.98, 0.045, -0.37], [0.048, 0.09, 0.048], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("leg_br", "Rear-right ferrule leg", "cylinder", [0.98, 0.045, -0.37], [0.048, 0.09, 0.048], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("seat_l", "Left pocket seat cushion", "rounded-box", [-0.66, 0.27, 0.05], [0.64, 0.24, 0.84], "fabric", t.upholstery.color, t.upholstery.rough),
    part("seat_c", "Centre pocket seat cushion", "rounded-box", [0, 0.27, 0.05], [0.64, 0.24, 0.84], "fabric", t.upholstery.color, t.upholstery.rough),
    part("seat_r", "Right pocket seat cushion", "rounded-box", [0.66, 0.27, 0.05], [0.64, 0.24, 0.84], "fabric", t.upholstery.color, t.upholstery.rough),
    part("back", "Wrap-around sculpted backrest", "rounded-box", [0, 0.56, -0.36], [2.18, 0.58, 0.24], "fabric", t.upholstery.color, t.upholstery.rough),
    part("arm_l", "Left rolled bolster arm", "rounded-box", [-1.03, 0.44, -0.01], [0.18, 0.46, 0.9], "fabric", t.upholstery.color, t.upholstery.rough),
    part("arm_r", "Right rolled bolster arm", "rounded-box", [1.03, 0.44, -0.01], [0.18, 0.46, 0.9], "fabric", t.upholstery.color, t.upholstery.rough),
    part("pill_l", "Accent scatter pillow", "rounded-box", [-0.72, 0.52, -0.15], [0.42, 0.34, 0.14], "fabric", t.accentFabric.color, t.accentFabric.rough, 0.02, [-0.18, 0.22, 0.06]),
    part("pill_r", "Accent scatter pillow", "rounded-box", [0.72, 0.52, -0.15], [0.42, 0.34, 0.14], "fabric", t.accentFabric.color, t.accentFabric.rough, 0.02, [-0.18, -0.22, -0.06]),
  ];
  return {
    name: `${t.prefix} Three-Seat Channel Sofa`,
    category: "sofa",
    anchor: "floor",
    dimsM: { w: 2.32, d: 1.0, h: 0.85 },
    shortDesc: `Plush 3-cushion silhouette in ${t.upholstery.label.toLowerCase()} over a ${t.wood.label.toLowerCase()} plinth with ${t.metal.label.toLowerCase()} ferrules.`,
    previewHex: t.upholstery.color,
    tags: ["sofa", "couch", "settee", "3-seater", "seating", t.upholstery.label.toLowerCase(), ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 2.32, d: 1.0, h: 0.85 },
      category: "sofa",
      anchor: "floor",
      sizeAssumption: "3-seat architectural proportion (232 cm × 100 cm)",
    },
  };
}

function buildClubArmchair(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("swivel_base", "Weighted plinth ring", "cylinder", [0, 0.04, 0], [0.64, 0.08, 0.64], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("frame_cradle", "Curved timber outer shell", "rounded-box", [0, 0.36, -0.05], [0.84, 0.54, 0.78], "wood", t.wood.color, t.wood.rough),
    part("seat", "Deep pocket seat cushion", "rounded-box", [0, 0.29, 0.06], [0.7, 0.2, 0.68], "fabric", t.upholstery.color, t.upholstery.rough),
    part("back", "Sloped backrest cushion", "rounded-box", [0, 0.56, -0.26], [0.68, 0.44, 0.2], "fabric", t.upholstery.color, t.upholstery.rough, 0.02, [-0.14, 0, 0]),
    part("arm_l", "Left sculpted wing arm", "rounded-box", [-0.36, 0.45, 0.04], [0.14, 0.34, 0.66], "fabric", t.upholstery.color, t.upholstery.rough),
    part("arm_r", "Right sculpted wing arm", "rounded-box", [0.36, 0.45, 0.04], [0.14, 0.34, 0.66], "fabric", t.upholstery.color, t.upholstery.rough),
    part("lumbar", "Tapered lumbar pillow", "rounded-box", [0, 0.47, -0.1], [0.46, 0.24, 0.12], "fabric", t.accentFabric.color, t.accentFabric.rough, 0.02, [-0.18, 0, 0]),
  ];
  return {
    name: `${t.prefix} Barrel Swivel Armchair`,
    category: "chair",
    anchor: "floor",
    dimsM: { w: 0.86, d: 0.84, h: 0.8 },
    shortDesc: `Wrapped ${t.wood.label.toLowerCase()} cradle upholstered in ${t.upholstery.label.toLowerCase()} with an ${t.accentFabric.label.toLowerCase()} lumbar bolster.`,
    previewHex: t.accentFabric.color,
    tags: ["armchair", "chair", "accent chair", "lounge chair", "swivel", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 0.86, d: 0.84, h: 0.8 },
      category: "chair",
      anchor: "floor",
    },
  };
}

function buildOttomanFootrest(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("leg_fl", "Tapered leg", "cylinder", [-0.34, 0.07, 0.2], [0.042, 0.14, 0.042], "wood", t.wood.color, t.wood.rough),
    part("leg_fr", "Tapered leg", "cylinder", [0.34, 0.07, 0.2], [0.042, 0.14, 0.042], "wood", t.wood.color, t.wood.rough),
    part("leg_bl", "Tapered leg", "cylinder", [-0.34, 0.07, -0.2], [0.042, 0.14, 0.042], "wood", t.wood.color, t.wood.rough),
    part("leg_br", "Tapered leg", "cylinder", [0.34, 0.07, -0.2], [0.042, 0.14, 0.042], "wood", t.wood.color, t.wood.rough),
    part("rail", "Apron bezel trim", "rounded-box", [0, 0.17, 0], [0.86, 0.07, 0.56], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("cushion", "Plush piped ottoman cushion", "rounded-box", [0, 0.29, 0], [0.9, 0.2, 0.6], "fabric", t.accentFabric.color, t.accentFabric.rough),
  ];
  return {
    name: `${t.prefix} Upholstered Bench Ottoman`,
    category: "footrest",
    anchor: "floor",
    dimsM: { w: 0.92, d: 0.62, h: 0.42 },
    shortDesc: `Beveled ${t.accentFabric.label.toLowerCase()} top framed in ${t.metal.label.toLowerCase()} trim on solid ${t.wood.label.toLowerCase()} legs.`,
    previewHex: t.accentFabric.color,
    tags: ["ottoman", "footrest", "bench", "pouf", "stool", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 0.92, d: 0.62, h: 0.42 },
      category: "footrest",
      anchor: "floor",
    },
  };
}

function buildPlinthCoffeeTable(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("plinth_l", "Monolith stone drum", "cylinder", [-0.42, 0.15, 0], [0.34, 0.3, 0.34], "stone", t.stone.color, t.stone.rough),
    part("plinth_r", "Monolith stone drum", "cylinder", [0.42, 0.15, 0], [0.34, 0.3, 0.34], "stone", t.stone.color, t.stone.rough),
    part("shelf", "Lower timber bridge tray", "rounded-box", [0, 0.14, 0], [0.92, 0.036, 0.46], "wood", t.wood.color, t.wood.rough),
    part("top_slab", "Bullnose waterfall stone top", "rounded-box", [0, 0.34, 0], [1.34, 0.075, 0.78], "stone", t.stone.color, t.stone.rough),
    part("inlay", "Flush brass gallery strip", "rounded-box", [0, 0.345, 0], [1.35, 0.014, 0.79], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("bowl", "Travertine centrepiece bowl", "cylinder", [0.22, 0.415, 0.06], [0.26, 0.08, 0.26], "stone", t.glassTint, 0.28),
    part("book", "Hardcover art monograph", "rounded-box", [-0.26, 0.4, -0.05], [0.32, 0.04, 0.24], "wood", t.upholstery.color, 0.78),
  ];
  return {
    name: `${t.prefix} Twin-Drum Stone Coffee Table`,
    category: "coffee-table",
    anchor: "floor",
    dimsM: { w: 1.36, d: 0.8, h: 0.44 },
    shortDesc: `Bullnose ${t.stone.label.toLowerCase()} slab over twin drums with a ${t.wood.label.toLowerCase()} bridge tray and styled monograph.`,
    previewHex: t.stone.color,
    tags: ["coffee table", "center table", "plinth table", "travertine", "marble", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 1.36, d: 0.8, h: 0.44 },
      category: "coffee-table",
      anchor: "floor",
    },
  };
}

function buildHollowCredenza(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  // Genuine 5-wall hollow cabinet carcass + interior shelf + beveled top + flush doors with brass pulls
  const parts: ParametricPart[] = [
    part("leg_fl", "Tapered frame leg", "cylinder", [-0.74, 0.09, 0.17], [0.04, 0.18, 0.04], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("leg_fr", "Tapered frame leg", "cylinder", [0.74, 0.09, 0.17], [0.04, 0.18, 0.04], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("leg_bl", "Tapered frame leg", "cylinder", [-0.74, 0.09, -0.17], [0.04, 0.18, 0.04], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("leg_br", "Tapered frame leg", "cylinder", [0.74, 0.09, -0.17], [0.04, 0.18, 0.04], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("bottom_panel", "Hollow cabinet floor panel", "rounded-box", [0, 0.2, 0], [1.72, 0.035, 0.46], "wood", t.wood.color, t.wood.rough),
    part("left_side", "Left gable panel", "rounded-box", [-0.84, 0.47, 0], [0.035, 0.52, 0.46], "wood", t.wood.color, t.wood.rough),
    part("right_side", "Right gable panel", "rounded-box", [0.84, 0.47, 0], [0.035, 0.52, 0.46], "wood", t.wood.color, t.wood.rough),
    part("back_panel", "Recessed interior back", "rounded-box", [0, 0.47, -0.21], [1.66, 0.52, 0.03], "wood", t.liner.color, 0.72),
    part("inner_shelf", "Interior adjustable shelf", "rounded-box", [0, 0.46, -0.02], [1.64, 0.026, 0.38], "wood", t.liner.color, 0.65),
    part("top_stone", "Beveled stone counter top", "rounded-box", [0, 0.755, 0], [1.76, 0.055, 0.49], "stone", t.stone.color, t.stone.rough),
    part("door_l", "Left fluted cabinet door", "rounded-box", [-0.54, 0.47, 0.22], [0.53, 0.49, 0.028], "wood", t.wood.color, t.wood.rough),
    part("door_c", "Centre fluted cabinet door", "rounded-box", [0, 0.47, 0.22], [0.53, 0.49, 0.028], "wood", t.wood.color, t.wood.rough),
    part("door_r", "Right fluted cabinet door", "rounded-box", [0.54, 0.47, 0.22], [0.53, 0.49, 0.028], "wood", t.wood.color, t.wood.rough),
    part("pull_l", "Brushed brass bar handle", "cylinder", [-0.33, 0.5, 0.245], [0.018, 0.14, 0.018], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("pull_r", "Brushed brass bar handle", "cylinder", [0.33, 0.5, 0.245], [0.018, 0.14, 0.018], "metal", t.metal.color, t.metal.rough, t.metal.metal),
  ];
  return {
    name: `${t.prefix} Three-Bay Hollow Credenza`,
    category: "media-unit",
    anchor: "floor",
    dimsM: { w: 1.76, d: 0.5, h: 0.78 },
    shortDesc: `Hollow 5-wall ${t.wood.label.toLowerCase()} sideboard with an interior shelf, ${t.stone.label.toLowerCase()} top, and ${t.metal.label.toLowerCase()} pulls.`,
    previewHex: t.wood.color,
    tags: ["credenza", "sideboard", "media unit", "console", "tv stand", "storage", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 1.76, d: 0.5, h: 0.78 },
      category: "media-unit",
      anchor: "floor",
    },
  };
}

function buildHollowVitrineShelf(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("base_plinth", "Shadow-gap plinth base", "rounded-box", [0, 0.04, 0], [1.06, 0.08, 0.4], "wood", t.wood.color, t.wood.rough),
    part("upright_l", "Left chamfered stile", "rounded-box", [-0.5, 1.04, 0], [0.04, 1.96, 0.38], "wood", t.wood.color, t.wood.rough),
    part("upright_r", "Right chamfered stile", "rounded-box", [0.5, 1.04, 0], [0.04, 1.96, 0.38], "wood", t.wood.color, t.wood.rough),
    part("back_board", "Full-height fluted back", "rounded-box", [0, 1.04, -0.175], [0.98, 1.94, 0.03], "wood", t.liner.color, 0.68),
    part("cab_door", "Lower concealed storage doors", "rounded-box", [0, 0.34, 0.175], [0.95, 0.5, 0.026], "wood", t.wood.color, t.wood.rough),
    part("shelf_1", "Gallery tier 1", "rounded-box", [0, 0.62, 0.01], [0.96, 0.034, 0.35], "stone", t.stone.color, t.stone.rough),
    part("shelf_2", "Gallery tier 2", "rounded-box", [0, 1.04, 0.01], [0.96, 0.034, 0.35], "wood", t.wood.color, t.wood.rough),
    part("shelf_3", "Gallery tier 3", "rounded-box", [0, 1.48, 0.01], [0.96, 0.034, 0.35], "wood", t.wood.color, t.wood.rough),
    part("crown_top", "Top gallery cornice", "rounded-box", [0, 2.0, 0.01], [1.06, 0.048, 0.4], "wood", t.wood.color, t.wood.rough),
    part("brass_rail", "Fine brass gallery trim", "rounded-box", [0, 1.5, 0.18], [0.94, 0.016, 0.016], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("obj_urn", "Displayed ceramic vessel", "cylinder", [0.18, 1.19, 0.02], [0.14, 0.24, 0.14], "stone", t.accentFabric.color, 0.42),
  ];
  return {
    name: `${t.prefix} Architectural Bookcase & Vitrine`,
    category: "shelf",
    anchor: "floor",
    dimsM: { w: 1.08, d: 0.4, h: 2.04 },
    shortDesc: `Open recessed ${t.wood.label.toLowerCase()} display bays with a ${t.stone.label.toLowerCase()} ledge and concealed lower cupboard.`,
    previewHex: t.wood.color,
    tags: ["bookcase", "bookshelf", "shelf", "vitrine", "display", "cabinet", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 1.08, d: 0.4, h: 2.04 },
      category: "shelf",
      anchor: "floor",
    },
  };
}

function buildWritingDesk(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("leg_fl", "Tapered desk leg", "cylinder", [-0.66, 0.36, 0.27], [0.044, 0.72, 0.044], "wood", t.wood.color, t.wood.rough),
    part("leg_fr", "Tapered desk leg", "cylinder", [0.66, 0.36, 0.27], [0.044, 0.72, 0.044], "wood", t.wood.color, t.wood.rough),
    part("leg_bl", "Tapered desk leg", "cylinder", [-0.66, 0.36, -0.27], [0.044, 0.72, 0.044], "wood", t.wood.color, t.wood.rough),
    part("leg_br", "Tapered desk leg", "cylinder", [0.66, 0.36, -0.27], [0.044, 0.72, 0.044], "wood", t.wood.color, t.wood.rough),
    part("apron", "Under-drawer hollow box", "rounded-box", [0, 0.65, 0], [1.28, 0.11, 0.56], "wood", t.wood.color, t.wood.rough),
    part("drawer_l", "Left stationery drawer", "rounded-box", [-0.33, 0.65, 0.285], [0.58, 0.085, 0.025], "wood", t.liner.color, 0.6),
    part("drawer_r", "Right stationery drawer", "rounded-box", [0.33, 0.65, 0.285], [0.58, 0.085, 0.025], "wood", t.liner.color, 0.6),
    part("knob_l", "Brass pull knob", "sphere", [-0.33, 0.65, 0.305], [0.026, 0.026, 0.026], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("knob_r", "Brass pull knob", "sphere", [0.33, 0.65, 0.305], [0.026, 0.026, 0.026], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("top", "Chamfered work surface", "rounded-box", [0, 0.745, 0], [1.44, 0.048, 0.66], "wood", t.wood.color, t.wood.rough),
    part("blotter", "Inlaid leather desk pad", "rounded-box", [0, 0.772, 0.05], [0.76, 0.012, 0.42], "fabric", t.accentFabric.color, 0.74),
  ];
  return {
    name: `${t.prefix} Atelier Writing Desk`,
    category: "desk",
    anchor: "floor",
    dimsM: { w: 1.44, d: 0.66, h: 0.78 },
    shortDesc: `Beveled ${t.wood.label.toLowerCase()} study desk with twin drawers, ${t.metal.label.toLowerCase()} pulls, and inset ${t.accentFabric.label.toLowerCase()} blotter.`,
    previewHex: t.wood.color,
    tags: ["desk", "study table", "console table", "workstation", "drawer", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 1.44, d: 0.66, h: 0.78 },
      category: "desk",
      anchor: "floor",
    },
  };
}

function buildSculpturalDiningTable(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("ped_l_base", "Weighted brass foot collar", "cylinder", [-0.62, 0.025, 0], [0.46, 0.05, 0.46], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("ped_r_base", "Weighted brass foot collar", "cylinder", [0.62, 0.025, 0], [0.46, 0.05, 0.46], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("ped_l", "Fluted timber pedestal", "cylinder", [-0.62, 0.37, 0], [0.32, 0.66, 0.32], "wood", t.wood.color, t.wood.rough),
    part("ped_r", "Fluted timber pedestal", "cylinder", [0.62, 0.37, 0], [0.32, 0.66, 0.32], "wood", t.wood.color, t.wood.rough),
    part("stretcher", "Chamfered structural stretcher", "rounded-box", [0, 0.22, 0], [1.14, 0.06, 0.14], "wood", t.wood.color, t.wood.rough),
    part("top", "Chamfered dining top slab", "rounded-box", [0, 0.735, 0], [2.1, 0.055, 0.98], "stone", t.stone.color, t.stone.rough),
  ];
  return {
    name: `${t.prefix} Twin-Pedestal Dining Table`,
    category: "dining-table",
    anchor: "floor",
    dimsM: { w: 2.1, d: 0.98, h: 0.76 },
    shortDesc: `Sculpted twin ${t.wood.label.toLowerCase()} columns with brass foot collars supporting a generous ${t.stone.label.toLowerCase()} top.`,
    previewHex: t.stone.color,
    tags: ["dining table", "banquet table", "conference table", "dining", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 2.1, d: 0.98, h: 0.76 },
      category: "dining-table",
      anchor: "floor",
    },
  };
}

function buildTailoredPlatformBed(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("leg_fl", "Corner plinth foot", "rounded-box", [-0.82, 0.06, 0.96], [0.09, 0.12, 0.09], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("leg_fr", "Corner plinth foot", "rounded-box", [0.82, 0.06, 0.96], [0.09, 0.12, 0.09], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("frame", "Upholstered floating bed frame", "rounded-box", [0, 0.21, 0], [1.86, 0.19, 2.18], "fabric", t.upholstery.color, t.upholstery.rough),
    part("headboard", "Winged architectural headboard", "rounded-box", [0, 0.72, -1.03], [2.16, 1.24, 0.16], "fabric", t.upholstery.color, t.upholstery.rough),
    part("hb_trim", "Timber wing trim", "rounded-box", [0, 0.72, -1.11], [2.2, 1.26, 0.04], "wood", t.wood.color, t.wood.rough),
    part("mattress", "Deep quilted mattress", "rounded-box", [0, 0.42, 0.04], [1.66, 0.26, 1.98], "fabric", "#F4EFE7", 0.9),
    part("duvet", "Layered hotel duvet fold", "rounded-box", [0, 0.46, 0.36], [1.72, 0.22, 1.32], "fabric", t.accentFabric.color, t.accentFabric.rough),
    part("pillow_l", "Plump euro sleep pillow", "rounded-box", [-0.42, 0.62, -0.7], [0.68, 0.16, 0.46], "fabric", "#FAF7F2", 0.88, 0.01, [0.22, 0, 0]),
    part("pillow_r", "Plump euro sleep pillow", "rounded-box", [0.42, 0.62, -0.7], [0.68, 0.16, 0.46], "fabric", "#FAF7F2", 0.88, 0.01, [0.22, 0, 0]),
  ];
  return {
    name: `${t.prefix} Winged Sanctuary Queen Bed`,
    category: "bed",
    anchor: "floor",
    dimsM: { w: 2.2, d: 2.24, h: 1.35 },
    shortDesc: `Tailored ${t.upholstery.label.toLowerCase()} winged headboard framed in ${t.wood.label.toLowerCase()} with layered ${t.accentFabric.label.toLowerCase()} bedding.`,
    previewHex: t.upholstery.color,
    tags: ["bed", "queen bed", "king bed", "bedroom", "headboard", "mattress", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 2.2, d: 2.24, h: 1.35 },
      category: "bed",
      anchor: "floor",
    },
  };
}

function buildHollowNightstand(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("base_l", "Left leg stile", "cylinder", [-0.21, 0.075, 0.16], [0.036, 0.15, 0.036], "wood", t.wood.color, t.wood.rough),
    part("base_r", "Right leg stile", "cylinder", [0.21, 0.075, 0.16], [0.036, 0.15, 0.036], "wood", t.wood.color, t.wood.rough),
    part("base_bl", "Rear leg stile", "cylinder", [-0.21, 0.075, -0.16], [0.036, 0.15, 0.036], "wood", t.wood.color, t.wood.rough),
    part("base_br", "Rear leg stile", "cylinder", [0.21, 0.075, -0.16], [0.036, 0.15, 0.036], "wood", t.wood.color, t.wood.rough),
    part("carcass_bot", "Hollow bottom deck", "rounded-box", [0, 0.17, 0], [0.54, 0.03, 0.42], "wood", t.wood.color, t.wood.rough),
    part("side_l", "Hollow left wall", "rounded-box", [-0.255, 0.35, 0], [0.03, 0.36, 0.42], "wood", t.wood.color, t.wood.rough),
    part("side_r", "Hollow right wall", "rounded-box", [0.255, 0.35, 0], [0.03, 0.36, 0.42], "wood", t.wood.color, t.wood.rough),
    part("back", "Recessed back panel", "rounded-box", [0, 0.35, -0.195], [0.5, 0.36, 0.025], "wood", t.liner.color, 0.7),
    part("drawer", "Fluted upper drawer front", "rounded-box", [0, 0.43, 0.2], [0.47, 0.16, 0.026], "wood", t.wood.color, t.wood.rough),
    part("pull", "Knurled brass drawer knob", "cylinder", [0, 0.43, 0.225], [0.028, 0.025, 0.028], "metal", t.metal.color, t.metal.rough, t.metal.metal, [Math.PI / 2, 0, 0]),
    part("top", "Chamfered stone top tray", "rounded-box", [0, 0.555, 0], [0.56, 0.045, 0.44], "stone", t.stone.color, t.stone.rough),
  ];
  return {
    name: `${t.prefix} Hollow Niche Nightstand`,
    category: "bedside-table",
    anchor: "floor",
    dimsM: { w: 0.56, d: 0.44, h: 0.58 },
    shortDesc: `Open lower cubby beside an upper drawer with a ${t.metal.label.toLowerCase()} pull and ${t.stone.label.toLowerCase()} top.`,
    previewHex: t.wood.color,
    tags: ["nightstand", "bedside", "side table", "end table", "bedroom", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 0.56, d: 0.44, h: 0.58 },
      category: "bedside-table",
      anchor: "floor",
    },
  };
}

function buildCantileverFloorLamp(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("plinth", "Heavy turned stone base", "cylinder", [0, 0.035, 0], [0.34, 0.07, 0.34], "stone", t.stone.color, t.stone.rough),
    part("collar", "Machined brass collar", "cylinder", [0, 0.085, 0], [0.07, 0.04, 0.07], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("stem", "Slender upright brass mast", "cylinder", [0, 0.85, -0.05], [0.028, 1.5, 0.028], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("boom", "Cantilevered brass arm", "cylinder", [0, 1.58, 0.14], [0.024, 0.42, 0.024], "metal", t.metal.color, t.metal.rough, t.metal.metal, [Math.PI / 2, 0, 0]),
    part("shade", "Warm pleated linen shade", "cone", [0, 1.48, 0.32], [0.46, 0.28, 0.46], "fabric", t.glassTint, 0.85),
    part("bulb", "Frosted opal diffuser", "sphere", [0, 1.42, 0.32], [0.12, 0.12, 0.12], "glass", "#FFF5DF", 0.2),
  ];
  return {
    name: `${t.prefix} Cantilever Reading Floor Lamp`,
    category: "floor-lamp",
    anchor: "floor",
    dimsM: { w: 0.46, d: 0.72, h: 1.66 },
    shortDesc: `Weighted ${t.stone.label.toLowerCase()} cylinder anchored to a ${t.metal.label.toLowerCase()} boom and diffused linen shade.`,
    previewHex: t.metal.color,
    tags: ["floor lamp", "reading lamp", "standing lamp", "lighting", "arc lamp", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 0.46, d: 0.72, h: 1.66 },
      category: "floor-lamp",
      anchor: "floor",
    },
  };
}

function buildOrbChandelier(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("canopy", "Ceiling rosette canopy", "cylinder", [0, 0.62, 0], [0.16, 0.04, 0.16], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("rod", "Architectural drop rod", "cylinder", [0, 0.36, 0], [0.024, 0.5, 0.024], "metal", t.metal.color, t.metal.rough, t.metal.metal),
    part("ring", "Hand-finished brass halo ring", "torus", [0, 0.12, 0], [0.76, 0.04, 0.04], "metal", t.metal.color, t.metal.rough, t.metal.metal, [Math.PI / 2, 0, 0]),
    part("globe_n", "Opal glass luminaire", "sphere", [0, 0.12, -0.36], [0.14, 0.14, 0.14], "glass", t.glassTint, 0.18),
    part("globe_s", "Opal glass luminaire", "sphere", [0, 0.12, 0.36], [0.14, 0.14, 0.14], "glass", t.glassTint, 0.18),
    part("globe_e", "Opal glass luminaire", "sphere", [0.36, 0.12, 0], [0.14, 0.14, 0.14], "glass", t.glassTint, 0.18),
    part("globe_w", "Opal glass luminaire", "sphere", [-0.36, 0.12, 0], [0.14, 0.14, 0.14], "glass", t.glassTint, 0.18),
  ];
  return {
    name: `${t.prefix} Opal Orbit Ring Chandelier`,
    category: "chandelier",
    anchor: "ceiling",
    dimsM: { w: 0.84, d: 0.84, h: 0.66 },
    shortDesc: `Suspended ${t.metal.label.toLowerCase()} orbit ring fitted with four blown opal glass diffusers for warm evening ambient glow.`,
    previewHex: t.metal.color,
    tags: ["chandelier", "pendant", "ceiling light", "lighting", "fixture", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 0.84, d: 0.84, h: 0.66 },
      category: "chandelier",
      anchor: "ceiling",
    },
  };
}

function buildOliveOrFicusPlanter(t: ThemePaletteSpec): Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel"> {
  const parts: ParametricPart[] = [
    part("pot_base", "Hand-thrown stone vessel", "cylinder", [0, 0.21, 0], [0.36, 0.42, 0.36], "stone", t.stone.color, 0.45),
    part("pot_rim", "Sculpted stoneware collar", "torus", [0, 0.41, 0], [0.36, 0.04, 0.04], "stone", t.stone.color, 0.42, 0.02, [Math.PI / 2, 0, 0]),
    part("soil", "Organic dark bark mulch", "cylinder", [0, 0.4, 0], [0.31, 0.03, 0.31], "wood", "#3D2E25", 0.94),
    part("trunk_a", "Gnarled botanical stem", "cylinder", [-0.03, 0.72, 0], [0.045, 0.68, 0.045], "wood", "#614836", 0.86, 0.01, [0, 0, 0.08]),
    part("trunk_b", "Secondary branch", "cylinder", [0.04, 0.92, 0.02], [0.032, 0.46, 0.032], "wood", "#614836", 0.86, 0.01, [0.1, 0, -0.18]),
    part("canopy_1", "Dense foliage crown", "sphere", [-0.14, 1.15, -0.05], [0.42, 0.34, 0.4], "fabric", "#4E6346", 0.9),
    part("canopy_2", "Dense foliage crown", "sphere", [0.15, 1.24, 0.06], [0.46, 0.38, 0.42], "fabric", "#5C7352", 0.9),
    part("canopy_3", "Upper botanical crown", "sphere", [0, 1.38, -0.02], [0.38, 0.32, 0.38], "fabric", "#6A825E", 0.9),
  ];
  return {
    name: `${t.prefix} Sculptural Olive & Stone Planter`,
    category: "plant" satisfies CatalogCategory,
    anchor: "floor",
    dimsM: { w: 0.68, d: 0.68, h: 1.56 },
    shortDesc: `Hand-thrown ${t.stone.label.toLowerCase()} architectural planter crowned with a multi-tier indoor olive canopy.`,
    previewHex: "#5C7352",
    tags: ["plant", "olive tree", "fiddle leaf", "greenery", "planter", "pot", ...t.keywords.split(" ")],
    parametricSpec: {
      parts,
      dimsM: { w: 0.68, d: 0.68, h: 1.56 },
      category: "plant",
      anchor: "floor",
    },
  };
}

const BUILDERS: readonly {
  slug: string;
  build: (t: ThemePaletteSpec) => Omit<VaultCatalogItem, "id" | "themeId" | "themeLabel">;
}[] = [
  { slug: "sofa-channel", build: buildSculptedSofa },
  { slug: "chair-swivel", build: buildClubArmchair },
  { slug: "ottoman-bench", build: buildOttomanFootrest },
  { slug: "coffee-drum", build: buildPlinthCoffeeTable },
  { slug: "credenza-hollow", build: buildHollowCredenza },
  { slug: "shelf-vitrine", build: buildHollowVitrineShelf },
  { slug: "desk-atelier", build: buildWritingDesk },
  { slug: "dining-pedestal", build: buildSculpturalDiningTable },
  { slug: "bed-sanctuary", build: buildTailoredPlatformBed },
  { slug: "nightstand-niche", build: buildHollowNightstand },
  { slug: "lamp-cantilever", build: buildCantileverFloorLamp },
  { slug: "chandelier-orbit", build: buildOrbChandelier },
  { slug: "planter-olive", build: buildOliveOrFicusPlanter },
];

/**
 * Generates 130 bespoke, multi-part realistic furniture, lighting, and decor pieces
 * (13 distinct silhouettes × 10 Auréve themes) stored strictly in SQLite on the server.
 */
export function buildCatalogueVaultSeedItems(): VaultCatalogItem[] {
  const items: VaultCatalogItem[] = [];
  for (const palette of THEME_PALETTES) {
    for (const entry of BUILDERS) {
      const built = entry.build(palette);
      items.push({
        id: `vault_${palette.themeId}_${entry.slug}`,
        themeId: palette.themeId,
        themeLabel: palette.themeLabel,
        ...built,
      });
    }
  }
  return items;
}
