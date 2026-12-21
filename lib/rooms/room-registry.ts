import type { DesignState, LightingPreset, RoomPack } from "@/lib/configurator/schema";
import { BEDROOM_01_ROOM_PACK } from "@/lib/rooms/bedroom-01";
import { DINING_01_ROOM_PACK } from "@/lib/rooms/dining-01";
import { KITCHEN_01_ROOM_PACK } from "@/lib/rooms/kitchen-01";
import { LIVING_01_ROOM_PACK } from "@/lib/rooms/living-01";

export type RoomId = "living-01" | "kitchen-01" | "bedroom-01" | "dining-01";

export type RoomTab = {
  id: RoomId;
  label: string;
  shortLabel: string;
  dimensionsLabel: string;
  pack: RoomPack;
};

export type FinishSwatch = {
  name: string;
  hex: string;
};

export type SlotStyleOption = {
  itemId: string;
  label: string;
  description: string;
  defaultTint: string;
};

export type SurfaceMaterialOption = {
  materialId: string;
  label: string;
  swatches: FinishSwatch[];
};

export const ROOM_TABS: RoomTab[] = [
  {
    id: "living-01",
    label: "Living Room",
    shortLabel: "Living",
    dimensionsLabel: "5.4 × 4.2 m",
    pack: LIVING_01_ROOM_PACK,
  },
  {
    id: "kitchen-01",
    label: "Kitchen",
    shortLabel: "Kitchen",
    dimensionsLabel: "4.6 × 3.8 m",
    pack: KITCHEN_01_ROOM_PACK,
  },
  {
    id: "bedroom-01",
    label: "Single Bedroom",
    shortLabel: "Bedroom",
    dimensionsLabel: "4.2 × 3.6 m",
    pack: BEDROOM_01_ROOM_PACK,
  },
  {
    id: "dining-01",
    label: "Dining Studio",
    shortLabel: "Dining",
    dimensionsLabel: "5.6 × 4.4 m",
    pack: DINING_01_ROOM_PACK,
  },
];

const ROOM_PACK_BY_ID: Record<RoomId, RoomPack> = {
  "living-01": LIVING_01_ROOM_PACK,
  "kitchen-01": KITCHEN_01_ROOM_PACK,
  "bedroom-01": BEDROOM_01_ROOM_PACK,
  "dining-01": DINING_01_ROOM_PACK,
};

export function getRoomPack(roomId: string): RoomPack {
  if (roomId in ROOM_PACK_BY_ID) {
    return ROOM_PACK_BY_ID[roomId as RoomId];
  }
  return LIVING_01_ROOM_PACK;
}

/**
 * Curated upholstery, timber, stone, and metal swatches for customising any selected slot.
 */
export const FINISH_SWATCHES: FinishSwatch[] = [
  { name: "Warm Ivory", hex: "#EDE6DA" },
  { name: "Oatmeal Bouclé", hex: "#DDD3C2" },
  { name: "Sandstone Linen", hex: "#C8B8A2" },
  { name: "Warm Taupe", hex: "#9E8D7B" },
  { name: "Terracotta Clay", hex: "#9C5B42" },
  { name: "Olive Moss", hex: "#6B7455" },
  { name: "Deep Burgundy", hex: "#5C1B2C" },
  { name: "Midnight Ink", hex: "#232B3A" },
  { name: "Natural White Oak", hex: "#C2A178" },
  { name: "Smoked Walnut", hex: "#5A4030" },
  { name: "Ebonised Ash", hex: "#2A2624" },
  { name: "Honed Travertine", hex: "#D6CBB8" },
  { name: "Calacatta Stone", hex: "#EAE5DD" },
  { name: "Nero Marquina", hex: "#262524" },
  { name: "Brushed Brass", hex: "#B89352" },
  { name: "Aged Bronze", hex: "#5B4A3C" },
];

/**
 * Surface material options for walls, feature walls, flooring, ceiling, and skirting.
 */
export const SURFACE_MATERIAL_OPTIONS: Record<string, SurfaceMaterialOption[]> = {
  wall_main: [
    {
      materialId: "mat_097",
      label: "Matte Plaster",
      swatches: [
        { name: "Alabaster", hex: "#F4EEE3" },
        { name: "Warm Chalk", hex: "#EFE8DC" },
        { name: "Soft Putty", hex: "#E2D7C7" },
        { name: "Pale Clay", hex: "#D8C6B4" },
        { name: "Mist Stone", hex: "#DCE0DF" },
      ],
    },
    {
      materialId: "mat_limewash",
      label: "Mineral Limewash",
      swatches: [
        { name: "Parchment", hex: "#EFE7D8" },
        { name: "Oat Husk", hex: "#DFD3BF" },
        { name: "Warm Greige", hex: "#C9BFB0" },
        { name: "Sage Mist", hex: "#C7CCBE" },
        { name: "Dusk Rose", hex: "#D9C4BE" },
      ],
    },
    {
      materialId: "mat_linen_wall",
      label: "Woven Linen Wallcovering",
      swatches: [
        { name: "Raw Flax", hex: "#E9DFCF" },
        { name: "Fawn Weave", hex: "#D5C6B0" },
        { name: "Silt Grey", hex: "#BDB5A8" },
        { name: "Deep Umber", hex: "#5C4E45" },
      ],
    },
  ],
  wall_feature: [
    {
      materialId: "mat_travertine",
      label: "Honed Travertine",
      swatches: [
        { name: "Roman Cream", hex: "#E4D8C5" },
        { name: "Sandstone Vein", hex: "#D2C2AA" },
        { name: "Silver Travertine", hex: "#B9B2A6" },
      ],
    },
    {
      materialId: "mat_fluted_oak",
      label: "Fluted Warm Oak",
      swatches: [
        { name: "Natural Oak", hex: "#C2A178" },
        { name: "Honey Oak", hex: "#A88255" },
        { name: "Smoked Walnut", hex: "#5E4332" },
        { name: "Charred Timber", hex: "#2E2926" },
      ],
    },
    {
      materialId: "mat_venetian",
      label: "Venetian Plaster",
      swatches: [
        { name: "Warm Limestone", hex: "#E6D8BF" },
        { name: "Sienna Wash", hex: "#B77B5B" },
        { name: "Auréve Burgundy", hex: "#58222D" },
        { name: "Deep Charcoal", hex: "#2C2B2D" },
      ],
    },
    {
      materialId: "mat_honed_marble",
      label: "Honed Marble",
      swatches: [
        { name: "Nero Marquina", hex: "#1B1A1D" },
        { name: "Calacatta Ivory", hex: "#ECE7DF" },
        { name: "Pietra Grey", hex: "#6A6763" },
      ],
    },
    {
      materialId: "mat_097",
      label: "Accent Matte Paint",
      swatches: [
        { name: "Champagne Sand", hex: "#E6D8BF" },
        { name: "Olive Leaf", hex: "#6B7455" },
        { name: "Oxblood Velvet", hex: "#4A0E1E" },
        { name: "Night Indigo", hex: "#1F2A3C" },
      ],
    },
  ],
  floor: [
    {
      materialId: "mat_001",
      label: "Herringbone Oak",
      swatches: [
        { name: "Natural Oak", hex: "#C4A47A" },
        { name: "Brushed Sand Oak", hex: "#B6966E" },
        { name: "Warm Walnut", hex: "#76543B" },
        { name: "Smoked Espresso", hex: "#4B382C" },
      ],
    },
    {
      materialId: "mat_honed_marble",
      label: "Honed Marble",
      swatches: [
        { name: "Calacatta Ivory", hex: "#ECE7DF" },
        { name: "Crema Marfil", hex: "#DFD3BF" },
        { name: "Pietra Grey", hex: "#6A6763" },
      ],
    },
    {
      materialId: "mat_terrazzo",
      label: "Warm Terrazzo",
      swatches: [
        { name: "Chalk Aggregate", hex: "#E4DDD2" },
        { name: "Sand & Ochre", hex: "#D1C1AB" },
        { name: "Charcoal Quartz", hex: "#4D4A47" },
      ],
    },
    {
      materialId: "mat_smoked_ash",
      label: "Wide-Plank Timber",
      swatches: [
        { name: "Pale Ash", hex: "#CDB89B" },
        { name: "Toasted Teak", hex: "#8B6342" },
        { name: "Ebonised Oak", hex: "#352D28" },
      ],
    },
  ],
  ceiling: [
    {
      materialId: "mat_ceiling_plain",
      label: "Plain matte plaster",
      swatches: [
        { name: "Soft Ivory", hex: "#FAF7F2" },
        { name: "Warm White", hex: "#F4EFE6" },
        { name: "Pale Putty", hex: "#E7DFD2" },
      ],
    },
    {
      materialId: "mat_ceiling_tray_cove",
      label: "POP tray + cove LED",
      swatches: [
        { name: "Soft Ivory", hex: "#FAF7F2" },
        { name: "Warm Chalk", hex: "#F3ECE0" },
        { name: "Sandstone Soffit", hex: "#E6DDD0" },
      ],
    },
    {
      materialId: "mat_ceiling_limewash",
      label: "Warm Limewash",
      swatches: [
        { name: "Chalk Cloud", hex: "#F5F0E7" },
        { name: "Soft Sand", hex: "#E8DFCE" },
      ],
    },
    {
      materialId: "mat_ceiling_timber",
      label: "Timber-Trimmed Coffer",
      swatches: [
        { name: "Ivory & Oak", hex: "#EFE8DC" },
        { name: "Linen & Walnut", hex: "#DFD4C4" },
      ],
    },
  ],
  skirting: [
    {
      materialId: "mat_097",
      label: "Satin Painted Timber",
      swatches: [
        { name: "Warm Ivory", hex: "#F4EEE3" },
        { name: "Putty Trim", hex: "#DFD4C4" },
        { name: "Deep Charcoal", hex: "#2E2B2A" },
      ],
    },
    {
      materialId: "mat_001",
      label: "Natural Timber Trim",
      swatches: [
        { name: "Natural Oak", hex: "#C4A47A" },
        { name: "Smoked Walnut", hex: "#5E4332" },
      ],
    },
  ],
};

/**
 * Three distinct luxury interior style options for every slot across all four rooms.
 */
export const ROOM_SLOT_CATALOG: Record<string, SlotStyleOption[]> = {
  // --- Living Room (living-01) ---
  sofa_main: [
    {
      itemId: "itm_0002",
      label: "Curved Bouclé Sofa",
      description: "Low-slung sculptural silhouette upholstered in tactile ivory bouclé.",
      defaultTint: "#EDE6DA",
    },
    {
      itemId: "itm_sofa_modular",
      label: "Modular L-Sectional",
      description: "Generous deep-seated sectional tailored for relaxed family lounging.",
      defaultTint: "#D5C8B8",
    },
    {
      itemId: "itm_sofa_velvet",
      label: "Channel-Tufted Velvet Sofa",
      description: "Tailored vertical fluting in plush velvet with a recessed brass plinth.",
      defaultTint: "#5C1B2C",
    },
  ],
  chair_a: [
    {
      itemId: "itm_chair_a_swivel",
      label: "Sculpted Barrel Swivel",
      description: "Rounded lounge chair with a concealed swivel base and soft linen weave.",
      defaultTint: "#DDD3C2",
    },
    {
      itemId: "itm_chair_a_sling",
      label: "Timber & Saddle Armchair",
      description: "Exposed oak frame paired with supple saddle-stitched upholstery.",
      defaultTint: "#9C5B42",
    },
    {
      itemId: "itm_chair_a_wing",
      label: "Low Wing Lounge Chair",
      description: "Architectural winged profile upholstered in brushed mohair.",
      defaultTint: "#6B7455",
    },
  ],
  chair_b: [
    {
      itemId: "itm_chair_b_boucle",
      label: "Curved Accent Chair",
      description: "Compact curved back chair that balances the primary seating group.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_chair_b_cane",
      label: "Woven Cane Lounge Chair",
      description: "Hand-woven cane panels framed in warm smoked walnut.",
      defaultTint: "#8B6947",
    },
    {
      itemId: "itm_chair_b_velvet",
      label: "Pleated Velvet Occasional Chair",
      description: "Softly pleated backrest resting on slender aged-bronze legs.",
      defaultTint: "#4A0E1E",
    },
  ],
  footrest: [
    {
      itemId: "itm_footrest_pouf",
      label: "Pleated Bouclé Pouf",
      description: "Soft cylindrical ottoman with subtle radial seam detailing.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_footrest_leather",
      label: "Stitched Saddle Ottoman",
      description: "Structured square footrest finished in warm cognac leather.",
      defaultTint: "#8D5538",
    },
    {
      itemId: "itm_footrest_plinth",
      label: "Brass-Plinth Velvet Ottoman",
      description: "Deep cushioned ottoman anchored by a brushed brass shadow base.",
      defaultTint: "#5C1B2C",
    },
  ],
  coffee_table: [
    {
      itemId: "itm_0042",
      label: "Honed Travertine Plinth Table",
      description: "Monolithic travertine low table with softly eased architectural edges.",
      defaultTint: "#D6CBB8",
    },
    {
      itemId: "itm_coffee_walnut",
      label: "Fluted Walnut Drum Table",
      description: "Round solid-walnut coffee table with vertical reeded cladding.",
      defaultTint: "#5A4030",
    },
    {
      itemId: "itm_coffee_nesting",
      label: "Marble & Bronze Nesting Duo",
      description: "Paired stone-top tables on slender aged-bronze frames.",
      defaultTint: "#EAE5DD",
    },
  ],
  side_a: [
    {
      itemId: "itm_side_travertine",
      label: "Turned Stone Pedestal",
      description: "Solid travertine side table with a sculpted hourglass profile.",
      defaultTint: "#D6CBB8",
    },
    {
      itemId: "itm_side_oak",
      label: "Timber C-Table",
      description: "Cantilevered oak side table designed to slip beside the sofa arm.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_side_brass",
      label: "Cast Brass Drum Table",
      description: "Hand-patinated metal side table with a subtle hammered surface.",
      defaultTint: "#B89352",
    },
  ],
  console: [
    {
      itemId: "itm_console_oak",
      label: "Minimalist Timber Console",
      description: "Slender solid-oak entry console with mitred waterfall legs.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_console_stone",
      label: "Travertine Bridge Console",
      description: "Architectural stone slab console with recessed shadow joints.",
      defaultTint: "#D6CBB8",
    },
    {
      itemId: "itm_console_lacquer",
      label: "Fluted Lacquer Console",
      description: "Satin-lacquered console accented with brushed brass pulls.",
      defaultTint: "#3B262B",
    },
  ],
  media_unit: [
    {
      itemId: "itm_media_fluted",
      label: "Fluted Walnut Media Console",
      description: "Low horizontal credenza with reeded doors and concealed cable routing.",
      defaultTint: "#5A4030",
    },
    {
      itemId: "itm_media_floating",
      label: "Floating Stone & Oak Unit",
      description: "Wall-hung minimalist cabinet topped with a honed stone slab.",
      defaultTint: "#D6CBB8",
    },
    {
      itemId: "itm_media_ebony",
      label: "Ebonised Ash & Brass Console",
      description: "Dark-stained ash cabinetry framed with fine brushed brass inlays.",
      defaultTint: "#2A2624",
    },
  ],
  tv: [
    {
      itemId: "itm_tv_frame",
      label: "Gallery Frame Display",
      description: "Flush wall-mounted screen bordered by a slim oak gallery bezel.",
      defaultTint: "#262524",
    },
    {
      itemId: "itm_tv_slim",
      label: "Ultra-Slim Architectural Screen",
      description: "Zero-gap matte display calibrated for low-glare daylight viewing.",
      defaultTint: "#1E1E20",
    },
    {
      itemId: "itm_tv_easel",
      label: "Studio Stand Display",
      description: "Minimalist freestanding display on a dark bronze studio stand.",
      defaultTint: "#35312E",
    },
  ],
  soundbar: [
    {
      itemId: "itm_soundbar_fabric",
      label: "Woven Acoustic Soundbar",
      description: "Low-profile acoustic bar wrapped in warm neutral grille cloth.",
      defaultTint: "#C8B8A2",
    },
    {
      itemId: "itm_soundbar_matte",
      label: "Matte Charcoal Soundbar",
      description: "Discreet anodised aluminium soundbar aligned beneath the display.",
      defaultTint: "#2A2624",
    },
    {
      itemId: "itm_soundbar_oak",
      label: "Slatted Oak Soundbar",
      description: "Acoustic enclosure fronted with fine vertical timber slats.",
      defaultTint: "#B69368",
    },
  ],
  bookshelf: [
    {
      itemId: "itm_bookshelf_arch",
      label: "Arched Alcove Bookcase",
      description: "Tall plaster-toned bookcase with soft arched crown detailing.",
      defaultTint: "#E7DFD2",
    },
    {
      itemId: "itm_bookshelf_walnut",
      label: "Open Walnut Library Unit",
      description: "Asymmetric walnut shelving with integrated brushed-brass uprights.",
      defaultTint: "#5A4030",
    },
    {
      itemId: "itm_bookshelf_bronze",
      label: "Bronze & Stone Étagère",
      description: "Slender aged-bronze frame holding honed limestone shelves.",
      defaultTint: "#5B4A3C",
    },
  ],
  shelf_a: [
    {
      itemId: "itm_shelf_oak",
      label: "Floating White Oak Ledge",
      description: "Thick solid-oak wall shelf with concealed steel brackets.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_shelf_stone",
      label: "Honed Limestone Ledge",
      description: "Sculpted stone picture ledge with a subtle lip for framed pieces.",
      defaultTint: "#D6CBB8",
    },
    {
      itemId: "itm_shelf_bronze",
      label: "Folded Bronze Wall Shelf",
      description: "Minimalist folded metal shelf in a warm satin bronze finish.",
      defaultTint: "#5B4A3C",
    },
  ],
  ac: [
    {
      itemId: "itm_ac_matte",
      label: "Matte Chalk Split Unit",
      description: "Soft-curved indoor unit finished in matte plaster white to blend in.",
      defaultTint: "#F2EDE4",
    },
    {
      itemId: "itm_ac_linear",
      label: "Concealed Linear Diffuser",
      description: "Recessed architectural slot grille aligned with the ceiling line.",
      defaultTint: "#FAF7F2",
    },
    {
      itemId: "itm_ac_slate",
      label: "Brushed Slate Split Unit",
      description: "Low-glare charcoal unit suited to darker feature walls.",
      defaultTint: "#383636",
    },
  ],
  pendant: [
    {
      itemId: "itm_0345",
      label: "Alabaster Tiered Pendant",
      description: "Translucent carved alabaster rings suspended on fine brass rods.",
      defaultTint: "#EFE7D8",
    },
    {
      itemId: "itm_pendant_linen",
      label: "Sculpted Linen Lantern",
      description: "Oversized organic linen shade casting a calm diffused glow.",
      defaultTint: "#E5D8C3",
    },
    {
      itemId: "itm_pendant_brass",
      label: "Linear Brass & Opal Glass",
      description: "Architectural brushed-brass bar paired with mouth-blown opal globes.",
      defaultTint: "#B89352",
    },
  ],
  downlights: [
    {
      itemId: "itm_downlights_trimless",
      label: "Trimless Plaster-In Spots",
      description: "Deep-recessed warm-dimming downlights with zero visible flange.",
      defaultTint: "#FAF7F2",
    },
    {
      itemId: "itm_downlights_brass",
      label: "Brushed Brass Baffle Spots",
      description: "Recessed architectural downlights with warm metallic inner baffles.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_downlights_bronze",
      label: "Dark Bronze Pin-Spots",
      description: "Low-glare dark-baffle spotlights focused on artwork and seating.",
      defaultTint: "#3E342C",
    },
  ],
  cove: [
    {
      itemId: "itm_cove_warm",
      label: "Warm 2700K Perimeter Cove",
      description: "Continuous indirect ceiling wash for soft evening ambience.",
      defaultTint: "#FFE2B6",
    },
    {
      itemId: "itm_cove_amber",
      label: "Candlelight 2200K Cove",
      description: "Deep golden indirect glow suited to intimate night-time hosting.",
      defaultTint: "#FFCA80",
    },
    {
      itemId: "itm_cove_crisp",
      label: "Soft Daylight 3000K Cove",
      description: "Clean architectural wash highlighting ceiling geometry.",
      defaultTint: "#FFF1DC",
    },
  ],
  lamp_table: [
    {
      itemId: "itm_lampt_ceramic",
      label: "Hand-Thrown Ceramic Lamp",
      description: "Textured stoneware base paired with a tailored natural linen drum.",
      defaultTint: "#D9CFC0",
    },
    {
      itemId: "itm_lampt_alabaster",
      label: "Carved Alabaster Table Lamp",
      description: "Warm veined stone column that illuminates softly from within.",
      defaultTint: "#EFE7D8",
    },
    {
      itemId: "itm_lampt_brass",
      label: "Pleated Silk & Brass Lamp",
      description: "Slender antique-brass stem topped with a softly pleated silk shade.",
      defaultTint: "#B89352",
    },
  ],
  lamp_floor: [
    {
      itemId: "itm_0362",
      label: "Arched Brass Floor Lamp",
      description: "Graceful sweeping brass arm anchored by a honed marble counterweight.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_lampf_column",
      label: "Paper & Oak Lantern Column",
      description: "Tall diffused washi-inspired column framed in natural oak ribs.",
      defaultTint: "#EDE5D6",
    },
    {
      itemId: "itm_lampf_bronze",
      label: "Dual-Shade Bronze Reading Lamp",
      description: "Articulated dark-bronze floor lamp with warm directional linen shades.",
      defaultTint: "#5B4A3C",
    },
  ],
  curtain_sheer: [
    {
      itemId: "itm_0385",
      label: "Ripple-Fold Voile Sheer",
      description: "Floor-to-ceiling weighted voile softening bright Abuja daylight.",
      defaultTint: "#F7F3EC",
    },
    {
      itemId: "itm_sheer_linen",
      label: "Open-Weave Flax Sheer",
      description: "Organic slubbed linen sheer with a tactile sunlit translucency.",
      defaultTint: "#EAE0D0",
    },
    {
      itemId: "itm_sheer_champagne",
      label: "Champagne Silk-Blend Sheer",
      description: "Luminous pale-champagne sheer that catches golden-hour warmth.",
      defaultTint: "#E6D8C2",
    },
  ],
  curtain_drape: [
    {
      itemId: "itm_0387",
      label: "Heavy Tailored Linen Drapes",
      description: "Pinch-pleated natural linen panels lined for soft acoustic calm.",
      defaultTint: "#D6C8B4",
    },
    {
      itemId: "itm_drape_velvet",
      label: "Plush Velvet Full-Drop Drapes",
      description: "Rich weighted cotton-velvet curtains with generous floor break.",
      defaultTint: "#58222D",
    },
    {
      itemId: "itm_drape_boucle",
      label: "Textured Wool-Blend Drapes",
      description: "Substantial woven drapery in a calm architectural stone tone.",
      defaultTint: "#9E8D7B",
    },
  ],
  curtain_rod: [
    {
      itemId: "itm_rod_recessed",
      label: "Concealed Ceiling Track",
      description: "Shadow-gap ceiling channel for seamless floating drapery.",
      defaultTint: "#FAF7F2",
    },
    {
      itemId: "itm_rod_brass",
      label: "Brushed Brass Finial Pole",
      description: "Slender solid-look brass rod with minimalist cylindrical finials.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_rod_bronze",
      label: "Aged Bronze Architectural Rod",
      description: "Deep bronze pole paired with discreet matching rings.",
      defaultTint: "#5B4A3C",
    },
  ],
  rug: [
    {
      itemId: "itm_0415",
      label: "Hand-Knotted Wool & Silk Rug",
      description: "Subtle tonal sheen with a plush low pile in warm ivory tones.",
      defaultTint: "#E4D9C8",
    },
    {
      itemId: "itm_rug_jute",
      label: "Woven Wool & Jute Flatweave",
      description: "Organic herringbone texture bringing grounded Japandi warmth.",
      defaultTint: "#C9B79C",
    },
    {
      itemId: "itm_rug_relief",
      label: "Sculpted Abstract Relief Rug",
      description: "Carved high-low wool pile in understated architectural geometry.",
      defaultTint: "#D2C4B4",
    },
  ],
  art_main: [
    {
      itemId: "itm_art_plaster",
      label: "Textured Plaster Relief Canvas",
      description: "Monochromatic hand-trowelled relief framed in pale natural oak.",
      defaultTint: "#E6DDD0",
    },
    {
      itemId: "itm_art_ochre",
      label: "Warm Earth Abstract Study",
      description: "Layered ochre, umber, and charcoal brushwork on raw linen.",
      defaultTint: "#A66B4C",
    },
    {
      itemId: "itm_art_botanical",
      label: "Minimalist Ink & Paper Study",
      description: "Large-scale calm ink composition float-mounted under museum glass.",
      defaultTint: "#3B3734",
    },
  ],
  gallery: [
    {
      itemId: "itm_gallery_grid",
      label: "Symmetrical Six-Frame Grid",
      description: "Uniform oak frames displaying cohesive tonal architectural studies.",
      defaultTint: "#D9CFC0",
    },
    {
      itemId: "itm_gallery_salon",
      label: "Curated Collector Grouping",
      description: "Balanced mix of framed sketches and textile pieces in walnut and brass.",
      defaultTint: "#7A5B44",
    },
    {
      itemId: "itm_gallery_diptych",
      label: "Oversized Tonal Diptych",
      description: "Paired tall vertical canvases creating a serene gallery rhythm.",
      defaultTint: "#C8B8A2",
    },
  ],
  clock: [
    {
      itemId: "itm_clock_brass",
      label: "Minimalist Brass Ring Clock",
      description: "Open-face brushed brass wall timepiece with slender hands.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_clock_stone",
      label: "Honed Marble Disc Clock",
      description: "Silent-sweep solid stone dial with recessed metallic markers.",
      defaultTint: "#E6DFD4",
    },
    {
      itemId: "itm_clock_walnut",
      label: "Turned Walnut Wall Clock",
      description: "Warm timber face with understated brass centre hands.",
      defaultTint: "#5A4030",
    },
  ],
  mirror: [
    {
      itemId: "itm_mirror_arch",
      label: "Arched Brass Wall Mirror",
      description: "Refined arched silhouette echoing Auréve architectural curves.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_mirror_organic",
      label: "Asymmetric Organic Mirror",
      description: "Soft pebble-form frameless mirror with a subtle bevelled edge.",
      defaultTint: "#DDD6CC",
    },
    {
      itemId: "itm_mirror_walnut",
      label: "Deep-Frame Walnut Mirror",
      description: "Circular mirror set within a generous sculpted walnut collar.",
      defaultTint: "#5A4030",
    },
  ],
  decor_coffee: [
    {
      itemId: "itm_decor_tray",
      label: "Travertine Tray & Art Books",
      description: "Stacked linen-bound monographs anchored by a carved stone vessel.",
      defaultTint: "#D6CBB8",
    },
    {
      itemId: "itm_decor_terracotta",
      label: "Sculpted Terracotta Vessels",
      description: "Trio of matte clay vessels with quiet hand-finished contours.",
      defaultTint: "#9C5B42",
    },
    {
      itemId: "itm_decor_bronze",
      label: "Cast Bronze Object & Bowl",
      description: "Low sculptural metal bowl paired with a dark stone candle holder.",
      defaultTint: "#5B4A3C",
    },
  ],
  vase_floor: [
    {
      itemId: "itm_vase_stoneware",
      label: "Tall Hand-Built Stoneware Vase",
      description: "Generous matte stoneware amphora styled with dried branches.",
      defaultTint: "#D4C8B8",
    },
    {
      itemId: "itm_vase_terracotta",
      label: "Ribbed Terracotta Floor Vessel",
      description: "Warm earthy clay vessel adding vertical texture to the corner.",
      defaultTint: "#9C5B42",
    },
    {
      itemId: "itm_vase_smoked",
      label: "Smoked Glass & Bronze Vessel",
      description: "Hand-blown smoked amber glass resting on a low bronze ring.",
      defaultTint: "#5A4535",
    },
  ],
  plant_a: [
    {
      itemId: "itm_plant_olive",
      label: "Sculpted Olive Tree in Limestone",
      description: "Airy silvery-green canopy potted in a matte honed limestone planter.",
      defaultTint: "#6B7455",
    },
    {
      itemId: "itm_plant_ficus",
      label: "Fiddle-Leaf Fig in Woven Basket",
      description: "Lush architectural foliage grounded in a natural hand-woven planter.",
      defaultTint: "#4E6342",
    },
    {
      itemId: "itm_plant_strelitzia",
      label: "Bird of Paradise in Terracotta",
      description: "Broad tropical leaves potted in a generous aged terracotta urn.",
      defaultTint: "#3F5A3D",
    },
  ],
  scent: [
    {
      itemId: "itm_scent_reed",
      label: "Smoked Glass Reed Diffuser",
      description: "Apothecary-inspired vessel with dark rattan reeds on a stone coaster.",
      defaultTint: "#4D3D34",
    },
    {
      itemId: "itm_scent_candle",
      label: "Marble Vessel Pillar Candle",
      description: "Refillable honed-stone vessel with warm cedar and fig notes.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_scent_incense",
      label: "Cast Brass Incense Dish",
      description: "Minimalist sculptural brass dish for calm evening rituals.",
      defaultTint: "#B89352",
    },
  ],
  frames: [
    {
      itemId: "itm_frames_brass",
      label: "Fine Brass Gallery Frames",
      description: "Paired tabletop frames with wide archival ivory mounts.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_frames_walnut",
      label: "Bevelled Walnut Frames",
      description: "Warm timber frames tailored for family portraits and travel prints.",
      defaultTint: "#5A4030",
    },
    {
      itemId: "itm_frames_linen",
      label: "Linen-Wrapped Portrait Frames",
      description: "Soft woven oatmeal borders suited to serene neutral surfaces.",
      defaultTint: "#DDD3C2",
    },
  ],
  cushions_sofa: [
    {
      itemId: "itm_cushions_linen",
      label: "Washed Linen Cushion Trio",
      description: "Generous feather-filled cushions in tonal oatmeal, sand, and stone.",
      defaultTint: "#DDD3C2",
    },
    {
      itemId: "itm_cushions_velvet",
      label: "Burgundy & Ochre Velvet Set",
      description: "Plush contrast cushions with tailored knife-edge piping.",
      defaultTint: "#5C1B2C",
    },
    {
      itemId: "itm_cushions_woven",
      label: "Textured Hand-Loomed Set",
      description: "Tactile woven textile cushions inspired by artisanal West African looms.",
      defaultTint: "#9C5B42",
    },
  ],
  throw_sofa: [
    {
      itemId: "itm_throw_cashmere",
      label: "Brushed Cashmere-Blend Throw",
      description: "Featherlight fringed throw draped cleanly over the sofa arm.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_throw_waffle",
      label: "Heavy Waffle-Weave Cotton Throw",
      description: "Relaxed organic texture in warm sandstone tones.",
      defaultTint: "#C8B8A2",
    },
    {
      itemId: "itm_throw_boucle",
      label: "Looped Wool Bouclé Throw",
      description: "Substantial tactile blanket adding warmth for evening lounging.",
      defaultTint: "#8A6F58",
    },
  ],
  door: [
    {
      itemId: "itm_door_oak",
      label: "Flush Vertical-Grain Oak Door",
      description: "Full-height natural oak leaf with concealed hinges and brass lever.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_door_panel",
      label: "Shadow-Gap Painted Panel Door",
      description: "Refined recessed moulding painted to harmonise with the wall.",
      defaultTint: "#EFE8DC",
    },
    {
      itemId: "itm_door_walnut",
      label: "Smoked Walnut & Bronze Door",
      description: "Rich dark timber door finished with a knurled aged-bronze handle.",
      defaultTint: "#5A4030",
    },
  ],
  window_frames: [
    {
      itemId: "itm_window_bronze",
      label: "Slim Anodised Bronze Frames",
      description: "Architectural dark-bronze mullions framing natural daylight.",
      defaultTint: "#3E342C",
    },
    {
      itemId: "itm_window_black",
      label: "Matte Charcoal Steel Frames",
      description: "Crisp gallery-style dark profiles with minimal sightlines.",
      defaultTint: "#252424",
    },
    {
      itemId: "itm_window_oak",
      label: "Warm Timber-Clad Frames",
      description: "Natural oak interior frames that soften the perimeter glazing.",
      defaultTint: "#B69368",
    },
  ],

  // --- Kitchen (kitchen-01) ---
  kitchen_island: [
    {
      itemId: "itm_k_island_marble",
      label: "Waterfall Marble Island",
      description: "Book-matched honed stone waterfall island with recessed toe-kick.",
      defaultTint: "#EAE5DD",
    },
    {
      itemId: "itm_k_island_fluted",
      label: "Fluted Oak Island",
      description: "Curved reeded oak base crowned with a warm travertine worktop.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_k_island_monolith",
      label: "Dark Stone Monolith",
      description: "Sculptural charcoal quartzite island with brushed brass inlay details.",
      defaultTint: "#2D2B2A",
    },
  ],
  bar_stools: [
    {
      itemId: "itm_k_stools_boucle",
      label: "Curved Bouclé Counter Stools",
      description: "Low-back upholstered stools resting on slender smoked-oak legs.",
      defaultTint: "#EDE6DA",
    },
    {
      itemId: "itm_k_stools_leather",
      label: "Saddle Leather & Bronze Stools",
      description: "Tailored cognac leather seats with integrated aged-bronze footrests.",
      defaultTint: "#8D5538",
    },
    {
      itemId: "itm_k_stools_walnut",
      label: "Sculpted Walnut Bar Stools",
      description: "Contoured solid-walnut seats with minimalist architectural spindles.",
      defaultTint: "#5A4030",
    },
  ],
  cabinetry_main: [
    {
      itemId: "itm_k_cab_oak",
      label: "Handleless Rift-Cut Oak",
      description: "Warm vertical-grain timber fronts with recessed shadow-channel pulls.",
      defaultTint: "#BFA07A",
    },
    {
      itemId: "itm_k_cab_putty",
      label: "Matte Putty Shaker Cabinetry",
      description: "Slim-profile framed doors paired with knurled brushed brass hardware.",
      defaultTint: "#DDD3C2",
    },
    {
      itemId: "itm_k_cab_espresso",
      label: "Smoked Espresso & Bronze",
      description: "Deep stained timber joinery with fluted glass upper display cabinets.",
      defaultTint: "#3E3028",
    },
  ],
  backsplash_wall: [
    {
      itemId: "itm_k_splash_slab",
      label: "Full-Height Calacatta Slab",
      description: "Seamless honed marble slab extending cleanly beneath upper cabinetry.",
      defaultTint: "#EAE5DD",
    },
    {
      itemId: "itm_k_splash_zellige",
      label: "Hand-Glazed Zellige Tile",
      description: "Subtle tonal ceramic tiles catching soft shimmer across the hob wall.",
      defaultTint: "#E2D7C7",
    },
    {
      itemId: "itm_k_splash_travertine",
      label: "Honed Travertine Backsplash",
      description: "Warm vein-cut limestone slab paired with a matching shallow ledge.",
      defaultTint: "#D6CBB8",
    },
  ],
  pendant_island: [
    {
      itemId: "itm_k_pend_linear",
      label: "Linear Brass & Alabaster Bar",
      description: "Sculptural suspended bar casting even warm task light along the island.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_k_pend_trio",
      label: "Opal Glass Globe Trio",
      description: "Three mouth-blown frosted glass pendants on fine aged-bronze drops.",
      defaultTint: "#F3EDE2",
    },
    {
      itemId: "itm_k_pend_ceramic",
      label: "Ribbed Ceramic Cone Trio",
      description: "Matte hand-finished stoneware shades lined in warm brushed brass.",
      defaultTint: "#D8CEBE",
    },
  ],
  range_hood: [
    {
      itemId: "itm_k_hood_plaster",
      label: "Sculpted Plaster Canopy",
      description: "Tapered limewash-finished hood integrated into the architectural wall.",
      defaultTint: "#EFE8DC",
    },
    {
      itemId: "itm_k_hood_brass",
      label: "Brushed Brass Chimney Hood",
      description: "Tailored warm metallic hood with discreet flush perimeter extraction.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_k_hood_concealed",
      label: "Concealed Joinery Canopy",
      description: "Integrated extractor clad seamlessly to match the main cabinetry.",
      defaultTint: "#5A4030",
    },
  ],
  counter_decor: [
    {
      itemId: "itm_k_decor_stone",
      label: "Marble Board & Olive Oil Trio",
      description: "Honed stone tray styled with stoneware cruets and a ceramic bowl.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_k_decor_timber",
      label: "Carved Walnut Boards & Mortar",
      description: "Layered solid-timber chopping boards with a heavy granite mortar.",
      defaultTint: "#6E4F3A",
    },
    {
      itemId: "itm_k_decor_brass",
      label: "Espresso Tray & Brass Cannisters",
      description: "Curated morning coffee station on a warm travertine plinth.",
      defaultTint: "#B89352",
    },
  ],
  runner_rug: [
    {
      itemId: "itm_k_runner_flatweave",
      label: "Woven Wool & Jute Kitchen Runner",
      description: "Low-profile herringbone runner softening the island preparation zone.",
      defaultTint: "#DDD2C1",
    },
    {
      itemId: "itm_k_runner_bordered",
      label: "Bordered Oatmeal Gallery Runner",
      description: "Tailored neutral flatweave framed with a subtle charcoal trim.",
      defaultTint: "#C8B8A2",
    },
    {
      itemId: "itm_k_runner_terracotta",
      label: "Warm Terracotta Kilim Runner",
      description: "Hand-loomed tonal runner bringing grounded earth tones to stone flooring.",
      defaultTint: "#9C5B42",
    },
  ],

  // --- Single Bedroom (bedroom-01) ---
  bed_main: [
    {
      itemId: "itm_b_bed_platform",
      label: "Upholstered Platform Bed",
      description: "Wide low-profile frame wrapped in soft oatmeal bouclé with winged sides.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_b_bed_canopy",
      label: "Fluted Timber Canopy Bed",
      description: "Architectural solid-oak four-poster silhouette with a reeded headboard.",
      defaultTint: "#BFA07A",
    },
    {
      itemId: "itm_b_bed_arch",
      label: "Sculpted Arch Headboard Bed",
      description: "Curved velvet-upholstered headboard accented by a fine brass perimeter.",
      defaultTint: "#5C1B2C",
    },
  ],
  bedding_set: [
    {
      itemId: "itm_b_bedding_linen",
      label: "Washed Belgian Linen Set",
      description: "Breathable stone-washed linen duvet layered with a textured waffle throw.",
      defaultTint: "#EFE8DC",
    },
    {
      itemId: "itm_b_bedding_sateen",
      label: "Ivory Sateen & Velvet Throw",
      description: "Crisp hotel-weight cotton sateen finished with a deep tailored runner.",
      defaultTint: "#FAF7F2",
    },
    {
      itemId: "itm_b_bedding_earth",
      label: "Oatmeal & Terracotta Layers",
      description: "Warm sand-toned percale paired with clay-hued lumbar cushions.",
      defaultTint: "#D4C2AE",
    },
  ],
  nightstands: [
    {
      itemId: "itm_b_night_fluted",
      label: "Fluted Oak Bedside Tables",
      description: "Curved timber nightstands topped with inset honed travertine.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_b_night_floating",
      label: "Floating Walnut Drawers",
      description: "Wall-mounted dark walnut pedestals keeping the floor line airy.",
      defaultTint: "#5A4030",
    },
    {
      itemId: "itm_b_night_stone",
      label: "Monolith Travertine Plinths",
      description: "Solid-look stone cubes with soft chamfered corners.",
      defaultTint: "#D6CBB8",
    },
  ],
  bedroom_rug: [
    {
      itemId: "itm_b_rug_plush",
      label: "High-Pile Ivory Wool Rug",
      description: "Cloud-soft hand-tufted wool rug framing the bed perimeter.",
      defaultTint: "#EDE6DA",
    },
    {
      itemId: "itm_b_rug_silk",
      label: "Tonal Bamboo-Silk Rug",
      description: "Subtle luminous sheen in warm champagne-taupe tones.",
      defaultTint: "#D6C9B8",
    },
    {
      itemId: "itm_b_rug_woven",
      label: "Striped Flatweave Wool Rug",
      description: "Calm linear weave bringing understated Japandi structure.",
      defaultTint: "#C8B8A2",
    },
  ],
  reading_chair: [
    {
      itemId: "itm_b_chair_boucle",
      label: "Cloud Bouclé Reading Chair",
      description: "Deep enveloping lounge chair tailored for quiet morning reading.",
      defaultTint: "#EDE6DA",
    },
    {
      itemId: "itm_b_chair_oak",
      label: "Sculpted Oak & Linen Chair",
      description: "Angled timber frame with relaxed button-free linen cushions.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_b_chair_velvet",
      label: "Channelled Velvet Lounge Chair",
      description: "Plush curved armchair in rich jewel-toned velvet on bronze legs.",
      defaultTint: "#5C1B2C",
    },
  ],
  wardrobe_main: [
    {
      itemId: "itm_b_ward_fluted",
      label: "Fluted Glass & Bronze Wardrobe",
      description: "Full-height reeded-glass doors framed in warm dark bronze with soft interior glow.",
      defaultTint: "#4E4239",
    },
    {
      itemId: "itm_b_ward_linen",
      label: "Linen-Inset Plaster Wardrobe",
      description: "Tall flush doors finished in woven oatmeal fabric with long brass pulls.",
      defaultTint: "#E2D7C7",
    },
    {
      itemId: "itm_b_ward_oak",
      label: "Floor-to-Ceiling Rift Oak",
      description: "Seamless natural timber joinery with carved recessed finger pulls.",
      defaultTint: "#BFA07A",
    },
  ],
  pendant_main: [
    {
      itemId: "itm_b_pend_silk",
      label: "Tiered Silk Drum Pendant",
      description: "Softly pleated cream silk diffuser casting a tranquil bedroom glow.",
      defaultTint: "#F4ECE0",
    },
    {
      itemId: "itm_b_pend_alabaster",
      label: "Carved Alabaster Halo",
      description: "Floating stone ring suspended on slender brushed-brass wires.",
      defaultTint: "#EFE7D8",
    },
    {
      itemId: "itm_b_pend_paper",
      label: "Organic Woven Lantern",
      description: "Sculptural light-diffusing lantern inspired by quiet Japanese craft.",
      defaultTint: "#E8DEC9",
    },
  ],
  bed_bench: [
    {
      itemId: "itm_b_bench_boucle",
      label: "Curved Bouclé End-of-Bed Bench",
      description: "Softly radiused ivory bouclé bench resting on sculpted oak plinth legs.",
      defaultTint: "#EDE6DA",
    },
    {
      itemId: "itm_b_bench_leather",
      label: "Channel-Stitched Saddle Bench",
      description: "Tailored cognac leather bolster bench with slender dark-bronze framing.",
      defaultTint: "#8D5538",
    },
    {
      itemId: "itm_b_bench_walnut",
      label: "Fluted Walnut & Linen Bench",
      description: "Low architectural timber bench topped with a loose-fitted Belgian linen pad.",
      defaultTint: "#5A4030",
    },
  ],
  dressing_table: [
    {
      itemId: "itm_b_vanity_oak",
      label: "Fluted Oak Vanity & Arched Mirror",
      description: "Curved natural oak dressing console with honed stone top and arched brass mirror.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_b_vanity_travertine",
      label: "Travertine Bridge Dressing Table",
      description: "Sculptural honed limestone vanity paired with a round backlit mirror and stool.",
      defaultTint: "#D6CBB8",
    },
    {
      itemId: "itm_b_vanity_walnut",
      label: "Smoked Walnut & Brass Vanity",
      description: "Sleek floating walnut drawer vanity accented with fine brushed-brass pulls.",
      defaultTint: "#5A4030",
    },
  ],

  // --- Dining Studio (dining-01) ---
  dining_table: [
    {
      itemId: "itm_d_table_marble",
      label: "Honed Marble Double-Plinth Table",
      description: "Honed veined marble slab anchored by twin sculptural plinths and brass stretcher.",
      defaultTint: "#EAE5DD",
    },
    {
      itemId: "itm_d_table_walnut",
      label: "Walnut Oval Sculpted Trestle Table",
      description: "Softly oval smoked-walnut slab supported by architectural splayed timber trestles.",
      defaultTint: "#5A4030",
    },
    {
      itemId: "itm_d_table_travertine",
      label: "Fluted Travertine Pedestal Table",
      description: "Generous stone top resting on twin fluted travertine drum pedestals.",
      defaultTint: "#D6CBB8",
    },
  ],
  dining_chairs: [
    {
      itemId: "itm_d_chairs_boucle",
      label: "Curved Bouclé Wrap-Back Chairs",
      description: "Six enveloping dining chairs upholstered in stain-treated ivory bouclé.",
      defaultTint: "#EDE6DA",
    },
    {
      itemId: "itm_d_chairs_oak",
      label: "Cane & Warm Oak Dining Chairs",
      description: "Sculpted natural oak frames with woven cane backs and linen seat pads.",
      defaultTint: "#C2A178",
    },
    {
      itemId: "itm_d_chairs_velvet",
      label: "Cognac Leather Cantilever Chairs",
      description: "Tailored stitched leather seats floating on brushed-brass sled bases.",
      defaultTint: "#9C5B42",
    },
  ],
  credenza_main: [
    {
      itemId: "itm_d_cred_fluted",
      label: "Fluted Oak & Marble Credenza",
      description: "Four-door reeded timber credenza crowned with a honed stone top and brass pulls.",
      defaultTint: "#BFA07A",
    },
    {
      itemId: "itm_d_cred_travertine",
      label: "Travertine-Topped Monolith Credenza",
      description: "Soft monolithic sideboard with curved cheeks and honed travertine slab.",
      defaultTint: "#DFD4C4",
    },
    {
      itemId: "itm_d_cred_lacquer",
      label: "Dark Walnut & Brass Credenza",
      description: "Rich smoked-walnut dining console detailed with fine brass inlay pulls.",
      defaultTint: "#4A3426",
    },
  ],
  chandelier_main: [
    {
      itemId: "itm_d_chand_brass",
      label: "6-Globe Brushed-Brass Chandelier",
      description: "Balanced multi-arm brushed-brass chandelier holding warm opal glass globes.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_d_chand_alabaster",
      label: "Linear Sculptural Brass Bar",
      description: "Architectural suspended brass beam with continuous warm opal diffuser.",
      defaultTint: "#C9A255",
    },
    {
      itemId: "itm_d_chand_bronze",
      label: "Floating Brass Halo Ring",
      description: "Wide minimalist suspended halo ring casting soft downward evening light.",
      defaultTint: "#5B4A3C",
    },
  ],
  dining_rug: [
    {
      itemId: "itm_d_rug_flatweave",
      label: "Low-Pile Herringbone Wool Rug",
      description: "Chair-friendly tailored flatweave in warm sand and ivory.",
      defaultTint: "#DDD2C1",
    },
    {
      itemId: "itm_d_rug_bordered",
      label: "Bordered Sisal-Look Wool Rug",
      description: "Crisp architectural border framing the dining footprint cleanly.",
      defaultTint: "#C9B8A0",
    },
    {
      itemId: "itm_d_rug_tonal",
      label: "Tonal Silk-Blend Dining Rug",
      description: "Subtle distressed stone-and-taupe weave with a soft evening sheen.",
      defaultTint: "#B8AA98",
    },
  ],
  bar_cart: [
    {
      itemId: "itm_d_bar_brass",
      label: "Two-Tier Brass & Marble Bar Cart",
      description: "Sculpted brushed-brass drinks trolley with honed marble shelves and crystal decanter.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_d_bar_walnut",
      label: "Fluted Walnut & Travertine Cart",
      description: "Curved smoked-walnut serving cart with inset stone tray and gallery guardrail.",
      defaultTint: "#5A4030",
    },
    {
      itemId: "itm_d_bar_bronze",
      label: "Bronze & Smoked Glass Bar Cart",
      description: "Minimalist dark-bronze drinks trolley with tinted glass tiers and brass casters.",
      defaultTint: "#5B4A3C",
    },
  ],
  wall_sconces: [
    {
      itemId: "itm_d_sconce_alabaster",
      label: "Fluted Alabaster & Brass Sconces",
      description: "Twin brushed-brass architectural wall sconces with glowing carved alabaster tubes.",
      defaultTint: "#B89352",
    },
    {
      itemId: "itm_d_sconce_linear",
      label: "Linear Brass Column Sconces",
      description: "Slender vertical brass and frosted-opal sconces casting an even gallery wash.",
      defaultTint: "#C9A255",
    },
    {
      itemId: "itm_d_sconce_disc",
      label: "Halo Backlit Brass Disc Sconces",
      description: "Sculptural circular brass wall discs casting a soft warm halo onto the feature wall.",
      defaultTint: "#5B4A3C",
    },
  ],

  // --- Shared across Kitchen / Bedroom / Dining ---
  wall_art_main: [
    {
      itemId: "itm_shared_art_plaster",
      label: "Gold-Framed Architectural Diptych",
      description: "Twin hand-sculpted plaster-relief panels framed in slim brushed brass.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_shared_art_ochre",
      label: "Bold Earth & Gold Triptych",
      description: "Three vertical walnut-framed canvases echoing terracotta, sand, and subtle gold.",
      defaultTint: "#A66B4C",
    },
    {
      itemId: "itm_shared_art_charcoal",
      label: "Oversized Round Brass Mirror",
      description: "Generous circular brushed-brass gallery mirror expanding light across the room.",
      defaultTint: "#B89352",
    },
  ],
  plant_corner: [
    {
      itemId: "itm_shared_plant_olive",
      label: "Olive Tree in Limestone Planter",
      description: "Graceful multi-stem canopy in a matte honed limestone vessel.",
      defaultTint: "#6B7455",
    },
    {
      itemId: "itm_shared_plant_ficus",
      label: "Sculpted Ficus in Ceramic Urn",
      description: "Rich architectural foliage grounded in a hand-thrown stoneware pot.",
      defaultTint: "#4E6342",
    },
    {
      itemId: "itm_shared_plant_palm",
      label: "Indoor Palm in Terracotta Vessel",
      description: "Soft arching fronds bringing fresh movement to the room corner.",
      defaultTint: "#3F5A3D",
    },
  ],
  curtains: [
    {
      itemId: "itm_shared_curtain_linen",
      label: "Layered Linen & Voile Drapery",
      description: "Soft full-drop natural linen over translucent daylight voile.",
      defaultTint: "#E5DDD0",
    },
    {
      itemId: "itm_shared_curtain_velvet",
      label: "Tailored Velvet Blackout Drapes",
      description: "Substantial lined velvet panels for rich evening texture and calm.",
      defaultTint: "#58222D",
    },
    {
      itemId: "itm_shared_curtain_sheer",
      label: "Floor-to-Ceiling Ripple Sheers",
      description: "Airy weighted sheers filtering bright daylight across the floor.",
      defaultTint: "#F4EFE6",
    },
  ],
};

type ThemePalette = {
  lightingPreset: LightingPreset;
  wallMain: { materialId: string; tint: string };
  wallFeature: { materialId: string; tint: string };
  floor: { materialId: string; tint: string };
  ceiling: { materialId: string; tint: string };
  skirting: { materialId: string; tint: string };
  accentTint: string;
  secondaryTint: string;
  woodTint: string;
  rugTint: string;
  chairTint?: string;
  styleIndex: 0 | 1 | 2;
};

const NEUTRAL_PALETTE: ThemePalette = {
  lightingPreset: "daylight",
  wallMain: { materialId: "mat_097", tint: "#F4EEE3" },
  wallFeature: { materialId: "mat_097", tint: "#E6D8BF" },
  floor: { materialId: "mat_001", tint: "#C4A47A" },
  ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#FAF7F2" },
  skirting: { materialId: "mat_097", tint: "#F4EEE3" },
  accentTint: "#EDE6DA",
  secondaryTint: "#D6CBB8",
  woodTint: "#C2A178",
  rugTint: "#E4D9C8",
  styleIndex: 0,
};

const THEME_PALETTES: Record<string, ThemePalette> = {
  neutral: NEUTRAL_PALETTE,
  japandi: {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_limewash", tint: "#EFE9DF" },
    wallFeature: { materialId: "mat_fluted_oak", tint: "#CCA980" },
    floor: { materialId: "mat_001", tint: "#CBB292" },
    ceiling: { materialId: "mat_ceiling_plain", tint: "#F5F0E7" },
    skirting: { materialId: "mat_001", tint: "#CBB292" },
    accentTint: "#EDE6DA",
    secondaryTint: "#7A8268",
    woodTint: "#CCA980",
    rugTint: "#D6C4A8",
    styleIndex: 0,
  },
  "contemporary-luxury": {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_097", tint: "#F1EAE0" },
    wallFeature: { materialId: "mat_honed_marble", tint: "#1B1A1D" },
    floor: { materialId: "mat_001", tint: "#573C2A" },
    ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#FAF7F2" },
    skirting: { materialId: "mat_097", tint: "#F1EAE0" },
    accentTint: "#5E172A",
    secondaryTint: "#C5A059",
    woodTint: "#4E3424",
    rugTint: "#EDE6DA",
    styleIndex: 0,
  },
  "lifestyle-music": {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_linen_wall", tint: "#E8DEC9" },
    wallFeature: { materialId: "mat_fluted_oak", tint: "#543928" },
    floor: { materialId: "mat_001", tint: "#6C4C34" },
    ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#F4EFE6" },
    skirting: { materialId: "mat_001", tint: "#543928" },
    accentTint: "#8E5B3E",
    secondaryTint: "#C5A059",
    woodTint: "#543928",
    rugTint: "#C9BBA6",
    styleIndex: 1,
  },
  "lifestyle-travel": {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_limewash", tint: "#D7B49A" },
    wallFeature: { materialId: "mat_venetian", tint: "#B8785A" },
    floor: { materialId: "mat_001", tint: "#C7A680" },
    ceiling: { materialId: "mat_ceiling_limewash", tint: "#F5F0E7" },
    skirting: { materialId: "mat_097", tint: "#DFD4C4" },
    accentTint: "#EAE0D0",
    secondaryTint: "#9C533B",
    woodTint: "#A88255",
    rugTint: "#C49678",
    styleIndex: 0,
  },
  "lifestyle-film": {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_097", tint: "#524B47" },
    wallFeature: { materialId: "mat_fluted_oak", tint: "#1E1D21" },
    floor: { materialId: "mat_smoked_ash", tint: "#2D2622" },
    ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#46413E" },
    skirting: { materialId: "mat_097", tint: "#242224" },
    accentTint: "#4A1724",
    secondaryTint: "#C5A059",
    woodTint: "#2A2624",
    rugTint: "#2E2D30",
    styleIndex: 2,
  },
  "lifestyle-art": {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_limewash", tint: "#F6F3EE" },
    wallFeature: { materialId: "mat_limewash", tint: "#F6F3EE" },
    floor: { materialId: "mat_001", tint: "#CBB08C" },
    ceiling: { materialId: "mat_ceiling_plain", tint: "#FAF8F5" },
    skirting: { materialId: "mat_097", tint: "#F6F3EE" },
    accentTint: "#3B393B",
    secondaryTint: "#EFE9DF",
    woodTint: "#5A4030",
    rugTint: "#EDE6DA",
    styleIndex: 0,
  },
  sports: {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_097", tint: "#E8E0D4" },
    wallFeature: { materialId: "mat_fluted_oak", tint: "#4C3425" },
    floor: { materialId: "mat_001", tint: "#6F5038" },
    ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#FAF7F2" },
    skirting: { materialId: "mat_097", tint: "#2E2B2A" },
    accentTint: "#8F1D24",
    secondaryTint: "#C5A059",
    woodTint: "#3D2B22",
    rugTint: "#333235",
    styleIndex: 2,
  },
  anime: {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_097", tint: "#D8D7D4" },
    wallFeature: { materialId: "mat_097", tint: "#1B2335" },
    floor: { materialId: "mat_smoked_ash", tint: "#3A2F28" },
    ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#F4EFE6" },
    skirting: { materialId: "mat_097", tint: "#2E2B2A" },
    accentTint: "#2E3B59",
    secondaryTint: "#C45B6B",
    woodTint: "#4B3527",
    rugTint: "#343642",
    styleIndex: 1,
  },
  "oak-heritage": {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_limewash", tint: "#F2EBDF" },
    wallFeature: { materialId: "mat_fluted_oak", tint: "#AC8152" },
    floor: { materialId: "mat_001", tint: "#C4A074" },
    ceiling: { materialId: "mat_ceiling_timber", tint: "#EFE8DC" },
    skirting: { materialId: "mat_001", tint: "#C4A074" },
    accentTint: "#EAE2D4",
    secondaryTint: "#263F66",
    woodTint: "#9A7045",
    rugTint: "#D6C4A8",
    styleIndex: 0,
  },
  bespoke: {
    lightingPreset: "daylight",
    wallMain: { materialId: "mat_097", tint: "#F2ECE2" },
    wallFeature: { materialId: "mat_097", tint: "#EDE5D8" },
    floor: { materialId: "mat_001", tint: "#C4A580" },
    ceiling: { materialId: "mat_ceiling_tray_cove", tint: "#FAF7F2" },
    skirting: { materialId: "mat_097", tint: "#F2ECE2" },
    accentTint: "#9C5D3B",
    secondaryTint: "#E8E1D5",
    woodTint: "#B89368",
    rugTint: "#E5DDD0",
    chairTint: "#E8E1D5",
    styleIndex: 1,
  },
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function resolveThemePalette(themeId: string, accentOverride?: string): {
  resolvedThemeId: string;
  palette: ThemePalette;
  hasAccentOverride: boolean;
} {
  const resolvedThemeId = themeId in THEME_PALETTES ? themeId : "neutral";
  const basePalette: ThemePalette = THEME_PALETTES[resolvedThemeId] ?? NEUTRAL_PALETTE;
  const trimmedOverride = accentOverride?.trim();
  const hasAccentOverride = Boolean(trimmedOverride && HEX_COLOR_RE.test(trimmedOverride));

  if (!hasAccentOverride || !trimmedOverride) {
    return { resolvedThemeId, palette: basePalette, hasAccentOverride: false };
  }

  return {
    resolvedThemeId,
    hasAccentOverride: true,
    palette: {
      ...basePalette,
      accentTint: trimmedOverride,
    },
  };
}

function formatHumanLabel(rawId: string): string {
  const spaced = rawId.replace(/[_-]+/g, " ").trim();
  if (!spaced) return "Studio Element";
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * Resilient slot style lookup that ALWAYS returns 3 curated luxury styles
 * so the studio style carousel is never empty for any slot across all 4 rooms.
 */
export function getSlotStyleOptions(slotId: string): SlotStyleOption[] {
  const catalogEntry = ROOM_SLOT_CATALOG[slotId];
  if (catalogEntry && catalogEntry.length >= 3) {
    return catalogEntry;
  }

  const label = formatHumanLabel(slotId);
  const fallback: SlotStyleOption[] = [
    {
      itemId: `itm_${slotId}_ivory`,
      label: `Sculpted Ivory ${label}`,
      description: `Warm tactile ${label.toLowerCase()} tailored in alabaster and brushed brass.`,
      defaultTint: "#EDE6DA",
    },
    {
      itemId: `itm_${slotId}_oak`,
      label: `Natural Oak ${label}`,
      description: `Architectural ${label.toLowerCase()} crafted in vertical-grain white oak.`,
      defaultTint: "#C2A178",
    },
    {
      itemId: `itm_${slotId}_walnut`,
      label: `Smoked Walnut ${label}`,
      description: `Statement ${label.toLowerCase()} finished in rich smoked walnut and bronze.`,
      defaultTint: "#5A4030",
    },
  ];

  if (catalogEntry && catalogEntry.length > 0) {
    return [...catalogEntry, ...fallback.slice(catalogEntry.length)];
  }
  return fallback;
}

/**
 * Returns the human-readable label for a slot in a room pack.
 */
export function getSlotLabel(roomId: string, slotId: string): string {
  const pack = getRoomPack(roomId);
  const inPack = pack.slots.find((s) => s.id === slotId);
  if (inPack) return inPack.label;

  for (const room of Object.values(ROOM_PACK_BY_ID)) {
    const found = room.slots.find((s) => s.id === slotId);
    if (found) return found.label;
  }

  const knownExtraLabels: Record<string, string> = {
    runner_rug: "Kitchen runner",
    bed_bench: "End-of-bed bench",
    dressing_table: "Dressing table",
    bar_cart: "Bar cart",
    wall_sconces: "Wall sconces",
  };
  return knownExtraLabels[slotId] ?? formatHumanLabel(slotId);
}

/**
 * Returns the human-readable label for a surface in a room pack.
 */
export function getSurfaceLabel(roomId: string, surfaceId: string): string {
  const pack = getRoomPack(roomId);
  const inPack = pack.surfaces.find((s) => s.id === surfaceId);
  if (inPack) return inPack.label;

  for (const room of Object.values(ROOM_PACK_BY_ID)) {
    const found = room.surfaces.find((s) => s.id === surfaceId);
    if (found) return found.label;
  }

  const knownSurfaceLabels: Record<string, string> = {
    wall_main: "Walls",
    wall_feature: "Feature wall",
    floor: "Flooring",
    ceiling: "Ceiling",
    skirting: "Skirting",
  };
  return knownSurfaceLabels[surfaceId] ?? formatHumanLabel(surfaceId);
}

function pickSlotOption(slotId: string, styleIndex: 0 | 1 | 2): SlotStyleOption {
  const options = getSlotStyleOptions(slotId);
  return options[styleIndex] ?? options[0]!;
}

function resolveCoordinatedTint(
  slotId: string,
  option: SlotStyleOption,
  resolvedThemeId: string,
  palette: ThemePalette,
  hasAccentOverride: boolean = false,
): string {
  if (resolvedThemeId === "neutral" && !hasAccentOverride) {
    return option.defaultTint;
  }

  if (
    slotId === "sofa_main" ||
    slotId === "bed_main" ||
    slotId === "bed_bench" ||
    slotId === "dining_chairs" ||
    slotId === "bar_stools" ||
    slotId === "reading_chair"
  ) {
    return palette.accentTint;
  }

  if (
    hasAccentOverride &&
    (slotId === "throw_sofa" || slotId === "art_main" || slotId === "wall_art_main")
  ) {
    return palette.accentTint;
  }

  if (slotId === "rug" || slotId === "bedroom_rug" || slotId === "dining_rug") {
    return palette.rugTint;
  }

  if (palette.chairTint && (slotId === "chair_a" || slotId === "chair_b")) {
    return palette.chairTint;
  }

  if (
    slotId === "media_unit" ||
    slotId === "cabinetry_main" ||
    slotId === "credenza_main" ||
    slotId === "nightstands" ||
    slotId === "wardrobe_main" ||
    slotId === "dressing_table" ||
    slotId === "bookshelf"
  ) {
    return palette.woodTint;
  }

  if (
    slotId === "cushions_sofa" ||
    slotId === "curtain_drape" ||
    slotId === "curtains" ||
    slotId === "runner_rug" ||
    slotId === "bar_cart"
  ) {
    return palette.secondaryTint;
  }

  return option.defaultTint;
}

/**
 * Returns the default `{ itemId, variantId }` for any slot in a room,
 * optionally coordinated with a theme and optional template accent hex override.
 */
export function getDefaultSlotItem(
  roomId: string,
  slotId: string,
  themeId: string = "neutral",
  accentOverride?: string,
): { itemId: string; variantId: string } {
  const { resolvedThemeId, palette, hasAccentOverride } = resolveThemePalette(
    themeId,
    accentOverride,
  );
  let effectiveStyleIndex: 0 | 1 | 2 = palette.styleIndex;
  if (resolvedThemeId === "contemporary-luxury" && slotId === "pendant") {
    effectiveStyleIndex = 0;
  } else if (roomId === "dining-01" && slotId === "wall_art_main" && palette.styleIndex === 2) {
    // Default dining wall art to dark-walnut framed theme artwork so Style 2 round mirror is opt-in
    effectiveStyleIndex = 1;
  }
  const option = pickSlotOption(slotId, effectiveStyleIndex);
  return {
    itemId: option.itemId,
    variantId: resolveCoordinatedTint(
      slotId,
      option,
      resolvedThemeId,
      palette,
      hasAccentOverride,
    ),
  };
}

function buildLightingGroups(pack: RoomPack, presetId: LightingPreset) {
  const preset = pack.presets.find((p) => p.id === presetId) ?? pack.presets[0];
  const weights = preset?.weights;
  const daylightLevel = weights?.daylight?.intensity ?? 1.0;
  const ceilingLevel = weights?.ceiling?.intensity ?? 0.0;
  const lampsLevel = weights?.lamps?.intensity ?? 0.0;

  return {
    daylight: { on: daylightLevel > 0, level: Math.min(1, Math.max(0, daylightLevel)) },
    ceiling: { on: ceilingLevel > 0, level: Math.min(1, Math.max(0, ceilingLevel)) },
    lamps: { on: lampsLevel > 0, level: Math.min(1, Math.max(0, lampsLevel)) },
  };
}

const DEFAULT_SLOT_IDS_BY_ROOM: Record<RoomId, string[]> = {
  "living-01": [
    "sofa_main",
    "chair_a",
    "chair_b",
    "footrest",
    "coffee_table",
    "side_a",
    "console",
    "media_unit",
    "tv",
    "soundbar",
    "bookshelf",
    "shelf_a",
    "ac",
    "pendant",
    "downlights",
    "cove",
    "lamp_table",
    "lamp_floor",
    "curtain_sheer",
    "curtain_drape",
    "curtain_rod",
    "rug",
    "art_main",
    "gallery",
    "clock",
    "mirror",
    "decor_coffee",
    "vase_floor",
    "plant_a",
    "scent",
    "frames",
    "cushions_sofa",
    "throw_sofa",
    "door",
    "window_frames",
  ],
  "kitchen-01": [
    "kitchen_island",
    "bar_stools",
    "cabinetry_main",
    "backsplash_wall",
    "pendant_island",
    "range_hood",
    "counter_decor",
    "plant_corner",
    "runner_rug",
  ],
  "bedroom-01": [
    "bed_main",
    "bedding_set",
    "nightstands",
    "bedroom_rug",
    "reading_chair",
    "wardrobe_main",
    "pendant_main",
    "wall_art_main",
    "plant_corner",
    "curtains",
    "bed_bench",
    "dressing_table",
  ],
  "dining-01": [
    "dining_table",
    "dining_chairs",
    "credenza_main",
    "chandelier_main",
    "dining_rug",
    "wall_art_main",
    "plant_corner",
    "curtains",
    "bar_cart",
    "wall_sconces",
  ],
};

/**
 * Creates a complete, valid DesignState with theme-coordinated surfaces,
 * populated slots (every slot in the room pack plus additive studio slots),
 * lighting, and default viewpoint for any registered room.
 */
export function createDefaultDesignStateForRoom(
  roomId: RoomId,
  themeId: string = "neutral",
  accentOverride?: string,
): DesignState {
  const pack = getRoomPack(roomId);
  const { resolvedThemeId, palette } = resolveThemePalette(themeId, accentOverride);
  const slotIds = Array.from(
    new Set([...pack.slots.map((s) => s.id), ...(DEFAULT_SLOT_IDS_BY_ROOM[roomId] ?? [])]),
  );

  const slots: DesignState["slots"] = {};
  for (const slotId of slotIds) {
    const { itemId, variantId } = getDefaultSlotItem(
      roomId,
      slotId,
      resolvedThemeId,
      accentOverride,
    );
    slots[slotId] = {
      itemId,
      variantId,
    };
  }

  return {
    v: 1,
    roomId: pack.id,
    roomVersion: pack.version,
    themeId: resolvedThemeId,
    mode: "owner",
    surfaces: {
      wall_main: { ...palette.wallMain },
      wall_feature: { ...palette.wallFeature },
      floor: { ...palette.floor },
      ceiling: { ...palette.ceiling },
      skirting: { ...palette.skirting },
    },
    slots,
    lighting: {
      preset: palette.lightingPreset,
      groups: buildLightingGroups(pack, palette.lightingPreset),
    },
    camera: {
      viewpointId: pack.viewpoints[0]?.id ?? "vp_hero",
      yaw: 0,
      pitch: 0,
    },
  };
}
